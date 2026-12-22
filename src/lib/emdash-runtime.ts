import type { CacheHint } from "emdash";
import { getEmDashCollection, getEmDashReferences } from "./drafts.ts";

// Helpers for reading collections straight from EmDash's database in the
// Worker. Do not import this from a prerendered page.

// The generated collection types can lag the real schema, so read entries loosely.
export type Entry = { id: string; data: Record<string, any> };

/** Every published entry of a collection. Each page's cache hint is added to `hints`. */
export async function listAll(collection: string, hints: CacheHint[]): Promise<Entry[]> {
  const entries: Entry[] = [];
  let cursor: string | undefined;
  do {
    const result = await getEmDashCollection(collection, { status: "published", limit: 100, cursor });
    if (result.error) throw result.error;
    hints.push(result.cacheHint);
    entries.push(...(result.entries as unknown as Entry[]));
    cursor = result.nextCursor;
  } while (cursor);
  return entries;
}

/** The ids a reference field points to, in the order chosen in EmDash. */
export async function referencedIds(
  collection: string,
  id: string,
  field: string,
  hints: CacheHint[],
): Promise<string[]> {
  const ids: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await getEmDashReferences(collection, id, field, { limit: 100, cursor });
    if (page.error) throw page.error;
    if (page.cacheHint) hints.push(page.cacheHint);
    ids.push(...page.entries.map((entry) => entry.id));
    cursor = page.nextCursor;
  } while (cursor);
  return ids;
}
