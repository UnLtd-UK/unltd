import type { PortableTextBlock } from "emdash";
import type {
  ProgrammeCriterion,
  ProgrammeEntry,
  ProgrammeImage,
  ProgrammeService,
  ProgrammeVideo,
} from "../data/programmes.ts";
import { accentFor } from "./accent.ts";
import type { Partner } from "./partners.ts";
import { programmeSummary, serviceIcon } from "./programme-icons.ts";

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
    duration: "",
  };
}

/** The programme's "About" text, or its older "Content" field until the About is filled in. */
export function programmeBody(data: Record<string, any>): PortableTextBlock[] {
  const filled = (value: unknown) => (Array.isArray(value) && value.length > 0 ? (value as PortableTextBlock[]) : null);
  return filled(data.about) ?? filled(data.content) ?? [];
}

function toIso(value: unknown): string | null {
  const date = value ? new Date(String(value)) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
}

const normalise = (value: unknown) => String(value ?? "").trim().toLowerCase();

// A service is shared by every programme that offers it, but how long a programme
// gives it for is that programme's own, so the durations live on the programme as
// "Service durations" rows, each naming a service by its title or slug.
export function withDurations(services: ProgrammeService[], rows: unknown): ProgrammeService[] {
  const durations = new Map<string, string>();
  for (const row of Array.isArray(rows) ? rows : []) {
    const duration = String(row?.duration ?? "").trim();
    if (duration) durations.set(normalise(row?.service), duration);
  }
  return services.map((service) => ({
    ...service,
    duration: durations.get(normalise(service.title)) ?? durations.get(normalise(service.slug)) ?? "",
  }));
}

export function toCriteria(rows: unknown): ProgrammeCriterion[] {
  return (Array.isArray(rows) ? rows : []).flatMap((row) => {
    const label = String(row?.label ?? "").trim();
    return label ? [{ label, requirement: String(row?.requirement ?? "").trim() }] : [];
  });
}

/** The criteria that say something. One with no requirement takes it from the layer under it (see mergeCriteria), so there is nothing to show for it. */
export const statedCriteria = (rows: ProgrammeCriterion[]) => rows.filter((row) => row.requirement !== "");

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
  partners: Partner[] = [],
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
    partners,
    colour: String(item.data.colour ?? "").trim(),
    accent: accentFor(item.data.colour),
    // EmDash booleans come back as 1/0 (or true/false), and null when never set
    inNotice: [true, 1, "1"].includes(item.data.show_in_notice),
    runs: {
      start: toIso(item.data.start_date),
      end: toIso(item.data.end_date),
      indefinitely: Boolean(item.data.runs_indefinitely),
    },
    entrepreneurCriteria: toCriteria(item.data.entrepreneur_criteria),
    ventureCriteria: toCriteria(item.data.venture_criteria),
    services: withDurations(services, item.data.service_durations),
    videos,
    content,
  };
}
