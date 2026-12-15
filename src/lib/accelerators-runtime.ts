import { getEmDashCollection, getEmDashEntry, type CacheHint, type EditProxy, type PortableTextBlock } from "emdash";
import type { RuntimePage } from "./pages-runtime.ts";

// Reads accelerators straight from EmDash's database in the Worker. An
// accelerator is a page at /<slug> that can also be promoted in the site-wide
// notice (components/AcceleratorNotice.astro). Do not import this from a
// prerendered page, and do not import @data modules here: they read EmDash
// over HTTP at build time.

type Entry = { data: Record<string, any>; edit: EditProxy };

/**
 * Colour classes are written out in full so Tailwind can find them. The
 * "Notice: colour" field in EmDash picks one by name.
 */
const TONES = {
  emerald: { stripe: "bg-emerald-600" },
  orange: { stripe: "bg-orange-500" },
  sky: { stripe: "bg-sky-600" },
  rose: { stripe: "bg-rose-600" },
  amber: { stripe: "bg-amber-500" },
  violet: { stripe: "bg-violet-600" },
} as const;

export interface NoticeAccelerator {
  /** Remembered in the visitor's browser once they dismiss the notice, so it is the slug and never changes. */
  id: string;
  name: string;
  href: string;
  funder: string;
  summary: string;
  /** Left edge of the entry. */
  stripe: string;
}

/** One accelerator as a page, or null. A draft is returned only for a valid EmDash preview link. */
export async function getAccelerator(
  slug: string,
): Promise<{ page: RuntimePage | null; isPreview: boolean; cacheHint: CacheHint }> {
  const { entry, isPreview, cacheHint } = await getEmDashEntry("accelerators" as never, slug);
  if (!entry) return { page: null, isPreview, cacheHint };

  const { data: d, edit } = entry as unknown as Entry;
  return {
    page: {
      slug: String(d.slug ?? slug).trim(),
      title: String(d.title ?? ""),
      subtitle: String(d.subtitle ?? ""),
      content: (d.content as PortableTextBlock[] | null) ?? [],
      showUpdatedAt: false,
      updatedAt: null,
      edit,
    },
    isPreview,
    cacheHint,
  };
}

async function getPublished(): Promise<{ entries: Entry[]; cacheHint: CacheHint }> {
  const result = await getEmDashCollection("accelerators" as never, { status: "published", limit: 100 });
  if (result.error) throw result.error;
  return { entries: result.entries as unknown as Entry[], cacheHint: result.cacheHint };
}

/** The slug of every published accelerator, for the sitemap. */
export async function getAcceleratorSlugs(): Promise<{ slugs: string[]; cacheHints: CacheHint[] }> {
  const { entries, cacheHint } = await getPublished();
  return {
    slugs: entries.map((entry) => String(entry.data.slug ?? "").trim()).filter(Boolean),
    cacheHints: [cacheHint],
  };
}

/** The published accelerators ticked "Show in site notice", newest first. */
export async function getNoticeAccelerators(): Promise<{ accelerators: NoticeAccelerator[]; cacheHints: CacheHint[] }> {
  const { entries, cacheHint } = await getPublished();
  const promoted = entries
    .filter((entry) => Boolean(entry.data.show_in_notice) && entry.data.slug && entry.data.title)
    .sort((a, b) => String(b.data.publishedAt ?? "").localeCompare(String(a.data.publishedAt ?? "")));

  return {
    accelerators: promoted.map(({ data: d }) => {
      const slug = String(d.slug).trim();
      const tone = TONES[d.notice_colour as keyof typeof TONES] ?? TONES.violet;
      return {
        id: slug,
        name: String(d.title),
        href: `/${slug}`,
        funder: String(d.notice_funder ?? ""),
        summary: String(d.notice_summary ?? d.subtitle ?? ""),
        ...tone,
      };
    }),
    cacheHints: [cacheHint],
  };
}
