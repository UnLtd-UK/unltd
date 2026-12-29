import colors from "tailwindcss/colors";
import { accentText } from "./accent-text.ts";

// Turns the "Colour" field of a programme (a Tailwind colour name) into CSS colours,
// so any colour of the palette can theme its sheet, menu entry, notice and cards. Without one it is the site's violet.

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
type Shade = (typeof SHADES)[number];

export type Accent = Record<Shade, string>;

export function accentFor(name: unknown): Accent {
  const palette = (colors as unknown as Record<string, Record<string, string> | undefined>)[
    String(name ?? "").trim().toLowerCase()
  ];
  const source = palette && typeof palette === "object" ? palette : (colors.violet as Record<string, string>);
  return Object.fromEntries(SHADES.map((shade) => [shade, source[shade]])) as Accent;
}

/** The accent as the --a-* variables that the classes in the components read, with --a-text for words and icons. */
export function accentStyle(name: unknown): string {
  const accent = accentFor(name);
  return [
    ...Object.entries(accent).map(([shade, color]) => `--a-${shade}: ${color}`),
    `--a-text: ${accentText(accent[800], accent[300])}`,
  ].join("; ");
}
