import colors from "tailwindcss/colors";

// Turns the "Colour" field of a programme (a Tailwind colour name) into CSS colours,
// so any colour of the palette can theme its sheet, menu entry, notice and cards.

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
