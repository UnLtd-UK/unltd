import {
  getEmDashCollection as readCollection,
  getEmDashEntry as readEntry,
  getEmDashReferences as readReferences,
} from "emdash";
import { getRequestContext, runWithContext } from "emdash/request-context";
import { includeDrafts } from "./drafts-mode.ts";

// Drafts mode (pnpm dev:draft) for what is read on demand: see lib/drafts-mode.ts.

/**
 * getEmDashReferences, which also follows the links of a draft, and links to a draft, when drafts mode is on.
 * EmDash returns nothing for a reference field of an entry that isn't published, and leaves unpublished
 * entries out of the ones it does return, unless it is in edit mode. Without this a draft award has no
 * grant, programme or round.
 */
export const getEmDashReferences = ((type, id, field, options) => {
  const context = getRequestContext();
  if (!includeDrafts || !context) return readReferences(type, id, field, options);
  return runWithContext({ ...context, editMode: true }, () => readReferences(type, id, field, options));
}) as typeof readReferences;
/**
 * getEmDashCollection, which also returns the drafts of a collection when drafts mode is on and
 * the published entries are what is asked for. Anything else is passed through.
 */
export const getEmDashCollection = (async (collection: string, options?: Record<string, any>) => {
  const published = await readCollection(collection, options as never);
  // Only the first page of a list takes the drafts, so paging on through the published entries doesn't repeat them
  if (!includeDrafts || options?.status !== "published" || options.cursor || published.error) return published;

  const drafts = await readCollection(collection, { ...options, status: "draft" } as never);
  if (drafts.error) return published;
  return { ...published, entries: [...published.entries, ...drafts.entries] };
}) as typeof readCollection;

/**
 * getEmDashEntry, which falls back to a draft with that slug when drafts mode is on and there is no
 * published entry. The reference fields it was asked for are read for the draft too.
 */
export const getEmDashEntry = (async (collection: string, slug: string, options?: Record<string, any>) => {
  const result = await readEntry(collection, slug, options as never);
  if (!includeDrafts || result.entry || result.error) return result;

  const drafts = await readCollection(collection, { status: "draft", limit: 100 } as never);
  const found = drafts.entries.find(
    (entry) => entry.id === slug || (entry as any).slug === slug || (entry.data as Record<string, unknown>).slug === slug,
  );
  if (!found) return result;

  const wanted = Object.entries(options?.references ?? {});
  const references = Object.fromEntries(
    await Promise.all(
      wanted.map(async ([field, query]) => {
        const page = await getEmDashReferences(collection, found.id, field, query as never);
        return [field, { entries: page.entries, nextCursor: page.nextCursor }];
      }),
    ),
  );
  return {
    ...result,
    entry: wanted.length > 0 ? { ...found, references } : found,
    isPreview: true,
    cacheHint: drafts.cacheHint,
  };
}) as typeof readEntry;
