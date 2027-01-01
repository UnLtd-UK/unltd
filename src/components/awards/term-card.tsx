import { useEffect, useRef, useState, type MouseEvent } from "react"
import { BuildingOfficeIcon } from "@phosphor-icons/react/dist/ssr/BuildingOffice"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank"
import { PersonArmsSpreadIcon } from "@phosphor-icons/react/dist/ssr/PersonArmsSpread"

import { Terms } from "@/components/glossary/terms"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CARD_LINK, TEXT_LINK } from "@lib/actions"
import { ROUND_PHASES, grantAmount } from "@lib/awards"
import { COPY, fill } from "@lib/awards-copy"
import { grantName, programmeName } from "@lib/names"
import type { CurrentProgramme } from "@lib/programmes-runtime"
import { cardAddress, termInHash, termWeight, termsOn, type CardId, type CardRef, type CardStage, type TermCardData } from "@lib/term-cards"
import { cn } from "@lib/utils"
import { StageDetails } from "./application-stages"
import { BUDGET_GUIDE } from "@lib/prepare"
import { AwardParts, Pair, QUESTIONS, termName } from "./award-terms"
import { DialogShell, showDialog } from "./dialog-shell"
import { withLinks } from "./linked-text"
import type { CardView } from "./term-cards"
import { stageOf } from "./timeline-stages"

const {
  award_card: AWARD,
  grant_card: GRANT,
  programme_card: PROGRAMME,
  round_card: ROUND,
  social_entrepreneur_card: ENTREPRENEUR,
  social_venture_card: VENTURE,
} = COPY

