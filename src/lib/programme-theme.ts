import type { Accent } from "./accent.ts";

// The classes of a programme's page, built from its "Colour" field. They have the
// same keys as an entry of data/palette.js, but read the --a-<shade> variables that
// `style` sets, so any colour of the Tailwind palette can theme a page. The classes
// are written out in full so that Tailwind finds them.
export function programmeTheme(accent: Accent) {
  const classes = {
    font: "font-sans",
    bg: "bg-(--a-100) dark:bg-(--a-900)",
    bg1: "bg-(--a-200) dark:bg-(--a-800)",
    bg2: "bg-(--a-50) dark:bg-(--a-950)",
    bg3: "bg-(--a-300) hover:bg-(--a-400) dark:bg-(--a-700) dark:hover:bg-(--a-600)",
    text: "text-(--a-950) dark:text-(--a-50)",
    text2: "text-(--a-800) dark:text-(--a-200)",
    fill: "fill-(--a-950) dark:fill-(--a-50)",
    ring: "ring-(--a-950)/5 dark:ring-(--a-50)/10",
    ring2: "ring-(--a-900)/5 dark:ring-(--a-100)/10",
    border: "border-(--a-400) dark:border-(--a-600)",
    border2: "border-(--a-600) dark:border-(--a-400)",
    badge: "bg-(--a-400)/50 text-(--a-600) ring-(--a-500)/10 dark:bg-(--a-600)/50 dark:text-(--a-200) dark:ring-(--a-400)/20",
    divide: "divide-(--a-200) dark:divide-(--a-800)",
    gradient: "from-(--a-100) via-(--a-100)/40 dark:from-(--a-900) dark:via-(--a-900)/40",
    gradient2: "from-(--a-200) via-(--a-50) dark:from-(--a-800) dark:via-(--a-950)",
    breadcrumb: "hover:text-(--a-900) text-(--a-800) dark:hover:text-(--a-100) dark:text-(--a-200)",
    hover: "hover:bg-(--a-100) dark:hover:bg-(--a-900)",
  };
  const style = Object.entries(accent)
    .map(([shade, colour]) => `--a-${shade}: ${colour}`)
    .join("; ");
  return { classes, style };
}
