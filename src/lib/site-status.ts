// What the site-wide status bar shows: the application rounds taking applications or about to, and
// the programmes, grants and awards being promoted. The facts are gathered when the site is built
// (see data/siteStatus.ts) and sent with every page; the visitor's browser works out the countdowns
// with these functions, so a page built yesterday never says "closes tomorrow" a day late.

export interface StatusRound {
  id: string;
  /** Named from when it opens and its awards (see roundName), not from the round's title in EmDash. */
  title: string;
  /** ISO instants. */
  opens: string;
  closes: string;
  /** The most applications the round takes; 0 when not tracked. */
  capacity: number;
  applications: number;
  /** The awards that can be applied for in this round, in the order chosen in EmDash. */
  awards: { name: string; href: string }[];
}

export interface ShowcaseItem {
  kind: "programme" | "grant" | "award";
  /** Never changes, so it can be remembered in the visitor's browser. */
  id: string;
  name: string;
  href: string;
  summary: string;
  /** The most it gives, for example "£8,000", or "" when it has no amount. */
  amount: string;
  /** CSS colours: the colour itself, and a light and a dark shade of it. */
  accent: string;
  accentLight: string;
  accentDark: string;
  partners: { name: string; logo: { src: string } | null }[];
}

export interface SiteStatus {
  rounds: StatusRound[];
  showcase: ShowcaseItem[];
}

// How much a round needs attention. "urgent" is closing within three days or almost out of places,
// "soon" is closing within two weeks or running low, otherwise it is just open or opening.
export type Urgency = "urgent" | "soon" | "normal";

export interface RoundStatusItem {
  round: StatusRound;
  title: string;
  state: "open" | "upcoming";
  /** Whole calendar days until it closes (open) or opens (upcoming). 0 is today. */
  days: number;
  /** Places left, or null when the round does not track them. */
  left: number | null;
  urgency: Urgency;
  /** A short phrase, for example "closes tomorrow". */
  when: string;
  /** Days from today to when it opens and closes, for drawing it on the timeline. */
  startDay: number;
  endDay: number;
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

const dateTile = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short" });

/** The parts of a date for a calendar tile, on the London calendar. */
export function dateParts(value: Date | string): { weekday: string; day: string; month: string } {
  const parts = Object.fromEntries(dateTile.formatToParts(new Date(value)).map((part) => [part.type, part.value]));
  return { weekday: parts.weekday, day: parts.day, month: parts.month };
}

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

const STAGE_NAMES: Record<string, string> = { "starting-up": "Starting Up", "scaling-up": "Scaling Up" };
const SEASONS = ["Winter", "Winter", "Spring", "Spring", "Spring", "Summer", "Summer", "Summer", "Autumn", "Autumn", "Autumn", "Winter"];
const londonMonthYear = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", month: "numeric", year: "numeric" });

/**
 * A round is named from when it opens and the awards in it, for example "Starting Up | Winter 2027 round".
 * It is named for the stages its awards are at ("Starting Up & Scaling Up" when it has both), and just
 * "Winter 2027 round" when it has no awards yet.
 */
export function roundName(opens: Date | string, stages: string[]): string {
  const parts = Object.fromEntries(londonMonthYear.formatToParts(new Date(opens)).map((part) => [part.type, part.value]));
  const season = `${SEASONS[Number(parts.month) - 1]} ${parts.year} round`;
  const names = Object.keys(STAGE_NAMES)
    .filter((stage) => stages.includes(stage))
    .map((stage) => STAGE_NAMES[stage]);
  return names.length > 0 ? `${names.join(" & ")} | ${season}` : season;
}

function whenText(state: "open" | "upcoming", days: number, date: string) {
  const verb = state === "open" ? "closes" : "opens";
  if (days <= 0) return `${verb} today`;
  if (days === 1) return `${verb} tomorrow`;
  if (days <= 14) return `${verb} in ${days} days`;
  return `${verb} ${formatShortDate(date)}`;
}

/**
 * The rounds worth a mention: those taking applications, and those opening within LOOKAHEAD_DAYS.
 * A round with no places left has effectively closed, so it is left out. The most urgent comes
 * first, then those open before those opening, then the soonest.
 */
export function roundStatusItems(rounds: StatusRound[], now: Date = new Date()): RoundStatusItem[] {
  const today = londonDay(now);
  const items: RoundStatusItem[] = [];

  for (const round of rounds) {
    const opens = new Date(round.opens);
    const closes = new Date(round.closes);
    if (Number.isNaN(opens.getTime()) || Number.isNaN(closes.getTime())) continue;

    const state = now < opens ? "upcoming" : now <= closes ? "open" : null;
    if (!state) continue;

    const tracked = round.capacity > 0;
    const left = tracked ? Math.max(0, round.capacity - round.applications) : null;
    if (state === "open" && left === 0) continue;

    const startDay = londonDay(opens) - today;
    const endDay = londonDay(closes) - today;
    const days = Math.max(0, state === "open" ? endDay : startDay);
    if (state === "upcoming" && days > LOOKAHEAD_DAYS) continue;

    const share = tracked && left !== null ? left / round.capacity : 1;
    const urgency: Urgency =
      state === "open" && (days <= 3 || share <= 0.1)
        ? "urgent"
        : state === "open" && (days <= 14 || share <= 1 / 3)
          ? "soon"
          : "normal";

    items.push({
      round,
      title: round.title,
      state,
      days,
      left,
      urgency,
      when: whenText(state, days, state === "open" ? round.closes : round.opens),
      startDay,
      endDay,
    });
  }

  const rank = { urgent: 0, soon: 1, normal: 2 };
  return items.sort(
    (a, b) =>
      rank[a.urgency] - rank[b.urgency] ||
      Number(a.state === "upcoming") - Number(b.state === "upcoming") ||
      a.days - b.days,
  );
}

/** The first of each month inside the next `days` days, as days from today, for the timeline's axis. */
export function monthTicks(now: Date, days: number): { day: number; label: string }[] {
  const today = londonDay(now);
  const month = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "short" });
  const ticks: { day: number; label: string }[] = [];
  const start = new Date(today * DAY_MS);
  for (let i = 1; i <= 6; i++) {
    const first = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1);
    const day = first / DAY_MS - today;
    if (day > days) break;
    ticks.push({ day, label: month.format(first) });
  }
  return ticks;
}
