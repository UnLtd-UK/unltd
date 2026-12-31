import { useRef } from "react"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { PathIcon } from "@phosphor-icons/react/dist/ssr/Path"

import { Terms } from "@/components/glossary/terms"
import { cn } from "@/lib/utils"
import { CARD_LINK, ICON_LINK, ICON_LINK_ARROW, ICON_LINK_TEXT } from "@lib/actions"
import { COPY } from "@lib/awards-copy"
import { explainTerm, type CardStage } from "@lib/term-cards"
import { AwardParts } from "./award-terms"
import { DialogShell, showDialog } from "./dialog-shell"
import { withLinks } from "./linked-text"
import { stageOf } from "./timeline-stages"

// Applying from start to finish, as the person applying goes through it. It is written to be read before
// anything else on the page, so each key term is explained in the step where it first comes up and nothing
// here relies on knowing one already. What happens inside each stage of a round is left to "What is a
// Round?" (term-card.tsx), which the end of this leads to. Each step has the colour of its stage, and the last also
// shows what an Award is made of.
const { steps: STEPS, ...HOW } = COPY.how_applying_works

// It opens in a dialog from wherever it's named. (The side drawer is kept for awards, grants and
// programmes.) A key term in it is explained on a card of its own, which opens in place of this.
export function HowApplyingWorks({ className }: { className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button
        type="button"
        id="how-applying-works"
        aria-haspopup="dialog"
        onClick={() => showDialog(dialog.current)}
        className={cn(CARD_LINK, "flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left", className)}
      >
        <span className="flex flex-col gap-1">
          <span className="text-base/snug font-semibold">{HOW.title}</span>
          <span className="text-sm/snug text-muted-foreground">{HOW.text}</span>
        </span>
        <PathIcon aria-hidden="true" weight="bold" className="size-5 shrink-0 text-highlight" />
      </button>
      <DialogShell
        dialog={dialog}
        icon={PathIcon}
        weight="bold"
        label={HOW.title}
        address="/awards#how-applying-works"
        bodyClassName="flex flex-col gap-6"
      >
        <h2 className="font-heading text-2xl/tight font-bold tracking-tight text-balance">
          {HOW.heading}
        </h2>

        <ol className="flex flex-col">
          {STEPS.map(({ title, text, stage, note }, i) => (
            <li key={title} className="grid grid-cols-[2.25rem_1fr] gap-x-4">
              <span className="flex flex-col items-center">
                <span
                  aria-hidden="true"
                  className={cn(
                    // Dark in both themes, as the stages' colours are the same bright ones in both
                    "flex size-9 shrink-0 items-center justify-center rounded-full font-heading text-base font-bold text-violet-950",
                    stageOf(stage as CardStage).solid,
                  )}
                >
                  {i + 1}
                </span>
                {i < STEPS.length - 1 && (
                  <span aria-hidden="true" className="my-1 w-0.5 flex-1 rounded-full bg-foreground/15" />
                )}
              </span>
              <div className={cn("flex min-w-0 flex-col gap-1", i < STEPS.length - 1 && "pb-6")}>
                <h3 className="pt-1 font-heading text-lg/snug font-bold">{title}</h3>
                <p className="text-sm/relaxed text-muted-foreground">
                  <Terms>{text}</Terms>
                </p>
                {note && <p className="pt-2 text-sm/relaxed text-muted-foreground">{withLinks(note)}</p>}
                {i === STEPS.length - 1 && (
                  <div className="pt-2">
                    <AwardParts />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>

        <div className="flex flex-col items-start gap-3 border-t border-border pt-5">
          <p className="text-sm text-muted-foreground">
            <Terms>{HOW.stages_text}</Terms>
          </p>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => explainTerm("round-stage")}
            className={ICON_LINK}
          >
            <span className={ICON_LINK_TEXT}>{HOW.stages_link}</span>
            <ArrowRightIcon aria-hidden="true" weight="bold" className={ICON_LINK_ARROW} />
          </button>
        </div>
      </DialogShell>
    </>
  )
}
