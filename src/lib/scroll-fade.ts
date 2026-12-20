// Marks a scrolling list with `data-fade` ("top", "bottom" or both) for as long as there is more of it
// out of sight in that direction; the `.scroll-fade` styles turn that into a fade at the edge.
export function watchScrollFade(el: HTMLElement) {
  const update = () => {
    const more = []
    if (el.scrollTop > 1) more.push("top")
    if (el.scrollTop + el.clientHeight < el.scrollHeight - 1) more.push("bottom")
    if (more.length > 0) el.dataset.fade = more.join(" ")
    else delete el.dataset.fade
  }
  update()
  el.addEventListener("scroll", update, { passive: true })
  const observer = new ResizeObserver(update)
  observer.observe(el)
  for (const child of Array.from(el.children)) observer.observe(child)
  return () => {
    el.removeEventListener("scroll", update)
    observer.disconnect()
  }
}
