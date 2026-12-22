import type { CacheHint, EditProxy, PortableTextBlock } from "emdash";
import { getEmDashCollection, getEmDashEntry } from "./drafts.ts";
import { accentFor, type Accent } from "./accent.ts";
import { toPartner, type Partner } from "./partners.ts";
import { getServiceProgrammeSlugs } from "./programmes-runtime.ts";
import { programmeBody, toCriteria } from "./programme-entry.ts";
import type { ProgrammeCriterion } from "../data/programmes.ts";

// Reads programmes that offer no services straight from EmDash's database in the
// Worker. Such a programme is a single page at /accelerators/<slug> that can also
// be promoted in the site-wide notice (components/AcceleratorNotice.astro).
// A programme that offers services has its page under /awards instead. Do not import this from a
// prerendered page, and do not import @data modules here: they read EmDash over
// HTTP at build time.

type Entry = { data: Record<string, any>; edit: EditProxy };

/** One group of eligibility criteria, such as "Social entrepreneur". */
export interface CriteriaGroup {
  heading: string;
  rows: ProgrammeCriterion[];
}

export interface Accelerator {
  slug: string;
  title: string;
  subtitle: string;
  /** ISO dates, or null when the field is empty. */
  open: string | null;
  close: string | null;
  content: PortableTextBlock[];
  eligibility: CriteriaGroup[];
  partners: Partner[];
  accent: Accent;
  /** Spread onto an element to make its field editable on the page (a no-op unless an editor is in edit mode). */
  edit: EditProxy;
}

const date = (value: unknown) => {
  const parsed = value ? new Date(String(value)) : null;
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : null;
};

const toAccelerator = ({ data: d, edit }: Entry, partners: Partner[] = []): Accelerator => ({
  slug: String(d.slug ?? "").trim(),
  title: String(d.title ?? ""),
  subtitle: String(d.subtitle ?? "").trim(),
  open: date(d.start_date),
  close: d.runs_indefinitely ? null : date(d.end_date),
  content: programmeBody(d),
  eligibility: [
    { heading: "Social entrepreneur", rows: toCriteria(d.entrepreneur_criteria) },
    { heading: "Social venture", rows: toCriteria(d.venture_criteria) },
  ].filter((group) => group.rows.length > 0),
  partners,
  accent: accentFor(d.colour),
  edit,
});

/** One accelerator by slug, or null. A draft is returned only for a valid EmDash preview link. */
export async function getAccelerator(
  slug: string,
): Promise<{ accelerator: Accelerator | null; isPreview: boolean; cacheHint: CacheHint }> {
  const { entry, isPreview, cacheHint } = await getEmDashEntry("programmes", slug, {
    references: { organisations: { limit: 50 } },
  } as never);
  if (!entry) return { accelerator: null, isPreview, cacheHint };

  return { accelerator: toAccelerator(entry as unknown as Entry, partnersOf(entry)), isPreview, cacheHint };
}

// Only organisations that are published come back, in the order chosen in EmDash
const partnersOf = (entry: unknown): Partner[] => {
  const references = (entry as { references?: Record<string, { entries: Entry[] } | undefined> }).references;
  return (references?.organisations?.entries ?? []).flatMap((organisation) => toPartner(organisation) ?? []);
};

async function getPublished(): Promise<{ entries: Entry[]; cacheHint: CacheHint }> {
  const result = await getEmDashCollection("programmes", { status: "published", limit: 100 });
  if (result.error) throw result.error;
  return { entries: result.entries as unknown as Entry[], cacheHint: result.cacheHint };
}

/** The slug of every published accelerator, for the sitemap. */
export async function getAcceleratorSlugs(): Promise<{ slugs: string[]; cacheHints: CacheHint[] }> {
  const [{ entries, cacheHint }, withServices] = await Promise.all([getPublished(), getServiceProgrammeSlugs()]);
  return {
    slugs: entries
      .map((entry) => String(entry.data.slug ?? "").trim())
      .filter((slug) => slug && !withServices.slugs.has(slug)),
    cacheHints: [cacheHint, ...withServices.cacheHints],
  };
}

export interface NoticeAccelerator {
  /** Remembered in the visitor's browser once they dismiss the notice, so it is the slug and never changes. */
  id: string;
  name: string;
  href: string;
  funders: string;
  summary: string;
  /** CSS colour of the entry's left edge. */
  accent: string;
}

/** The published programmes ticked "Show in site notice", newest first. */
export async function getNoticeAccelerators(): Promise<{ accelerators: NoticeAccelerator[]; cacheHints: CacheHint[] }> {
  const [{ entries, cacheHint }, withServices] = await Promise.all([getPublished(), getServiceProgrammeSlugs()]);
  const promoted = entries
    .filter((entry) => Boolean(entry.data.show_in_notice) && entry.data.slug && entry.data.title)
    .sort((a, b) => String(b.data.publishedAt ?? "").localeCompare(String(a.data.publishedAt ?? "")));

  return {
    accelerators: promoted.map((entry) => {
      const accelerator = toAccelerator(entry);
      return {
        id: accelerator.slug,
        name: accelerator.title,
        href: withServices.slugs.has(accelerator.slug) ? `/awards/${accelerator.slug}` : `/accelerators/${accelerator.slug}`,
        funders: "",
        summary: accelerator.subtitle,
        accent: accelerator.accent[500],
      };
    }),
    cacheHints: [cacheHint, ...withServices.cacheHints],
  };
}

export type ApplicationState = "upcoming" | "open" | "closed";

export interface ApplicationWindow {
  state: ApplicationState;
  /** A short sentence for the state, such as "Opens in 12 days". */
  headline: string;
  /** How far through the window it is, 0 to 100. Null unless both dates are set. */
  progress: number | null;
}

const DAY = 24 * 60 * 60 * 1000;

const inDays = (ms: number) => {
  const days = Math.floor(ms / DAY);
  if (days < 1) return "in under a day";
  return days === 1 ? "in 1 day" : `in ${days} days`;
};

/** Where an accelerator's applications stand at `now`, or null when it has no dates. */
export function applicationWindow(open: string | null, close: string | null, now = new Date()): ApplicationWindow | null {
  const start = open ? new Date(open).getTime() : null;
  const end = close ? new Date(close).getTime() : null;
  const t = now.getTime();
  if (start === null && end === null) return null;

  const progress =
    start !== null && end !== null && end > start
      ? Math.round(Math.min(Math.max((t - start) / (end - start), 0), 1) * 100)
      : null;

  if (start !== null && t < start) {
    return { state: "upcoming", headline: `Opens ${inDays(start - t)}`, progress };
  }
  if (end !== null && t > end) {
    return { state: "closed", headline: "Applications closed", progress };
  }
  return {
    state: "open",
    headline: end !== null ? `Open now, closes ${inDays(end - t)}` : "Open now",
    progress,
  };
}
