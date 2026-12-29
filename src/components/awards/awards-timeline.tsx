import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { CalendarDotIcon } from "@phosphor-icons/react/dist/ssr/CalendarDot"
import { FlowerTulipIcon } from "@phosphor-icons/react/dist/ssr/FlowerTulip"
import { LeafIcon } from "@phosphor-icons/react/dist/ssr/Leaf"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck"
import { SnowflakeIcon } from "@phosphor-icons/react/dist/ssr/Snowflake"
import { SunIcon } from "@phosphor-icons/react/dist/ssr/Sun"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { StageTooltipContent } from "./stage-tooltip"
import { RoundApplyButton } from "./round-apply-button"
import { RoundsIntro } from "./rounds-intro"
import { CARD_LINK, preloadRound } from "./sheet-link"
import {
  STAGES,
  STATE_KEY,
  barStyle,
  dayAndTime,
  statusText,
  type Progress,
  type StageId,
} from "./timeline-stages"
import {
  applicationsLeft,
  capacityTier,
  formatMoney,
  getRoundStatus,
  isNearlyFull,
  roundTitle,
  type Award,
  type AwardRound,
} from "@/lib/awards"
import { Terms } from "@/components/glossary/terms"
import { cn } from "@/lib/utils"
import { seasonOf, type Season } from "@lib/round-name"
import { currentTime, formatShortDate, londonDay as dayOf } from "@lib/site-status"

// A round on the timeline, with what the person needs to know about it at a glance.
export interface TimelineRound {
  round: AwardRound
  // Whether the round has closed and is only here for the record.
  past?: boolean
  // The awards that share this round, each of which opens its own drawer.
  awardList: Award[]
}

const DAY_MS = 86400000
// How wide a stage's name, dates and times are. The axis is drawn at a scale that gives every stage this much
// room before the next one starts, so they can always be read, and scrolls sideways beside the column of names.
const LABEL_WIDTH = 116
// Stages closer together than this many days don't zoom the axis in any further. Their dates wrap instead.
const MIN_STAGE_DAYS = 7
// The space at either end of the axis, so that nothing is drawn against its edge.
const AXIS_PAD = 20
// How many days are drawn after the last decision.
const DAYS_AFTER = 5
// How wide the column that says what each round is is, and how wide the timeline has to be to have it
// beside the bars. Any narrower and what it says goes above them.
const INFO_WIDTH = 304
const WIDE = 640

const monthStart = (day: number) => {
  const d = new Date(day * DAY_MS)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / DAY_MS
}

const SEASON_ICONS = {
  Spring: FlowerTulipIcon,
  Summer: SunIcon,
  Autumn: LeafIcon,
  Winter: SnowflakeIcon,
} satisfies Record<Season, typeof SunIcon>

// The seasons between two days, each from the day it starts. A round is named after the one or two you
// can apply in (lib/round-name.ts), and these come from the same dates, so its name always matches what is above it.
function seasonsBetween(from: number, to: number) {
  const seasons: { day: number; season: Season }[] = []
  for (let day = from; day < to; day++) {
    // Noon, which is the same day in London all year
    const { season } = seasonOf(new Date((day + 0.5) * DAY_MS))
    if (seasons.at(-1)?.season !== season) seasons.push({ day, season })
  }
  return seasons
}

// A round's four stages in order, and whether each is finished, under way or still to come. The bars
// and the key both read this, so the key can't name something that isn't drawn.
function stageBars(round: AwardRound, today: number) {
  const status = getRoundStatus(round)
  const after = (window: { opens: string; closes: string }): Progress =>
    today > dayOf(window.closes) ? "done" : today >= dayOf(window.opens) ? "current" : "next"
  const bars: { id: StageId; opens: string; closes: string; progress: Progress }[] = [
    {
      id: "applications",
      opens: round.opens,
      closes: round.closes,
      progress: status.state === "open" ? "current" : status.state === "upcoming" ? "next" : "done",
    },
    { id: "review", ...round.stages.review, progress: after(round.stages.review) },
    { id: "panel", ...round.stages.panel, progress: after(round.stages.panel) },
    { id: "result", ...round.stages.result, progress: after(round.stages.result) },
  ]
  return bars
}

