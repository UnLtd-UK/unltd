import { getEmDashCollection, getEmDashEntry, type CacheHint, type PortableTextBlock } from "emdash";
import type { ProgrammeEntry } from "../data/programmes.ts";
import { toProgrammeEntry, toService } from "./programme-entry.ts";

// Reads a programme and its services straight from EmDash's database in the
// Worker, so it is rendered on demand and never needs a build. Do not import
// this from a prerendered page, and do not import @data/programmes values
// here: that module reads EmDash over HTTP at build time.

// The generated collection types can lag the real schema, so read entries loosely.
type Entry = { id: string; data: Record<string, any> };
type References = Record<string, { entries: Entry[] } | undefined>;

/**
 * One programme by slug, or null. A draft is returned only for a valid EmDash
 * preview link. The cache hint also names every service the programme links to,
 * so editing one refreshes the programme pages that show it.
 */
export async function getProgramme(
  slug: string,
): Promise<{ programme: ProgrammeEntry | null; isPreview: boolean; cacheHint: CacheHint }> {
  const { entry, isPreview, cacheHint } = await getEmDashEntry("programmes", slug, {
    references: { services: { limit: 100 } },
  } as never);
  if (!entry) return { programme: null, isPreview, cacheHint };

  const item = entry as unknown as Entry;
  const references = (entry as unknown as { references?: References }).references ?? {};
  const services = (references.services?.entries ?? []).map((service) => toService(service.data.slug, service.data));
  const blocks = (item.data.content as PortableTextBlock[] | null) ?? [];

  return {
    programme: toProgrammeEntry(item, String(item.data.slug ?? slug).trim(), services, blocks, ""),
    isPreview,
    cacheHint,
  };
}

/** The slug of every published programme, for the sitemap. */
export async function getProgrammeSlugs(): Promise<{ slugs: string[]; cacheHints: CacheHint[] }> {
  const result = await getEmDashCollection("programmes", { status: "published", limit: 100 });
  if (result.error) throw result.error;
  const slugs = result.entries.map((entry) => String(entry.data.slug ?? "").trim()).filter(Boolean);
  return { slugs, cacheHints: [result.cacheHint] };
}
