import type { Award } from "../data/awards.ts";
import type { PublicRound } from "./rounds-runtime.ts";
import type { Catalogue } from "./awards.ts";
import { roundName } from "./round-name.ts";

// Use the same resolved products and public addresses as the tabbed drawers. Only
// send the fields the list needs; the drawers load their full content on demand.
export function catalogueFromCms(products: Award[], entries: PublicRound[]): Catalogue {
  const byId = new Map(products.map((award) => [award.id, award]));
  const rounds = entries.flatMap((entry) => {
    const all = entry.productIds.flatMap((id) => byId.get(id) ?? []);
    const awardIds = all.filter((a) => a.listed && a.grantSlug && a.programme.slug).map((a) => a.slug);
    if (!awardIds.length) return [];
    return [{
      roundId: entry.id,
      round: roundName(entry.applyOpen, all, entry.applyClose).replace(/ round$/, ""),
      awardIds,
      opens: entry.applyOpen,
      closes: entry.applyClose,
      applicationLimit: entry.capacity,
      applicationsReceived: entry.capacity_status,
      supportsDrafts: entry.supportsDrafts,
      panel: entry.interview_starts?.slice(0, 10),
      results: entry.results_start.slice(0, 10),
      end: entry.results_end.slice(0, 10),
    }];
  });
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
    programme: { id: a.programme.slug, name: a.programme.name },
    minimum: a.minimum,
    maximum: a.grant,
  }));
  return { awards, rounds };
}
