import { EMDASH_URL, createEmDashClient } from "../lib/emdash.ts";
import type { Filled } from "../lib/round-fill.ts";
import { sortRounds, toRoundEntry } from "../lib/round-entry.ts";

/**
 * A round in the shape the round components (utils/application-rounds.js) read.
 * Dates are naive Europe/London wall-clock strings, e.g. "2026-07-01T10:00:00".
 */
export interface RoundEntry {
  id: string;
  opens: string;
  closes: string;
  assessment_starts: string;
  assessment_ends: string;
  interview_starts: string | null;
  interview_ends: string | null;
  results_start: string;
  results_end: string;
  /** Maximum number of applications for the round; 0 when not tracked. */
  capacity: number;
  /** How much of that has been taken, as chosen in EmDash. */
  filled: Filled;
}

async function fetchRounds(): Promise<RoundEntry[]> {
  const client = createEmDashClient("rounds");
  const rounds: RoundEntry[] = [];

  for await (const item of client.listAll("rounds", { status: "published", limit: 100 })) {
    const round = toRoundEntry(item.id, item.data);
    if (round) rounds.push(round);
  }

  sortRounds(rounds);

  console.log(`Loaded ${rounds.length} rounds from EmDash (${EMDASH_URL})`);
  return rounds;
}

export const rounds = await fetchRounds();
