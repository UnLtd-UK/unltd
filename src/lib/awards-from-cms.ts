import type { Award } from "../data/awards.ts";
import type { PublicRound } from "./rounds-runtime.ts";
import type { Catalogue } from "./awards.ts";
import type { CurrentProgramme } from "./programmes-runtime.ts";
import type { TermCardData } from "./term-cards.ts";
import { accentTint } from "./accent.ts";
import { slugify } from "./award-entry.ts";
import { roundName } from "./round-name.ts";

/** What the catalogue needs of a round, whether it was read in the Worker or when the site was built. */
export type CatalogueRound = Pick<
  PublicRound,
  "id" | "productIds" | "applyOpen" | "applyClose" | "capacity" | "capacity_status" | "route" | "stages"
>;

// Use the same resolved products and public addresses as the tabbed drawers. Only
// send the fields the list needs; the drawers load their full content on demand.
export function catalogueFromCms(products: Award[], entries: CatalogueRound[]): Catalogue {
  const byId = new Map(products.map((award) => [award.id, award]));
  const rounds = entries.flatMap((entry) => {
    const all = entry.productIds.flatMap((id) => byId.get(id) ?? []);
    const awardIds = all.filter((a) => a.grantSlug && a.programme.slug).map((a) => a.slug);
    if (!awardIds.length) return [];
    return [{
      roundId: entry.id,
      slug: "",
      round: roundName(entry.applyOpen, all, entry.applyClose).replace(/ Round$/, ""),
      awardIds,
      opens: entry.applyOpen,
      closes: entry.applyClose,
      applicationLimit: entry.capacity,
      applicationsReceived: entry.capacity_status,
      route: entry.route,
      stages: entry.stages,
    }];
  });
  // Soonest first, wherever the rounds were read from
  rounds.sort((a, b) => a.opens.localeCompare(b.opens));
  // A round's address is its name, so it reads as winter-2027. Rounds with the same name take a number, soonest first.
  const taken = new Map<string, number>();
  for (const round of rounds) {
    const base = slugify(round.round);
    const count = (taken.get(base) ?? 0) + 1;
    taken.set(base, count);
    round.slug = count === 1 ? base : `${base}-${count}`;
  }
  const listed = new Set(rounds.flatMap((round) => round.awardIds));
  for (const slug of listed) {
    const runs = rounds.filter((round) => round.awardIds.includes(slug));
    runs.forEach((round, i) => {
      const previous = runs[i - 1];
      if (previous && round.opens <= previous.closes) {
        console.warn(`${slug} is in overlapping rounds ${previous.roundId} and ${round.roundId}`);
      }
    });
  }
  const awards = products.filter((a) => listed.has(a.slug)).map((a) => ({
    id: a.slug,
    name: a.name,
    grant: { id: a.grantSlug, name: a.grantTitle },
    programme: { id: a.programme.slug, name: a.programme.name, tint: accentTint(a.programme.colour) },
    minimum: a.minimum,
    maximum: a.grant,
    services: a.programmeServices.length,
  }));
  return { awards, rounds };
}

/** What the "What is a …?" cards say about the grants in the rounds, and the programmes and their services. */
export function termCardData(products: Award[], rounds: CatalogueRound[], programmes: CurrentProgramme[]): TermCardData {
  const { awards } = catalogueFromCms(products, rounds);
  const durations = new Map(products.map(({ grantSlug, grantDuration }) => [grantSlug, grantDuration]));
  const grants = new Map(
    awards.map(({ grant, minimum, maximum }) => [
      grant.id,
      { ...grant, minimum, maximum, duration: durations.get(grant.id) ?? "" },
    ]),
  );
  const current = products.filter((award) => programmes.some(({ slug }) => slug === award.programme.slug));
  return {
    grants: [...grants.values()].sort((a, b) => a.maximum - b.maximum),
    programmes,
    services: [...new Set(current.flatMap((award) => award.programmeServices.map(({ title }) => title)))],
  };
}
