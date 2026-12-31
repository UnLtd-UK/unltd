// Phosphor icon names, shared by the server loader and the React islands, so it must not
// import anything server-only.
export const PHOSPHOR_WEIGHTS = ["regular", "bold", "fill", "light", "duotone"] as const;
export type PhosphorWeight = (typeof PHOSPHOR_WEIGHTS)[number];

// Phosphor's own CSS class for each weight, e.g. "ph-bold ph-arrow-right".
const WEIGHT_CLASSES: Record<string, PhosphorWeight> = {
  ph: "regular",
  "ph-regular": "regular",
  "ph-bold": "bold",
  "ph-fill": "fill",
  "ph-light": "light",
  "ph-duotone": "duotone",
};

/**
 * Reads a Phosphor icon reference. It is either a plain name ("file-text", or
 * "ph-file-text") or Phosphor's class form, which also picks the weight
 * ("ph-duotone ph-globe-hemisphere-east"). That class form is what the EmDash
 * menu "CSS Classes" field holds. Returns null when there is no usable name.
 */
export function parsePhosphorIcon(
  value: string | null | undefined,
  defaultWeight: PhosphorWeight = "regular",
): { name: string; weight: PhosphorWeight } | null {
  let weight = defaultWeight;
  let name = "";
  for (const token of (value ?? "").trim().toLowerCase().split(/\s+/)) {
    if (WEIGHT_CLASSES[token]) weight = WEIGHT_CLASSES[token];
    else if (token) name = token.replace(/^ph-/, "");
  }
  // Only a Phosphor-style name is looked up, so a CMS value can't point anywhere else.
  return /^[a-z0-9-]+$/.test(name) ? { name, weight } : null;
}

/** True for the classes parsePhosphorIcon reads, so a caller can split them from other classes. */
export const isPhosphorClass = (token: string) => token === "ph" || token.startsWith("ph-");
