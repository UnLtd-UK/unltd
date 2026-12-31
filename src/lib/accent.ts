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
export function accentVariables(accent: Accent): string {
  return [
    ...Object.entries(accent).map(([shade, color]) => `--a-${shade}: ${color}`),
    `--a-text: ${accentText(accent[800], accent[300])}`,
  ].join("; ");
}

/** The same, from the name of the colour. */
export const accentStyle = (name: unknown) => accentVariables(accentFor(name));

/** CSS variables by name: a `style` for React as they are, and for Astro through `cssText`. */
export type CssVariables = Record<`--${string}`, string>;

export const cssText = (variables: CssVariables) =>
  Object.entries(variables).map(([name, value]) => `${name}: ${value}`).join("; ");

/**
 * What goes on something with a programme's colour behind it, so that its words, icons and lines are shades of that
 * colour too. They are the site's own names for them (styles/theme.css) with the same steps of the programme's palette
 * where the site has violet or amber, so the usual classes work inside it. The element itself needs `text-foreground`,
 * as it would otherwise inherit the colour of the words round it. What can be pressed is filled with the colour as it
 * is (CARD_LINK in lib/actions.ts), and `--tint` is there to mix any other background from.
 */
export function accentTint(name: unknown): CssVariables {
  const accent = accentFor(name);
  return {
    "--tint": accent[400],
    "--foreground": accentText(accent[950], accent[50]),
    "--muted-foreground": accentText(
      `color-mix(in oklab, ${accent[950]} 75%, ${accent[200]})`,
      `color-mix(in oklab, ${accent[300]}, ${accent[200]})`,
    ),
    "--accent-text": accentText(accent[800], accent[300]),
    "--highlight": accentText(accent[700], accent[400]),
    "--border": accentText(accent[300], accent[800]),
    "--ring": accentText(accent[900], accent[400]),
    "--primary-foreground": accent[950],
    // Less of it on a dark page, where it makes the box lighter and so the quiet words on it harder to read
    "--action": accentText(`color-mix(in oklab, ${accent[500]} 18%, transparent)`, `color-mix(in oklab, ${accent[400]} 14%, transparent)`),
    "--action-hover": accentText(`color-mix(in oklab, ${accent[500]} 28%, transparent)`, `color-mix(in oklab, ${accent[400]} 26%, transparent)`),
  };
}

/** The whole of the site's theme in a programme's colour, for its drawer: the above, and what they sit on. */
export function accentTheme(name: unknown): CssVariables {
  const accent = accentFor(name);
  const tint = accentTint(name);
  const step = accentText(`color-mix(in oklab, ${accent[100]}, ${accent[200]})`, accent[950]);
  const small = accentText(accent[200], accent[900]);
  return {
    ...tint,
    "--background": accentText(accent[100], `color-mix(in oklab, ${accent[950]} 75%, black)`),
    "--card": step,
    "--popover": step,
    "--muted": small,
    "--secondary": small,
    "--body": accentText(accent[900], accent[100]),
    "--input": accentText(accent[400], accent[500]),
    "--primary": accent[400],
    "--primary-hover": accent[300],
    "--emdash-caption-color": tint["--muted-foreground"],
  };
}
