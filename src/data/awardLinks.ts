import { EMDASH_URL, createEmDashClient } from "../lib/emdash.ts";
import { accentFor } from "../lib/accent.ts";

/**
 * Just what the menus need to turn a programme reference into a link. A
 * programme with awards is rendered on demand by src/lib/programmes-runtime.ts,
 * and one without by src/lib/accelerators-runtime.ts, so an edit needs no build;
 * one added to a menu still shows after the next one.
 */
export interface AwardLink {
  id: string;
  slug: string;
  /** What the menu shows under the name when the menu item has no title attribute. */
  description: string;
  /** CSS colour from the programme's "Colour" field, or undefined when it has none. */
  accent?: string;
}

const text = (value: unknown) => String(value ?? "").trim();

async function fetchLinks(): Promise<AwardLink[]> {
  const client = createEmDashClient("programmes");
  const links: AwardLink[] = [];

  for await (const item of client.listAll("programmes", { status: "published", limit: 100 })) {
    if (!item.slug) continue;
    links.push({
      id: item.id,
      slug: item.slug,
      description: text(item.data.subtitle),
      accent: text(item.data.colour) ? accentFor(item.data.colour)[500] : undefined,
    });
  }

  console.log(`Loaded ${links.length} programmes for the menus from EmDash (${EMDASH_URL})`);
  return links;
}

export const programmes = await fetchLinks();
