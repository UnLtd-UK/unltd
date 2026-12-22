import type { CacheHint } from "emdash";
import { getEmDashCollection } from "./drafts.ts";
import type { RoundEntry } from "../data/rounds.ts";
import { sortRounds, toRoundEntry } from "./round-entry.ts";

// Reads rounds straight from EmDash's database in the Worker. Do not import
// this from a prerendered page, and do not import @data/rounds' values here:
// that module reads EmDash over HTTP at build time.

/** Every published round, earliest first. */
export async function getRounds(): Promise<{ rounds: RoundEntry[]; cacheHints: CacheHint[] }> {
  const result = await getEmDashCollection("rounds", { status: "published", limit: 100 });
  if (result.error) throw result.error;

  const rounds = result.entries.flatMap((entry) => toRoundEntry(entry.id, entry.data as Record<string, any>) ?? []);
  return { rounds: sortRounds(rounds), cacheHints: [result.cacheHint] };
}
