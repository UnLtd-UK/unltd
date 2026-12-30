// Opens a round in the sheet (every page has one), by its slug (see AwardRound). The timelines draw their own rounds and have no link to press.
export function openRound(slug: string) {
  document.querySelector("site-status")?.dispatchEvent(new Event("site-status:close"))
  window.dispatchEvent(new CustomEvent("award-sheet:open", { detail: { kind: "round", slug } }))
}

// Fetches a round's sheet before it is asked for, as pointing at a link to one does
export function preloadRound(slug: string) {
  window.dispatchEvent(new CustomEvent("award-sheet:preload", { detail: { kind: "round", slug } }))
}
