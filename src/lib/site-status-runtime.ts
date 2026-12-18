import type { CacheHint } from "emdash";
import { accentFor } from "./accent.ts";
import { listAll, referencedIds } from "./emdash-runtime.ts";
import { getAwards } from "./awards-runtime.ts";
import { getGrants } from "./grants-runtime.ts";
import { getNoticeProgrammes } from "./programmes-runtime.ts";
import type { ShowcaseItem, SiteStatus, StatusRound } from "./site-status.ts";

// What the status bar on every page shows, read straight from EmDash's database in the Worker. Do
// not import this from a prerendered page, and do not import @data values here: those read EmDash
// over HTTP at build time.

/** The most things the bar promotes at once. */
const MAX_SHOWCASE = 4;

const money = (amount: number) => `£${amount.toLocaleString("en-GB")}`;

async function getRounds(awardsById: Map<string, { name: string; href: string }>, cacheHints: CacheHint[]) {
  const entries = await listAll("rounds", cacheHints);
  const now = Date.now();

  const rounds = await Promise.all(
    entries
      // A round that has closed has nothing left to say
      .filter((entry) => Date.parse(String(entry.data.apply_close)) >= now)
      .map(async (entry): Promise<StatusRound> => {
        const productIds = await referencedIds("rounds", entry.id, "products", cacheHints).catch(() => []);
        return {
          id: entry.id,
          title: String(entry.data.title ?? "").trim(),
          opens: String(entry.data.apply_open),
          closes: String(entry.data.apply_close),
          capacity: Number(entry.data.capacity ?? 0),
          applications: Number(entry.data.applications ?? 0),
          awards: productIds.flatMap((id) => awardsById.get(id) ?? []),
        };
      }),
  );
  return rounds.sort((a, b) => a.opens.localeCompare(b.opens));
}

export async function getSiteStatus(): Promise<{ status: SiteStatus; cacheHints: CacheHint[] }> {
  const [{ awards, cacheHints: awardHints }, { grants, cacheHints: grantHints }, notice] = await Promise.all([
    getAwards(),
    getGrants(),
    getNoticeProgrammes(),
  ]);
  const cacheHints = [...awardHints, ...grantHints, ...notice.cacheHints];

  const awardsById = new Map(awards.map((award) => [award.id, { name: award.name, href: `/awards/${award.slug}` }]));
  const rounds = await getRounds(awardsById, cacheHints);

  const programmes: ShowcaseItem[] = notice.items.map((programme) => ({
    kind: "programme",
    id: programme.id,
    name: programme.name,
    href: programme.href,
    summary: programme.summary,
    amount: "",
    accent: programme.accent,
    accentLight: programme.accentLight,
    accentDark: programme.accentDark,
    partners: programme.partners,
  }));

  const promotedAwards: ShowcaseItem[] = awards
    .filter((award) => award.inNotice)
    .map((award) => {
      const accent = accentFor(award.programme.colour);
      return {
        kind: "award",
        id: award.slug,
        name: award.name,
        href: `/awards/${award.slug}`,
        summary: award.programme.description,
        amount: award.grant ? money(award.grant) : "",
        accent: accent[500],
        accentLight: accent[300],
        accentDark: accent[800],
        partners: [],
      };
    });

  const promotedGrants: ShowcaseItem[] = grants
    .filter((grant) => grant.inNotice)
    .map((grant) => {
      const accent = accentFor("");
      return {
        kind: "grant",
        id: grant.slug,
        name: grant.title,
        href: `/awards/grants/${grant.slug}`,
        summary: grant.subtitle,
        amount: grant.maximum ? money(grant.maximum) : "",
        accent: accent[500],
        accentLight: accent[300],
        accentDark: accent[800],
        partners: [],
      };
    });

  return {
    status: { rounds, showcase: [...programmes, ...promotedAwards, ...promotedGrants].slice(0, MAX_SHOWCASE) },
    cacheHints,
  };
}
