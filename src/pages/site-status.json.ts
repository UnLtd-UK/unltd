import type { APIRoute } from "astro";
import { getSiteStatus } from "@lib/site-status-runtime";
import { CMS_PAGE_CACHE } from "@lib/route-cache";

// What the status bar at the top of every page shows: the application rounds, and the programmes,
// grants and awards ticked "Show in site notice". The bar loads this in the browser rather than
// having it built into each page, so a change in EmDash shows on every page straight away. EmDash
// purges this response when any of them is saved or published.
export const prerender = false;

export const GET: APIRoute = async (context) => {
  const { status, cacheHints } = await getSiteStatus();
  if (context.cache?.enabled) {
    cacheHints.forEach((hint) => context.cache.set(hint));
    context.cache.set(CMS_PAGE_CACHE);
  }

  return Response.json(status);
};
