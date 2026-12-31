import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { ArrowsOutSimpleIcon } from "@phosphor-icons/react/dist/ssr/ArrowsOutSimple"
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
import { Applications, RoundStatus } from "./round-facts"
import { CopyRoundLink, roundRowId, type LinkedRound } from "./round-link"
import {
  STAGES,
  barStyle,
  dayAndTime,
  type Progress,
  type StageId,
} from "./timeline-stages"
import { TimelineKey } from "./timeline-key"
import { YearToggle, yearName, type YearKind } from "./year-toggle"
import { AwardGives } from "./award-gives"
import { CARD_LINK, LIFT } from "@lib/actions"
import {
  getRoundStatus,
  grantAmount,
  roundTitle,
  type Award,
  type AwardRound,
} from "@/lib/awards"
import { Terms } from "@/components/glossary/terms"
import { cn } from "@/lib/utils"
import { tintOutline } from "@lib/accent-text"
import { COPY, fill } from "@lib/awards-copy"
import { awardNameLines } from "@lib/names"
import { seasonOf, type Season } from "@lib/round-name"
import { currentTime, formatShortDate, londonDay as dayOf } from "@lib/site-status"

// A round on the timeline, with what the person needs to know about it at a glance.
export interface TimelineRound {
  round: AwardRound
  // Whether the round has closed and is only here for the record.
  past?: boolean
  // The awards that share this round, each of which opens its own drawer.
  awardList: Award[]
  // The rest of the round's awards, when the filters are for only some of them.
  otherAwards: Award[]
}

const DAY_MS = 86400000
// How wide a stage's name, dates and times are. The axis is drawn at a scale that gives every stage this much
// room before the next one starts, so they can always be read, and scrolls sideways beside the column of names.
const LABEL_WIDTH = 116
// Stages closer together than this many days don't zoom the axis in any further. Their dates wrap instead.
const MIN_STAGE_DAYS = 7
// The space at the end of the axis, and beside what is scrolled to, so that nothing is drawn against its edge. The start,
// which is the first day of a month, only has it when a round opens right there. The first month, season and year begin at
// the very edge all the same, so that there is no empty strip above it.
const AXIS_PAD = 20
// Today is drawn with this many days before it at least, so that early in a month there is some of the last one
const DAYS_BEFORE = 4
// How many days are drawn after the last decision.
const DAYS_AFTER = 5
// How wide the column that says what each round is is, and how wide the timeline has to be to have it
// beside the bars. Any narrower and what it says goes above them.
const INFO_WIDTH = 304
const WIDE = 640
// How tall the short header is, which the full one turns into as it is scrolled past, and stays at the top
const PINNED_HEIGHT = 52
// How far down the middle of the full header's "Rounds" is. The short one's is in its middle.
const TITLE_MIDDLE = 28.5
// How tall the part of the short header with "Rounds" in it is until the rest of the full one has gone by under it
const TITLE_HEIGHT = 38

const monthStart = (day: number) => {
  const d = new Date(day * DAY_MS)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / DAY_MS
}

// Where the start of a day is on an axis
const placeOn = ({ origin, scale, pad }: { origin: number; scale: number; pad: number }, day: number) =>
  pad + (day - origin) * scale

const between = (low: number, value: number, high: number) => Math.min(Math.max(value, low), high)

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

// Which way to scroll to a round that is out of view, if it is
type Side = "left" | "right"
// How much of a round has to show for it to count as in view. Less than this is a sliver, with its words cut off.
const IN_VIEW = 64
// How far the axis is scrolled from an end before it has fully faded out there
const FADE_GROWS = 160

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
        "group/show pointer-events-auto animate-in rounded-full bg-background fade-in hover:bg-muted motion-reduce:animate-none",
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
          "text-highlight transition-transform motion-reduce:transition-none",
          right ? "group-hover/show:translate-x-0.5" : "group-hover/show:-translate-x-0.5",
        )}
      />
    </Button>
  )
}

