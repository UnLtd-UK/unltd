import { getEmDashCollection, getEmDashEntry, type CacheHint, type EditProxy, type PortableTextBlock } from "emdash";
import { accentFor, type Accent } from "./accent.ts";

// Reads accelerators straight from EmDash's database in the Worker. An
// accelerator is a page at /accelerators/<slug> that can also be promoted in the
// site-wide notice (components/AcceleratorNotice.astro). Do not import this from
// a prerendered page, and do not import @data modules here: they read EmDash
// over HTTP at build time.

type Entry = { data: Record<string, any>; edit: EditProxy };

/** An organisation taking part in an accelerator, from its "Organisations" field. */
export interface Partner {
  name: string;
  /** Root-relative URL of the logo, or null when the organisation has none. */
  logo: { src: string; width: number | null; height: number | null } | null;
}

export interface Accelerator {
  slug: string;
  title: string;
  subtitle: string;
  funders: string;
  /** ISO dates, or null when the field is empty. */
  open: string | null;
  close: string | null;
  content: PortableTextBlock[];
  eligibility: PortableTextBlock[];
  /** How to apply, and anything else the applicant has to do. */
  apply: PortableTextBlock[];
  partners: Partner[];
  accent: Accent;
  /** Spread onto an element to make its field editable on the page (a no-op unless an editor is in edit mode). */
  edit: EditProxy;
}

const date = (value: unknown) => {
  const parsed = value ? new Date(String(value)) : null;
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : null;
};

// An empty rich text field is stored as an empty string or null, not an empty array
const blocks = (value: unknown) => (Array.isArray(value) ? (value as PortableTextBlock[]) : []);

// EmDash stores a media field as { width, height, meta: { storageKey } } and
// serves the file from /_emdash/api/media/file/<storageKey>.
const toPartner = ({ data: d }: { data: Record<string, any> }): Partner | null => {
  const name = String(d.title ?? "").trim();
  if (!name) return null;
  const storageKey = d.logo?.meta?.storageKey;
  return {
    name,
    logo: storageKey
      ? { src: `/_emdash/api/media/file/${storageKey}`, width: d.logo.width ?? null, height: d.logo.height ?? null }
      : null,
  };
};

const toAccelerator = ({ data: d, edit }: Entry, partners: Partner[] = []): Accelerator => ({
  slug: String(d.slug ?? "").trim(),
  title: String(d.title ?? ""),
  subtitle: String(d.subtitle ?? ""),
  // The funding line reads "Funded by <funders>", so a trailing full stop is dropped
  funders: String(d.funders ?? "").trim().replace(/\.$/, ""),
  open: date(d.open),
  close: date(d.close),
  content: blocks(d.content),
  eligibility: blocks(d.eligibility_criteria),
  apply: blocks(d.apply),
  partners,
  accent: accentFor(d.colour),
  edit,
});

/** One accelerator by slug, or null. A draft is returned only for a valid EmDash preview link. */
export async function getAccelerator(
  slug: string,
): Promise<{ accelerator: Accelerator | null; isPreview: boolean; cacheHint: CacheHint }> {
  const { entry, isPreview, cacheHint } = await getEmDashEntry("accelerators" as never, slug, {
    references: { organisations: { limit: 50 } },
  } as never);
  if (!entry) return { accelerator: null, isPreview, cacheHint };

  // Only organisations that are published come back, in the order chosen in EmDash
  const references = (entry as unknown as { references?: Record<string, { entries: Entry[] } | undefined> }).references;
  const partners = (references?.organisations?.entries ?? []).flatMap((organisation) => toPartner(organisation) ?? []);
  return { accelerator: toAccelerator(entry as unknown as Entry, partners), isPreview, cacheHint };
}

async function getPublished(): Promise<{ entries: Entry[]; cacheHint: CacheHint }> {
  const result = await getEmDashCollection("accelerators" as never, { status: "published", limit: 100 });
  if (result.error) throw result.error;
  return { entries: result.entries as unknown as Entry[], cacheHint: result.cacheHint };
}

/** The slug of every published accelerator, for the sitemap. */
export async function getAcceleratorSlugs(): Promise<{ slugs: string[]; cacheHints: CacheHint[] }> {
  const { entries, cacheHint } = await getPublished();
  return {
    slugs: entries.map((entry) => String(entry.data.slug ?? "").trim()).filter(Boolean),
    cacheHints: [cacheHint],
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

/** The published accelerators ticked "Show in site notice", newest first. */
export async function getNoticeAccelerators(): Promise<{ accelerators: NoticeAccelerator[]; cacheHints: CacheHint[] }> {
  const { entries, cacheHint } = await getPublished();
  const promoted = entries
    .filter((entry) => Boolean(entry.data.show_in_notice) && entry.data.slug && entry.data.title)
    .sort((a, b) => String(b.data.publishedAt ?? "").localeCompare(String(a.data.publishedAt ?? "")));

  return {
    accelerators: promoted.map((entry) => {
      const accelerator = toAccelerator(entry);
      return {
        id: accelerator.slug,
        name: accelerator.title,
        href: `/accelerators/${accelerator.slug}`,
        funders: accelerator.funders,
        summary: accelerator.subtitle,
        accent: accelerator.accent[500],
      };
    }),
    cacheHints: [cacheHint],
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
