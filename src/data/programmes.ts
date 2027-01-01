import type { PortableTextBlock } from "emdash";
import {
  EMDASH_URL,
  absoluteMediaUrls,
  addedAt,
  createEmDashClient,
  referenceChildIds,
} from "../lib/emdash.ts";
import type { Accent } from "../lib/accent.ts";
import type { Partner } from "../lib/partners.ts";
import { programmeBody, toProgrammeEntry, toService } from "../lib/programme-entry.ts";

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
  /** How long the programme gives this support for, such as "12 months", or "" when it isn't set. */
  duration: string;
}

/** One row of a programme's eligibility criteria. */
export interface ProgrammeCriterion {
  label: string;
  /** "Yes", "No", or the requirement in words. */
  requirement: string;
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
  /** The name picked in the "Colour" field (such as "Amber"), or "" when none is. */
  colour: string;
  /** The organisations behind the programme, in the order chosen in EmDash. */
  partners: Partner[];
  accent: Accent;
  /** Ticked "Show in site notice": promoted in the status bar on every page. */
  inNotice: boolean;
  /** When the programme runs. Dates are ISO (only the month and year matter), or null when not set. */
  runs: { start: string | null; end: string | null; indefinitely: boolean };
  entrepreneurCriteria: ProgrammeCriterion[];
  ventureCriteria: ProgrammeCriterion[];
  services: ProgrammeService[];
  /** Linked images in the content (thumbnail + YouTube link), shown as videos. */
  videos: ProgrammeVideo[];
  /** The rest of the content. */
  content: PortableTextBlock[];
}

/** A programme as the build reads it, with when it was added (see addedAt). */
type LoadedProgramme = ProgrammeEntry & { added: string };

const SERVICES_RELATION = "programmes_services";

async function fetchProgrammes(): Promise<LoadedProgramme[]> {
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

  const programmes: LoadedProgramme[] = [];
  for (const item of items) {
    const slug = String(item.slug).trim();
    const blocks = absoluteMediaUrls(programmeBody(item.data));
    programmes.push({
      ...toProgrammeEntry(item, slug, await fetchServices(item.id), blocks, EMDASH_URL),
      added: addedAt(item),
    });
  }

  programmes.sort((a, b) => a.title.localeCompare(b.title, "en-GB"));

  console.log(
    `Loaded ${programmes.length} programmes and ${servicesById.size} services from EmDash (${EMDASH_URL})`,
  );

  return programmes;
}

export const programmes = await fetchProgrammes();
