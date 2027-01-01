import type { CacheHint } from "emdash";
import { currentTime } from "./site-status.ts";
import { getEmDashCollection, getEmDashEntry } from "./drafts.ts";
import type { ProgrammeEntry } from "../data/programmes.ts";
import { accentTint, type CssVariables } from "./accent.ts";
import { toPartner } from "./partners.ts";
import type { ProgrammeCriteria } from "./criteria-compare.ts";
import { programmeBody, toCriteria, toProgrammeEntry, toService } from "./programme-entry.ts";

// Reads a programme and its services straight from EmDash's database in the
// Worker, so it is rendered on demand and never needs a build. Do not import
// this from a prerendered page, and do not import @data/programmes values
// here: that module reads EmDash over HTTP at build time.

// The generated collection types can lag the real schema, so read entries loosely.
type Entry = { id: string; data: Record<string, any> };
type References = Record<string, { entries: Entry[] } | undefined>;

/**
 * One programme by slug, or null. A draft is returned only for a valid EmDash
 * preview link. The cache hint also names every service and organisation the
 * programme links to, so editing one refreshes the programme pages that show it.
 */
export async function getProgramme(
  slug: string,
): Promise<{ programme: ProgrammeEntry | null; isPreview: boolean; cacheHint: CacheHint }> {
  const { entry, isPreview, cacheHint } = await getEmDashEntry("programmes", slug, {
    references: { services: { limit: 100 }, organisations: { limit: 50 } },
  } as never);
  if (!entry) return { programme: null, isPreview, cacheHint };

  const item = entry as unknown as Entry;
  const references = (entry as unknown as { references?: References }).references ?? {};
  const services = (references.services?.entries ?? []).map((service) => toService(service.data.slug, service.data));
  const partners = (references.organisations?.entries ?? []).flatMap((organisation) => toPartner(organisation) ?? []);
  const blocks = programmeBody(item.data);

  return {
    programme: toProgrammeEntry(item, String(item.data.slug ?? slug).trim(), services, blocks, "", partners),
    isPreview,
    cacheHint,
  };
}

/** Every published programme with its criteria, for comparing them. */
export async function getProgrammeCriteria(): Promise<{ programmes: ProgrammeCriteria[]; cacheHints: CacheHint[] }> {
  const result = await getEmDashCollection("programmes", { status: "published", limit: 100 });
  if (result.error) throw result.error;
  const programmes = (result.entries as unknown as Entry[]).flatMap((entry) => {
    const slug = String(entry.data.slug ?? "").trim();
    return slug
      ? [
          {
            slug,
            title: String(entry.data.title ?? "").trim(),
            entrepreneurCriteria: toCriteria(entry.data.entrepreneur_criteria),
            ventureCriteria: toCriteria(entry.data.venture_criteria),
            endsAt: entry.data.end_date && !entry.data.runs_indefinitely ? String(entry.data.end_date) : undefined,
          },
        ]
      : [];
  });
  return { programmes, cacheHints: [result.cacheHint] };
}

/** "December 2026", from a day with no time of its own, as a programme's drawer has it (programme/ProgrammeView.astro). */
const monthAndYear = (date: Date) =>
  date.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export interface PastProgramme {
  slug: string;
  title: string;
  /** Its own colour, as a current one's. */
  tint: CssVariables;
  /** The month it ended, such as "December 2026", as its drawer has it. */
  ended: string;
}

/** A programme that hasn't closed, as the awards page introduces it. */
export interface CurrentProgramme {
  slug: string;
  title: string;
  /** What it's about, from the first paragraph of its introduction. */
  summary: string;
  /** Its own colour, from the "Colour" field, for what is tinted with it. */
  tint: CssVariables;
  /** The names of the other organisations behind it. */
  partners: string[];
  /** The month it starts, such as "January 2027", or "" once it has started. */
  starts: string;
  /** Marked "Runs indefinitely": the general programme, which is always there. */
  alwaysRunning: boolean;
}

/**
 * The published programmes, split by whether they've closed: an end date that has passed, unless they're
 * marked as running indefinitely. Current ones are the always running first, then by start date; past ones
 * are the most recently ended first.
 */
export async function getProgrammeList(
  now = currentTime(),
): Promise<{ current: CurrentProgramme[]; past: PastProgramme[]; cacheHints: CacheHint[] }> {
  const result = await getEmDashCollection("programmes", { status: "published", limit: 100 });
  if (result.error) throw result.error;
  const listed = (result.entries as unknown as Entry[]).flatMap((entry) => {
    const slug = String(entry.data.slug ?? "").trim();
    const title = String(entry.data.title ?? "").trim();
    const end = entry.data.end_date ? new Date(String(entry.data.end_date)) : null;
    const closed = end !== null && !Number.isNaN(end.getTime()) && end < now && !entry.data.runs_indefinitely;
    return slug && title ? [{ slug, title, colour: entry.data.colour, ended: closed ? end.getTime() : null }] : [];
  });

  // Partners are only read with a programme on its own, and there are only ever a few current ones
  const read = await Promise.all(listed.filter((item) => item.ended === null).map((item) => getProgramme(item.slug)));
  const current = read
    .flatMap(({ programme }) => programme ?? [])
    .sort(
      (a, b) =>
        Number(b.runs.indefinitely) - Number(a.runs.indefinitely) ||
        (a.runs.start ?? "").localeCompare(b.runs.start ?? "") ||
        a.title.localeCompare(b.title, "en-GB"),
    )
    .map(({ slug, title, summary, colour, partners, runs }) => ({
      slug,
      title,
      summary,
      tint: accentTint(colour),
      partners: partners.map(({ name }) => name).filter((name) => name !== title),
      starts:
        runs.start && new Date(runs.start) > now
          ? monthAndYear(new Date(runs.start))
          : "",
      alwaysRunning: runs.indefinitely,
    }));

  const past = listed
    .flatMap(({ ended, ...item }) => (ended === null ? [] : [{ ...item, ended }]))
    .sort((a, b) => b.ended - a.ended)
    .map(({ slug, title, colour, ended }) => ({ slug, title, tint: accentTint(colour), ended: monthAndYear(new Date(ended)) }));

  return { current, past, cacheHints: [result.cacheHint, ...read.map(({ cacheHint }) => cacheHint)] };
}

/** The slug of every published programme, for the sitemap. */
export async function getProgrammeSlugs(): Promise<{ slugs: string[]; cacheHints: CacheHint[] }> {
  const result = await getEmDashCollection("programmes", { status: "published", limit: 100 });
  if (result.error) throw result.error;
  const slugs = result.entries.map((entry) => String(entry.data.slug ?? "").trim()).filter(Boolean);
  return { slugs, cacheHints: [result.cacheHint] };
}
