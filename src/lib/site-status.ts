// What the site-wide status bar shows: the application rounds taking applications or about to, and
// the programmes, grants and awards being promoted. The facts are gathered when the site is built
// (see data/siteStatus.ts) and sent with every page; the visitor's browser works out the countdowns
// with these functions, so a page built yesterday never says "closes tomorrow" a day late.

import type { Catalogue } from "./awards.ts";
import { isFull, type Filled } from "./round-fill.ts";

export interface StatusRound {
  id: string;
  /** Named from when it opens and its awards (see roundName), not from the round's title in EmDash. */
  title: string;
  /** ISO instants. */
  opens: string;
  closes: string;
  /** The most applications the round takes; 0 when not tracked. */
  capacity: number;
  /** How much of that has been taken. */
  filled: Filled;
  /** The awards that can be applied for in this round, in the order chosen in EmDash. */
  awards: { name: string; href: string }[];
}

/** A round an item can be applied for in. */
export interface ApplyWindow {
  opens: string;
  closes: string;
  /** Whether the round has taken all the applications it can. */
  full: boolean;
}

export interface ShowcaseItem {
  kind: "programme" | "grant" | "award";
  /** Never changes, so it can be remembered in the visitor's browser. */
  id: string;
  name: string;
  /** The name in the two lines its card has it on, for an award. */
  nameLines?: [string, string];
  href: string;
  summary: string;
  /** What it gives, for example "£500 to £8,000", or "" when it has no amount. */
  amount: string;
  /** The support services that come with it, for example "6 support services", or "" when it has none to mention. */
  support: string;
  /** CSS colours: the colour itself, and a light and a dark shade of it. */
  accent: string;
  accentLight: string;
  accentDark: string;
  /** The shade of it that the icons and marks on its card have, for a light and a dark page. */
  accentHighlight: string;
  partners: { name: string; logo: { src: string } | null }[];
  /**
   * The rounds its awards can be applied for in: an award's own, a grant's or a programme's awards' together.
   * An empty list means none is planned.
   */
  windows: ApplyWindow[];
  /** When it was first published (or made, for a draft), as an ISO date and time: the newest are shown. */
  added: string;
}

export interface SiteStatus {
  rounds: StatusRound[];
  /** Every round with its stages, awards and application route: what the timeline in the panel draws. */
  timeline: Catalogue;
  showcase: ShowcaseItem[];
}

// How much a round needs attention. "urgent" is closing within three days, "soon" is
// closing within two weeks or in the last quarter of its places, otherwise it is just open or opening.
export type Urgency = "urgent" | "soon" | "normal";

export interface RoundStatusItem {
  round: StatusRound;
  title: string;
  state: "open" | "upcoming";
  /** Whole calendar days until it closes (open) or opens (upcoming). 0 is today. */
  days: number;
  /** How much of its places have been taken, or null when the round does not track them. */
  filled: Filled | null;
  urgency: Urgency;
  /** The same as the timelines say it, for example "Open, 3 days left". */
  status: string;
}

/** How far ahead, in days, the status bar looks for rounds that have not opened. */
export const LOOKAHEAD_DAYS = 90;

const London = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" });
const DAY_MS = 86_400_000;

/** The number of days since 1970 on the London calendar, so the same date is the same number all year. */
export function londonDay(value: Date | string): number {
  const [year, month, day] = London.format(new Date(value)).split("-").map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

const shortDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short" });
export const formatShortDate = (value: Date | string) => shortDate.format(new Date(value));

const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short" });
/** "Wed 6 Jan" */
export function weekdayDate(value: Date | string) {
  const part = Object.fromEntries(weekday.formatToParts(new Date(value)).map((p) => [p.type, p.value]));
  return `${part.weekday} ${part.day} ${part.month}`;
}

const dayTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
/** "6 Jan, 09:00", on London's clock. */
export const dayAndTime = (value: Date | string) => dayTime.format(new Date(value));

const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });
/** "09:00", on London's clock. */
export const clockTime = (value: Date | string) => time.format(new Date(value));

/** Which of its two times London's clock is on: summer time is an hour ahead of UTC. Worked out here, as some browsers write GMT as "GMT+0". */
export const ukTimeZone = (value: Date | string) =>
  Number(clockTime(value).slice(0, 2)) === new Date(value).getUTCHours() ? "GMT" : "BST";

const dateTile = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short" });

/** The parts of a date for a calendar tile, on the London calendar. */
export function dateParts(value: Date | string): { weekday: string; day: string; month: string } {
  const parts = Object.fromEntries(dateTile.formatToParts(new Date(value)).map((part) => [part.type, part.value]));
  return { weekday: parts.weekday, day: parts.day, month: parts.month };
}

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Where a round that isn't over has got to: "Open, 21 days left". The timelines and the bar all say it this way. */
export function statusWords(state: "open" | "upcoming", days: number) {
  if (days <= 0) return state === "open" ? "Closes today" : "Opens today";
  return state === "open" ? `Open, ${plural(days, "day")} left` : `Opens in ${plural(days, "day")}`;
}

/**
 * The most promoted things the panel shows, and the most rounds. Two cards are about as tall as two rounds, so the
 * panel stays small and its two sides end together.
 */
export const MAX_SHOWCASE = 2;
export const MAX_ROUNDS = 2;

