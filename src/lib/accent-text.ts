// On its own, so that a script in the browser can use it without the whole of Tailwind's palette (see accent.ts).

/** An accent as text: a deep shade on a light page and a pale one on a dark page, so it can be read on both. */
export const accentText = (dark: string, light: string) => `light-dark(${dark}, ${light})`;
