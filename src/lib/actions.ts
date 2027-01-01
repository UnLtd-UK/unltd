// How everything that can be pressed looks, so that it is the same wherever it is: on the awards page, in the
// drawers and cards that open over it, and in the bar at the top. A box that can't be pressed has none of these,
// and is the colour of the page. The colours are in styles/theme.css.

/** Pointed at, it gets an amber outline, and goes a little darker on a light page and lighter on a dark one. */
export const PRESS =
  "outline-none transition-[background-color,border-color,box-shadow,color] hover:border-highlight hover:bg-action-hover hover:ring-1 hover:ring-highlight focus-visible:border-highlight focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

/** A card that opens something or goes somewhere. */
export const CARD_LINK = `rounded-xl border border-border bg-action ${PRESS}`;

/**
 * A box that folds open: a <details> with FOLD, whose <summary> has FOLD_SUMMARY and ends with a caret with FOLD_CARET.
 * Open, a line goes round it and what was in it, so that it is clear that the one belongs to the other.
 */
export const FOLD = "group/fold rounded-xl open:border open:border-border";
export const FOLD_SUMMARY = `${CARD_LINK} flex cursor-pointer list-none items-center gap-2.5 px-4 py-3 text-sm/snug font-semibold group-open/fold:-m-px [&::-webkit-details-marker]:hidden`;
export const FOLD_CARET =
  "ml-auto size-4 shrink-0 text-highlight transition-transform duration-200 group-open/fold:rotate-180 motion-reduce:transition-none";

/**
 * Boxes that go together are one box, with a line between them. The one that is pointed at comes forward, so that its
 * outline is whole.
 */
export const JOINED_FIRST = "relative rounded-b-none hover:z-10 focus-visible:z-10";
export const JOINED_BETWEEN = "relative -mt-px rounded-none hover:z-10 focus-visible:z-10";
export const JOINED_LAST = "relative -mt-px rounded-t-none hover:z-10 focus-visible:z-10";

/**
 * The main boxes of a page stand a little off it, and all answer the pointer in the same way: the box comes up a touch more,
 * growing by about 4px across without moving anything round it, and its shadow spreads. This goes round what can be
 * pressed, and is slower than the outline of that (PRESS), so that the shadow swells rather than switches on. For someone
 * who has asked for less motion nothing grows, and only the shadow fades. Scaling is by a share of the width, so a box
 * wider than the column beside the timeline sets a smaller `--lift`, to grow by as much as the others. The banner has this too, while it is closed
 * (SiteStatus.astro).
 */
export const LIFT =
  "rounded-xl shadow-raised transition-[scale,box-shadow] duration-500 ease-lift [--lift:1.012] hover:shadow-lifted motion-safe:hover:scale-(--lift)";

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