// The person and the business, which are easy to take for each other
const WHO: React.ComponentProps<typeof Pair>["parts"] = [
  { id: "social-entrepreneur", name: termName("social-entrepreneur"), meaning: ENTREPRENEUR.short_answer, icon: PersonArmsSpreadIcon },
  { id: "social-venture", name: termName("social-venture"), meaning: VENTURE.short_answer, icon: BuildingOfficeIcon },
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
              // Tinted with the programme's own colour, which its drawer has too, and its words are shades of it
              className={cn(
                CARD_LINK,
                "flex items-center gap-3 px-4 py-3 text-foreground",
              )}
              style={programme.tint as React.CSSProperties}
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
          <Terms>{ROUND.answer}</Terms>
        </p>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-muted-foreground marker:text-highlight">
          <Terms>
            {ROUND.points.map(({ text }) => (
              <li key={text}>{text}</li>
            ))}
          </Terms>
        </ul>
      </div>

      <div ref={stages} className="flex flex-col gap-3 border-t pt-5">
        <h3 className="font-heading text-base font-bold">
          <Terms>{ROUND.stages_title}</Terms>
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
        <a href="/awards" className={TEXT_LINK}>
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
// group. A Grant and a Programme are the parts of an Award, so what an Award is stays on their card, with a tab under it
// for each of them, as a Round's stages are on its card.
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
  const scroller = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  // The tabs under what stays on the card
  const parts = useRef<HTMLDivElement>(null)
  const [content, setContent] = useState(data)
  const [failed, setFailed] = useState(false)
  const tabs = QUESTIONS.find((group) => group.some(({ id }) => id === card)) ?? QUESTIONS[0]
  const ofAward = card === "award" || card === "grant" || card === "programme"
  const part = card === "programme" ? "programme" : "grant"
  const shown = ofAward ? "award" : card
  const { question, tab: name, icon: TermIcon } = tabs.find(({ id }) => id === shown) ?? tabs[0]
  // Every grant has the same time to be spent in, so it is said once. If they come to differ, each says its own.
  const grantDurations = new Set(content?.grants.map(({ duration }) => duration))
  const spendWithin = grantDurations.size === 1 ? [...grantDurations][0] : ""
  const answers = ofAward ? [...termsOn("award", stage), ...termsOn(part, stage)] : termsOn(card, stage)

  useEffect(() => {
    const box = dialog.current
    if (!box) return
    if (!box.open || box.hasAttribute("data-closing")) showDialog(box)
    // Moving from one card to another: what was pressed has gone, so it is read from the top again
    else title.current?.focus({ preventScroll: true })
    scroller.current?.scrollTo(0, 0)
    // Asked for one of its parts, it goes to that
    if (view.stage) parts.current?.scrollIntoView({ block: "nearest" })
    else if (card === "grant" || card === "programme") parts.current?.scrollIntoView({ block: "start" })
    if (content) return
    fetchContent().then(setContent, () => setFailed(true))
    // Only when a card is asked for: choosing a tab on it is not that
  }, [asked])

  // A programme's sheet takes over from the card
  const leave = (event: MouseEvent) => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) dialog.current?.close()
  }

  return (
    <DialogShell
      dialog={dialog}
      scroller={scroller}
      icon={TermIcon}
      weight={termWeight(shown)}
      label={name}
      labelledBy="term-card-title"
      address={cardAddress(card)}
      answers={answers.join(" ")}
      bodyClassName="flex flex-col gap-5"
      // Its tabs are of different lengths, and what is above them stays where it is as you move between them
      fromTop={card === "round" || ofAward}
      onClose={() => {
        // An address that asks for a card has had it
        if (termInHash(location.hash)) {
          history.replaceState(history.state, "", location.pathname + location.search)
        }
      }}
    >
      <h2
        ref={title}
        id="term-card-title"
        tabIndex={-1}
        className="font-heading text-2xl font-bold tracking-tight outline-none"
      >
        {question}
      </h2>

      {card === "round" && (
        <RoundAnswer stage={stage} onStage={(next) => onView({ card, stage: next })} stages={parts} />
      )}

      {ofAward && (
        <>
          <div className="flex flex-col gap-4 text-sm">
            <p className="text-lg/snug font-semibold text-pretty">
              <Terms>{AWARD.answer}</Terms>
            </p>
            <AwardParts />
            <p className="text-muted-foreground">
              {AWARD.text}
            </p>
          </div>
          <div ref={parts} className="scroll-mt-4 border-t pt-5">
            <Tabs value={part} onValueChange={(value) => onView({ card: value as CardId })} className="flex-col gap-5">
              <TabsList aria-label="The two parts of an Award" className="h-10 w-full">
                {tabs
                  .filter(({ id }) => id !== "award")
                  .map(({ id, tab, icon: TabIcon }) => (
                    <TabsTrigger key={id} value={id}>
                      <TabIcon aria-hidden="true" weight={termWeight(id)} className="text-highlight" />
                      {tab}
                    </TabsTrigger>
                  ))}
              </TabsList>

              <TabsContent value="grant" className="flex flex-col gap-4">
                <h3 className="font-heading text-xl font-bold">{GRANT.question}</h3>
                <p className="text-base/snug font-semibold text-pretty">
                  <Terms>{GRANT.answer}</Terms>
                </p>
                <p className="text-muted-foreground">
                  <Terms>{GRANT.text}</Terms>
                </p>
                {content ? (
                  <ul className="divide-y rounded-xl border bg-card px-4">
                    {content.grants.map(({ id, name, minimum, maximum, duration }) => (
                      <li key={id} className="flex flex-wrap justify-between gap-x-4 py-2.5">
                        <span className="font-semibold">{grantName(name)}</span>
                        <span className="tabular-nums">
                          {grantAmount(minimum, maximum)}
                        </span>
                        {!spendWithin && duration && (
                          <span className="w-full text-muted-foreground">{fill(GRANT.duration_text, { duration })}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Waiting failed={failed} what="the Grants and how much they pay" />
                )}
                {spendWithin && (
                  <p className="flex items-start gap-2.5 font-semibold">
                    <CalendarBlankIcon
                      aria-hidden="true"
                      weight="bold"
                      className="mt-0.5 size-4 shrink-0 text-highlight"
                    />
                    {fill(GRANT.duration_text, { duration: spendWithin })}.
                  </p>
                )}
                <a
                  className={cn(CARD_LINK, "flex items-center justify-between gap-3 px-4 py-3")}
                  href={BUDGET_GUIDE}
                >
                  <span className="flex flex-col">
                    <span className="font-semibold">{GRANT.budget_title}</span>
                    <span className="text-muted-foreground">{GRANT.budget_text}</span>
                  </span>
                  <ArrowRightIcon
                    aria-hidden="true"
                    weight="bold"
                    className="size-4 shrink-0 text-highlight"
                  />
                </a>
              </TabsContent>

              <TabsContent value="programme" className="flex flex-col gap-4">
                <h3 className="font-heading text-xl font-bold">{PROGRAMME.question}</h3>
                <p className="text-base/snug font-semibold text-pretty">
                  <Terms>{PROGRAMME.answer}</Terms>
                </p>
                <p className="text-muted-foreground">
                  <Terms>{PROGRAMME.text}</Terms>
                </p>
                {content ? (
                  <>
                    <ProgrammeList
                      title={PROGRAMME.general_title}
                      note={PROGRAMME.general_text}
                      programmes={content.programmes.filter((programme) => programme.alwaysRunning)}
                      onOpen={leave}
                    />
                    <ProgrammeList
                      title={PROGRAMME.focused_title}
                      note={PROGRAMME.focused_text}
                      programmes={content.programmes.filter((programme) => !programme.alwaysRunning)}
                      onOpen={leave}
                    />
                    {content.services.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <h3 className="font-heading text-base font-bold">{PROGRAMME.services_title}</h3>
                        <p className="text-muted-foreground">
                          <Terms>{PROGRAMME.services_text}</Terms>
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
            </Tabs>
          </div>
        </>
      )}

      {!ofAward && card !== "round" && (
        <Tabs value={card} onValueChange={(value) => onView({ card: value as CardId })} className="flex-col gap-5">
          <TabsList aria-label="Choose what to explain" className="h-10 w-full">
            {tabs.map(({ id, tab }) => (
              <TabsTrigger key={id} value={id}>
                {tab}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="social-entrepreneur" className="flex flex-col gap-4">
            <p className="text-lg/snug font-semibold text-pretty">
              <Terms>{ENTREPRENEUR.answer}</Terms>
            </p>
            <Pair parts={WHO} current="social-entrepreneur" />
            <p className="text-muted-foreground">
              {ENTREPRENEUR.text}
            </p>
            <p className="text-muted-foreground">
              <Terms>{ENTREPRENEUR.applying_text}</Terms>
            </p>
          </TabsContent>

          <TabsContent value="social-venture" className="flex flex-col gap-4">
            <p className="text-lg/snug font-semibold text-pretty">
              <Terms>{VENTURE.answer}</Terms>{" "}
              <q cite={VENTURE.quote_url}>{VENTURE.quote}</q>
              .
            </p>
            <p className="text-muted-foreground">
              <Terms>{withLinks(VENTURE.text)}</Terms>
            </p>
            <Pair parts={WHO} current="social-venture" />
            <div className="flex flex-col gap-2">
              <p><Terms>{VENTURE.needs_title}</Terms></p>
              <ul className="flex list-disc flex-col gap-1 pl-5 font-semibold marker:text-highlight">
                {VENTURE.needs.map(({ text }) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
            <p className="text-muted-foreground">
              <Terms>{VENTURE.idea_text}</Terms>
            </p>
            <p className="text-muted-foreground">
              {VENTURE.legal_structure_text}
            </p>
          </TabsContent>
        </Tabs>
      )}
    </DialogShell>
  )
}
