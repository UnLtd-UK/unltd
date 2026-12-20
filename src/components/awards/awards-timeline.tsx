import { useEffect, useMemo, useRef, useState } from "react"

import {
  getRoundPhase,
  getRoundStatus,
  plural,
  roundTitle,
  type AwardRound,
  type RoundState,
} from "@/lib/awards"
import { cn } from "@/lib/utils"
import { currentTime, londonDay as dayOf } from "@lib/site-status"

// A round on the timeline, with what the person needs to know about it at a glance.
export interface TimelineRound {
  round: AwardRound
  // Whether the social venture is eligible for at least one award in the round.
  eligible: boolean
  // Whether the round has closed and is only here for the record.
  past?: boolean
  awards: number
}

const DAY_MS = 86400000
const PX_PER_DAY = 2.5

const monthStart = (day: number) => {
  const d = new Date(day * DAY_MS)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / DAY_MS
}

const BAR_STYLES: Record<RoundState, string> = {
  open: "border-primary bg-primary text-primary-foreground",
  upcoming: "border-primary/50 bg-primary/15 text-foreground",
  closed: "border-border bg-muted text-muted-foreground",
}

export function statusText(round: AwardRound) {
  const status = getRoundStatus(round)
  if (status.state === "open")
    return status.days ? `Open, ${plural(status.days, "day")} left` : "Closes today"
  if (status.state === "upcoming")
    return status.days ? `Opens in ${plural(status.days, "day")}` : "Opens today"
  return `${status.full ? "Closed early, it's full" : "Closed"}. ${getRoundPhase(round).short}`
}

export function TimelineLegend({ unavailable = true }: { unavailable?: boolean }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
      {(
        [
          ["open", "Open now"],
          ["upcoming", "Opening soon"],
          ["closed", "Closed or full"],
        ] as const
      ).map(([state, label]) => (
        <li key={state} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("h-3 w-5 rounded-sm border", BAR_STYLES[state])} />
          {label}
        </li>
      ))}
      {unavailable && (
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-3 w-5 rounded-sm border border-dashed border-muted-foreground/40 bg-muted/60"
          />
          Not available to you
        </li>
      )}
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="h-3 w-0.5 rounded-full bg-destructive" />
        Today
      </li>
    </ul>
  )
}

// Every round on one time axis, so you can see what's open, what's coming and how the rounds
// overlap. Selecting a round shows its awards and the application button underneath. It's drawn
// by hand, with bars positioned by date, so there's no charting package to carry.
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
    const closes = axisRounds.map((r) => dayOf(r.round.closes))
    const origin = monthStart(Math.min(today, ...opens))
    const last = monthStart(monthStart(Math.max(today, ...closes)) + 31)
    const months: { day: number; label: string; year?: number }[] = []
    for (let day = origin; day < last;) {
      const d = new Date(day * DAY_MS)
      months.push({
        day,
        label: d.toLocaleDateString("en-GB", {
          month: "short",
          timeZone: "UTC",
        }),
        year: months.length === 0 || d.getUTCMonth() === 0 ? d.getUTCFullYear() : undefined,
      })
      day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / DAY_MS
    }
    return { origin, months, width: (last - origin) * PX_PER_DAY }
  }, [axisRounds, today])

  // Open with today in view rather than at the far left.
  useEffect(() => {
    const el = scroller.current
    if (el) {
      el.scrollLeft = Math.max(0, (today - axis.origin) * PX_PER_DAY - el.clientWidth / 4)
    }
  }, [axis.origin, today])

  const todayX = (today - axis.origin) * PX_PER_DAY

  const renderRow = ({ round, eligible, awards }: TimelineRound) => {
    const status = getRoundStatus(round)
    const selected = round.roundId === selectedId
    const left = (dayOf(round.opens) - axis.origin) * PX_PER_DAY
    const width = (dayOf(round.closes) - dayOf(round.opens) + 1) * PX_PER_DAY
    const title = roundTitle(round)
    return (
      <div
        key={round.roundId}
        className={cn("flex min-h-14 border-b last:border-b-0", selected && "bg-muted/40")}
      >
        <button
          type="button"
          onClick={() => onSelect(round.roundId)}
          aria-pressed={selected}
          className={cn(
            "sticky left-0 z-10 flex w-(--label) shrink-0 flex-col justify-center gap-0.5 border-r px-3 py-2 text-left leading-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
            selected ? "bg-muted" : "bg-card hover:bg-muted/40",
          )}
        >
          <span
            className={cn("line-clamp-2 text-sm font-medium", !eligible && "text-muted-foreground")}
          >
            {title}
          </span>
          <span className="text-xs text-muted-foreground">
            {!eligible ? "Not eligible" : plural(awards, "award")}
          </span>
        </button>
        <div className="relative" style={{ width: axis.width }}>
          <button
            type="button"
            onClick={() => onSelect(round.roundId)}
            aria-pressed={selected}
            style={{ left, width }}
            className={cn(
              "absolute top-1/2 z-[1] flex h-8 -translate-y-1/2 items-center rounded-md border px-2 text-left text-xs font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              eligible
                ? BAR_STYLES[status.state]
                : "border-dashed border-muted-foreground/40 bg-muted/60 text-muted-foreground",
              selected && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
            )}
          >
            <span className="truncate">
              {plural(awards, "award")}
              {status.state === "closed" && ` · ${getRoundPhase(round).short}`}
            </span>
            <span className="sr-only">
              . {title}. {statusText(round)}
            </span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={scroller}
      className="overflow-x-auto rounded-xl border bg-card [--label:9rem] sm:[--label:13rem]"
    >
      <div className="relative min-w-full" style={{ width: `calc(var(--label) + ${axis.width}px)` }}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-10 bottom-0 z-0"
          style={{ left: "var(--label)", width: axis.width }}
        >
          {axis.months.slice(1).map((m) => (
            <div
              key={m.day}
              className="absolute inset-y-0 border-l border-dashed border-border/60"
              style={{ left: (m.day - axis.origin) * PX_PER_DAY }}
            />
          ))}
          <div className="absolute inset-y-0 w-0.5 bg-destructive/70" style={{ left: todayX }} />
        </div>

        <div className="relative z-10">
          <div className="flex h-10 border-b bg-muted text-xs text-muted-foreground">
            <div className="sticky left-0 z-10 w-(--label) shrink-0 border-r bg-muted" />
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

          {rounds.map(renderRow)}

          {rounds.length === 0 && (
            <p className="p-6 text-sm text-muted-foreground">There are no rounds to show.</p>
          )}
        </div>
      </div>
    </div>
  )
}
