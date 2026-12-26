import { useEffect, useRef, useState, type ReactNode } from "react"
import { Dialog } from "@base-ui/react/dialog"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { PathIcon } from "@phosphor-icons/react/dist/ssr/Path"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"

import { Button, buttonVariants } from "@/components/ui/button"
import { Terms } from "@/components/glossary/terms"
import { cn } from "@/lib/utils"
import { EXPLAIN, explainTerm } from "@lib/term-cards"
import { AwardParts } from "./award-terms"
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
    text: "A Round is a set period when you can apply. You send one application, and we consider you for all the Awards in that Round. Apply before it closes or fills up.",
    stage: "applications",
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

// It opens in a dialog from wherever it's named. (The side drawer is kept for awards, grants, programmes and
// rounds.)
export function HowApplyingWorks({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  // A key term is explained on a card of its own, which waits until this has gone
  const next = useRef<string>(null)

  useEffect(() => {
    if (!open) return
    const explain = (event: Event) => {
      event.preventDefault()
      event.stopImmediatePropagation()
      next.current = (event as CustomEvent<string>).detail
      setOpen(false)
    }
    // On its way down, so it is here before it gets to the cards
    window.addEventListener(EXPLAIN, explain, true)
    return () => window.removeEventListener(EXPLAIN, explain, true)
  }, [open])

  return (
    <Dialog.Root
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(isOpen) => {
        if (isOpen || !next.current) return
        explainTerm(next.current)
        next.current = null
      }}
    >
      <Dialog.Trigger
        id="how-applying-works"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "h-auto w-full cursor-pointer justify-between gap-3 bg-white/5 px-5 py-4 text-left whitespace-normal hover:border-primary/60 hover:bg-white/10 dark:bg-white/5 dark:hover:border-primary/60 dark:hover:bg-white/10",
          className,
        )}
      >
        <span className="flex flex-col gap-1">
          <span className="text-base/snug font-semibold">How applying works</span>
          <span className="text-sm/snug font-normal text-muted-foreground">
            New here? Start with these five steps
          </span>
        </span>
        <PathIcon aria-hidden="true" weight="bold" className="size-5 text-primary" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-violet-990/70 backdrop-blur-sm transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-3 sm:p-6">
          <Dialog.Popup
            data-slot="dialog-content"
            className="relative flex w-full max-w-lg flex-col gap-6 rounded-3xl border border-white/10 bg-background p-6 text-foreground shadow-2xl shadow-black/50 outline-none transition duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 sm:p-8"
          >
            <Dialog.Close
              aria-label="Close"
              className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full bg-white/10 text-foreground outline-none transition-colors hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <XIcon aria-hidden="true" weight="bold" className="size-4" />
            </Dialog.Close>

            <header className="flex flex-col gap-2 pr-12">
              <Dialog.Title className="font-heading text-3xl font-bold tracking-tight">
                How applying works
              </Dialog.Title>
              <Dialog.Description className="text-base text-muted-foreground">
                Five steps, from checking you can apply to getting our decision.
              </Dialog.Description>
            </header>

            <ol className="flex flex-col">
              {STEPS.map(({ title, text, stage, extra }, i) => (
                <li key={title} className="grid grid-cols-[2.25rem_1fr] gap-x-4">
                  <span className="flex flex-col items-center">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full font-heading text-base font-bold text-violet-975",
                        STAGES[stage].solid,
                      )}
                    >
                      {i + 1}
                    </span>
                    {i < STEPS.length - 1 && (
                      <span aria-hidden="true" className="my-1 w-0.5 flex-1 rounded-full bg-white/15" />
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

            <div className="flex flex-col items-start gap-3 border-t border-white/10 pt-5">
              <p className="text-sm text-muted-foreground">
                <Terms>
                  The colours match the Round Stages on the timeline, where you can see the dates.
                </Terms>
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => explainTerm("round-stage")}
              >
                See what happens in each Round Stage
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" weight="bold" />
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