// The key to what is on the timeline as it stands. Anything with no bar to match is left out, so
// nobody goes looking for it. The line for today is always drawn.
function Legend({ bars }: { bars: ReturnType<typeof stageBars> }) {
  const stages = (Object.keys(STAGES) as StageId[]).filter((id) => bars.some((bar) => bar.id === id))
  const states = STATE_KEY.filter(({ progress }) => bars.some((bar) => bar.progress === progress))
  return (
    <ul className="flex flex-1 basis-72 flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
      {stages.map((id) => (
        <li key={id} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("h-3 w-5 rounded-sm border", STAGES[id].solid)} />
          <Terms>{STAGES[id].label}</Terms>
        </li>
      ))}
      {/* The stages have a line to themselves, and how they are drawn goes under them */}
      {stages.length > 0 && <li aria-hidden="true" className="-mt-2 basis-full" />}
      {states.map(({ label, swatch }) => (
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

// Which way to scroll to a round that is out of view, if it is
type Side = "left" | "right"
// How much of a round has to show for it to count as in view. Less than this is a sliver, with its words cut off.
const IN_VIEW = 64

// In place of a round that is out of view, at the edge it is beyond, so that its row doesn't look empty: when it
// opens or ends, and an arrow the way it is. Pressing it goes there.
function OutOfView({
  round,
  side,
  today,
  onShow,
}: {
  round: AwardRound
  side: Side
  today: number
  onShow: (byKeyboard: boolean) => void
}) {
  const right = side === "right"
  const date = right ? round.opens : round.stages.result.closes
  const past = dayOf(date) < today
  const verb = right ? (past ? "Opened" : "Opens") : past ? "Ended" : "Ends"
  const Arrow = right ? ArrowRightIcon : ArrowLeftIcon
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      // A press of a key counts no clicks
      onClick={(event) => onShow(event.detail === 0)}
      className={cn(
        "group/show pointer-events-auto animate-in rounded-full bg-background fade-in hover:border-primary/60 motion-reduce:animate-none dark:bg-background",
        !right && "flex-row-reverse",
      )}
    >
      <span className="tabular-nums">
        {verb} {formatShortDate(date)}
        <span className="sr-only">. Show the {roundTitle(round)} Round on the timeline</span>
      </span>
      <Arrow
        aria-hidden="true"
        weight="bold"
        className={cn(
          "text-primary transition-transform motion-reduce:transition-none",
          right ? "group-hover/show:translate-x-0.5" : "group-hover/show:-translate-x-0.5",
        )}
      />
    </Button>
  )
}

// How a round's status is marked: a dot and plain words, so it can't be taken for a button. The
// dots are the ones the list view's sections use.
const STATUS_STYLES = {
  open: { dot: "bg-emerald-500", text: "text-emerald-300" },
  upcoming: { dot: "bg-amber-500", text: "text-muted-foreground" },
  closed: { dot: "bg-muted-foreground/50", text: "text-muted-foreground" },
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
    ? "bg-muted-foreground/60"
    : { plenty: "bg-emerald-500", some: "bg-amber-500", low: "bg-destructive" }[capacityTier(round)]
  const share = Math.min(100, (round.applicationsReceived / limit) * 100)
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {status.state !== "upcoming" && (
        <span
          aria-hidden="true"
          className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-muted-foreground/25"
        >
          <span className={cn("block h-full rounded-full", tone)} style={{ width: `${share}%` }} />
        </span>
      )}
      <span
        className={cn(
          "text-xs tabular-nums",
          status.state === "open" && !full && isNearlyFull(round)
            ? "font-medium text-destructive"
            : "text-muted-foreground",
        )}
      >
        {text}
      </span>
    </span>
  )
}

// The awards of a round, one under another. Each is its own target, above the row's, and opens its own
// drawer, the same one the list view and the round's sheet use.
function RoundAwards({ round, awards }: { round: AwardRound; awards: Award[] }) {
  return (
    <ul
      aria-label={`Awards in the ${roundTitle(round)} Round`}
      className="flex w-full max-w-76 flex-col gap-1.5"
    >
      {awards.map((award) => (
        <li key={award.id} className="flex">
          <a
            href={`/awards/${award.id}`}
            data-award-sheet={award.id}
            className={cn(CARD_LINK, "pointer-events-auto flex w-full items-start gap-2 px-3 py-2 text-left")}
          >
            <MedalIcon aria-hidden="true" weight="fill" className="mt-px size-3.5 shrink-0 text-primary" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-xs leading-snug font-semibold text-balance">{award.name}</span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {/* The minimum isn't shown until it has been signed off */}
                Up to {formatMoney(award.maximum)}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

// What a word in a row has when pressing it opens the round, as pressing the space around it does
const OPENS_ROUND = { "data-opens-round": true, className: "pointer-events-auto" }

// How long a row takes to fold away, with a little to spare
const FOLD_MS = 650

// The rows to draw: the ones wanted, and any just filtered out or switched off, kept while they fold
// away. A row that's kept goes back where its date puts it.
function useFoldingRows(wanted: TimelineRound[]) {
  const key = wanted
    .map(({ round, awardList }) => `${round.roundId}:${awardList.map((award) => award.id)}`)
    .join()
  const [last, setLast] = useState({ key, wanted, gone: [] as TimelineRound[] })
  if (last.key !== key) {
    const ids = new Set(wanted.map(({ round }) => round.roundId))
    const gone = [...last.gone, ...last.wanted].filter(({ round }) => !ids.has(round.roundId))
    setLast({ key, wanted, gone })
  }

  useEffect(() => {
    if (last.gone.length === 0) return
    const timer = setTimeout(() => setLast((state) => ({ ...state, gone: [] })), FOLD_MS)
    return () => clearTimeout(timer)
  }, [last.gone])

  const rows = [...wanted]
  for (const entry of last.gone) {
    const at = rows.findIndex(({ round }) => round.opens > entry.round.opens)
    rows.splice(at < 0 ? rows.length : at, 0, entry)
  }
  return { rows, folding: new Set(last.gone.map(({ round }) => round.roundId)) }
}

// A row of the timeline. A row that arrives grows in from nothing, and one that is leaving folds
// away. Only its height is clipped, since a clip on both axes would stop the pinned names sticking.
function TimelineRow({
  folded,
  enters,
  children,
}: {
  folded: boolean
  enters: boolean
  children: React.ReactNode
}) {
  const [grown, setGrown] = useState(!enters)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setGrown(true))
    return () => cancelAnimationFrame(frame)
  }, [])
  const open = grown && !folded
  return (
    <li
      inert={folded}
      className={cn(
        "grid border-b border-white/10 transition-[grid-template-rows,opacity] duration-500 ease-out last:border-b-0 motion-reduce:transition-none",
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="min-h-0 overflow-y-clip">{children}</div>
    </li>
  )
}

// Every round on one time axis, so you can see what's open, what's coming and how the rounds
// overlap. It is laid out as the compact one in the status bar is (rounds-widget.tsx): a row for each
// round, with everything there is to say about it in a column on the left, and only its stages on the
// axis beside it. A round is drawn from the day applications open to the day every decision has been
// sent: first the bar for applying, then a bar for each stage that follows. Selecting a round shows its
// awards. It's drawn by hand, with bars positioned by date, so there's no charting package to carry.
export function AwardsTimeline({
  rounds: all,
  showPast,
  onSelect,
}: {
  rounds: TimelineRound[]
  // Rounds that have closed are drawn, and the axis reaches back to them, only while this is on.
  showPast: boolean
  onSelect: (slug: string) => void
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const [today] = useState(() => dayOf(currentTime()))
  const wanted = all.filter((r) => showPast || !r.past)
  const { rows: rounds, folding } = useFoldingRows(wanted)
  // The rows there to begin with are simply there; only later arrivals grow in
  const arrived = useRef(false)
  useEffect(() => {
    arrived.current = true
  }, [])

  // How wide the timeline is, which is nothing while it is inside a closed panel
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    setWidth(el.clientWidth)
    const observer = new ResizeObserver(() => setWidth(el.clientWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const wide = width >= WIDE
  const infoWidth = wide ? INFO_WIDTH : 0

  // The axis starts at this month, or the month the earliest round shown opens in if that is earlier
  const originOf = (list: TimelineRound[]) =>
    Math.min(monthStart(today), ...list.map((r) => monthStart(dayOf(r.round.opens))))

  const axis = useMemo(() => {
    const ends = rounds.map((r) => dayOf(r.round.stages.result.closes))
    const origin = originOf(rounds)
    const gaps = rounds.flatMap(({ round: { opens, stages } }) => {
      const starts = [opens, stages.review.opens, stages.panel.opens, stages.result.opens].map(dayOf)
      return starts.slice(1).map((start, i) => start - starts[i])
    })
    const zoom = LABEL_WIDTH / Math.max(MIN_STAGE_DAYS, Math.min(...gaps, 31))
    // Far enough past the last decision for the dates of a short last stage to fit
    const lastStarts = rounds.map((r) => dayOf(r.round.stages.result.opens) + LABEL_WIDTH / zoom)
    const last = Math.ceil(Math.max(today + 1 + DAYS_AFTER, ...ends.map((end) => end + 1 + DAYS_AFTER), ...lastStarts))
    const scale = Math.max(zoom, (width - infoWidth - AXIS_PAD * 2) / (last - origin))
    const months: { day: number; label: string; year?: number }[] = []
    for (let day = origin; day < last; day = monthStart(day + 32)) {
      const d = new Date(day * DAY_MS)
      months.push({
        day,
        label: d.toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }),
        year: months.length === 0 || d.getUTCMonth() === 0 ? d.getUTCFullYear() : undefined,
      })
    }
    return { origin, months, seasons: seasonsBetween(origin, last), scale, width: (last - origin) * scale + AXIS_PAD * 2 }
  }, [rounds, today, width, infoWidth])

  // Where the start of a day is on the axis
  const x = (day: number) => AXIS_PAD + (day - axis.origin) * axis.scale
  const todayX = x(today)
  // From where one month or season starts to where the next does, or to the end of the axis
  const span = (list: { day: number }[], i: number) => ({
    left: x(list[i].day),
    width: (i + 1 < list.length ? x(list[i + 1].day) : axis.width) - x(list[i].day),
  })
  // Whether there is more of the axis than fits, allowing for rounding
  const scrolls = infoWidth + axis.width > width + 1

  const scrollTo = (left: number, smooth: boolean) =>
    scroller.current?.scrollTo({
      left: Math.max(0, left),
      behavior:
        smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto",
    })

  // The rounds that are out of view, and which way each is. It is only set when one comes or goes, so that
  // scrolling doesn't draw the whole timeline again.
  const [outOfView, setOutOfView] = useState<Record<string, Side>>({})
  const findOutOfView = () => {
    const el = scroller.current
    if (!el || width === 0) return
    const from = el.scrollLeft + IN_VIEW
    const to = el.scrollLeft + width - infoWidth - IN_VIEW
    const next: Record<string, Side> = {}
    for (const { round } of rounds) {
      if (x(dayOf(round.opens)) > to) next[round.roundId] = "right"
      else {
        // The words of a short last stage go on past its bar
        const { opens, closes } = round.stages.result
        const end = Math.max(x(dayOf(closes) + 1), x(dayOf(opens)) + LABEL_WIDTH)
        if (end < from) next[round.roundId] = "left"
      }
    }
    setOutOfView((last) => {
      const ids = Object.keys(next)
      const same = ids.length === Object.keys(last).length && ids.every((id) => last[id] === next[id])
      return same ? last : next
    })
  }

  // When the axis grows or shrinks, the day at its left edge stays where it is
  const drawn = useRef(axis)
  useLayoutEffect(() => {
    const el = scroller.current
    const before = drawn.current
    if (el && (before.origin !== axis.origin || before.scale !== axis.scale)) {
      const day = before.origin + el.scrollLeft / before.scale
      el.scrollLeft = Math.max(0, (day - axis.origin) * axis.scale)
    }
    drawn.current = axis
    findOutOfView()
  }, [axis])

  // Showing the past takes the view back to the latest of its rounds. Hiding it takes the view
  // forward to the start of this month, while they fold away.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const toDay = (day: number) =>
      scrollTo((day - drawn.current.origin) * drawn.current.scale, true)
    if (showPast) {
      const frame = requestAnimationFrame(() => {
        const past = all.filter((r) => r.past)
        if (past.length > 0) toDay(Math.max(...past.map((r) => dayOf(r.round.opens))))
      })
      return () => cancelAnimationFrame(frame)
    }
    toDay(originOf(all.filter((r) => !r.past)))
  }, [showPast])

  // Open on today, or on the start of a round that is already under way, rather than at the far left.
  // This waits for the timeline to have a width, since one inside a closed panel has none until it is
  // opened.
  const opened = useRef(false)
  useEffect(() => {
    if (opened.current || width === 0) return
    opened.current = true
    const underWay = rounds
      .filter((r) => dayOf(r.round.stages.result.closes) >= today)
      .map((r) => dayOf(r.round.opens))
    scrollTo(x(Math.min(today, ...underWay)) - AXIS_PAD, false)
  }, [width])

  // The lines the bars are read against: the start of each month, and today
  const guides = (
    <>
      {axis.months.map(({ day }) => (
        <span
          key={day}
          aria-hidden="true"
          className="absolute inset-y-0 border-l border-dashed border-white/10"
          style={{ left: x(day) }}
        />
      ))}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 z-10 w-px bg-destructive/80"
        style={{ left: todayX }}
      />
    </>
  )

  // The column on the left keeps its place while the axis is scrolled past beside it. Above the bars,
  // on a narrow screen, it is as wide as the screen and keeps its place there too.
  const infoStyle = { width: wide ? INFO_WIDTH : width || undefined }
  // The strip down its left covers the part of a pixel that some screens leave between it and the edge.
  const infoEdge =
    wide &&
    scrolls &&
    "border-r border-white/10 before:absolute before:inset-y-0 before:-left-px before:w-px before:bg-inherit"

  const renderRound = ({ round, awardList }: TimelineRound) => {
    const status = getRoundStatus(round)

    // A stage that opens on the day the one before closes starts just after it, so bars never overlap
    let barEnd = -Infinity
    const stages = stageBars(round, today).map((bar) => {
      const left = Math.max(x(dayOf(bar.opens)), barEnd + 2)
      const barWidth = Math.max(6, x(dayOf(bar.closes) + 1) - left - 2)
      barEnd = left + barWidth
      return { ...bar, left, width: barWidth }
    })

    return (
      <div
        onPointerEnter={() => preloadRound(round.slug)}
        className={cn(
          // The row lights up as an award does, only while the pointer is on something that opens the round
          "group/round relative flex bg-violet-990 text-left text-foreground transition-colors has-[[data-opens-round]:hover]:bg-[oklch(0.2_0.1_291)] has-[>button:focus-visible]:bg-[oklch(0.2_0.1_291)] motion-reduce:transition-none",
          !wide && "flex-col",
        )}
      >
        {/* The whole row opens the round. The awards and the apply link sit above it, since a link can't be
            inside a button. */}
        <button
          type="button"
          data-opens-round
          onClick={() => onSelect(round.slug)}
          aria-label={`${roundTitle(round)} Round: see its Awards`}
          className="absolute inset-0 cursor-pointer outline-none"
        />
        {/* Its outline goes round the part of the row in view, and over the column on the left */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
          <span
            className="sticky left-0 block h-full border border-transparent ring-ring/50 transition-colors ring-inset in-[li:last-child]:rounded-b-[15px] group-has-[[data-opens-round]:hover]/round:border-primary/60 group-has-[>button:focus-visible]/round:border-primary group-has-[>button:focus-visible]/round:ring-3 motion-reduce:transition-none"
            style={{ width: width || undefined }}
          />
        </span>

        {/* Everything there is to say about the round */}
        <div
          style={infoStyle}
          className={cn(
            "pointer-events-none sticky left-0 z-20 flex shrink-0 flex-col gap-2 px-4 pt-5",
            wide ? "bg-inherit pb-5" : "pb-1",
            infoEdge,
          )}
        >
          <span className="flex flex-col gap-1">
            <span className="font-heading text-base leading-tight font-semibold text-balance">
              <Terms passive mention={{ onClick: () => onSelect(round.slug), ...OPENS_ROUND }}>
                {roundTitle(round)} Round
              </Terms>
            </span>
            <span
              className={cn(
                "flex items-baseline gap-1.5 text-xs font-semibold",
                STATUS_STYLES[status.state].text,
              )}
            >
              <span
                aria-hidden="true"
                className={cn("size-2 shrink-0 rounded-full", STATUS_STYLES[status.state].dot)}
              />
              {statusText(round)}
            </span>
          </span>
          <Applications round={round} />
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <SealCheckIcon aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
            Every applicant hears back by {formatShortDate(round.stages.result.closes)}
          </span>
          <RoundAwards round={round} awards={awardList} />
          {/* Only the button itself takes the pointer: the space beside it still opens the round */}
          <span className="flex pt-1 *:pointer-events-auto empty:hidden">
            <RoundApplyButton round={round} always />
          </span>
        </div>

        {/* Its stages, and nothing else. Bars sit at the dates themselves, each with its name above it and when
            it opens and closes below. Those stay in view beside the pinned column for as long as any of their
            bar does. */}
        <div
          className="pointer-events-none relative flex shrink-0 items-center py-5"
          style={{ width: axis.width }}
        >
          {guides}
          {outOfView[round.roundId] && (
            <div className="absolute inset-0 z-12">
              <div
                className={cn(
                  "sticky flex h-full items-center px-3",
                  outOfView[round.roundId] === "right" && "justify-end",
                )}
                style={{ left: infoWidth, width: width - infoWidth }}
              >
                <OutOfView
                  round={round}
                  side={outOfView[round.roundId]}
                  today={today}
                  onShow={(byKeyboard) => {
                    // It goes once the round is in view, so the keyboard carries on from the timeline
                    if (byKeyboard) scroller.current?.focus({ preventScroll: true })
                    scrollTo(x(dayOf(round.opens)) - AXIS_PAD, true)
                  }}
                />
              </div>
            </div>
          )}
          <div
            className={cn(
              "relative h-22 w-full transition-opacity motion-reduce:transition-none",
              // Still there to be read out, but any sliver of it makes way for the arrow to it
              outOfView[round.roundId] && "opacity-0",
            )}
          >
            {stages.map((stage, i) => {
              const next = stages[i + 1]
              // A line joins a stage to the next one across any time between them. Stages that follow
              // on from one another straight away have none.
              const gapDays = next ? dayOf(next.opens) - (dayOf(stage.closes) + 1) : 0
              const from = stage.left + stage.width
              const room = Math.max(stage.width, next ? next.left - stage.left - 6 : LABEL_WIDTH)
              return (
                <span key={stage.id}>
                  {next && gapDays > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-9 h-px bg-white/30"
                      style={{ left: from, width: next.left - from }}
                    />
                  )}
                  {/* Hovering a bar says when the stage opens and closes, to the minute. Pressing it still
                      selects the round, as the rest of the row does. */}
                  <Tooltip>
                    <TooltipTrigger
                      render={<span />}
                      data-opens-round
                      onClick={() => onSelect(round.slug)}
                      className={cn(
                        "pointer-events-auto absolute top-6 h-6 cursor-pointer border",
                        // Only the ends of the whole round are rounded, so the stages read as one bar.
                        i === 0 && "rounded-l-full",
                        i === stages.length - 1 && "rounded-r-full",
                        barStyle(stage.id, stage.progress),
                      )}
                      style={{ left: stage.left, width: stage.width }}
                    />
                    <StageTooltipContent
                      stage={stage.id}
                      progress={stage.progress}
                      opens={stage.opens}
                      closes={stage.closes}
                    />
                  </Tooltip>
                  <span
                    className="absolute inset-y-0 z-11 text-xs/4"
                    style={{ left: stage.left, width: room }}
                  >
                    <span
                      // The line for today passes behind the words, which keep clear of it
                      className="sticky flex h-full w-fit max-w-full flex-col justify-between [text-shadow:0_0_2px_var(--color-violet-990),0_0_3px_var(--color-violet-990),0_0_4px_var(--color-violet-990)]"
                      style={{ left: infoWidth + 12 }}
                    >
                      <span className="font-semibold">{STAGES[stage.id].label}</span>
                      <span className="text-muted-foreground tabular-nums">
                        <span className="block">
                          <span className="sr-only">: </span>
                          {dayAndTime(stage.opens)}
                        </span>
                        <span className="block">to {dayAndTime(stage.closes)}</span>
                      </span>
                    </span>
                  </span>
                </span>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <TooltipProvider delay={150}>
      <div className="flex flex-col gap-3">
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Legend bars={wanted.flatMap(({ round }) => stageBars(round, today))} />
          {scrolls && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => scrollTo(todayX - (width - infoWidth) / 5, true)}
            >
              <CalendarDotIcon data-icon="inline-start" aria-hidden="true" />
              Go to today
            </Button>
          )}
        </div>

        <div
          ref={scroller}
          onScroll={findOutOfView}
          // Something that scrolls has to be reachable with the keyboard, to be scrolled with its arrow keys
          {...(scrolls && { tabIndex: 0, role: "region", "aria-label": "Timeline of Rounds" })}
          className="overflow-x-auto rounded-2xl border border-white/10 bg-violet-990 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <div className="min-w-full" style={{ width: infoWidth + axis.width }}>
            {/* What a round is, over the column of them. Then the seasons, which the rounds are named after, and the
                months, over the same column as the bars, with today beneath them. */}
            <div className={cn("flex border-b border-white/10 bg-violet-990", !wide && "flex-col")}>
              <div
                style={infoStyle}
                className={cn(
                  "sticky left-0 z-20 shrink-0 bg-inherit px-4 py-4",
                  !wide && "border-b border-white/10",
                  infoEdge,
                )}
              >
                <RoundsIntro />
              </div>
              <div
                aria-hidden="true"
                className="relative min-h-24 shrink-0 overflow-clip whitespace-nowrap"
                style={{ width: axis.width }}
              >
                {/* The name of a season or a month stays in view for as long as any of it does */}
                {axis.seasons.map(({ day, season }, i) => {
                  const SeasonIcon = SEASON_ICONS[season]
                  return (
                    <span
                      key={day}
                      className="absolute top-0 h-9 border-b border-l border-white/15 bg-white/5"
                      style={span(axis.seasons, i)}
                    >
                      <span
                        className="sticky flex h-full w-fit items-center gap-1.5 px-2 text-sm font-semibold"
                        style={{ left: infoWidth }}
                      >
                        <SeasonIcon weight="bold" className="size-4 shrink-0 text-primary" />
                        {season}
                      </span>
                    </span>
                  )
                })}
                {axis.months.map(({ day, label, year }, i) => (
                  <span
                    key={day}
                    className="absolute top-9 bottom-0 border-l border-white/15 pt-2.5"
                    style={span(axis.months, i)}
                  >
                    <span
                      className="sticky flex w-fit items-baseline gap-1.5 px-2 text-base/tight font-semibold"
                      style={{ left: infoWidth }}
                    >
                      {label}
                      {year && <span className="text-sm font-normal text-muted-foreground">{year}</span>}
                    </span>
                  </span>
                ))}
                <span
                  className="absolute bottom-0 z-10 -translate-x-1/2 rounded-t bg-destructive px-1.5 py-0.5 text-[10px] leading-none font-medium text-background"
                  style={{ left: todayX }}
                >
                  Today
                </span>
              </div>
            </div>

            <ul>
              {rounds.map((entry) => (
                <TimelineRow
                  key={entry.round.roundId}
                  folded={folding.has(entry.round.roundId)}
                  enters={arrived.current}
                >
                  {renderRound(entry)}
                </TimelineRow>
              ))}
            </ul>

            {rounds.length === 0 && (
              <p className="p-6 text-sm text-muted-foreground"><Terms>There are no Rounds to show.</Terms></p>
            )}
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
