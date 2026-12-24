export const SHEET_LINK =
  "inline-flex items-center gap-1 rounded-sm text-left underline decoration-dotted underline-offset-4 outline-none hover:decoration-solid focus-visible:ring-3 focus-visible:ring-ring/50"

// Opens a round in the sheet (every page has one), by its slug (see AwardRound). The timelines draw their own rounds and have no link to press.
export function openRound(slug: string) {
  document.querySelector("site-status")?.dispatchEvent(new Event("site-status:close"))
  window.dispatchEvent(new CustomEvent("award-sheet:open", { detail: { kind: "round", slug } }))
}
