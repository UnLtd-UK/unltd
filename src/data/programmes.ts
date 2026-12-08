import type { PortableTextBlock } from "emdash";
import {
  EMDASH_URL,
  absoluteMediaUrls,
  createEmDashClient,
  referenceChildIds,
} from "../lib/emdash.ts";
import { toProgrammeEntry, toService } from "../lib/programme-entry.ts";

export interface ProgrammeImage {
  /** Absolute URL of the file on the EmDash site. */
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface ProgrammeService {
  slug: string;
  title: string;
  subtitle: string;
  /** Phosphor icon (name or class string) for PhosphorIcon, or "" when the icon is unknown. */
  icon: string;
}

export interface ProgrammeVideo {
  title: string;
  /** YouTube watch URL. */
  url: string;
  /** Absolute URL of the thumbnail uploaded in EmDash, or "" to use YouTube's own. */
  thumbnail: string;
}

export interface ProgrammeEntry {
  id: string;
  slug: string;
  title: string;
  /** Introduction as plain text, paragraphs separated by a blank line. */
  subtitle: string;
  /** The first paragraph of the introduction, for cards and meta descriptions. */
  summary: string;
  image: ProgrammeImage | null;
  /** Phosphor icon (name or class string) for PhosphorIcon, or "" when the programme has none. */
  icon: string;
  services: ProgrammeService[];
  /** Linked images in the content (thumbnail + YouTube link), shown as videos. */
  videos: ProgrammeVideo[];
  /** The rest of the content. */
  content: PortableTextBlock[];
}

const SERVICES_RELATION = "programmes_services";

async function fetchProgrammes(): Promise<ProgrammeEntry[]> {
  const client = createEmDashClient("programmes");

  const servicesById = new Map<string, ProgrammeService>();
  for await (const item of client.listAll("services", { status: "published", limit: 100 })) {
    servicesById.set(item.id, toService(item.slug, item.data));
  }

  async function fetchServices(programmeId: string): Promise<ProgrammeService[]> {
    const ids = await referenceChildIds(client, "programmes", programmeId, SERVICES_RELATION);
    return ids.flatMap((id) => servicesById.get(id) ?? []);
  }

  const items: any[] = [];
  for await (const item of client.listAll("programmes", { status: "published", limit: 100 })) {
    if (item.slug) items.push(item);
  }

  const programmes: ProgrammeEntry[] = [];
  for (const item of items) {
    const slug = String(item.slug).trim();
    const blocks = absoluteMediaUrls((item.data.content as PortableTextBlock[] | null) ?? []);
    programmes.push(toProgrammeEntry(item, slug, await fetchServices(item.id), blocks, EMDASH_URL));
  }

  programmes.sort((a, b) => a.title.localeCompare(b.title, "en-GB"));

  console.log(
    `Loaded ${programmes.length} programmes and ${servicesById.size} services from EmDash (${EMDASH_URL})`,
  );

  return programmes;
}

export const programmes = await fetchProgrammes();
