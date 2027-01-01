import type { APIRoute } from "astro";
import { getApplication, toNextSteps } from "@lib/applications-runtime";
import { CMS_PAGE_CACHE } from "@lib/route-cache";

// What the awards page's eligibility pop-up shows someone who is eligible for one of the applications, fetched when
// Typeform says which (see components/awards/apply/apply-flow.tsx). Not for search engines.
export const prerender = false;

export const GET: APIRoute = async ({ params, cache }) => {
  const { application, isPreview, cacheHints } = await getApplication(params.slug!);
  if (!application) return new Response("Not found", { status: 404 });
  if (cache?.enabled) {
    if (isPreview) cache.set(false);
    else {
      cacheHints.forEach((hint) => cache.set(hint));
      cache.set(CMS_PAGE_CACHE);
    }
  }
  return Response.json(toNextSteps(application), { headers: { "X-Robots-Tag": "noindex" } });
};
