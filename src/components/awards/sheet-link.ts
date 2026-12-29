export const SHEET_LINK =
  "inline-flex items-center gap-1 rounded-sm text-left underline decoration-dotted underline-offset-4 outline-none hover:decoration-solid focus-visible:ring-3 focus-visible:ring-ring/50"

// Opens a round in the sheet (every page has one), by its slug (see AwardRound). The timelines draw their own rounds and have no link to press.
export function openRound(slug: string) {
  document.querySelector("site-status")?.dispatchEvent(new Event("site-status:close"))
  window.dispatchEvent(new CustomEvent("award-sheet:open", { detail: { kind: "round", slug } }))
}

// Fetches a round's sheet before it is asked for, as pointing at a link to one does
export function preloadRound(slug: string) {
  window.dispatchEvent(new CustomEvent("award-sheet:preload", { detail: { kind: "round", slug } }))
}

// A card that opens something, wherever it is: the timeline's awards and the ones in the sheet. An amber outline and a
// lighter background say that it can be pressed, so a box that can't be never has them.
export const CARD_LINK =
  "rounded-xl border border-border bg-foreground/[0.06] outline-none transition-colors hover:border-primary/60 hover:bg-foreground/10 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
