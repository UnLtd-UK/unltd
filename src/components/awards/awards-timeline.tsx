import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react"
import { CalendarDotIcon } from "@phosphor-icons/react/dist/ssr/CalendarDot"
import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { StageTooltipContent } from "./stage-tooltip"
import { RoundApplyButton } from "./round-apply-button"
import {
  STAGES,
  STATE_KEY,
  barStyle,
  dateRange,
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
  plural,
  roundTitle,
  type Award,
  type AwardRound,
} from "@/lib/awards"
import { cn } from "@/lib/utils"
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
const PX_PER_DAY = 4.5
// The space inside a round card. Bars are offset by it, so they sit exactly on their dates.
const CARD_PAD = 20
// How many days into a month a round can open before the axis starts at the month before.
const EDGE_DAYS = 15
// About how wide a character of the small dates under each bar is.
const CHAR_WIDTH = 6

const monthStart = (day: number) => {
  const d = new Date(day * DAY_MS)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / DAY_MS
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
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
      {stages.map((id) => (
        <li key={id} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("h-3 w-5 rounded-sm border", STAGES[id].solid)} />
          {STAGES[id].label}
        </li>
      ))}
      {stages.length > 0 && <li aria-hidden="true" className="hidden h-4 w-px bg-border sm:block" />}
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

