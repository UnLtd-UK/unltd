import { useEffect, useRef, useState, type MouseEvent } from "react"
import { createPortal } from "react-dom"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"

import { Terms } from "@/components/glossary/terms"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ROUND_PHASES, formatMoney } from "@lib/awards"
import { grantName, programmeName } from "@lib/names"
import type { CurrentProgramme } from "@lib/programmes-runtime"
import { termInHash, termsOn, type CardId, type CardRef, type CardStage, type TermCardData } from "@lib/term-cards"
import { cn } from "@lib/utils"
import { StageDetails } from "./application-stages"
import { AwardParts, Pair, QUESTIONS } from "./award-terms"
import type { CardView } from "./term-cards"
import { stageOf } from "./timeline-stages"

// The person and the thing, which are easy to take for each other
const WHO = [
  { name: "Social Entrepreneur", meaning: "The person" },
  { name: "Social Venture", meaning: "What they start or grow" },
]

const partnerList = new Intl.ListFormat("en-GB", { type: "conjunction" })

// The programmes under one heading, each opening its own sheet in place of the card
function ProgrammeList({
  title,
  note,
  programmes,
  onOpen,
}: {
  title: string
  note: string
  programmes: CurrentProgramme[]
  onOpen: (event: MouseEvent) => void
}) {
  if (programmes.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-heading text-base font-bold">
        <Terms>{title}</Terms>
      </h3>
      <p className="text-muted-foreground">
        <Terms>{note}</Terms>
      </p>
      <ul className="flex flex-col gap-2">
        {programmes.map((programme) => (
          <li key={programme.slug}>
            <a
              href={`/awards/programmes/${programme.slug}`}
              data-programme-sheet={programme.slug}
              onClick={onOpen}
              className="flex items-center gap-3 rounded-xl border border-l-4 bg-foreground/5 px-4 py-3 transition-colors hover:border-primary/60 hover:bg-foreground/10"
              style={{ borderLeftColor: programme.colour }}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-base font-semibold">{programmeName(programme.title)}</span>
                  {programme.starts && (
                    <span className="text-xs font-medium text-accent-text">
                      Starts {programme.starts}
                    </span>
                  )}
                </span>
                <span className="text-muted-foreground">{programme.summary}</span>
                {programme.partners.length > 0 && (
                  <span className="text-xs font-medium">
                    With {partnerList.format(programme.partners)}
                  </span>
                )}
              </span>
              <ArrowRightIcon aria-hidden="true" weight="bold" className="size-4 shrink-0 text-highlight" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

// What a round is, which stays on the card, and under it a tab for each of its stages
function RoundAnswer({
  stage,
  onStage,
  stages,
}: {
  stage: CardStage
  onStage: (stage: CardStage) => void
  /** The part about the stages. */
  stages: React.Ref<HTMLDivElement>
}) {
  return (
    <>
      <div className="flex flex-col gap-4 text-sm">
        <p className="text-lg/snug font-semibold text-pretty">
          <Terms>
            A Round is a set period when you can apply for our Awards. After it closes, we review
            every application and make our decisions.
          </Terms>
        </p>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-muted-foreground marker:text-highlight">
          <Terms>
            <li>
              Each Round has its own dates and its own Awards. It's named after the season when you can
              apply.
            </li>
            <li>
              You apply to a Round, not to a single Award. We consider you for all the Awards in it. If
              you're successful, we match you to the most appropriate one.
            </li>
            <li>You can only apply in one open Round at a time.</li>
            <li>A Round takes a limited number of applications. If it reaches capacity, its Application Stage finishes early.</li>
          </Terms>
        </ul>
      </div>

      <div ref={stages} className="flex flex-col gap-3 border-t pt-5">
        <h3 className="font-heading text-base font-bold">
          <Terms>The four Round Stages</Terms>
        </h3>
        <Tabs value={stage} onValueChange={(value) => onStage(value as CardStage)} className="flex-col gap-5">
          <TabsList aria-label="Choose a Round Stage" className="h-10 w-full">
            {ROUND_PHASES.map(({ id }) => (
              // Four have to fit across a phone. The heading above says what they are, and each has its name in
              // full below.
              <TabsTrigger key={id} value={id} className="max-sm:px-0.5 max-sm:text-xs">
                {stageOf(id).label.replace(" Stage", "")}
              </TabsTrigger>
            ))}
          </TabsList>
          {ROUND_PHASES.map((step, i) => {
            const { label, definition, solid } = stageOf(step.id)
            return (
              <TabsContent key={step.id} value={step.id} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <h4 className="flex items-center gap-2 text-base font-semibold">
                    {/* The colour it has on the timeline */}
                    <span
                      aria-hidden="true"
                      className={cn("h-3 w-5 shrink-0 rounded-sm border", solid)}
                    />
                    {label}
                    <span className="ml-auto text-xs font-medium text-muted-foreground">
                      {i + 1} of {ROUND_PHASES.length}
                    </span>
                  </h4>
                  <p className="text-pretty">
                    <Terms>{definition}</Terms>
                  </p>
                </div>
                <StageDetails step={step} />
              </TabsContent>
            )
          })}
        </Tabs>
      </div>
    </>
  )
}

// Fetched once for as long as the page is open, and again if that didn't work
let fetched: Promise<TermCardData> | undefined
const fetchContent = () =>
  (fetched ??= fetch("/term-cards.json")
    .then((response) => {
      if (!response.ok) throw new Error(`The cards could not be loaded (${response.status})`)
      return response.json() as Promise<TermCardData>
    })
    .catch((error) => {
      fetched = undefined
      throw error
    }))

// In place of what is still being fetched, or where to find it if that didn't work
function Waiting({ failed, what }: { failed: boolean; what: string }) {
  if (failed) {
    return (
      <p>
        <a href="/awards" className="font-semibold underline underline-offset-4 hover:decoration-primary">
          See {what} on the Awards page
        </a>
      </p>
    )
  }
  return (
    <div role="status" className="flex animate-pulse flex-col gap-2 motion-reduce:animate-none">
      <span className="sr-only">Loading {what}</span>
      <span className="h-11 rounded-xl bg-foreground/10" />
      <span className="h-11 rounded-xl bg-foreground/10" />
    </div>
  )
}

// The answer to "What is a …?" for each of the key terms, on a card that can move between the ones in its
// group. It's a <dialog> of the browser's own, so it opens over anything, an open sheet included, and closing it
// goes back to that.
export default function TermCard({
  view,
  onView,
  data,
}: {
  view: CardView
  onView: (ref: CardRef) => void
  data?: TermCardData
}) {
  const { card, stage = ROUND_PHASES[0].id, asked } = view
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const stages = useRef<HTMLDivElement>(null)
  const pressed = useRef<EventTarget>(null)
  const [content, setContent] = useState(data)
  const [failed, setFailed] = useState(false)
  const tabs = QUESTIONS.find((group) => group.some(({ id }) => id === card)) ?? QUESTIONS[0]
  const { question, icon: TermIcon } = tabs.find(({ id }) => id === card) ?? tabs[0]

  useEffect(() => {
    const box = dialog.current
    if (!box) return
    if (!box.open) box.showModal()
    // Moving from one card to another: what was pressed has gone, so it is read from the top again
    else title.current?.focus({ preventScroll: true })
    box.scrollTo(0, 0)
    // Asked for one of the stages, it shows as much of that as there is room for
    if (view.stage) stages.current?.scrollIntoView({ block: "nearest" })
    if (content) return
    fetchContent().then(setContent, () => setFailed(true))
    // Only when a card is asked for: choosing a tab on it is not that
  }, [asked])

  const close = () => dialog.current?.close()
  // A programme's sheet takes over from the card
  const leave = (event: MouseEvent) => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) close()
  }

  return createPortal(
    // Pressing beside the card is only a shortcut: the Close button and Escape do the same with the keyboard
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      data-slot="dialog-content"
      data-no-terms
      data-answers={termsOn(card, stage).join(" ")}
      aria-labelledby="term-card-title"
      // The card is in the middle of the dialog, which fills the screen, so a press on the dialog is one beside it
      onPointerDown={(event) => {
        pressed.current = event.target
      }}
      onClick={(event) => {
        if (event.target === dialog.current && pressed.current === dialog.current) close()
      }}
      onClose={() => {
        // An address that asks for a card has had it
        if (termInHash(location.hash)) {
          history.replaceState(history.state, "", location.pathname + location.search)
        }
      }}
      className={cn(
        "fixed inset-0 m-0 size-full max-h-none max-w-none place-items-center overflow-y-auto overscroll-contain bg-transparent p-3 text-foreground outline-none open:grid sm:p-6",
        "opacity-0 transition-[opacity,display,overlay] transition-discrete duration-200 open:opacity-100 starting:open:opacity-0",
        "backdrop:bg-card dark:backdrop:bg-background backdrop:opacity-0 backdrop:backdrop-blur-sm backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
        // Its stages are of different lengths, and what a round is stays where it is as you move between them
        card === "round" && "items-start sm:pt-[8vh]",
      )}
    >
      <div className="relative flex w-full max-w-md flex-col gap-5 rounded-3xl border border-border bg-background p-6 shadow-2xl shadow-black/50">
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full bg-foreground/10 text-foreground outline-none transition-colors hover:bg-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <XIcon aria-hidden="true" weight="bold" className="size-4" />
        </button>
        <h2
          ref={title}
          id="term-card-title"
          tabIndex={-1}
          className="flex items-start gap-2.5 pr-12 font-heading text-2xl font-bold tracking-tight outline-none"
        >
          <TermIcon aria-hidden="true" weight="fill" className="mt-1 size-6 shrink-0 text-highlight" />
          {question}
        </h2>

        {card === "round" ? (
          <RoundAnswer stage={stage} onStage={(next) => onView({ card, stage: next })} stages={stages} />
        ) : (
          <Tabs value={card} onValueChange={(value) => onView({ card: value as CardId })} className="flex-col gap-5">
            <TabsList aria-label="Choose what to explain" className="h-10 w-full">
              {tabs.map(({ id, tab }) => (
                <TabsTrigger key={id} value={id}>
                  {tab}
                </TabsTrigger>
              ))}
            </TabsList>

          <TabsContent value="award" className="flex flex-col gap-4">
            <p className="text-lg/snug font-semibold text-pretty">
              <Terms>
                An Award is a Grant and a Programme. You get both together, from one application.
              </Terms>
            </p>
            <AwardParts />
            <p className="text-muted-foreground">
              So it's more than money. To apply, you need to want both the funding and the
              support.
            </p>
          </TabsContent>

          <TabsContent value="grant" className="flex flex-col gap-4">
            <p className="text-lg/snug font-semibold text-pretty">
              <Terms>
                A Grant is money you don't pay back. It isn't a loan.
              </Terms>
            </p>
            <p className="text-muted-foreground">
              <Terms>
                How much you can apply for depends on the Grant in your Award.
              </Terms>
            </p>
            {content ? (
              <ul className="divide-y rounded-xl border bg-card px-4">
                {content.grants.map(({ id, name, minimum, maximum }) => (
                  <li key={id} className="flex flex-wrap justify-between gap-x-4 py-2.5">
                    <span className="font-semibold">{grantName(name)}</span>
                    <span className="tabular-nums">
                      {formatMoney(minimum)} to {formatMoney(maximum)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Waiting failed={failed} what="the Grants and how much they pay" />
            )}
            <p className="flex items-start gap-2.5 font-semibold">
              <CalendarBlankIcon
                aria-hidden="true"
                weight="bold"
                className="mt-0.5 size-4 shrink-0 text-highlight"
              />
              You must spend it within 12 months of approval.
            </p>
            <a
              className="flex items-center justify-between gap-3 rounded-xl border bg-foreground/5 px-4 py-3 transition-colors hover:border-primary/60 hover:bg-foreground/10"
              href="/resources/prepare-your-budget/your-application-budget"
            >
              <span className="flex flex-col">
                <span className="font-semibold">Your application budget</span>
                <span className="text-muted-foreground">
                  What you can and can't spend a Grant on
                </span>
              </span>
              <ArrowRightIcon
                aria-hidden="true"
                weight="bold"
                className="size-4 shrink-0 text-highlight"
              />
            </a>
          </TabsContent>

          <TabsContent value="programme" className="flex flex-col gap-4">
            <p className="text-lg/snug font-semibold text-pretty">
              <Terms>
                With your Grant, you join one of our Programmes. Each one has its own focus.
              </Terms>
            </p>
            <p className="text-muted-foreground">
              <Terms>
                A focus is often a sector, an age group or a place, and some Programmes are
                branded with our partners. When you apply in a Round, we consider you for all
                its Awards. If you're successful, we match you to the most appropriate one.
              </Terms>
            </p>
            {content ? (
              <>
                <ProgrammeList
                  title="Our general Programme"
                  note="Always running, and suits nearly every Social Entrepreneur."
                  programmes={content.programmes.filter((programme) => programme.alwaysRunning)}
                  onOpen={leave}
                />
                <ProgrammeList
                  title="Our focused Programmes"
                  note="These change over time."
                  programmes={content.programmes.filter((programme) => !programme.alwaysRunning)}
                  onOpen={leave}
                />
                {content.services.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <h3 className="font-heading text-base font-bold">Support you could get</h3>
                    <p className="text-muted-foreground">
                      <Terms>
                        Which support services you get depends on the Programme.
                      </Terms>
                    </p>
                    <ul className="flex flex-wrap gap-2">
                      {content.services.map((service) => (
                        <li key={service} className="rounded-full bg-muted px-3 py-1 text-sm font-medium">
                          {service}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <Waiting failed={failed} what="our Programmes" />
            )}
          </TabsContent>

          <TabsContent value="social-entrepreneur" className="flex flex-col gap-4">
            <p className="text-lg/snug font-semibold text-pretty">
              <Terms>
                A Social Entrepreneur is a person with a solution that changes society for the
                better.
              </Terms>
            </p>
            <Pair parts={WHO} joiner={ArrowRightIcon} current="Social Entrepreneur" />
            <p className="text-muted-foreground">
              They come from all kinds of backgrounds. What unites them is a passion to solve a
              social problem, and the entrepreneurial flair to make it happen.
            </p>
            <p className="text-muted-foreground">
              When you apply, this is you: the founder or leader of the venture.
            </p>
          </TabsContent>

          <TabsContent value="social-venture" className="flex flex-col gap-4">
            <p className="text-lg/snug font-semibold text-pretty">
              <Terms>
                A Social Venture is what a Social Entrepreneur starts or grows to solve a social
                problem.
              </Terms>
            </p>
            <Pair parts={WHO} joiner={ArrowRightIcon} current="Social Venture" />
            <div className="flex flex-col gap-2">
              <p><Terms>To get an Award, your venture needs to:</Terms></p>
              <ul className="flex list-disc flex-col gap-1 pl-5 font-semibold marker:text-highlight">
                <li>be clearly driven by a social purpose</li>
                <li>do more than raise awareness of a social issue</li>
                <li>have the potential to be financially sustainable with our support</li>
              </ul>
            </div>
            <p className="text-muted-foreground">
              It doesn't need a legal structure yet. You can apply before you've decided on one.
            </p>
          </TabsContent>
          </Tabs>
        )}
      </div>
    </dialog>,
    document.body,
  )
}
