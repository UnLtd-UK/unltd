// How a round is named. A round has no name of its own: it is named from when it opens, and from what
// its awards have in common. Pure and free of imports, so it can be used wherever rounds are shown (the
// status bar, and the awards page), at build time or in the Worker.
//
//   Winter 2027 Round
//   Winter–Spring 2027 Round                                     (it opens in one season and closes in another)
//   Starting Up | Winter 2027 Round                              (the awards share a grant)
//   Community Climate Action | Winter 2027 Round                 (the awards share a programme)
//   Community Climate Action Starting Up | Winter 2027 Round    (they share both, which is one award)

/** What of an award decides a round's name. An `Award` (data/awards.ts) can be passed as it is. */
export interface RoundNameAward {
  grantTitle: string;
  programme: { name: string };
}

export type Season = "Spring" | "Summer" | "Autumn" | "Winter";

const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", month: "numeric", day: "numeric", year: "numeric" });

/**
 * The season a date falls in, on the London calendar, with the year of the date:
 *   Spring  20 March to 19 June      Summer  20 June to 21 September
 *   Autumn  22 September to 20 Dec   Winter  21 December to 19 March
 * Winter runs over the new year, and takes the year its date is in: 6 January 2027 and 22 December 2026
 * are Winter 2027 and Winter 2026.
 */
export function seasonOf(date: Date | string): { season: Season; year: number } {
  const p = Object.fromEntries(parts.formatToParts(new Date(date)).map((part) => [part.type, Number(part.value)]));
  const monthDay = p.month * 100 + p.day;
  const season: Season =
    monthDay >= 1221 || monthDay < 320 ? "Winter" : monthDay < 620 ? "Spring" : monthDay < 922 ? "Summer" : "Autumn";
  return { season, year: p.year };
}

/** The one value every item has, ignoring case and spacing, or "" when they differ or one has none. */
function shared(values: string[]): string {
  const [first] = values;
  if (!first || values.some((value) => value.trim().toLowerCase() !== first.trim().toLowerCase())) return "";
  return first.trim();
}

/**
 * The season or seasons of a round: the one it opens in, and when it closes in another, the range between
 * them ("Winter–Spring 2027"). The year is added once when both ends are in it ("Winter 2027"), and to each
 * end when they are not ("Autumn 2026–Winter 2027"). Winter runs over the new year, so a round that opens and
 * closes in it is one season.
 */
export function seasonsOf(opens: Date | string, closes?: Date | string): string {
  const start = seasonOf(opens);
  const end = closes ? seasonOf(closes) : start;
  if (start.season === end.season) return `${start.season} ${start.year}`;
  return start.year === end.year
    ? `${start.season}–${end.season} ${start.year}`
    : `${start.season} ${start.year}–${end.season} ${end.year}`;
}

/**
 * The name of a round from when it opens and closes and its awards. It is always named for its season or
 * seasons ("Winter 2027 Round"). When all of its awards have the same programme, the programme's name comes
 * first, and the same for the grant's: "Community Climate Action Starting Up | Winter 2027 Round" (in the
 * order of an award's name, see names.ts).
 */
export function roundName(opens: Date | string, awards: RoundNameAward[] = [], closes?: Date | string): string {
  const grant = shared(awards.map((award) => award.grantTitle));
  const programme = shared(awards.map((award) => award.programme.name));
  const what = [programme, grant].filter(Boolean).join(" ");
  const when = `${seasonsOf(opens, closes)} Round`;
  return what ? `${what} | ${when}` : when;
}
