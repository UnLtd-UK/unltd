import type { CacheHint } from "emdash";
import { toGrant, type AwardGrant } from "./award-entry.ts";
import { listAll } from "./emdash-runtime.ts";

// Reads a grant straight from EmDash's database in the Worker. Do not import
// this from a prerendered page.

/** One published grant by its address (see grantSlug), or null. */
export async function getGrant(slug: string): Promise<{ grant: AwardGrant | null; cacheHints: CacheHint[] }> {
  const cacheHints: CacheHint[] = [];
  const grants = (await listAll("grants", cacheHints)).map((entry) => toGrant(entry.data));
  return { grant: grants.find((grant) => grant.slug === slug) ?? null, cacheHints };
}