// Its programme on one line and its grant on the next, with a space between for a screen reader
function AwardName({ award }: { award: Award }) {
  const [first, second] = awardNameLines(award.name, award.grant.name)
  return (
    <>
      <span className="block">{first}</span> {second && <span className="block">{second}</span>}
    </>
  )
}

// The awards of a round, one under another, each of which opens its own drawer. The medal has the colour of their
// programme, and so does the outline when one is pointed at.
// `quiet` ones are those the filters aren't for: they have no fill, and their words are as quiet as the round's details.
function RoundAwards({ label, awards, quiet }: { label: string; awards: Award[]; quiet?: boolean }) {
  return (
    <ul
      aria-label={label}
      className="flex w-full max-w-76 flex-col gap-1.5"
    >
      {awards.map((award) => (
        <li key={award.id} className="flex">
          <a
            href={`/awards/${award.id}`}
            data-award-sheet={award.id}
            style={tintOutline(award.programme.tint) as React.CSSProperties | undefined}
            className={cn(CARD_LINK, "flex w-full items-start gap-2 px-2.5 py-2 text-left", quiet && "bg-transparent text-muted-foreground")}
          >
            {/* Mixed with the page's colour rather than let the violet of the card through, which would muddy it */}
            <span
              aria-hidden="true"
              style={quiet ? undefined : (award.programme.tint as React.CSSProperties | undefined)}
              className={cn(
                "flex size-5.5 shrink-0 items-center justify-center rounded-full",
                quiet ? "bg-foreground/5 text-muted-foreground" : "bg-[color-mix(in_oklab,var(--tint)_35%,var(--background))] text-highlight",
              )}
            >
              <MedalIcon weight="fill" className="size-3.5" />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5 pt-0.5">
              <span className="text-xs leading-snug font-semibold"><AwardName award={award} /></span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                <AwardGives amount={grantAmount(award.minimum, award.maximum)} services={award.services} />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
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
        "grid border-b border-border transition-[grid-template-rows,opacity] duration-500 ease-out last:border-b-0 motion-reduce:transition-none",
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
// sent: first the bar for applying, then a bar for each stage that follows. Everything about it is here, so a round
// isn't something to press: its awards are, and it has a link of its own to copy, which leads back to it. It's drawn
// by hand, with bars positioned by date, so there's no charting package to carry.
export function AwardsTimeline({
  rounds: all,
  shownPast,
  linked,
  filters,
  chosen,
  yearKind,
  onYearKind,
  onExpand,
  empty,
}: {
  rounds: TimelineRound[]
  // The rounds that have closed which are drawn, by id. The axis only reaches back as far as them.
  shownPast: string[]
  // The round a link has led to, which is outlined
  linked?: LinkedRound
  // What can be filtered, and what has been
  filters: ReactNode
  chosen: ReactNode
  // Whether its years are calendar or financial ones
  yearKind: YearKind
  onYearKind: (kind: YearKind) => void
  // Shows it as big as the screen, where that isn't how it is already
  onExpand?: () => void
  // Said when there is no round to draw
  empty: ReactNode
}) {
  const scroller = useRef<HTMLDivElement>(null)
  // What is round it, the years, seasons and months in its header, the short header, and the seasons and months in that
  const frame = useRef<HTMLDivElement>(null)
  const header = useRef<HTMLDivElement>(null)
  const short = useRef<HTMLDivElement>(null)
  const pinnedAxis = useRef<HTMLDivElement>(null)
  const [today] = useState(() => dayOf(currentTime()))
  const wanted = all.filter((r) => !r.past || shownPast.includes(r.round.roundId))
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

  // The axis starts at this month, or the one before in its first few days, or the month the earliest round shown opens
  // in if that is earlier
  const originOf = (list: TimelineRound[]) =>
    Math.min(monthStart(today - DAYS_BEFORE), ...list.map((r) => monthStart(dayOf(r.round.opens))))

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
    const scaleWith = (pad: number) => Math.max(zoom, (width - infoWidth - AXIS_PAD - pad) / (last - origin))
    const atStart = rounds.some((r) => (dayOf(r.round.opens) - origin) * scaleWith(0) < AXIS_PAD)
    const pad = atStart ? AXIS_PAD : 0
    const scale = scaleWith(pad)
    const months: { day: number; number: number; label: string; year: number }[] = []
    for (let day = origin; day < last; day = monthStart(day + 32)) {
      const d = new Date(day * DAY_MS)
      months.push({
        day,
        number: d.getUTCMonth() + 1,
        label: d.toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }),
        year: d.getUTCFullYear(),
      })
    }
    return { origin, pad, months, seasons: seasonsBetween(origin, last), scale, width: pad + (last - origin) * scale + AXIS_PAD }
  }, [rounds, today, width, infoWidth])

  const x = (day: number) => placeOn(axis, day)
  // The years, each from the first month of it that is drawn. Only their names and where they change depend on which kind
  // they are, so nothing else moves when that is switched.
  const nameOf = ({ year, number }: { year: number; number: number }) => yearName(yearKind, year, number)
  const years = axis.months.filter((month, i) => i === 0 || nameOf(month) !== nameOf(axis.months[i - 1]))
  const todayX = x(today)
  // From where one month, season or year starts, or the start of the axis, to where the next does, or to the end of it
  const span = (list: { day: number }[], i: number) => {
    const left = i === 0 ? 0 : x(list[i].day)
    return { left, width: (i + 1 < list.length ? x(list[i + 1].day) : axis.width) - left }
  }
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

  // How far the axis is faded out at each edge, from 0 to 1, by how much of it is past there, and where the short header
  // is scrolled to, which is where the timeline is. They are written to the elements, as they change with every bit of
  // scrolling and nothing else has to be drawn again for them.
  const followScroll = () => {
    const el = scroller.current
    if (!el || width === 0) return
    if (pinnedAxis.current) pinnedAxis.current.scrollLeft = el.scrollLeft
    const past = { left: el.scrollLeft, right: el.scrollWidth - el.clientWidth - el.scrollLeft }
    for (const [side, distance] of Object.entries(past)) {
      const t = Math.min(Math.max((distance - 1) / FADE_GROWS, 0), 1)
      // Eased at both ends, so that it neither starts nor stops suddenly
      frame.current?.style.setProperty(`--fade-${side}`, (t * t * (3 - 2 * t)).toFixed(3))
    }
  }

  // When the axis grows or shrinks, the day at its left edge stays where it is
  const drawn = useRef(axis)
  useLayoutEffect(() => {
    const el = scroller.current
    const before = drawn.current
    const moved = before.origin !== axis.origin || before.scale !== axis.scale || before.pad !== axis.pad
    // At the very start of the same axis it stays there
    if (el && moved && (before.origin !== axis.origin || el.scrollLeft > 0)) {
      const day = before.origin + (el.scrollLeft - before.pad) / before.scale
      el.scrollLeft = Math.max(0, placeOn(axis, day))
    }
    drawn.current = axis
    findOutOfView()
    followScroll()
  }, [axis])

  // The full header turns into the short one as it is scrolled past, by exactly as much as it is scrolled, either way.
  // "Rounds" stops at the top first, and what is under it goes by behind. Once the years have gone, the seasons stop there
  // too, and they and the months share what is left of the header, whose lower edge moves with the page as it would
  // anyway, until it is as tall as the short one. So at either end the two look the same, and nothing jumps or fades in.
  // These are written to the element, as they change with every bit of scrolling: how tall the seasons and months are
  // together (--rows), and how far along they (--turn) and "Rounds" (--title) are, from 0 to 1.
  useLayoutEffect(() => {
    const bar = short.current
    const rows = header.current
    if (!bar || !rows || width === 0) return
    let last = ""
    const follow = () => {
      const box = rows.getBoundingClientRect()
      // A box that is pointed at is a little bigger (LIFT)
      const scale = box.width / rows.offsetWidth || 1
      const height = box.height / scale
      const past = (bar.getBoundingClientRect().top - box.top) / scale
      const start = (height * 2) / 3
      const end = PINNED_HEIGHT - 1
      const left = between(end, height - past, start)
      const titleAt = TITLE_MIDDLE - end / 2
      const turn = (start - left) / (start - end)
      const title = between(0, (past - titleAt) / (height - end - titleAt), 1)
      const behind = between(0, (past - titleAt) / 12, 1)
      const stage = past >= height - end ? "short" : past >= height - start ? "turning" : past >= titleAt ? "title" : ""
      const next = [stage, left, turn, title, behind].join()
      if (next === last) return
      last = next
      bar.dataset.stage = stage
      bar.style.setProperty("--rows", `${left}px`)
      bar.style.setProperty("--turn", String(turn))
      bar.style.setProperty("--title", String(title))
      bar.style.setProperty("--behind", String(behind))
    }
    follow()
    // The page scrolls, or the dialog the timeline is expanded in. What is above it can also grow or fold away.
    document.addEventListener("scroll", follow, { capture: true, passive: true })
    const observer = new ResizeObserver(follow)
    observer.observe(rows)
    observer.observe(document.body)
    return () => {
      document.removeEventListener("scroll", follow, { capture: true })
      observer.disconnect()
    }
  }, [width === 0, wide])

  // Choosing a past round takes the view back to it. Once none are left, the view goes forward to the start of this
  // month, while they fold away.
  const before = useRef(shownPast)
  useEffect(() => {
    const added = all.find(
      ({ past, round }) => past && shownPast.includes(round.roundId) && !before.current.includes(round.roundId),
    )
    const emptied = shownPast.length === 0 && before.current.length > 0
    before.current = shownPast
    if (!added && !emptied) return
    const day = added ? dayOf(added.round.opens) : originOf(all.filter((r) => !r.past))
    const frame = requestAnimationFrame(() =>
      scrollTo(day === drawn.current.origin ? 0 : placeOn(drawn.current, day) - (added ? AXIS_PAD : 0), true),
    )
    return () => cancelAnimationFrame(frame)
  }, [shownPast])

  // Open on this month, or the one a round that is already under way opened in, rather than at the far left.
  // This waits for the timeline to have a width, since one inside a closed panel has none until it is
  // opened.
  const opened = useRef(false)
  useEffect(() => {
    if (opened.current || width === 0) return
    opened.current = true
    const underWay = rounds
      .filter((r) => dayOf(r.round.stages.result.closes) >= today)
      .map((r) => dayOf(r.round.opens))
    const first = Math.min(today, ...underWay)
    const month = monthStart(first)
    // Just past the line that month starts with, which would double the edge of the column beside it, unless what is first
    // is right there and would be drawn against that edge
    scrollTo(month === axis.origin ? 0 : Math.min(x(month) + 1, x(first) - AXIS_PAD), false)
  }, [width])

  // A link to a round leads to its row, and along the axis to its bars if they are out of view. A past round is still
  // growing in, and the view is already on its way to it (above).
  useEffect(() => {
    const entry = linked && all.find(({ round }) => round.slug === linked.slug)
    if (!entry || !onExpand || width === 0) return
    const frame = requestAnimationFrame(() => {
      const row = document.getElementById(roundRowId(linked.slug))
      // The keyboard carries on from there
      row?.focus({ preventScroll: true })
      row?.scrollIntoView({
        behavior: linked.arrived || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "start",
        inline: "nearest",
      })
      if (!entry.past) {
        scrollTo(placeOn(drawn.current, dayOf(entry.round.opens)) - AXIS_PAD, !linked.arrived)
      }
    })
    return () => cancelAnimationFrame(frame)
    // Again for the same round if a link asks for it again, but not each time the timeline changes width
  }, [linked?.asked, width === 0])

  // The lines the bars are read against: the start of each month, and today. Here and in the header, nothing is drawn at
  // the very start of the axis, as the edge of the column beside it is already a line there.
  const guides = (
    <>
      {axis.months.slice(1).map(({ day }) => (
        <span
          key={day}
          aria-hidden="true"
          className="absolute inset-y-0 border-l border-dashed border-border"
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

  // The axis fades into what it is drawn on (--surface) at each edge that has more of it past there, and more so the
  // further it is scrolled from that end (followScroll). This is in both headers and in every row, over the axis alone. The
  // words that stay in view beside the pinned column are over the fade on that side, so they can still be read.
  const fade = "absolute inset-y-0 w-16 from-(--surface) via-[color-mix(in_oklab,var(--surface)_55%,transparent)] via-45% to-transparent"
  const edgesFrom = (left: number) => (["left", "right"] as const).map((side) => (
    <div
      key={side}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", side === "left" ? "z-11" : "z-13")}
    >
      <div className="sticky h-full" style={{ left, width: width - infoWidth }}>
        <span
          className={cn(
            fade,
            side === "left"
              ? "left-0 origin-left transform-[scaleX(var(--fade-left,0))] bg-linear-to-r opacity-(--fade-left,0)"
              : "right-0 origin-right transform-[scaleX(var(--fade-right,0))] bg-linear-to-l opacity-(--fade-right,0)",
          )}
        />
      </div>
    </div>
  ))
  const edges = edgesFrom(infoWidth)

  // The column on the left keeps its place while the axis is scrolled past beside it. Above the bars,
  // on a narrow screen, it is as wide as the screen and keeps its place there too.
  const infoStyle = { width: wide ? INFO_WIDTH : width || undefined }
  // The strip down its left covers the part of a pixel that some screens leave between it and the edge.
  const infoEdge =
    wide &&
    "border-r border-border before:absolute before:inset-y-0 before:-left-px before:w-px before:bg-inherit"

  const renderRound = ({ round, awardList, otherAwards }: TimelineRound) => {
    // A stage that opens on the day the one before closes starts just after it, so bars never overlap
    let barEnd = -Infinity
    const stages = stageBars(round, today).map((bar) => {
      const left = Math.max(x(dayOf(bar.opens)), barEnd + 2)
      const barWidth = Math.max(6, x(dayOf(bar.closes) + 1) - left - 2)
      barEnd = left + barWidth
      return { ...bar, left, width: barWidth }
    })

    const isLinked = linked?.slug === round.slug

    return (
      <div
        id={onExpand && roundRowId(round.slug)}
        tabIndex={onExpand && -1}
        className={cn(
          "relative flex scroll-mt-24 bg-(--surface) text-left text-foreground outline-none [--surface:var(--card)]",
          !wide && "flex-col",
        )}
      >
        {/* The outline that says which round a link has led to. It goes round the part of the row in view, and over the
            column on the left. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
          <span
            className={cn(
              "sticky left-0 block h-full border-3 transition-[border-color] duration-500 in-[li:last-child]:rounded-b-[15px] motion-reduce:transition-none",
              isLinked ? "border-highlight" : "border-transparent",
            )}
            style={{ width: width || undefined }}
          />
        </span>

        {/* Everything there is to say about the round. As a column it is the colour of the header, so that the two frame
            the timeline; above the bars, on a narrow screen, there is no column to set apart. */}
        <div
          style={infoStyle}
          className={cn(
            "sticky left-0 z-20 flex shrink-0 flex-col gap-2 px-4 pt-5",
            wide ? "bg-background pb-5" : "pb-1",
            infoEdge,
          )}
        >
          <span className="flex items-start justify-between gap-2">
            <span className="flex flex-col gap-1">
              <h3 className="font-heading text-base leading-tight font-semibold text-balance">
                <Terms passive>{roundTitle(round)} Round</Terms>
              </h3>
              <RoundStatus round={round} />
            </span>
            <CopyRoundLink round={round} />
          </span>
          <Applications round={round} />
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <SealCheckIcon aria-hidden="true" weight="fill" className="size-4 shrink-0 text-violet-600 dark:text-violet-400" />
            {fill(COPY.rounds.decision_text, { date: formatShortDate(round.stages.result.closes) })}
          </span>
          <RoundAwards label={`Awards in the ${roundTitle(round)} Round`} awards={awardList} />
          {otherAwards.length > 0 && (
            <>
              <span aria-hidden="true" className="pt-1 text-xs text-muted-foreground">Also in this Round</span>
              <RoundAwards label={`Also in the ${roundTitle(round)} Round`} awards={otherAwards} quiet />
            </>
          )}
          <span className="flex pt-1 empty:hidden">
            <RoundApplyButton round={round} />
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
          {edges}
          {outOfView[round.roundId] && (
            <div className="absolute inset-0 z-14">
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
                      className="absolute top-9 h-px bg-foreground/30"
                      style={{ left: from, width: next.left - from }}
                    />
                  )}
                  {/* Hovering a bar says when the stage opens and closes, to the minute. It says so over the pointer, not over
                      the middle of the bar, which can be a long way off or out of view. */}
                  <Tooltip trackCursorAxis="x">
                    <TooltipTrigger
                      render={<span />}
                      className={cn(
                        "pointer-events-auto absolute top-6 h-6 border",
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
                    className="absolute inset-y-0 z-12 text-xs/4"
                    style={{ left: stage.left, width: room }}
                  >
                    <span
                      // The line for today passes behind the words, which keep clear of it
                      className="sticky flex h-full w-fit max-w-full flex-col justify-between [text-shadow:0_0_2px_var(--card),0_0_3px_var(--card),0_0_4px_var(--card)]"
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
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2">
          {filters}
          <div className="flex items-center gap-2 sm:ml-auto">
            <YearToggle kind={yearKind} onChange={onYearKind} />
            {onExpand && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-haspopup="dialog"
                onClick={onExpand}
                className="max-sm:hidden"
              >
                <ArrowsOutSimpleIcon data-icon="inline-start" aria-hidden="true" />
                Expand
                <span className="sr-only"> the timeline</span>
              </Button>
            )}
          </div>
        </div>
        {chosen}
        {/* With a past round shown the key is at its longest, and only the shorter of the controls leaves it room for one line */}
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-3 sm:flex-nowrap">
          <TimelineKey bars={wanted.flatMap(({ round }) => stageBars(round, today))} className="gap-x-3 sm:min-h-8" />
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

        {/* On the page it lifts as the page's other main boxes do. Expanded, it is the page. */}
        <div ref={frame} className={cn("relative", onExpand && [LIFT, "rounded-2xl [--lift:1.0052]"])}>
          {/* The short header: the seasons and the months, over the rounds for as long as any of them are in view. It isn't in
              what scrolls sideways, as nothing in there can stay at the top of the page, so it is scrolled along with it.
              It takes over from the full one while the two still look the same, and then changes shape (see above), so
              everything in it goes from how it is there to how it is here by --turn. It leaves before the frame's round
              corners at the bottom do. The shadow, in its own colour, covers the part of a pixel that some screens leave
              between it and the top. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-px top-0 bottom-4 z-40">
            <div ref={short} style={{ height: PINNED_HEIGHT }} className="group/short sticky top-0 [--surface:var(--background)]">
              {wide && (
                <div
                  style={{ width: INFO_WIDTH, "--title-height": `${TITLE_HEIGHT}px` } as React.CSSProperties}
                  className="pointer-events-auto invisible absolute top-0 left-0 z-1 h-(--title-height) rounded-tl-2xl border-r border-border bg-(--surface) shadow-[0_-1px_0_var(--surface)] group-data-[stage=short]/short:h-full group-data-[stage=short]/short:rounded-none group-data-[stage=short]/short:border-b group-data-[stage=short]/short:visible group-data-[stage=title]/short:visible group-data-[stage=turning]/short:visible"
                >
                  <span
                    style={{ height: PINNED_HEIGHT - 1 }}
                    className="flex items-center px-4 font-heading text-[calc(1.25rem-var(--title,0)*0.25rem)] leading-tight font-bold tracking-tight"
                  >
                    {COPY.rounds.title}
                  </span>
                  {/* What goes by under it fades out as it gets there */}
                  <span className="pointer-events-none absolute inset-x-0 top-full h-4 bg-linear-to-b from-(--surface) to-transparent opacity-(--behind,0) group-data-[stage=short]/short:hidden" />
                </div>
              )}
              {/* A little taller than the header, for "Today" to hang from it */}
              <div
                ref={pinnedAxis}
                style={{ left: infoWidth }}
                className="pointer-events-none invisible absolute top-0 right-0 h-[calc(var(--rows,0px)+1.3125rem)] overflow-hidden whitespace-nowrap shadow-[0_-1px_0_var(--surface)] group-data-[stage=short]/short:visible group-data-[stage=turning]/short:visible"
              >
                <div
                  className="pointer-events-auto relative box-content h-(--rows) border-b border-border bg-(--surface) text-[calc(0.875rem-var(--turn,0)*0.125rem)]"
                  style={{ width: axis.width }}
                >
                  {axis.seasons.map(({ day, season }, i) => {
                    const SeasonIcon = SEASON_ICONS[season]
                    return (
                      <span
                        key={day}
                        className="absolute top-0 h-1/2 border-b border-border not-first:border-l"
                        style={span(axis.seasons, i)}
                      >
                        <span className="sticky left-0 z-12 flex h-full w-fit items-center gap-1.5 px-2 font-semibold">
                          <SeasonIcon weight="bold" className="size-[calc(1rem-var(--turn,0)*0.125rem)] shrink-0 text-muted-foreground" />
                          {season}
                        </span>
                      </span>
                    )
                  })}
                  {/* The month's number makes way for its year, as the row of years has gone */}
                  {axis.months.map(({ day, number, label, year }, i) => (
                    <span
                      key={day}
                      className="absolute top-1/2 h-1/2 border-border not-data-first:border-l"
                      data-first={i === 0 || undefined}
                      style={span(axis.months, i)}
                    >
                      <span className="sticky left-0 z-12 flex h-full w-fit items-center px-2 font-semibold">
                        <span className="mr-[calc((1-var(--turn,0))*0.375rem)] flex h-5 w-[calc((1-var(--turn,0))*1.25rem)] shrink-0 items-center justify-center overflow-hidden rounded-md bg-foreground/10 text-xs font-bold tabular-nums opacity-[calc(1-var(--turn,0)*1.6)]">
                          {number}
                        </span>
                        {label}
                        <span className={cn("ml-[calc(var(--turn,0)*0.25rem)] font-normal text-muted-foreground tabular-nums opacity-[calc(var(--turn,0)*1.6-0.6)]", yearKind === "calendar" ? "w-[calc(var(--turn,0)*2.35em)]" : "w-[calc(var(--turn,0)*3.9em)]")}>
                          {nameOf({ year, number })}
                        </span>
                      </span>
                    </span>
                  ))}
                  {/* It goes from standing on the line under the months to hanging from it */}
                  <span
                    className="absolute top-full z-10 [translate:-50%_calc((var(--turn,0)-1)*100%)] rounded-t-[calc((1-var(--turn,0))*0.25rem)] rounded-b-[calc(var(--turn,0)*0.25rem)] bg-destructive px-1.5 py-0.5 text-[10px] leading-none font-medium text-background"
                    style={{ left: todayX }}
                  >
                    Today
                  </span>
                  {edgesFrom(0)}
                </div>
              </div>
            </div>
          </div>
          <div
            ref={scroller}
            onScroll={() => {
              findOutOfView()
              followScroll()
            }}
            // Something that scrolls has to be reachable with the keyboard, to be scrolled with its arrow keys
            {...(scrolls && { tabIndex: 0, role: "region", "aria-label": "Timeline of Rounds" })}
            // A click in it gives it focus too, or in Safari a click on any button in it. It doesn't keep that, or a drawer
            // that was opened from it would give focus back to it on closing, and the whole timeline would be outlined.
            onFocus={({ target, currentTarget }) => {
              if (target === currentTarget && !target.matches(":focus-visible")) target.blur()
            }}
            className="overflow-x-auto rounded-2xl border border-border bg-card outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <div className="min-w-full" style={{ width: infoWidth + axis.width }}>
              {/* What a round is, over the column of them. Then the years, the seasons, which the rounds are named after,
                  and the months, over the same column as the bars, with today beneath them. None of it can be pressed, so
                  it is the colour of the page. */}
              <div className={cn("flex border-b border-border bg-(--surface) [--surface:var(--background)]", !wide && "flex-col")}>
                <div
                  style={infoStyle}
                  className={cn(
                    "sticky left-0 z-20 shrink-0 bg-inherit px-4 py-4",
                    !wide && "border-b border-border",
                    infoEdge,
                  )}
                >
                  <RoundsIntro />
                </div>
                <div
                  ref={header}
                  aria-hidden="true"
                  className="relative min-h-36 shrink-0 overflow-clip whitespace-nowrap"
                  style={{ width: axis.width }}
                >
                  {/* Three rows of the same height. The name of a year, a season or a month stays in view for as long as any
                      of it does. */}
                  {years.map((month, i) => (
                    <span
                      key={month.day}
                      className="absolute top-0 h-1/3 overflow-x-clip border-b border-l border-border first:border-l-0"
                      style={span(years, i)}
                    >
                      <span
                        key={yearKind}
                        className="sticky z-12 flex h-full w-fit animate-in items-center gap-1.5 px-2 text-sm font-bold tabular-nums duration-300 fade-in motion-reduce:animate-none"
                        style={{ left: infoWidth }}
                      >
                        {nameOf(month)}
                        {yearKind === "financial" && (
                          <span className="text-xs font-normal text-muted-foreground">April to March</span>
                        )}
                      </span>
                    </span>
                  ))}
                  {axis.seasons.map(({ day, season }, i) => {
                    const SeasonIcon = SEASON_ICONS[season]
                    return (
                      <span
                        key={day}
                        className="absolute top-1/3 h-1/3 border-b border-border not-data-first:border-l"
                        data-first={i === 0 || undefined}
                        style={span(axis.seasons, i)}
                      >
                        <span
                          className="sticky z-12 flex h-full w-fit items-center gap-1.5 px-2 text-sm font-semibold"
                          style={{ left: infoWidth }}
                        >
                          {/* Violet, as it is only a label: amber is for what can be pressed, and for the Application Stage just below */}
                          <SeasonIcon weight="bold" className="size-4 shrink-0 text-muted-foreground" />
                          {season}
                        </span>
                      </span>
                    )
                  })}
                  {axis.months.map(({ day, number, label }, i) => (
                    <span
                      key={day}
                      className="absolute top-2/3 h-1/3 border-border not-data-first:border-l"
                      data-first={i === 0 || undefined}
                      style={span(axis.months, i)}
                    >
                      <span
                        className="sticky z-12 flex h-full w-fit items-center gap-1.5 px-2 text-sm font-semibold"
                        style={{ left: infoWidth }}
                      >
                        {/* In a box of its own, as "1 January" would be the first of the month */}
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-foreground/10 text-xs font-bold tabular-nums">
                          {number}
                        </span>
                        {label}
                      </span>
                    </span>
                  ))}
                  <span
                    className="absolute bottom-0 z-10 -translate-x-1/2 rounded-t bg-destructive px-1.5 py-0.5 text-[10px] leading-none font-medium text-background"
                    style={{ left: todayX }}
                  >
                    Today
                  </span>
                  {edges}
                </div>
              </div>

              {/* What the keyboard goes to stops short of the short header */}
              <ul className="[&_:is(a,button)]:scroll-mt-20">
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
                <p className="p-6 text-sm text-muted-foreground"><Terms>{empty}</Terms></p>
              )}
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
