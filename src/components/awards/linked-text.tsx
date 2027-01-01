import type { ReactNode } from "react"

import { TEXT_LINK } from "@lib/actions"
import { cn } from "@lib/utils"

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g
// A programme or a grant opens in its drawer, over the page the link is on (sheet/Sheet.astro)
const DRAWER = /^\/awards\/(programme|grant)s\/([^/?#]+)$/

/**
 * A text from data/awards-page.json with its [words](address) as links. It gives plain pieces rather than being a component,
 * so that <Terms> can go round it and find the key terms in them.
 */
export function withLinks(text: string): ReactNode[] {
  const pieces: ReactNode[] = []
  let from = 0
  for (const match of text.matchAll(LINK)) {
    const [whole, words, href] = match
    const external = /^https?:/.test(href)
    const drawer = DRAWER.exec(href)
    if (match.index > from) pieces.push(text.slice(from, match.index))
    pieces.push(
      <a
        key={match.index}
        href={href}
        {...(drawer && { [`data-${drawer[1]}-sheet`]: drawer[2] })}
        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        className={cn(TEXT_LINK, "text-foreground")}
      >
        {words}
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </a>,
    )
    from = match.index + whole.length
  }
  if (from < text.length) pieces.push(text.slice(from))
  return pieces
}

/** The same, for an Astro component. */
export const LinkedText = ({ text }: { text: string }) => <>{withLinks(text)}</>
