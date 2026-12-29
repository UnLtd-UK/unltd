import { useEffect, useState } from "react"
import { ChartBarHorizontalIcon } from "@phosphor-icons/react/dist/ssr/ChartBarHorizontal"
import { ListBulletsIcon } from "@phosphor-icons/react/dist/ssr/ListBullets"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  getRoundStatus,
  groupRounds,
  plural,
  type Catalogue,
  type RoundGroup,
} from "@lib/awards"
import { Terms } from "@/components/glossary/terms"
import { cn } from "@lib/utils"
import type { TermCardData } from "@lib/term-cards"
import { AwardIntro, AwardQuestions } from "./award-terms"
import { HowApplyingWorks } from "./how-applying-works"
import { AwardsSidebarExtras, OneToOneButton, type InfoSession } from "./awards-sidebar"
import { AwardRow, RoundBlock } from "./round-block"
import { weekdayDate } from "./round-apply-button"
import { RoundsTimeline } from "./rounds-timeline"
import { RoundsContext } from "./rounds-context"
import { StartApplication, type RoundsStatus } from "./start-application"

const COPY = {
  title: "Awards",
  rounds: [
    "Each Round runs from the start date and time of the Application Stage until the end date and time of the Decision Stage.",
    "You make one application in a Round, and you can only apply in one open Round at a time.",
    "We consider you for all the Awards in the Round. If you're successful, we match you to the most appropriate one, for example Starting Up, Climate Action or Scaling Up.",
    "Each Round takes a limited number of applications in total, across all its Awards. Once it's full, it closes early.",
  ],
  timeline:
    "On the timeline, each coloured bar is one of the four Round Stages. Select a Round to see its Awards.",
  full: "These Rounds have had all the applications they take, so they closed early. Awards with a next Round are also listed under Opening soon.",
  soon: "Not open yet. You can check your eligibility once the Round opens.",
}

// Where the rounds stand, in the few words that fit on the eligibility button
function roundsStatus(available: RoundGroup[], upcoming: RoundGroup[]): RoundsStatus | undefined {
  const open = available[0]?.round
  if (open) {
    const { days } = getRoundStatus(open)
    // Each half is kept whole, so that a narrow button can only break the line between them
    const whole = (words: string) => words.replaceAll(" ", "\u00a0")
    const closes = `closes ${days ? `in ${plural(days, "day")}` : "today"}`
    return {
      tone: "open",
      text:
        available.length > 1
          ? `${whole(`${available.length} Rounds open,`)} ${whole(`first ${closes}`)}`
          : `${whole("1 Round open,")} ${whole(closes)}`,
    }
  }
  const next = upcoming[0]?.round
  if (next) return { tone: "soon", text: `Next Round opens ${weekdayDate(next.opens)}` }
}

interface Props {
  catalogue: Catalogue
  sessions: InfoSession[]
  /** What the "What is a …?" cards say about the grants, programmes and services. */
  cards: TermCardData
  /** The line under the page's title, the same as the header menu's. */
  subtitle?: string
  children: React.ReactNode
}

