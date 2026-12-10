import { MediaRepository } from "emdash";
import { getDb } from "emdash/runtime";
import type { MediaItem } from "./emdash.ts";

// Reads a media library item straight from EmDash's database in the Worker.
// Do not import this from a prerendered page, and do not import the values of
// @lib/emdash here: it reads EmDash over HTTP at build time.

/** A media library item by ID, so a page can use its alt text and size from EmDash. */
export async function getMediaItem(id: string): Promise<MediaItem> {
  const item = await new MediaRepository(await getDb()).findById(id);
  if (!item) throw new Error(`Media item ${id} not found in EmDash`);
  return {
    url: `/_emdash/api/media/file/${item.storageKey}`,
    alt: item.alt?.trim() ?? "",
    width: item.width ?? undefined,
    height: item.height ?? undefined,
  };
}
