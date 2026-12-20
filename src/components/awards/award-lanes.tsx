import { createContext, useContext, useEffect, useState } from "react"
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight"
import { ChartBarHorizontalIcon } from "@phosphor-icons/react/dist/ssr/ChartBarHorizontal"
import { ListBulletsIcon } from "@phosphor-icons/react/dist/ssr/ListBullets"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"

import {
  AwardsTimeline,
  TimelineLegend,
  statusText,
  type TimelineRound,
} from "./awards-timeline"
import { AwardsSidebarExtras, type InfoSession } from "./awards-sidebar"
import { HowApplyingWorks } from "./application-stages"
import { RoundProgress } from "./round-progress"
import { LinkButton } from "./link-button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { InfoIcon } from "@phosphor-icons/react/dist/ssr/Info"
import { ListChecksIcon } from "@phosphor-icons/react/dist/ssr/ListChecks"
import { SHEET_LINK } from "./sheet-link"
import { grantName, programmeName } from "@lib/names"
import {
  applicationsLeft,
  capacityTier,
  formatMoney,
  formatShortDate,
  getRoundStatus,
  groupRounds,
  isNearlyFull,
  plural,
  roundTitle as titleOf,
  type Award,
  type AwardRound,
  type Catalogue,
  type RoundGroup,
} from "@lib/awards"
import { cn } from "@lib/utils"

// Where every "apply" button on the page leads.
export interface AwardsCta {
  label: string
  href: string
  // A line under the main button, such as saying no account is needed.
  note?: string
}

const CtaContext = createContext<AwardsCta | null>(null)

const COPY = {
  title: "Awards",
  rule: "Grants you don't pay back, with support alongside them. Choose a round and make one application in it. We consider you for every award in that round you qualify for, and match you to one. The awards in a round share its places. You can only apply in one open round at a time, so if two are open, choose one.",
  full: "These rounds have had all the applications they take, so they closed early. Awards with a next round are also listed under Opening soon.",
  soon: "Not open yet. Check your eligibility now, and apply once the round opens.",
}

interface Props {
  catalogue: Catalogue
  sessions: InfoSession[]
  cta: AwardsCta
  children: React.ReactNode
}

