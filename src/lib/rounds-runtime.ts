import type { CacheHint } from "emdash";
import { listAll, referencedIds } from "./emdash-runtime.ts";
import type { RoundEntry } from "../data/rounds.ts";
import { toRoundEntry } from "./round-entry.ts";

// Reads rounds straight from EmDash's database in the Worker. Do not import
// this from a prerendered page, and do not import @data/rounds' values here:
// that module reads EmDash over HTTP at build time.

export interface PublicRound extends RoundEntry {
  productIds: string[];
  supportsDrafts: boolean;
  // The existing round table uses London wall time; the catalogue needs the exact instants too.
  applyOpen: string;
  applyClose: string;
}

/** Every published round, earliest first. */
export async function getRounds(): Promise<{ rounds: PublicRound[]; cacheHints: CacheHint[] }> {
  const cacheHints: CacheHint[] = [];
  const [entries, routes] = await Promise.all([
    listAll("rounds", cacheHints),
    listAll("application_routes", cacheHints),
  ]);
  const [products, draftRounds] = await Promise.all([
    Promise.all(entries.map(({ id }) => referencedIds("rounds", id, "products", cacheHints))),
    Promise.all(routes.filter(({ data }) => data.supports_drafts === 1 || data.supports_drafts === true)
      .map(({ id }) => referencedIds("application_routes", id, "rounds", cacheHints))),
  ]);
  const drafts = new Set(draftRounds.flat());
  const rounds = entries.flatMap(({ id, data }, index) => {
    const round = toRoundEntry(id, data);
    return round ? [{
      ...round,
      productIds: products[index],
      supportsDrafts: drafts.has(id),
      applyOpen: String(data.apply_open),
      applyClose: String(data.apply_close),
    }] : [];
  });
  return { rounds: rounds.sort((a, b) => a.opens.localeCompare(b.opens)), cacheHints };
}
