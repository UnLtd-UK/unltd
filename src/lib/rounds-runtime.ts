import type { CacheHint } from "emdash";
import { listAll, referencedIds } from "./emdash-runtime.ts";
import type { RoundEntry } from "../data/rounds.ts";
import { toRoundEntry } from "./round-entry.ts";

// Reads rounds straight from EmDash's database in the Worker. Do not import
// this from a prerendered page, and do not import @data/rounds' values here:
// that module reads EmDash over HTTP at build time.

/** Where a round is applied for, from its application route. */
export interface RoundRoute {
  name: string;
  url: string;
}

export interface PublicRound extends RoundEntry {
  productIds: string[];
  supportsDrafts: boolean;
  route?: RoundRoute;
  // The existing round table uses London wall time; the catalogue needs the exact instants too.
  applyOpen: string;
  applyClose: string;
  // The exact opening and closing instants of what happens after applications close.
  stages: {
    review: { opens: string; closes: string };
    panel: { opens: string; closes: string };
    result: { opens: string; closes: string };
  };
}

const isTicked = (value: unknown) => value === true || value === 1 || value === "1";
const isWebAddress = (value: unknown): value is string => typeof value === "string" && /^https?:\/\//i.test(value);

/** Every published round, earliest first. */
export async function getRounds(): Promise<{ rounds: PublicRound[]; cacheHints: CacheHint[] }> {
  const cacheHints: CacheHint[] = [];
  const [entries, routes] = await Promise.all([
    listAll("rounds", cacheHints),
    listAll("application_routes", cacheHints),
  ]);
  const [products, routeRounds] = await Promise.all([
    Promise.all(entries.map(({ id }) => referencedIds("rounds", id, "products", cacheHints))),
    Promise.all(routes.map(({ id }) => referencedIds("application_routes", id, "rounds", cacheHints))),
  ]);
  // A round is applied for through one route; if it is linked to several, the first one wins.
  const routeOf = new Map<string, { route?: RoundRoute; supportsDrafts: boolean }>();
  routes.forEach(({ data }, index) => {
    const route = isWebAddress(data.url) ? { name: String(data.name ?? "").trim(), url: data.url } : undefined;
    for (const roundId of routeRounds[index]) {
      if (!routeOf.has(roundId)) routeOf.set(roundId, { route, supportsDrafts: isTicked(data.supports_drafts) });
    }
  });
  const rounds = entries.flatMap(({ id, data }, index) => {
    const round = toRoundEntry(id, data);
    return round ? [{
      ...round,
      productIds: products[index],
      supportsDrafts: routeOf.get(id)?.supportsDrafts ?? false,
      route: routeOf.get(id)?.route,
      applyOpen: String(data.apply_open),
      applyClose: String(data.apply_close),
      stages: {
        review: { opens: String(data.application_review_open), closes: String(data.application_review_close) },
        panel: { opens: String(data.panel_recommendation_open), closes: String(data.panel_recommendation_close) },
        result: { opens: String(data.result_open), closes: String(data.result_close) },
      },
    }] : [];
  });
  return { rounds: rounds.sort((a, b) => a.opens.localeCompare(b.opens)), cacheHints };
}
