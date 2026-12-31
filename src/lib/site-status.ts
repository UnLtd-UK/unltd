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
