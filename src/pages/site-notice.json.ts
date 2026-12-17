import type { APIRoute } from "astro";
import { getNoticeProgrammes } from "@lib/programmes-runtime";
import { CMS_PAGE_CACHE } from "@lib/route-cache";

// What the notice at the bottom of every page shows: the programmes ticked
// "Show in site notice". The notice loads this in the browser rather than
// having it built into each page, so ticking (or unticking) it in EmDash shows
// on every page straight away. EmDash purges this response when a programme,
// or one of its organisations, is saved or published.
export const prerender = false;

export const GET: APIRoute = async (context) => {
  const { items, cacheHints } = await getNoticeProgrammes();
  if (context.cache?.enabled) {
    cacheHints.forEach((hint) => context.cache.set(hint));
    context.cache.set(CMS_PAGE_CACHE);
  }

  return Response.json(items);
};