const CHIP_STYLES = {
  open: "bg-primary text-primary-foreground",
  upcoming: "bg-primary/15 text-primary",
  closed: "bg-muted-foreground/25 text-foreground",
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

// The awards of a round, folded away behind one button so a card stays short. The button is its own
// target, above the card's, so opening it never opens the card. Each award inside opens its own
// drawer, the same one the list view and the round's sheet use.
function RoundAwards({ round, awards }: { round: AwardRound; awards: Award[] }) {
  const [open, setOpen] = useState(false)
  const panel = useId()
  return (
    <div className="relative z-10 flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((value) => !value)}
        className="group/awards pointer-events-auto flex w-fit cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] py-1 pr-2 pl-2.5 text-xs font-medium outline-none transition-colors hover:border-primary/60 hover:bg-white/10 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:border-primary/40 aria-expanded:bg-white/10"
      >
        <MedalIcon aria-hidden="true" weight="fill" className="size-3.5 shrink-0 text-primary" />
        <span>
          {plural(awards.length, "award")}
          <span className="sr-only"> in the {roundTitle(round)} round</span>
        </span>
        <CaretDownIcon
          aria-hidden="true"
          className="size-3 shrink-0 text-muted-foreground transition-transform duration-200 group-hover/awards:text-foreground group-aria-expanded/awards:rotate-180 motion-reduce:transition-none"
        />
      </button>
      {/* The row height animates from nothing, and the folded awards can't be reached by keyboard. */}
      <div
        id={panel}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="-m-1 min-h-0 overflow-hidden p-1">
          <ul
            className="mt-2 grid gap-2"
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(8.5rem, 1fr))" }}
          >
            {awards.map((award) => (
              <li key={award.id} className="flex">
                <a
                  href={`/awards/${award.id}`}
                  data-award-sheet={award.id}
                  className="pointer-events-auto flex w-full flex-col gap-0.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-left outline-none transition-colors hover:border-primary/60 hover:bg-white/10 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="text-xs leading-snug font-semibold text-balance">
                    {award.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {/* The minimum isn't shown until it has been signed off */}
                    Up to {formatMoney(award.maximum)}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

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
        "grid border-b transition-[grid-template-rows,opacity] duration-500 ease-out last:border-b-0 motion-reduce:transition-none",
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="flex min-h-0 items-center overflow-y-clip py-0">
        <div className="flex w-full items-center py-5">{children}</div>
      </div>
    </li>
  )
}

// Every round on one time axis, so you can see what's open, what's coming and how the rounds
// overlap. A round is drawn from the day applications open to the day every decision has been sent:
// first the bar for applying, then a bar for each stage that follows. Selecting a round shows its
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

  // The axis starts at this month, or the month the earliest round shown opens in if that is earlier. A
  // round that opens in the first half of its month starts the axis a month sooner, so its card, which
  // begins a little before its first day, is drawn whole rather than cut off at the edge.
  const originOf = (list: TimelineRound[]) =>
    Math.min(monthStart(today), ...list.map((r) => monthStart(dayOf(r.round.opens) - EDGE_DAYS)))

  const axis = useMemo(() => {
    const ends = rounds.map((r) => dayOf(r.round.stages.result.closes))
    const origin = originOf(rounds)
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
  }, [rounds, today])

  const todayX = (today - axis.origin) * PX_PER_DAY

  const scrollTo = (left: number, smooth: boolean) =>
    scroller.current?.scrollTo({
      left: Math.max(0, left),
      behavior:
        smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto",
    })

  // When the axis grows or shrinks at its left, what is in view stays where it is
  const origin = useRef(axis.origin)
  useLayoutEffect(() => {
    const el = scroller.current
    if (el && origin.current !== axis.origin) {
      el.scrollLeft = Math.max(0, el.scrollLeft + (origin.current - axis.origin) * PX_PER_DAY)
    }
    origin.current = axis.origin
  }, [axis.origin])

  // Showing the past takes the view back to the latest of its rounds. Hiding it takes the view
  // forward to the start of this month, while they fold away.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (showPast) {
      const frame = requestAnimationFrame(() => {
        const past = all.filter((r) => r.past)
        if (past.length === 0) return
        const latest = Math.max(...past.map((r) => dayOf(r.round.opens)))
        scrollTo((latest - origin.current) * PX_PER_DAY - CARD_PAD - 48, true)
      })
      return () => cancelAnimationFrame(frame)
    }
    scrollTo((originOf(all.filter((r) => !r.past)) - origin.current) * PX_PER_DAY, true)
  }, [showPast])

  // Open on today, or on the start of a round that is already under way, rather than at the far
  // left. When the next round is still to come, make sure its pinned name has room to show. This waits
  // for the timeline to have a width, since one inside a closed panel has none until it is opened.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const openOnNow = () => {
      const first = Math.min(
        ...rounds
          .filter((r) => dayOf(r.round.stages.result.closes) >= today)
          .map((r) => (dayOf(r.round.opens) - axis.origin) * PX_PER_DAY),
      )
      const room = el.clientWidth - Math.min(384, el.clientWidth - 48) - 24
      scrollTo(first < todayX ? first - 48 : Math.max(todayX - 48, first - room), false)
    }
    if (el.clientWidth > 0) return openOnNow()
    const watcher = new ResizeObserver(() => {
      if (el.clientWidth === 0) return
      watcher.disconnect()
      openOnNow()
    })
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [today])

  const renderRound = ({ round, awardList }: TimelineRound) => {
    const status = getRoundStatus(round)
    const start = dayOf(round.opens)
    const x = (day: number) => (day - start) * PX_PER_DAY
    // From the day applications open to the end of the day the last decision is sent.
    const life = x(dayOf(round.stages.result.closes) + 1)
    const cardLeft = (start - axis.origin) * PX_PER_DAY - CARD_PAD
    const bars = stageBars(round, today)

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
    // The pinned block can only slide within its own card, so on a short round it is narrower, which
    // leaves it room to stay in view while the card is scrolled past. On a long round it has all the
    // room it could want, and its award cards sit side by side.
    const blockWidth = `min(${Math.min(448, Math.max(232, life - 120))}px, 100cqw - 2.5rem)`
    const rows = stages.some((stage) => stage.row === 1) ? 2 : 1

    return (
      <div
        style={{
          marginLeft: cardLeft,
          width: life + CARD_PAD * 2,
          // A short round is still wide enough for its pinned name and places.
          minWidth: "min(21rem, calc(100cqw - 1rem))",
          padding: CARD_PAD,
        }}
        className={cn(
          // The same amber outline as an award card, only while the pointer is on something that opens the
          // round, so it never competes with the outline of a button inside
          "relative block shrink-0 rounded-3xl border bg-violet-990 text-left text-foreground transition-[background-color,border-color,box-shadow] has-[[data-opens-round]:hover]:bg-[oklch(0.2_0.1_291)] motion-reduce:transition-none",
          // An open round is outlined in amber already, so its outline gets heavier instead
          status.state === "open"
            ? "border-primary/70 has-[[data-opens-round]:hover]:border-primary has-[[data-opens-round]:hover]:ring-1 has-[[data-opens-round]:hover]:ring-primary has-[>button:focus-visible]:border-primary"
            : cn(
                "has-[[data-opens-round]:hover]:border-primary/60 has-[>button:focus-visible]:border-primary",
                status.state === "upcoming" ? "border-violet-400/40" : "border-white/10",
              ),
        )}
      >
        {/* The whole card opens its awards. The apply link sits above it, since a link can't be inside a button. */}
        <button
          type="button"
          data-opens-round
          onClick={() => onSelect(round.slug)}
          aria-label={`${roundTitle(round)} round: see its awards`}
          className="absolute inset-0 cursor-pointer rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        {/* Stays in view while the round is scrolled past, so its name and places are always readable.
            It can only slide within its own card, so this track is as wide as the whole card, padding
            included, and the header is only as wide as its text, which gives it the most room to move. */}
        <span className="pointer-events-none block" style={{ margin: `0 -${CARD_PAD}px` }}>
          <span
            className="sticky flex flex-col gap-2"
            style={{ left: CARD_PAD, marginLeft: CARD_PAD, width: blockWidth }}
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
            <Applications round={round} />
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <SealCheckIcon aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
              Every decision sent by {formatShortDate(round.stages.result.closes)}
            </span>
            <RoundAwards round={round} awards={awardList} />
            {/* Only the button itself takes the pointer: the space beside it still opens the round */}
            <span className="flex pt-1 *:pointer-events-auto">
              <RoundApplyButton round={round} always />
            </span>
          </span>
        </span>

        <span className="pointer-events-none relative block">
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
                      className="absolute top-3 h-px bg-muted-foreground/40"
                      style={{ left: from, width: next.left - from }}
                    />
                  )}
                  {/* Hovering a bar says when the stage opens and closes, to the minute. Pressing it still
                      selects the round, as the rest of the card does. */}
                  <Tooltip>
                    <TooltipTrigger
                      render={<span />}
                      data-opens-round
                      onClick={() => onSelect(round.slug)}
                      className={cn(
                        "pointer-events-auto absolute top-0 h-6 cursor-pointer border",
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
                        "sticky left-0 block w-fit max-w-full whitespace-nowrap text-[11px] tabular-nums text-muted-foreground",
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
                className="absolute -top-1 z-10 h-8 w-0.5 bg-destructive/80"
                style={{ left: todayX - (cardLeft + CARD_PAD) }}
              />
            )}
          </span>
        </span>
      </div>
    )
  }

  return (
    <TooltipProvider delay={150}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Legend bars={wanted.flatMap(({ round }) => stageBars(round, today))} />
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

        <div ref={scroller} className="@container overflow-x-auto rounded-xl border bg-card">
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
    </TooltipProvider>
  )
}
