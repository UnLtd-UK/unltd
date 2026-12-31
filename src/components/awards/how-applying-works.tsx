import { useRef, type ReactNode } from "react"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { PathIcon } from "@phosphor-icons/react/dist/ssr/Path"

import { Terms } from "@/components/glossary/terms"
import { cn } from "@/lib/utils"
import { CARD_LINK, ICON_LINK, ICON_LINK_ARROW, ICON_LINK_TEXT, TEXT_LINK } from "@lib/actions"
import { BUDGET_GUIDE, FINANCIAL_DATA_GUIDE } from "@lib/prepare"
import { explainTerm } from "@lib/term-cards"
import { AwardParts } from "./award-terms"
import { DialogShell, showDialog } from "./dialog-shell"
import { STAGES, type StageId } from "./timeline-stages"

// Applying from start to finish, as the person applying goes through it. It is written to be read before
// anything else on the page, so each key term is explained in the step where it first comes up and nothing
// here relies on knowing one already. What happens inside each stage of a round is left to "What is a
// Round?" (term-card.tsx), which the end of this leads to.
const STEPS: { title: string; text: string; stage: StageId; extra?: ReactNode }[] = [
  {
    title: "Check your eligibility",
    text: "Use our eligibility checker to find out if you can apply. Everyone needs to do this first.",
    stage: "applications",
  },
  {
    title: "Apply to an open Round",
    text: "A Round is a set period when you can apply. You send one application and, if you're successful, we match you to the most appropriate Award in that Round. Apply before it closes or fills up.",
    stage: "applications",
    extra: (
      <p className="text-sm/relaxed text-muted-foreground">
        Before you start,{" "}
        <a href={BUDGET_GUIDE} className={cn(TEXT_LINK, "text-foreground")}>
          prepare your budget
        </a>{" "}
        so you know how much to ask for. If you're going for a Scaling Up or Growth Grant, you also need to{" "}
        <a href={FINANCIAL_DATA_GUIDE} className={cn(TEXT_LINK, "text-foreground")}>
          prepare your financial data
        </a>
        .
      </p>
    ),
  },
  {
    title: "We review your application",
    text: "Our team checks and assesses it. If you're unsuccessful, we give you feedback and point you to other support.",
    stage: "review",
  },
  {
    title: "You meet our Panel",
    text: "If your application is strong, we invite you to a Panel. It's a supportive meeting with our staff and experienced Social Entrepreneurs, where you talk about your venture.",
    stage: "panel",
  },
  {
    title: "You get our decision",
    text: "If you're successful, you get an Award. That's two things together:",
    stage: "result",
    extra: <AwardParts />,
  },
]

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
          <span className="text-base/snug font-semibold">How applying works</span>
          <span className="text-sm/snug text-muted-foreground">New here? Start with these five steps</span>
        </span>
        <PathIcon aria-hidden="true" weight="bold" className="size-5 shrink-0 text-highlight" />
      </button>
      <DialogShell
        dialog={dialog}
        icon={PathIcon}
        weight="bold"
        label="How applying works"
        address="/awards#how-applying-works"
        bodyClassName="flex flex-col gap-6"
      >
        <h2 className="font-heading text-2xl/tight font-bold tracking-tight text-balance">
          Five steps, from checking you can apply to getting our decision
        </h2>

        <ol className="flex flex-col">
          {STEPS.map(({ title, text, stage, extra }, i) => (
            <li key={title} className="grid grid-cols-[2.25rem_1fr] gap-x-4">
              <span className="flex flex-col items-center">
                <span
                  aria-hidden="true"
                  className={cn(
                    // Dark in both themes, as the stages' colours are the same bright ones in both
                    "flex size-9 shrink-0 items-center justify-center rounded-full font-heading text-base font-bold text-violet-950",
                    STAGES[stage].solid,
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
                {extra && <div className="pt-2">{extra}</div>}
              </div>
            </li>
          ))}
        </ol>

        <div className="flex flex-col items-start gap-3 border-t border-border pt-5">
          <p className="text-sm text-muted-foreground">
            <Terms>The colours match the Round Stages on the timeline, where you can see the dates.</Terms>
          </p>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => explainTerm("round-stage")}
            className={ICON_LINK}
          >
            <span className={ICON_LINK_TEXT}>Learn more about each Round Stage</span>
            <ArrowRightIcon aria-hidden="true" weight="bold" className={ICON_LINK_ARROW} />
          </button>
        </div>
      </DialogShell>
    </>
  )
}
