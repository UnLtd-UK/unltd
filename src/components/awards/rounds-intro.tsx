import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"

import { Terms } from "@/components/glossary/terms"
import { ICON_LINK, ICON_LINK_ARROW, ICON_LINK_TEXT } from "@lib/actions"
import { explainTerm } from "@lib/term-cards"
import { cn } from "@lib/utils"

// What a round is, what could catch someone out, and the way to the card that says the rest (term-card.tsx). It
// heads the timeline's column of rounds.
export function RoundsIntro() {
  return (
    <div className="flex flex-col items-start gap-1">
      <h2 className="font-heading text-xl leading-tight font-bold tracking-tight">Rounds</h2>
      {/* Lines of whole pixels, so that the line under the header is as strong in this column as over the axis */}
      <p className="text-sm/5 text-pretty text-muted-foreground">
        <Terms>
          You send one application and, if you're successful, we match you to the most appropriate Award. You can
          only apply for one Round at a time. If a Round reaches capacity, its Application Stage finishes early.
        </Terms>
      </p>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="Learn more about Rounds"
        onClick={() => explainTerm("round")}
        className={cn(ICON_LINK, "mt-1")}
      >
        <span className={ICON_LINK_TEXT}>Learn more</span>
        <ArrowRightIcon aria-hidden="true" weight="bold" className={ICON_LINK_ARROW} />
      </button>
    </div>
  )
}
