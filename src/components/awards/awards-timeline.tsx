import { useEffect, useMemo, useRef, useState } from "react"
import { CalendarDotIcon } from "@phosphor-icons/react/dist/ssr/CalendarDot"
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck"

import { Button } from "@/components/ui/button"
import {
  applicationsLeft,
  capacityTier,
  getRoundPhase,
  getRoundStatus,
  isNearlyFull,
  plural,
  roundTitle,
  type AwardRound,
} from "@/lib/awards"
import { cn } from "@/lib/utils"
import { currentTime, formatShortDate, londonDay as dayOf } from "@lib/site-status"

// A round on the timeline, with what the person needs to know about it at a glance.
export interface TimelineRound {
  round: AwardRound
  // Whether the round has closed and is only here for the record.
  past?: boolean
  awards: number
}

const DAY_MS = 86400000
const PX_PER_DAY = 4.5
// The space inside a round card. Bars are offset by it, so they sit exactly on their dates.
const CARD_PAD = 20
// About how wide a character of the small dates under each bar is.
const CHAR_WIDTH = 6
// The soft amber of the site's buttons and logo, a little lighter, which the round cards are made of.
const AMBER = "oklch(0.83 0.15 75)"

const monthStart = (day: number) => {
  const d = new Date(day * DAY_MS)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / DAY_MS
}

export function statusText(round: AwardRound) {
  const status = getRoundStatus(round)
  if (status.state === "open")
    return status.days ? `Open, ${plural(status.days, "day")} left` : "Closes today"
  if (status.state === "upcoming")
    return status.days ? `Opens in ${plural(status.days, "day")}` : "Opens today"
  return `${status.full ? "Closed early, it's full" : "Closed"}. ${getRoundPhase(round).short}`
}

// "11–29 Jan" when both days are in one month, otherwise "17 Feb – 4 Mar".
function dateRange(from: string, to: string) {
  const [fromDay, fromMonth] = formatShortDate(from).split(" ")
  const [toDay, toMonth] = formatShortDate(to).split(" ")
  if (fromMonth !== toMonth) return `${fromDay} ${fromMonth} – ${toDay} ${toMonth}`
  return fromDay === toDay ? `${fromDay} ${fromMonth}` : `${fromDay}–${toDay} ${toMonth}`
}

type Progress = "current" | "done" | "next"
type StageId = "applications" | "review" | "panel" | "result"

// Each stage has its own colour, explained once in the key rather than written on every round. What
// state a stage is in shows in how its bar is drawn: solid with a ring while it is under way, muted
// once it is finished, and dashed and lightly tinted while it is still to come. Rounds sit on amber,
// so applications are the site's deep violet and the stages after them are darker shades.
const STAGES: Record<StageId, { label: string; solid: string; coming: string }> = {
  applications: {
    label: "Applications",
    solid: "border-violet-800 bg-violet-800",
    coming: "border-violet-800 bg-violet-800/20",
  },
  review: {
    label: "Review",
    solid: "border-sky-600 bg-sky-600",
    coming: "border-sky-600 bg-sky-600/20",
  },
  panel: {
    label: "Panel",
    solid: "border-pink-600 bg-pink-600",
    coming: "border-pink-600 bg-pink-600/20",
  },
  result: {
    label: "Result",
    solid: "border-emerald-700 bg-emerald-700",
    coming: "border-emerald-700 bg-emerald-700/20",
  },
}

const PROGRESS_STYLES: Record<Progress, string> = {
  current: "ring-2 ring-violet-975 ring-offset-2 ring-offset-(--amber)",
  done: "brightness-125 saturate-50",
  next: "border-2 border-dashed",
}

const barStyle = (stage: StageId, progress: Progress) =>
  cn(progress === "next" ? STAGES[stage].coming : STAGES[stage].solid, PROGRESS_STYLES[progress])

// The same three states, drawn in neutral grey for the key.
const STATE_KEY: { label: string; swatch: string }[] = [
  {
    label: "Under way",
    swatch: "border-muted-foreground bg-muted-foreground ring-2 ring-foreground/80",
  },
  { label: "Finished", swatch: "border-muted-foreground bg-muted-foreground opacity-60" },
  {
    label: "To come",
    swatch: "border-2 border-dashed border-muted-foreground bg-muted-foreground/20",
  },
]

