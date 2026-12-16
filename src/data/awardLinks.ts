import { EMDASH_URL, createEmDashClient } from "../lib/emdash.ts";
import { accentFor } from "../lib/accent.ts";

/**
 * Just what the menus need to turn an accelerator or programme reference into
 * a link. Both are rendered on demand (src/lib/accelerators-runtime.ts,
 * src/lib/programmes-runtime.ts), so an edit needs no build; one added to a
 * menu still shows after the next one.
 */
export interface AwardLink {
  id: string;
  slug: string;
  /** What the menu shows under the name when the menu item has no title attribute. */
  description: string;
  /** CSS colour from the accelerator's "Colour" field. Programmes have none. */
  accent?: string;
}

const text = (value: unknown) => String(value ?? "").trim();

async function fetchLinks(collection: "accelerators" | "programmes"): Promise<AwardLink[]> {
  const client = createEmDashClient(collection);
  const links: AwardLink[] = [];

  for await (const item of client.listAll(collection, { status: "published", limit: 100 })) {
    if (!item.slug) continue;
    links.push({
      id: item.id,
      slug: item.slug,
      // A programme's subtitle is paragraphs of text, too long for a menu
      description: collection === "accelerators" ? text(item.data.subtitle) : "",
      accent: collection === "accelerators" ? accentFor(item.data.colour)[500] : undefined,
    });
  }

  console.log(`Loaded ${links.length} ${collection} for the menus from EmDash (${EMDASH_URL})`);
  return links;
}

export const accelerators = await fetchLinks("accelerators");
export const programmes = await fetchLinks("programmes");
