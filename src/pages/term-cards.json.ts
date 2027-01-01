import type { APIRoute } from "astro";
import { termCardData } from "@lib/awards-from-cms";
import { getAwards } from "@lib/awards-runtime";
import { getProgrammeList } from "@lib/programmes-runtime";
import { getRounds } from "@lib/rounds-runtime";
import { CMS_PAGE_CACHE } from "@lib/route-cache";

// The grants, programmes and services in the "What is a …?" cards, fetched when one is opened on a page that
// doesn't have them already (see components/awards/term-card.tsx). Not for search engines.
export const prerender = false;

export const GET: APIRoute = async ({ cache }) => {
  const [{ awards, cacheHints: awardHints }, { rounds, cacheHints: roundHints }, { current, cacheHints: programmeHints }] =
    await Promise.all([getAwards(), getRounds(), getProgrammeList()]);
  if (cache?.enabled) {
    [...awardHints, ...roundHints, ...programmeHints].forEach((hint) => cache.set(hint));
    cache.set(CMS_PAGE_CACHE);
  }
  return Response.json(termCardData(awards, rounds, current), { headers: { "X-Robots-Tag": "noindex" } });
};
