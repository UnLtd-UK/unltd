import type { RoundEntry } from "../data/rounds.ts";
import { toFilled } from "./round-fill.ts";

const londonParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

// EmDash stores each datetime as a UTC instant. Round times are entered, and
// compared, as UK local time, so express the instant as London wall-clock time.
function toLondonWallClock(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const p: Record<string, string> = {};
  for (const part of londonParts.formatToParts(date)) p[part.type] = part.value;
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}

/** A round from an EmDash `rounds` entry, or null (with a warning) when it is missing a date. */
export function toRoundEntry(id: string, d: Record<string, any>): RoundEntry | null {
  const opens = toLondonWallClock(d.apply_open);
  const closes = toLondonWallClock(d.apply_close);
  const assessmentStarts = toLondonWallClock(d.application_review_open);
  const assessmentEnds = toLondonWallClock(d.application_review_close);
  const resultsStart = toLondonWallClock(d.result_open);
  const resultsEnd = toLondonWallClock(d.result_close);

  if (!opens || !closes || !assessmentStarts || !assessmentEnds || !resultsStart || !resultsEnd) {
    console.warn(`Round "${d.title}" is missing a date, skipping it`);
    return null;
  }

  return {
    id,
    opens,
    closes,
    assessment_starts: assessmentStarts,
    assessment_ends: assessmentEnds,
    // Panel & recommendation is the stage that sits between assessment and results
    interview_starts: toLondonWallClock(d.panel_recommendation_open),
    interview_ends: toLondonWallClock(d.panel_recommendation_close),
    results_start: resultsStart,
    results_end: resultsEnd,
    capacity: Number(d.capacity ?? 0),
    filled: toFilled(d.capacity_filled),
  };
}

export const sortRounds = (rounds: RoundEntry[]): RoundEntry[] =>
  rounds.sort((a, b) => a.opens.localeCompare(b.opens));
