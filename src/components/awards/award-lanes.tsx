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
  roundTitle,
  type Catalogue,
  type RoundGroup,
} from "@lib/awards"
import { cn } from "@lib/utils"
import type { CurrentProgramme } from "@lib/programmes-runtime"
import { AwardQuestions, AwardStatement } from "./award-terms"
import { HowApplyingWorks } from "./application-stages"
import { AwardsSidebarExtras, OneToOneButton, type InfoSession } from "./awards-sidebar"
import { AwardRow, RoundBlock } from "./round-block"
import { weekdayDate } from "./round-apply-button"
import { RoundsTimeline } from "./rounds-timeline"
import { RoundsContext } from "./rounds-context"
import { StartApplication } from "./start-application"

const COPY = {
  title: "Awards",
  rule: "Choose a round and make one application in it. We consider you for every award in that round you qualify for, and match you to one. The awards in a round share its places. You can only apply in one open round at a time, so if two are open, choose one.",
  full: "These rounds have had all the applications they take, so they closed early. Awards with a next round are also listed under Opening soon.",
  soon: "Not open yet. You can check your eligibility once the round opens.",
}

// One sentence for where the rounds stand: what is open and when it closes, and what opens next
function roundsStatus(available: RoundGroup[], upcoming: RoundGroup[]) {
  const within = (days: number) => (days ? `in ${plural(days, "day")}` : "today")
  const open = available[0]?.round
  const next = upcoming[0]?.round
  const opens = next
    ? `The ${roundTitle(next)} round opens on ${weekdayDate(next.opens)}, ${within(getRoundStatus(next).days)}.`
    : ""
  if (open) {
    const closes = `closes ${within(getRoundStatus(open).days)}`
    const text =
      available.length > 1
        ? `${plural(available.length, "round")} are open. The ${roundTitle(open)} round closes first, ${within(getRoundStatus(open).days)}.`
        : `The ${roundTitle(open)} round is open and ${closes}.`
    return { tone: "open" as const, text: next ? `${text} ${opens}` : text }
  }
  if (next) return { tone: "soon" as const, text: opens }
  return {
    tone: "none" as const,
    text: "Nothing is open or planned right now.",
  }
}

const STATUS_DOT = {
  open: "bg-emerald-400",
  soon: "bg-amber-400",
  none: "bg-muted-foreground/60",
}

interface Props {
  catalogue: Catalogue
  sessions: InfoSession[]
  /** The support services the programmes offer, by name. */
  services: string[]
  /** The programmes that haven't closed. */
  programmes: CurrentProgramme[]
  children: React.ReactNode
}

export default function AwardsPage({ catalogue, children, sessions, services, programmes }: Props) {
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
          className="size-9 shrink-0 text-primary sm:size-11"
        />
        <h1
          id="awards-lane"
          className="font-heading text-4xl leading-none font-bold tracking-tight sm:text-5xl"
        >
          {COPY.title}
        </h1>
      </div>
      <AwardStatement />
      <AwardQuestions awards={catalogue.awards} programmes={programmes} services={services} />
      <p className="max-w-prose border-t pt-4 text-sm text-muted-foreground">{COPY.rule}</p>
      <div className="flex flex-col gap-4 pt-3">
        <p role="status" className="flex items-start gap-2.5 text-base/snug font-semibold">
          <span
            aria-hidden="true"
            className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", STATUS_DOT[status.tone])}
          />
          {status.text}
        </p>
        <div className="flex flex-col gap-2">
          <StartApplication groups={groups} />
          <HowApplyingWorks />
          <OneToOneButton />
        </div>
      </div>
    </header>
  )

  const content = (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <LaneFilter
          label="Filter by programme"
          value={group}
          onChange={setGroup}
          allLabel="All programmes"
          options={optionsFor("programme")}
        />
        <LaneFilter
          label="Filter by grant"
          value={grant}
          onChange={setGrant}
          allLabel="All grants"
          options={optionsFor("grant")}
        />
        <label
          htmlFor="show-past"
          className="flex cursor-pointer items-center gap-2 px-1 text-sm font-normal"
        >
          <Switch id="show-past" checked={showPast} onCheckedChange={setShowPast} size="sm" />
          Show past rounds
        </label>
        <Tabs
          value={view}
          onValueChange={(value) => setView(value === "timeline" ? "timeline" : "list")}
          className="ml-auto"
        >
          <TabsList aria-label="How to show the awards">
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
            title="Full this round"
            description={COPY.full}
            rounds={fullRounds}
          />

          {showPast && (
            <LaneSection
              tone="past"
              title="Past rounds"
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
                    title="No round to apply in yet"
                    count={noRound.length}
                    unit="award"
                  />
                </h2>
                <p className="max-w-prose text-sm text-muted-foreground">
                  These awards have no open or planned round right now.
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
              {catalogue.awards.length
                ? "Nothing matches these filters. Try another grant or programme."
                : "No rounds are listed yet. Check back for new dates."}
            </p>
          )}
        </div>
      )}
    </>
  )

  // The introduction and what helps people decide sit in a column beside the rounds. On narrow
  // screens the rounds come first and the extras follow them.
  return (
    <RoundsContext.Provider value={everyRound}>
      <section
        aria-labelledby="awards-lane"
        className="flex flex-col gap-10 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-x-12"
      >
        <div className="contents lg:flex lg:flex-col lg:gap-10">
          <div className="order-1">{header}</div>
          <div className="order-3">
            <AwardsSidebarExtras sessions={sessions}>{children}</AwardsSidebarExtras>
          </div>
        </div>
        <div id="timeline" className="order-2 flex min-w-0 scroll-mt-6 flex-col gap-6">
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
      {title}
      <span className="font-sans text-sm font-normal text-muted-foreground tabular-nums">
        {plural(count, unit)}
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
          <SectionTitle tone={tone} title={title} count={rounds.length} unit="round" />
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">{description}</p>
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
