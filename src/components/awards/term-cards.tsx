import { useEffect, useState } from "react"

import { EXPLAIN, cardAddress, cardFor, explainTerm, termInHash, type CardRef, type TermCardData } from "@lib/term-cards"

export interface CardView extends CardRef {
  /** Counts the times a card has been asked for, so that asking for the one on show still does something. */
  asked: number
}

type Card = typeof import("./term-card").default

// Opens the "What is a …?" cards, on every page: from a question on the awards page, from "Learn more" in a key
// term's tooltip (lib/glossary-tooltip.ts), and at an address such as /awards#what-is-a-round. The cards are
// only loaded once one is asked for. The awards page has what goes in them already; elsewhere it is fetched.
export default function TermCards({ data }: { data?: TermCardData }) {
  const [view, setView] = useState<CardView>()
  const [loaded, setLoaded] = useState<{ Card: Card }>()

  useEffect(() => {
    const explain = (event: Event) => {
      const term = (event as CustomEvent<string>).detail
      const ref = cardFor(term)
      if (!ref) return
      event.preventDefault()
      setView((last) => ({ ...ref, asked: (last?.asked ?? 0) + 1 }))
      import("./term-card").then(
        ({ default: Card }) => setLoaded({ Card }),
        // The site was updated since this page was opened, say. The awards page has them.
        () => location.pathname !== "/awards" && location.assign(cardAddress(term)),
      )
    }
    const fromAddress = () => {
      const term = termInHash(location.hash)
      if (term) explainTerm(term)
    }
    document.addEventListener(EXPLAIN, explain)
    window.addEventListener("hashchange", fromAddress)
    fromAddress()
    return () => {
      document.removeEventListener(EXPLAIN, explain)
      window.removeEventListener("hashchange", fromAddress)
    }
  }, [])

  if (!view || !loaded) return null
  return <loaded.Card view={view} onView={(ref) => setView({ ...ref, asked: view.asked })} data={data} />
}