export default function AwardsPage({
  catalogue,
  children,
  sessions,
  cards,
  subtitle,
}: Props) {
  const [view, setView] = useState<LaneView>("timeline")
  const [group, setGroup] = useState("all")
  const [grant, setGrant] = useState("all")
  const [showPast, setShowPast] = useState(false)

  // Direct links may arrive before this client-only island has replaced its fallback.
  useEffect(() => {
    const target = location.hash.slice(1)
    if (target === "how-applying-works") document.getElementById(target)?.click()
    else if (["our-award-winners", "application-assistance"].includes(target)) {
      document.getElementById(target)?.scrollIntoView({ behavior: "instant" })
    }
  }, [])

  // The status bar's "See the full timeline" asks for the timeline, whichever view is showing, and
  // needs to know when there is one to go to
  useEffect(() => {
    window.dispatchEvent(new Event("awards:timeline-ready"))
    const show = () => setView("timeline")
    window.addEventListener("awards:show-timeline", show)
    return () => window.removeEventListener("awards:show-timeline", show)
  }, [])

  const matching = catalogue.awards.filter(
    (award) =>
      (group === "all" || award.programme.id === group) &&
      (grant === "all" || award.grant.id === grant),
  )
  // Every round, whatever the filters leave showing, for the rounds that wait for the one before them
  const everyRound = groupRounds(catalogue).groups.map(({ round }) => round)
  const { groups, available, upcoming, fullRounds, pastRounds, noRound } = groupRounds({
    rounds: catalogue.rounds,
    awards: matching,
  })
  const optionsFor = (key: "programme" | "grant") =>
    Array.from(
      new Map(catalogue.awards.map((a) => [a[key].id, a[key].name])),
      ([value, label]) => ({ value, label }),
    )
  const status = roundsStatus(available, upcoming)

  const header = (
    <header className="flex flex-col gap-3">
      <div className="flex items-center gap-3.5">
        <MedalIcon
          weight="fill"
          aria-hidden="true"
          className="-ml-1.5 size-9 shrink-0 text-primary sm:size-11"
        />
        <h1
          id="awards-lane"
          className="font-heading text-4xl leading-none font-bold tracking-tight sm:text-5xl"
        >
          {COPY.title}
        </h1>
      </div>
      <AwardIntro subtitle={subtitle} />
      {/* First, as it explains the words that the questions and the timeline use */}
      <HowApplyingWorks />
      <AwardQuestions cards={cards} />
      <div className="flex flex-col gap-3 pt-3">
        <StartApplication groups={groups} status={status} />
        <OneToOneButton />
      </div>
    </header>
  )

  const content = (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <LaneFilter
          label="Filter by Programme"
          value={group}
          onChange={setGroup}
          allLabel="All Programmes"
          options={optionsFor("programme")}
        />
        <LaneFilter
          label="Filter by Grant"
          value={grant}
          onChange={setGrant}
          allLabel="All Grants"
          options={optionsFor("grant")}
        />
        <label
          htmlFor="show-past"
          className="flex cursor-pointer items-center gap-2 px-1 text-sm font-normal"
        >
          <Switch id="show-past" checked={showPast} onCheckedChange={setShowPast} size="sm" />
          Show past Rounds
        </label>
        <Tabs
          value={view}
          onValueChange={(value) => setView(value === "timeline" ? "timeline" : "list")}
          className="ml-auto"
        >
          <TabsList aria-label="How to show the Awards">
            <TabsTrigger value="timeline">
              <ChartBarHorizontalIcon />
              Timeline
            </TabsTrigger>
            <TabsTrigger value="list">
              <ListBulletsIcon />
              List
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex max-w-prose flex-col gap-3 text-sm text-muted-foreground">
        <Terms>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-primary">
            {COPY.rounds.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          {view === "timeline" && <p>{COPY.timeline}</p>}
        </Terms>
      </div>

      {view === "timeline" ? (
        <RoundsTimeline groups={groups} showPast={showPast} />
      ) : (
        <div className="flex flex-col gap-10">
          <LaneSection
            tone="open"
            title="Open now"
            description="Rounds taking applications today."
            rounds={available}
          />
          <LaneSection tone="soon" title="Opening soon" description={COPY.soon} rounds={upcoming} />
          <LaneSection
            tone="full"
            title="Full this Round"
            description={COPY.full}
            rounds={fullRounds}
          />

          {showPast && (
            <LaneSection
              tone="past"
              title="Past Rounds"
              description="Rounds that have closed, and where each one has got to."
              rounds={pastRounds}
            />
          )}

          {noRound.length > 0 && (
            <section aria-labelledby="section-none" className="flex flex-col">
              <div className="flex flex-col gap-1 pb-3">
                <h2 id="section-none">
                  <SectionTitle
                    tone="unavailable"
                    title="No Round to apply in yet"
                    count={noRound.length}
                    unit="Award"
                  />
                </h2>
                <p className="max-w-prose text-sm text-muted-foreground">
                  <Terms>These Awards have no open or planned Round right now.</Terms>
                </p>
              </div>
              <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                {noRound.map((row) => (
                  <li key={row.id}>
                    <AwardRow award={row} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {matching.length === 0 && (
            <p className="py-6 text-sm text-muted-foreground">
              <Terms>
                {catalogue.awards.length
                  ? "Nothing matches these filters. Try another Grant or Programme."
                  : "No Rounds are listed yet. Check back for new dates."}
              </Terms>
            </p>
          )}
        </div>
      )}
    </>
  )

  // The introduction and what helps people decide sit in a column beside the rounds. On narrow
  // screens the rounds come first and the extras follow them. The columns are the page's own
  // (AwardsPage.astro), which puts the frequently asked questions under the rounds.
  return (
    <RoundsContext.Provider value={everyRound}>
      <section aria-labelledby="awards-lane" className="contents">
        <div className="contents lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-10">
          <div className="order-1">{header}</div>
          <div className="order-3">
            <AwardsSidebarExtras sessions={sessions}>{children}</AwardsSidebarExtras>
          </div>
        </div>
        <div id="timeline" className="order-2 flex min-w-0 scroll-mt-6 flex-col gap-6 lg:col-start-2 lg:row-start-1">
          {content}
        </div>
      </section>
    </RoundsContext.Provider>
  )
}

type LaneView = "list" | "timeline"

const TONES = {
  open: "bg-emerald-500",
  soon: "bg-amber-500",
  full: "bg-muted-foreground/50",
  unavailable: "border-2 border-muted-foreground/40",
  past: "bg-muted-foreground/30",
} as const

// The title of a section of the list: a dot for its status, the name and how many it holds.
function SectionTitle({
  tone,
  title,
  count,
  unit,
}: {
  tone: keyof typeof TONES
  title: string
  count: number
  unit: string
}) {
  return (
    <span className="flex items-center gap-2.5 font-heading text-lg font-semibold tracking-tight">
      <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", TONES[tone])} />
      <span>
        <Terms>{title}</Terms>
      </span>
      <span className="font-sans text-sm font-normal text-muted-foreground tabular-nums">
        <Terms passive>{plural(count, unit)}</Terms>
      </span>
    </span>
  )
}

// A section of the list: open now, opening soon or full. It's a clear step up from the round
// headers inside it, so it's easy to see which rounds are in which state.
function LaneSection({
  tone,
  title,
  description,
  rounds,
}: {
  tone: "open" | "soon" | "full" | "past"
  title: string
  description: string
  rounds: RoundGroup[]
}) {
  if (rounds.length === 0) return null
  const id = `section-${tone}`
  return (
    <section aria-labelledby={id} className="flex flex-col">
      <div className="flex flex-col gap-1 pb-3">
        <h2 id={id}>
          <SectionTitle tone={tone} title={title} count={rounds.length} unit="Round" />
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">
          <Terms>{description}</Terms>
        </p>
      </div>
      <div className="flex flex-col gap-4">
        {rounds.map((g) => (
          <RoundBlock
            key={g.round.roundId}
            group={g}
            state={
              tone === "soon"
                ? "upcoming"
                : tone === "open"
                  ? "open"
                  : tone === "past"
                    ? "closed"
                    : "full"
            }
          />
        ))}
      </div>
    </section>
  )
}

function LaneFilter({
  label,
  value,
  onChange,
  allLabel,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  allLabel: string
  options: { value: string; label: string }[]
}) {
  const items = [{ value: "all", label: allLabel }, ...options]
  return (
    <Select items={items} value={value} onValueChange={(v) => onChange(v ?? "all")}>
      <SelectTrigger size="sm" aria-label={label} className="max-w-full bg-background">
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        className="w-max max-w-[90vw] min-w-(--anchor-width)"
      >
        <SelectGroup>
          {items.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
