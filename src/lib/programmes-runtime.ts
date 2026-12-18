import type { CacheHint } from "emdash";
import { getEmDashCollection, getEmDashEntry } from "./drafts.ts";
import type { ProgrammeEntry } from "../data/programmes.ts";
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
          },
        ]
      : [];
  });
  return { programmes, cacheHints: [result.cacheHint] };
}

export interface PastProgramme {
  slug: string;
  title: string;
}

/**
 * The published programmes that have closed, most recently ended first: those with
 * an end date that has passed, unless they are marked as running indefinitely.
 */
export async function getPastProgrammes(now = new Date()): Promise<{ programmes: PastProgramme[]; cacheHints: CacheHint[] }> {
  const result = await getEmDashCollection("programmes", { status: "published", limit: 100 });
  if (result.error) throw result.error;
  const programmes = (result.entries as unknown as Entry[]).flatMap((entry) => {
    const slug = String(entry.data.slug ?? "").trim();
    const title = String(entry.data.title ?? "").trim();
    const end = entry.data.end_date ? new Date(String(entry.data.end_date)) : null;
    const closed = end !== null && !Number.isNaN(end.getTime()) && end < now && !entry.data.runs_indefinitely;
    return slug && title && closed ? [{ slug, title, end: end.getTime() }] : [];
  });
  programmes.sort((a, b) => b.end - a.end);
  return { programmes: programmes.map(({ slug, title }) => ({ slug, title })), cacheHints: [result.cacheHint] };
}

/** The slug of every published programme, for the sitemap. */
export async function getProgrammeSlugs(): Promise<{ slugs: string[]; cacheHints: CacheHint[] }> {
  const result = await getEmDashCollection("programmes", { status: "published", limit: 100 });
  if (result.error) throw result.error;
  const slugs = result.entries.map((entry) => String(entry.data.slug ?? "").trim()).filter(Boolean);
  return { slugs, cacheHints: [result.cacheHint] };
}