function Legend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
      {(Object.keys(STAGES) as StageId[]).map((id) => (
        <li key={id} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("h-3 w-5 rounded-sm border", STAGES[id].solid)} />
          {STAGES[id].label}
        </li>
      ))}
      <li aria-hidden="true" className="hidden h-4 w-px bg-border sm:block" />
      {STATE_KEY.map(({ label, swatch }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("h-3 w-5 rounded-sm border", swatch)} />
          {label}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="h-3 w-0.5 rounded-full bg-destructive" />
        Today
      </li>
    </ul>
  )
}

const CHIP_STYLES = {
  open: "bg-primary-foreground text-primary",
  upcoming: "bg-primary-foreground/15 text-primary-foreground",
  closed: "bg-primary-foreground/20 text-primary-foreground",
} as const

// How many applications a round has had, as a short bar and a line of words.
function Applications({ round }: { round: AwardRound }) {
  const status = getRoundStatus(round)
  const limit = round.applicationLimit
  if (limit <= 0) return null
  const full = status.full || round.applicationsReceived >= limit
  const text =
    status.state === "upcoming"
      ? `Takes up to ${limit} applications`
      : status.state === "open"
        ? `${applicationsLeft(round)} of ${limit} applications left`
        : full
          ? `Full: all ${limit} applications received`
          : `${round.applicationsReceived} of ${limit} applications received`
  const tone = full
    ? "bg-primary-foreground/60"
    : { plenty: "bg-emerald-700", some: "bg-orange-600", low: "bg-red-700" }[capacityTier(round)]
  const share = Math.min(100, (round.applicationsReceived / limit) * 100)
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {status.state !== "upcoming" && (
        <span
          aria-hidden="true"
          className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-primary-foreground/20"
        >
          <span className={cn("block h-full rounded-full", tone)} style={{ width: `${share}%` }} />
        </span>
      )}
      <span
        className={cn(
          "text-xs tabular-nums",
          status.state === "open" && !full && isNearlyFull(round)
            ? "font-medium text-red-800"
            : "text-primary-foreground/75",
        )}
      >
        {text}
      </span>
    </span>
  )
}

