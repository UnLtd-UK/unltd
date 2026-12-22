export const SHEET_LINK =
  "inline-flex items-center gap-1 rounded-sm text-left underline decoration-dotted underline-offset-4 outline-none hover:decoration-solid focus-visible:ring-3 focus-visible:ring-ring/50"

// Opens a round in the awards page's sheet, by its slug (see AwardRound). The timelines draw their own rounds and have no link to press.
// A page without the sheet (the status bar is on every page) goes to the round's own page, which is the
// awards page with the sheet already open, as a programme, grant or award does.
export function openRound(slug: string) {
  document.querySelector("site-status")?.dispatchEvent(new Event("site-status:close"))
  if (document.querySelector("award-sheet")) {
    window.dispatchEvent(new CustomEvent("award-sheet:open", { detail: { kind: "round", slug } }))
  } else {
    location.assign(`/awards/rounds/${encodeURIComponent(slug)}`)
  }
}
