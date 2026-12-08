import type { PortableTextBlock } from "emdash";
import type { ProgrammeEntry, ProgrammeImage, ProgrammeService, ProgrammeVideo } from "../data/programmes.ts";
import { PROGRAMME_ICONS, programmeSummary, serviceIcon } from "./programme-icons.ts";

const YOUTUBE_URL = /^https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com)\//;

/**
 * `origin` is put in front of media paths: the EmDash site's address at build
 * time, or "" in the Worker, where root-relative paths are served by the site itself.
 */

/** A service from an EmDash `services` entry. */
export function toService(slug: unknown, data: Record<string, any>): ProgrammeService {
  return {
    slug: String(slug ?? ""),
    title: String(data.title ?? "").trim(),
    subtitle: String(data.subtitle ?? "").trim(),
    icon: serviceIcon(String(data.icon ?? "").trim()),
  };
}

// EmDash stores a media field as { id, filename, width, height, alt, meta: { storageKey } }
// and serves the file from /_emdash/api/media/file/<storageKey>.
function toImage(field: any, origin: string): ProgrammeImage | null {
  const storageKey = field?.meta?.storageKey;
  if (!storageKey) return null;
  return {
    src: `${origin}/_emdash/api/media/file/${storageKey}`,
    alt: String(field.alt ?? "").trim(),
    width: field.width ?? undefined,
    height: field.height ?? undefined,
  };
}

/** An image block that links to YouTube is a video: the image is its thumbnail. */
function toVideo(block: PortableTextBlock, origin: string): ProgrammeVideo | null {
  if (block._type !== "image") return null;
  const url = (block.link as { href?: unknown } | undefined)?.href;
  if (typeof url !== "string" || !YOUTUBE_URL.test(url)) return null;
  const asset = block.asset as { url?: unknown; _ref?: unknown } | undefined;
  const thumbnail =
    typeof asset?.url === "string"
      ? asset.url
      : typeof asset?._ref === "string"
        ? `${origin}/_emdash/api/media/file/${asset._ref}`
        : "";
  return { title: String(block.caption ?? "").trim(), url, thumbnail };
}

/** A programme from an EmDash `programmes` entry, its services and its (already media-resolved) content. */
export function toProgrammeEntry(
  item: { id: string; data: Record<string, any> },
  slug: string,
  services: ProgrammeService[],
  blocks: PortableTextBlock[],
  origin: string,
): ProgrammeEntry {
  const subtitle = String(item.data.subtitle ?? "").trim();

  const videos: ProgrammeVideo[] = [];
  const content: PortableTextBlock[] = [];
  for (const block of blocks) {
    const video = toVideo(block, origin);
    if (video) videos.push(video);
    else content.push(block);
  }

  return {
    id: item.id,
    slug,
    title: String(item.data.title ?? "").trim(),
    subtitle,
    summary: programmeSummary(subtitle),
    image: toImage(item.data.featured_image, origin),
    icon: PROGRAMME_ICONS[slug] ?? "",
    services,
    videos,
    content,
  };
}