export default function AwardsPage({ catalogue, cta, children, sessions }: Props) {
  const [view, setView] = useState<LaneView>("timeline")
  const [group, setGroup] = useState("all")
  const [grant, setGrant] = useState("all")
  const [showPast, setShowPast] = useState(false)

  // Direct links may arrive before this client-only island has replaced its fallback.
  useEffect(() => {
    const target = location.hash.slice(1)
    if (target === "how-applying-works") document.getElementById(target)?.click()
    else if (["apply", "our-award-winners", "application-assistance"].includes(target)) {
      document.getElementById(target)?.scrollIntoView({ behavior: "instant" })
    }
  }, [])

  const matching = catalogue.awards.filter(
    (award) =>
      (group === "all" || award.programme.id === group) &&
      (grant === "all" || award.grant.id === grant),
  )
  const { groups, available, upcoming, fullRounds, pastRounds, noRound } = groupRounds({
    rounds: catalogue.rounds,
    awards: matching,
  })
  const optionsFor = (key: "programme" | "grant") =>
    Array.from(
      new Map(catalogue.awards.map((a) => [a[key].id, a[key].name])),
      ([value, label]) => ({ value, label }),
    )
  const status =
    available.length > 0
      ? `${plural(available.length, "round")} open now${
          upcoming.length > 0 ? `, ${upcoming.length} opening soon` : ""
        }.`
      : upcoming.length > 0
        ? `Nothing is open right now. ${plural(upcoming.length, "round")} opening soon.`
        : "Nothing is open or planned right now."

  const header = (
    <header className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <MedalIcon weight="fill" aria-hidden="true" className="size-6 shrink-0 text-primary" />
        <h1 id="awards-lane" className="font-heading text-2xl font-semibold tracking-tight">
          {COPY.title}
        </h1>
      </div>
      <p className="max-w-prose text-sm text-muted-foreground">{COPY.rule}</p>
      <p role="status" className="text-sm font-medium">
        {status}
      </p>
      <div className="flex flex-col items-start gap-2">
        <LinkButton href={cta.href}>{cta.label}</LinkButton>
        {cta.note && <p className="max-w-prose text-sm text-muted-foreground">{cta.note}</p>}
        <HowApplyingWorks className="text-sm text-muted-foreground hover:text-foreground" />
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
            <TabsTrigger value="list">
              <ListBulletsIcon />
              List
            </TabsTrigger>
            <TabsTrigger value="timeline">
              <ChartBarHorizontalIcon />
              Timeline
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {view === "timeline" ? (
        <TimelineView groups={groups} showPast={showPast} />
      ) : (
        <div className="flex flex-col gap-10">
          <LaneSection
            tone="open"
            title="Open now"
            description="Rounds taking applications today."
            rounds={available}
          />
          <LaneSection
            tone="soon"
            title="Opening soon"
            description={
              upcoming.every(({ round }) => round.supportsDrafts)
                ? "Not open yet. Check your eligibility now, and start a draft once the round opens."
                : COPY.soon
            }
            rounds={upcoming}
          />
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
    <CtaContext.Provider value={cta}>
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
        <div className="order-2 flex min-w-0 flex-col gap-6">{content}</div>
      </section>
    </CtaContext.Provider>
  )
}

type LaneView = "list" | "timeline"

// The same rounds as the list, laid out by date. Select a round to see its awards.
function TimelineView({ groups, showPast }: { groups: RoundGroup[]; showPast: boolean }) {
  const [picked, setPicked] = useState<string>()
  const all: TimelineRound[] = groups.map(({ round, rows }) => {
    const status = getRoundStatus(round)
    return {
      round,
      awards: rows.length,
      eligible: true,
      past: status.state === "closed" && !status.full,
    }
  })
  const visible = all.filter((r) => showPast || !r.past)

  // A round opens in a sheet when it's chosen, so it's always clear what was selected.
  const selected = groups.find((r) => r.round.roundId === picked)

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-prose text-sm text-muted-foreground">
        Each bar is the time a round takes applications. Select a round to see its awards.
      </p>
      <TimelineLegend unavailable={false} />
      <AwardsTimeline
        rounds={visible}
        axisRounds={all}
        selectedId={selected?.round.roundId}
        onSelect={setPicked}
      />
      <Sheet
        open={selected !== undefined}
        onOpenChange={(open) => {
          if (!open) setPicked(undefined)
        }}
      >
        <SheetContent
          className="data-[side=right]:w-full gap-0 data-[side=right]:sm:max-w-xl"
          onClickCapture={(event) => {
            if (event.target instanceof Element && event.target.closest("a")) setPicked(undefined)
          }}
        >
          {selected && <RoundDetail group={selected} />}
        </SheetContent>
      </Sheet>
    </div>
  )
}

// A round chosen on the timeline, with its awards. It's the same round card as in the list.
function RoundDetail({ group }: { group: RoundGroup }) {
  const { round } = group
  const status = getRoundStatus(round)
  const state = status.full ? "full" : status.state
  return (
    <>
      <SheetHeader className="gap-1 border-b p-6 pr-14">
        <SheetTitle className="text-2xl font-semibold tracking-tight">
          {titleOf(round)} round
        </SheetTitle>
        <SheetDescription className="text-base">{statusText(round)}</SheetDescription>
      </SheetHeader>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <RoundBlock group={group} state={state} hideTitle />
      </div>
    </>
  )
}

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

// A round and the awards in it. A round has one pool of places that all its awards share, so the
// places are shown once, on the round, and not repeated on every award.
function RoundBlock({
  group,
  state,
  hideTitle = false,
}: {
  group: RoundGroup
  state: "open" | "upcoming" | "full" | "closed"
  // Leaves the round's name to whatever surrounds the card, such as a sheet's title.
  hideTitle?: boolean
}) {
  const { round, rows } = group
  const total = round.awardIds.length

  // A round of invite-only awards has nothing to apply for.
  const inviteOnly = rows.every((award) => award.access === "invite-only")
  const past = state === "closed"
  const nearlyFull = state === "open" && isNearlyFull(round)
  const when =
    state === "full"
      ? "Round full"
      : past
        ? `Closed ${formatShortDate(round.closes)}`
        : state === "open"
          ? `Closes ${formatShortDate(round.closes)}`
          : `Opens ${formatShortDate(round.opens)}`
  return (
    <section
      aria-labelledby={`round-${state}-${round.roundId}`}
      className="flex flex-col overflow-hidden rounded-xl border bg-card"
    >
      <div className="flex flex-col gap-2 bg-muted/40 px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h3
            id={`round-${state}-${round.roundId}`}
            className={cn(
              "font-heading text-base font-medium text-balance",
              hideTitle && "sr-only",
            )}
          >
            {titleOf(round)} round
          </h3>
          <span
            className={cn(
              "text-sm tabular-nums",
              nearlyFull ? "font-medium text-destructive" : "text-muted-foreground",
            )}
          >
            {when}
          </span>
        </div>
        {state !== "closed" && round.applicationLimit > 0 && (
          <ApplicationsMeter round={round} state={state === "upcoming" ? "upcoming" : "open"} />
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="max-w-prose text-xs text-muted-foreground">
            {past
              ? `${total === 1 ? "This round held one award" : `${total} awards shared this round's places`}. It received ${round.applicationsReceived} of ${round.applicationLimit} applications.`
              : `${total === 1 ? "This round holds one award." : `${total} awards share this round's places, so any of them can fill it.`} ${
                  inviteOnly
                    ? `${total === 1 ? "This award is" : "These awards are"} by invitation only. We contact the social ventures we'd like to invite.`
                    : ""
                }`}
          </p>
          {(state === "open" || state === "upcoming") && !inviteOnly && (
            <RoundApplyButton round={round} />
          )}
        </div>
        {(past || state === "full") && (
          <div className="border-t pt-3">
            <RoundProgress round={round} />
          </div>
        )}
      </div>
      <ul className="divide-y border-t">
        {rows.map((row) => (
          <li key={row.id}>
            <AwardRow award={row} />
          </li>
        ))}
      </ul>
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

// The way into applying for a round. Awards in a round are applied for together, so the button
// belongs to the round. Every button leads to the same place, set by the page.
function RoundApplyButton({ round, size = "sm" }: { round: AwardRound; size?: "sm" | "default" }) {
  const cta = useContext(CtaContext)!
  return (
    <LinkButton href={cta.href} size={size} aria-label={`${cta.label}: ${titleOf(round)} round`}>
      {cta.label}
    </LinkButton>
  )
}

function AwardRow({ award }: { award: Award }) {
  const { grant, programme } = award
  const href = `/awards/${award.id}`
  const link = cn(SHEET_LINK, "hover:text-foreground")
  return (
    <div className="relative flex flex-col gap-2 px-5 py-3.5">
      <div className="grid gap-x-4 gap-y-1 sm:grid-cols-[1fr_auto]">
        <a
          href={href}
          data-award-sheet={award.id}
          className="group/row flex min-w-0 items-start gap-2.5 rounded-md text-left after:absolute after:inset-0 hover:text-primary"
        >
          <CaretRightIcon
            aria-hidden="true"
            className="mt-1 size-3.5 shrink-0 text-muted-foreground motion-safe:transition-transform group-hover/row:translate-x-0.5"
          />
          <span className="font-heading text-base font-medium">{award.name}</span>
          {award.access === "invite-only" && <Badge variant="outline">By invitation</Badge>}
        </a>
        <span className="pl-6 text-sm font-medium tabular-nums sm:pl-0 sm:text-right">
          {award.minimum ? `${formatMoney(award.minimum)} to ` : "Up to "}
          {formatMoney(award.maximum)}
        </span>
      </div>
      <div className="pointer-events-none relative flex flex-wrap items-start gap-x-3 gap-y-1 pl-6 text-sm text-muted-foreground *:pointer-events-auto">
        <a href={`/awards/grants/${grant.id}`} data-grant-sheet={grant.id} className={link}>
          {grantName(grant.name)}
          <InfoIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="sr-only">. See how much it pays and what it's for</span>
        </a>
        <a
          href={`/awards/programmes/${programme.id}`}
          data-programme-sheet={programme.id}
          className={link}
        >
          {programmeName(programme.name)}
          <InfoIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="sr-only">. See what this programme offers</span>
        </a>
        <a
          href={`${href}#eligibility`}
          data-award-sheet={award.id}
          data-sheet-tab="eligibility"
          className={cn(link, "sm:ml-auto")}
        >
          Eligibility criteria
          <ListChecksIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="sr-only">. See who can apply for the {award.name}</span>
        </a>
      </div>
    </div>
  )
}

// The colour of each dash, by which third of the round's applications it stands for.
const dashColour = (index: number, total: number) =>
  index < total / 3 ? "bg-emerald-500" : index < (total * 2) / 3 ? "bg-amber-500" : "bg-destructive"

// Rounds that take more applications than this share dashes, so each one stands for several.
const MAX_DASHES = 200

// How full a round is, with one dash for each application it takes, up to MAX_DASHES. Dashes fill
// from the left as applications arrive: the first third are green, the second amber and the last red, so the
// colour shows how far along the round is.
function ApplicationsMeter({ round, state }: { round: AwardRound; state: "open" | "upcoming" }) {
  if (state === "upcoming") {
    return (
      <span className="text-xs text-muted-foreground sm:col-span-2">
        Takes up to {round.applicationLimit} applications
      </span>
    )
  }
  const total = Math.min(round.applicationLimit, MAX_DASHES)
  // A full round has lost its urgency, so it drops the colours and shows as plainly full.
  const isFull = round.applicationsReceived >= round.applicationLimit
  const label = isFull
    ? `Full: all ${round.applicationLimit} applications received`
    : `${applicationsLeft(round)} of ${round.applicationLimit} applications left`
  const received = Math.min(round.applicationsReceived, round.applicationLimit)
  // A round that has started shows at least one dash, and only a full round fills them all.
  const filled =
    received === 0
      ? 0
      : received >= round.applicationLimit
        ? total
        : Math.min(total - 1, Math.max(1, Math.round((received / round.applicationLimit) * total)))
  return (
    <span className="flex flex-col gap-1.5 sm:col-span-2">
      <span
        role="img"
        aria-label={label}
        className="grid h-2"
        style={{
          gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))`,
          gap: total > 100 ? "min(1px, 0.2%)" : "min(2px, 0.5%)",
        }}
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "rounded-[1px]",
              i < filled ? (isFull ? "bg-muted-foreground/50" : dashColour(i, total)) : "bg-muted",
            )}
          />
        ))}
      </span>
      <span
        className={cn(
          "text-xs tabular-nums",
          !isFull && capacityTier(round) === "low"
            ? "font-medium text-destructive"
            : "text-muted-foreground",
        )}
      >
        {label}
      </span>
    </span>
  )
}
