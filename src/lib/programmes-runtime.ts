import { getEmDashCollection, getEmDashEntry, type CacheHint } from "emdash";
import type { ProgrammeEntry } from "../data/programmes.ts";
import { toPartner, type Partner } from "./partners.ts";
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

/** The slug of every published programme, for the sitemap. */
export async function getProgrammeSlugs(): Promise<{ slugs: string[]; cacheHints: CacheHint[] }> {
  const result = await getEmDashCollection("programmes", { status: "published", limit: 100 });
  if (result.error) throw result.error;
  const slugs = result.entries.map((entry) => String(entry.data.slug ?? "").trim()).filter(Boolean);
  return { slugs, cacheHints: [result.cacheHint] };
}

export interface NoticeProgramme {
  /** Remembered in the visitor's browser once they dismiss the notice, so it is the slug and never changes. */
  id: string;
  name: string;
  href: string;
  summary: string;
  /** CSS colours of the programme: the colour itself, and a light and a dark shade of it. */
  accent: string;
  accentLight: string;
  accentDark: string;
  partners: Partner[];
}

/** The published programmes ticked "Show in site notice", newest first. */
export async function getNoticeProgrammes(): Promise<{ items: NoticeProgramme[]; cacheHints: CacheHint[] }> {
  const result = await getEmDashCollection("programmes", { status: "published", limit: 100 });
  if (result.error) throw result.error;
  const cacheHints = [result.cacheHint];

  const promoted = (result.entries as unknown as Entry[])
    .filter((entry) => Boolean(entry.data.show_in_notice) && entry.data.slug && entry.data.title)
    .sort((a, b) => String(b.data.publishedAt ?? "").localeCompare(String(a.data.publishedAt ?? "")));

  const items = await Promise.all(
    promoted.map(async (entry) => {
      const { programme, cacheHint } = await getProgramme(String(entry.data.slug));
      cacheHints.push(cacheHint);
      if (!programme) return [];
      return [
        {
          id: programme.slug,
          name: programme.title,
          href: `/awards/programmes/${programme.slug}`,
          summary: programme.summary,
          accent: programme.accent[500],
          accentLight: programme.accent[300],
          accentDark: programme.accent[800],
          partners: programme.partners,
        },
      ];
    }),
  );
  return { items: items.flat(), cacheHints };
}
