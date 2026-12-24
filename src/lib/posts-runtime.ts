import { searchCollection, type CacheHint, type EditProxy } from "emdash";
import { getDb } from "emdash/runtime";
import { getEmDashCollection, getEmDashEntry } from "./drafts.ts";
import { currentTime } from "./site-status.ts";
import { postYear } from "@utils/post-format";
import type { PostAuthor, PostEntry, PostImage } from "@data/posts";

// Reads posts straight from EmDash's database in the Worker, so the blog is
// rendered on demand and never needs a build. Do not import this from a
// prerendered page, and do not import @data/posts' values here: that module
// reads EmDash over HTTP at build time.

const PAGE_SIZE = 100;

// The generated collection types lag the real schema (no `subtitle`), so read entries loosely.
type Entry = { data: Record<string, any> };

function toImage(field: any): PostImage | null {
  if (!field) return null;
  const src =
    field.src ??
    (field.meta?.storageKey ? `/_emdash/api/media/file/${field.meta.storageKey}` : null);
  if (!src) return null;
  return {
    src,
    media: field,
    alt: String(field.alt ?? "").trim(),
    caption: String(field.caption ?? field.meta?.caption ?? "").trim(),
    width: field.width ?? undefined,
    height: field.height ?? undefined,
  };
}

const toIso = (value: unknown): string => (value instanceof Date ? value : new Date(String(value))).toISOString();

export function toPostEntry(entry: Entry): PostEntry {
  const d = entry.data;
  const term = d.terms?.tag?.[0];
  return {
    slug: String(d.slug ?? "").trim(),
    title: String(d.title ?? "").trim(),
    subtitle: String(d.subtitle ?? "").trim(),
    tag: term ? { slug: term.slug, label: term.label } : null,
    image: toImage(d.featured_image),
    authors: (d.bylines ?? [])
      .map((credit: any): PostAuthor => ({
        name: String(credit.byline?.displayName ?? ""),
        jobTitle: String(credit.byline?.customFields?.job_title ?? ""),
      }))
      .filter((author: PostAuthor) => author.name),
    date: toIso(d.publishedAt ?? d.scheduledAt ?? d.createdAt),
    status: d.status,
    content: d.content ?? [],
  };
}

/** One post by slug, or null. A draft is returned only for a valid EmDash preview link. */
export async function getPost(
  slug: string,
): Promise<{ post: PostEntry | null; edit: EditProxy | null; isPreview: boolean; cacheHint: CacheHint }> {
  const { entry, isPreview, cacheHint } = await getEmDashEntry("posts", slug);
  return {
    post: entry ? toPostEntry(entry as unknown as Entry) : null,
    // Spread onto an element to make its field editable on the page (a no-op unless an editor is in edit mode).
    edit: entry?.edit ?? null,
    isPreview,
    cacheHint,
  };
}

/** Every year that has a post, newest first. */
export function postYears(posts: PostEntry[]): number[] {
  return [...new Set(posts.map((post) => postYear(post.date)))].sort((a, b) => b - a);
}

/** Every published post, newest first. */
export async function getAllPosts(): Promise<{ posts: PostEntry[]; cacheHints: CacheHint[] }> {
  const posts: PostEntry[] = [];
  const cacheHints: CacheHint[] = [];
  let cursor: string | undefined;

  do {
    const result = await getEmDashCollection("posts", {
      status: "published",
      limit: PAGE_SIZE,
      cursor,
      orderBy: { published_at: "desc" },
    });
    if (result.error) throw result.error;
    cacheHints.push(result.cacheHint);
    for (const entry of result.entries) {
      if (entry.data.slug) posts.push(toPostEntry(entry as unknown as Entry));
    }
    cursor = result.nextCursor;
  } while (cursor);

  return { posts, cacheHints };
}

/** A post as listed under a programme: enough to find it and follow the link. */
export interface PostMention {
  slug: string;
  title: string;
  subtitle: string;
  date: string;
}

const MENTIONS_LIMIT = 100;

/**
 * The published posts that name a programme, in their title or their body, newest first. It asks EmDash's
 * search index for the exact phrase rather than reading every post, so it costs one indexed query (and one
 * to read the dates) however many posts there are. `more` says there were more than it returns.
 * The cache hint is the posts collection as a whole: publishing or editing any post refreshes the pages
 * that list posts, as a new mention may have appeared.
 */
export async function getPostsMentioning(
  title: string,
): Promise<{ posts: PostMention[]; more: boolean; cacheHint: CacheHint }> {
  const cacheHint: CacheHint = { tags: ["posts"] };
  const name = title.trim().replace(/"/g, "");
  if (name.length < 3) return { posts: [], more: false, cacheHint };

  const db = await getDb();
  const found = await searchCollection(db, "posts", `"${name}"`, { limit: MENTIONS_LIMIT });
  const hits = found.items.filter((item) => item.slug);
  if (hits.length === 0) return { posts: [], more: false, cacheHint };

  // The search result has no date, so read it from the posts' own table (the loosely typed query is EmDash's table name for the collection)
  const rows: { id: string; subtitle: string | null; published_at: string | null }[] = await (db as any)
    .selectFrom("ec_posts")
    .select(["id", "subtitle", "published_at"])
    .where("id", "in", hits.map((item) => item.id))
    .execute();
  const byId = new Map(rows.map((row) => [row.id, row]));

  const posts = hits
    .flatMap((item): PostMention[] => {
      const row = byId.get(item.id);
      // A post with no publish date, or dated in the future, is not out yet
      if (!row?.published_at || new Date(row.published_at).getTime() > currentTime().getTime()) return [];
      return [
        {
          slug: String(item.slug).trim(),
          title: (item.title ?? "").trim(),
          subtitle: (row.subtitle ?? "").trim(),
          date: toIso(row.published_at),
        },
      ];
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  return { posts, more: Boolean(found.nextCursor), cacheHint };
}
