export const SHEET_LINK =
  "inline-flex items-center gap-1 rounded-sm text-left underline decoration-dotted underline-offset-4 outline-none hover:decoration-solid focus-visible:ring-3 focus-visible:ring-ring/50"

// Opens a round in the awards page's sheet. Addresses are lower case (see middleware.ts), and so is the id in them. The timelines draw their own rounds and have no link to press.
// A page without the sheet (the status bar is on every page) goes to the round's own page, which is the
// awards page with the sheet already open, as a programme, grant or award does.
export function openRound(roundId: string) {
  document.querySelector("site-status")?.dispatchEvent(new Event("site-status:close"))
  if (document.querySelector("award-sheet")) {
    window.dispatchEvent(new CustomEvent("award-sheet:open", { detail: { kind: "round", slug: roundId.toLowerCase() } }))
  } else {
    location.assign(`/awards/rounds/${encodeURIComponent(roundId.toLowerCase())}`)
  }
}
