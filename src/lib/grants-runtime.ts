import type { CacheHint } from "emdash";
import { toGrant, type AwardGrant } from "./award-entry.ts";
import { listAll } from "./emdash-runtime.ts";

// Reads grants straight from EmDash's database in the Worker. Do not import
// this from a prerendered page.

/** Every published grant, in the order EmDash lists them. */
export async function getGrants(): Promise<{ grants: AwardGrant[]; cacheHints: CacheHint[] }> {
  const cacheHints: CacheHint[] = [];
  const grants = (await listAll("grants", cacheHints)).map((entry) => toGrant(entry.data));
  return { grants, cacheHints };
}