// Every round on one time axis, so you can see what's open, what's coming and how the rounds
// overlap. A round is drawn from the day applications open to the day every decision has been sent:
// first the bar for applying, then a bar for each stage that follows. Selecting a round shows its
// awards. It's drawn by hand, with bars positioned by date, so there's no charting package to carry.
export function AwardsTimeline({
  rounds,
  axisRounds = rounds,
  selectedId,
  onSelect,
}: {
  rounds: TimelineRound[]
  // The rounds the axis has to span, so it doesn't move when some rounds are hidden.
  axisRounds?: TimelineRound[]
  selectedId?: string
  onSelect: (roundId: string) => void
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const [today] = useState(() => dayOf(currentTime()))

  const axis = useMemo(() => {
    const opens = axisRounds.map((r) => dayOf(r.round.opens))
    const ends = axisRounds.map((r) => dayOf(r.round.stages.result.closes))
    const origin = monthStart(Math.min(today, ...opens))
    const last = monthStart(monthStart(Math.max(today, ...ends)) + 31)
    const months: { day: number; label: string; year?: number }[] = []
    for (let day = origin; day < last;) {
      const d = new Date(day * DAY_MS)
      months.push({
        day,
        label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
        year: months.length === 0 || d.getUTCMonth() === 0 ? d.getUTCFullYear() : undefined,
      })
      day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / DAY_MS
    }
    return { origin, months, width: (last - origin) * PX_PER_DAY }
  }, [axisRounds, today])

  const todayX = (today - axis.origin) * PX_PER_DAY

  const scrollTo = (left: number, smooth: boolean) =>
    scroller.current?.scrollTo({
      left: Math.max(0, left),
      behavior:
        smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto",
    })

  // Open on today, or on the start of a round that is already under way, rather than at the far
  // left. When the next round is still to come, make sure its pinned name has room to show.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const first = Math.min(
      ...rounds
        .filter((r) => dayOf(r.round.stages.result.closes) >= today)
        .map((r) => (dayOf(r.round.opens) - axis.origin) * PX_PER_DAY),
    )
    const room = el.clientWidth - Math.min(384, el.clientWidth - 48) - 24
    scrollTo(first < todayX ? first - 48 : Math.max(todayX - 48, first - room), false)
  }, [axis.origin, today])

  const renderRound = ({ round, awards }: TimelineRound) => {
    const status = getRoundStatus(round)
    const selected = round.roundId === selectedId
    const start = dayOf(round.opens)
    const x = (day: number) => (day - start) * PX_PER_DAY
    // From the day applications open to the end of the day the last decision is sent.
    const life = x(dayOf(round.stages.result.closes) + 1)
    const cardLeft = (start - axis.origin) * PX_PER_DAY - CARD_PAD

    const after = (window: { opens: string; closes: string }): Progress =>
      today > dayOf(window.closes) ? "done" : today >= dayOf(window.opens) ? "current" : "next"
    const bars: { id: StageId; opens: string; closes: string; progress: Progress }[] = [
      {
        id: "applications",
        opens: round.opens,
        closes: round.closes,
        progress:
          status.state === "open" ? "current" : status.state === "upcoming" ? "next" : "done",
      },
      { id: "review", ...round.stages.review, progress: after(round.stages.review) },
      { id: "panel", ...round.stages.panel, progress: after(round.stages.panel) },
      { id: "result", ...round.stages.result, progress: after(round.stages.result) },
    ]

    // Where each bar goes, and where its dates go beneath it. The dates are as wide as their text,
    // and a stage's dates drop to a second row when the stage before has taken the room. The last
    // stage can be a few days long, so its dates end where it ends, which keeps them inside the card.
    const rowEnds = [-Infinity, -Infinity]
    let barEnd = -Infinity
    const positioned = bars.map((bar, i) => {
      // A stage that opens on the day the one before closes starts just after it, so bars never overlap.
      const left = Math.max(x(dayOf(bar.opens)), barEnd + 2)
      const width = Math.max(16, x(dayOf(bar.closes) + 1) - left - 2)
      barEnd = left + width
      const dates = dateRange(bar.opens, bar.closes)
      const text = dates.length * CHAR_WIDTH
      const runsBack = i === bars.length - 1 && text > width
      const labelLeft = runsBack ? left + width - text : left
      const row = rowEnds[0] <= labelLeft ? 0 : 1
      rowEnds[row] = labelLeft + text + 6
      return {
        ...bar,
        left,
        width,
        dates,
        labelLeft,
        labelWidth: Math.max(width, text),
        runsBack,
        row,
      }
    })
    const stages = positioned
    const rows = stages.some((stage) => stage.row === 1) ? 2 : 1

    return (
      <button
        type="button"
        onClick={() => onSelect(round.roundId)}
        aria-pressed={selected}
        style={{
          marginLeft: cardLeft,
          width: life + CARD_PAD * 2,
          // A short round is still wide enough for its pinned name and places.
          minWidth: `calc(min(24rem, 100cqw - 2.5rem) + ${CARD_PAD * 2}px)`,
          padding: CARD_PAD,
        }}
        className={cn(
          "block shrink-0 rounded-3xl bg-(--amber) text-left text-primary-foreground outline-none hover:brightness-105 focus-visible:ring-3 focus-visible:ring-ring/50",
          selected && "ring-2 ring-foreground",
        )}
      >
        {/* Stays in view while the round is scrolled past, so its name and places are always readable. */}
        <span
          className="sticky flex w-[min(24rem,calc(100cqw-2.5rem))] flex-col gap-2"
          style={{ left: CARD_PAD }}
        >
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="font-heading text-base leading-tight font-semibold text-balance">
              {roundTitle(round)} round
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-medium",
                CHIP_STYLES[status.state],
              )}
            >
              {statusText(round)}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="text-xs text-primary-foreground/75">{plural(awards, "award")}</span>
            <Applications round={round} />
          </span>
          <span className="flex items-center gap-1.5 text-xs text-primary-foreground/75">
            <SealCheckIcon aria-hidden="true" className="size-3.5 shrink-0" />
            Every decision sent by {formatShortDate(round.stages.result.closes)}
          </span>
        </span>

        {/* Bars sit at the dates themselves, with each stage's dates written beneath. */}
        <span className={cn("relative mt-5 block w-full", rows === 2 ? "h-16" : "h-12")}>
          {stages.map((stage, i) => {
            const next = stages[i + 1]
            // A line joins a stage to the next one across any time between them. Stages that follow
            // on from one another straight away have none.
            const gapDays = next ? dayOf(next.opens) - (dayOf(stage.closes) + 1) : 0
            const from = stage.left + stage.width
            return (
              <span key={stage.id}>
                {next && gapDays > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-3 h-px bg-primary-foreground/45"
                    style={{ left: from, width: next.left - from }}
                  />
                )}
                <span
                  aria-hidden="true"
                  title={`${STAGES[stage.id].label}: ${stage.dates}`}
                  className={cn(
                    "absolute top-0 h-6 border",
                    // Only the ends of the whole round are rounded, so the stages read as one bar.
                    i === 0 && "rounded-l-full",
                    i === stages.length - 1 && "rounded-r-full",
                    barStyle(stage.id, stage.progress),
                  )}
                  style={{ left: stage.left, width: stage.width }}
                />
                {/* Pinned to the left of the screen while its bar is scrolled past. */}
                <span
                  className="absolute overflow-clip leading-none"
                  style={{
                    left: stage.labelLeft,
                    width: stage.labelWidth,
                    top: stage.row === 0 ? "2rem" : "3rem",
                  }}
                >
                  <span
                    className={cn(
                      "sticky left-0 block w-fit max-w-full whitespace-nowrap text-[11px] tabular-nums text-primary-foreground/80",
                      stage.runsBack && "ml-auto",
                    )}
                  >
                    <span className="sr-only">{STAGES[stage.id].label}: </span>
                    {stage.dates}
                  </span>
                </span>
              </span>
            )
          })}
          {todayX >= cardLeft + CARD_PAD && todayX <= cardLeft + CARD_PAD + life && (
            <span
              aria-hidden="true"
              className="absolute -top-1 z-10 h-8 w-0.5 bg-red-600"
              style={{ left: todayX - (cardLeft + CARD_PAD) }}
            />
          )}
        </span>
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Legend />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => scrollTo(todayX - (scroller.current?.clientWidth ?? 0) / 5, true)}
        >
          <CalendarDotIcon data-icon="inline-start" aria-hidden="true" />
          Go to today
        </Button>
      </div>

      <div
        ref={scroller}
        className="@container overflow-x-auto rounded-xl border bg-card"
        style={{ "--amber": AMBER } as React.CSSProperties}
      >
        <div className="relative min-w-full" style={{ width: axis.width }}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
            {axis.months.slice(1).map((m) => (
              <div
                key={m.day}
                className="absolute inset-y-0 border-l border-dashed border-border/60"
                style={{ left: (m.day - axis.origin) * PX_PER_DAY }}
              />
            ))}
          </div>

          <div className="relative z-10">
            <div className="flex h-10 border-b bg-muted text-xs text-muted-foreground">
              <div className="relative" style={{ width: axis.width }}>
                {axis.months.map((m) => (
                  <div
                    key={m.day}
                    className="absolute inset-y-0 flex flex-col justify-center border-l pl-1.5 leading-tight"
                    style={{ left: (m.day - axis.origin) * PX_PER_DAY }}
                  >
                    <span className="font-medium text-foreground">{m.label}</span>
                    {m.year && <span>{m.year}</span>}
                  </div>
                ))}
              </div>
            </div>

            <ul>
              {rounds.map((entry) => (
                <li
                  key={entry.round.roundId}
                  className="flex items-center border-b py-5 last:border-b-0"
                >
                  {renderRound(entry)}
                </li>
              ))}
            </ul>

            {rounds.length === 0 && (
              <p className="p-6 text-sm text-muted-foreground">There are no rounds to show.</p>
            )}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 z-0 w-0.5 bg-destructive/70"
            style={{ left: todayX }}
          >
            <span className="absolute top-10 left-1/2 -translate-x-1/2 rounded-b bg-destructive px-1.5 py-0.5 text-[10px] leading-none font-medium text-background">
              Today
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
