import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"

import { Terms } from "@/components/glossary/terms"
import { explainTerm } from "@lib/term-cards"

// What a round is, what could catch someone out, and the way to the card that says the rest (term-card.tsx). It
// heads the timeline's column of rounds, and the list.
export function RoundsIntro() {
  return (
    <div className="flex flex-col items-start gap-1">
      <h2 className="font-heading text-xl leading-tight font-bold tracking-tight">Rounds</h2>
      <p className="text-sm/snug text-pretty text-muted-foreground">
        <Terms>
          You send one application and could be considered for multiple Awards. You can only apply for one Round at
          a time. If a Round reaches capacity, its Application Stage finishes early.
        </Terms>
      </p>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="Learn more about Rounds"
        onClick={() => explainTerm("round")}
        className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-sm font-semibold underline decoration-foreground/40 underline-offset-4 hover:decoration-primary"
      >
        Learn more
        <ArrowRightIcon aria-hidden="true" weight="bold" className="size-3.5 text-highlight" />
      </button>
    </div>
  )
}
