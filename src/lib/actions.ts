// How everything that can be pressed looks, so that it is the same wherever it is: on the awards page, in the
// drawers and cards that open over it, and in the bar at the top. A box that can't be pressed has none of these,
// and is the colour of the page. The colours are in styles/theme.css.

/** Pointed at, it gets an amber outline, and goes a little darker on a light page and lighter on a dark one. */
export const PRESS =
  "outline-none transition-[background-color,border-color,box-shadow,color] hover:border-highlight hover:bg-action-hover hover:ring-1 hover:ring-highlight focus-visible:border-highlight focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

/** A card that opens something or goes somewhere. */
export const CARD_LINK = `rounded-xl border border-border bg-action ${PRESS}`;

/** Words that are a link: bold, with an amber line under them, which thickens. (A dotted line is a key term's, which only explains.) */
export const TEXT_LINK =
  "rounded-sm font-bold underline decoration-highlight decoration-2 underline-offset-4 outline-none transition-[text-decoration-thickness] hover:decoration-4 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

/**
 * A link with an icon beside its words, such as "Learn more →": the box is what is pressed, and only the words in it
 * are underlined. Pointing anywhere on it thickens the line and moves the arrow a little the way it points.
 */
export const ICON_LINK =
  "group/link inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-sm text-left text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
export const ICON_LINK_TEXT = `${TEXT_LINK} group-hover/link:decoration-4`;
export const ICON_LINK_ARROW =
  "size-3.5 shrink-0 text-highlight transition-transform group-hover/link:translate-x-1 motion-reduce:transition-none";

/** The bar along the top of every drawer and dialog: what is open on the left, and what can be done with it on the right. */
export const BAR = "flex h-15 items-center gap-2 pr-3 pl-5 sm:pl-7";

/** Its buttons, and the banner's. */
export const BAR_BUTTON = `inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-action px-3.5 text-sm font-medium text-foreground ${PRESS}`;
