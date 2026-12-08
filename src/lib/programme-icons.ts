import { parsePhosphorIcon } from "./phosphor-name.ts";

// The programmes collection has no icon field, so the icon shown next to a
// programme comes from here, keyed by EmDash slug.
export const PROGRAMME_ICONS: Record<string, string> = {
  "funding-futures": "ph-fill ph-rocket-launch",
  "millennium-awards-trust": "ph-fill ph-wheelchair",
};

// Service icons are chosen in the EmDash admin using Phosphor icon names, and
// drawn in Phosphor's light weight.
export function serviceIcon(name: string): string {
  if (!name) return "";
  const icon = parsePhosphorIcon(name, "light");
  if (!icon) console.warn(`"${name}" is not a Phosphor icon name (service icon in src/data/programmes.ts)`);
  return icon ? `ph-${icon.weight} ph-${icon.name}` : "";
}

/** The first paragraph of a programme's introduction, for cards and meta descriptions. */
export const programmeSummary = (subtitle: string): string => subtitle.split(/\n\s*\n/)[0]?.trim() ?? "";