/** The round with places that is open now, or the soonest one yet to open, or undefined when there is neither. */
function nextWindow(windows: ApplyWindow[], now: Date): { window: ApplyWindow; open: boolean } | undefined {
  const open = windows.find((w) => !w.full && now >= new Date(w.opens) && now <= new Date(w.closes));
  if (open) return { window: open, open: true };
  const next = windows.filter((w) => now < new Date(w.opens)).sort((a, b) => a.opens.localeCompare(b.opens))[0];
  return next ? { window: next, open: false } : undefined;
}

export interface ApplyStatus {
  kind: "open" | "upcoming" | "none";
  text: string;
  /** The same in a few words, for a small space, or "" when it is not planned. */
  short: string;
}

/**
 * Whether something can be applied for: open now (until when), opening (on which day, in the soonest round),
 * or not planned.
 */
export function applyStatus(windows: ApplyWindow[], now: Date = currentTime()): ApplyStatus {
  const next = nextWindow(windows, now);
  if (!next) {
    const full = windows.some((w) => w.full && now >= new Date(w.opens) && now <= new Date(w.closes));
    return { kind: "none", text: full ? "Not taking applications, as the Round is full" : "Not open for applications yet", short: "" };
  }
  const closes = formatShortDate(next.window.closes);
  const opens = formatShortDate(next.window.opens);
  return next.open
    ? { kind: "open", text: `Applications are open until ${dayAndTime(next.window.closes)}`, short: `Open until ${closes}` }
    : { kind: "upcoming", text: `Applications open ${dayAndTime(next.window.opens)}`, short: `Opens ${opens}` };
}

/**
 * What to say about when a promoted item can be applied for, or null when it can be now (so that "new"
 * is not mistaken for "open").
 */
export function availability(windows: ApplyWindow[], now: Date = currentTime()): string | null {
  const status = applyStatus(windows, now);
  return status.kind === "open" ? null : status.text;
}

/** The rounds that take any of these awards (by their address slug), as when each can be applied for. */
export function windowsForAwards(rounds: StatusRound[], awardSlugs: string[]): ApplyWindow[] {
  const wanted = new Set(awardSlugs);
  return rounds
    .filter((round) => round.awards.some((award) => wanted.has(award.href.split("/").pop() ?? "")))
    .map((round) => ({
      opens: round.opens,
      closes: round.closes,
      full: isFull(round.capacity, round.filled),
    }));
}

/**
 * The date the site is pretending it is, as an ISO date and time, or "" for the real one. Only `astro dev` and a
 * branch preview can have one (see readSiteDate in astro.config.mjs). The clock stands still at it.
 */
export const pretendDate: string = typeof __SITE_DATE__ !== "undefined" ? __SITE_DATE__ : "";

/**
 * The time to work things out from: use this, not `new Date()`, for anything that depends on the date. In
 * development, ?status-now=2027-01-27 also shows what the browser works out as it would be on that day.
 */
export function currentTime(): Date {
  if (import.meta.env?.DEV && typeof location !== "undefined") {
    const override = new URLSearchParams(location.search).get("status-now");
    const date = override ? new Date(override) : null;
    if (date && !Number.isNaN(date.getTime())) return date;
  }
  return pretendDate ? new Date(pretendDate) : new Date();
}

/** The promoted items, the newest first. Items that tie keep their order. */
export function sortShowcase(items: ShowcaseItem[]): ShowcaseItem[] {
  return [...items].sort((a, b) => Date.parse(b.added) - Date.parse(a.added));
}

/**
 * How much a round needs attention, from the days until it closes and how much of its places have been taken (null when
 * it doesn't track them). The last quarter could be nearly full or not, so it is never more than "soon".
 */
export function urgencyOf(state: "open" | "upcoming" | "closed", days: number, filled: Filled | null): Urgency {
  if (state !== "open") return "normal";
  if (days <= 3) return "urgent";
  return days <= 14 || (filled ?? 1) >= 4 ? "soon" : "normal";
}

interface Relevance {
  state: "open" | "upcoming" | "closed";
  days: number;
  urgency: Urgency;
}

/**
 * Sorts rounds by how much they matter right now: the most urgent first, then those open, then those opening, the
 * soonest first, and last those that have closed. The bar and the panel's timeline both go by it, so they show the same ones.
 */
export function byRelevance(a: Relevance, b: Relevance): number {
  const urgency = { urgent: 0, soon: 1, normal: 2 };
  const state = { open: 0, upcoming: 1, closed: 2 };
  return urgency[a.urgency] - urgency[b.urgency] || state[a.state] - state[b.state] || a.days - b.days;
}

/**
 * The rounds worth a mention: those taking applications, and those opening within LOOKAHEAD_DAYS.
 * A round with no places left has effectively closed, so it is left out. The most relevant comes first.
 */
export function roundStatusItems(rounds: StatusRound[], now: Date = currentTime()): RoundStatusItem[] {
  const today = londonDay(now);
  const items: RoundStatusItem[] = [];

  for (const round of rounds) {
    const opens = new Date(round.opens);
    const closes = new Date(round.closes);
    if (Number.isNaN(opens.getTime()) || Number.isNaN(closes.getTime())) continue;

    const state = now < opens ? "upcoming" : now <= closes ? "open" : null;
    if (!state) continue;

    if (state === "open" && isFull(round.capacity, round.filled)) continue;

    const days = Math.max(0, londonDay(state === "open" ? closes : opens) - today);
    if (state === "upcoming" && days > LOOKAHEAD_DAYS) continue;

    const filled = round.capacity > 0 ? round.filled : null;
    const urgency = urgencyOf(state, days, filled);

    items.push({
      round,
      title: round.title,
      state,
      days,
      filled,
      urgency,
      status: statusWords(state, days),
    });
  }

  return items.sort(byRelevance);
}
