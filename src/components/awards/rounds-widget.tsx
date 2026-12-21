import { useEffect, useRef, useState } from "react"
import { ArrowDownIcon } from "@phosphor-icons/react/dist/ssr/ArrowDown"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"

import { Sheet, SheetContent } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  applicationsLeft,
  capacityTier,
  formatMoney,
  getRoundStatus,
  groupRounds,
  isNearlyFull,
  plural,
  roundTitle,
  type Award,
  type AwardRound,
  type Catalogue,
  type RoundGroup,
  upcomingGroups,
} from "@lib/awards"
import { cn } from "@lib/utils"
import { watchScrollFade } from "@lib/scroll-fade"
import { currentTime, formatShortDate, londonDay as dayOf } from "@lib/site-status"
import {
  STAGES,
  STATE_KEY,
  barStyle,
  statusText,
  type Progress,
  type StageId,
} from "./timeline-stages"
import { RoundApplyButton } from "./round-apply-button"
import { RoundDetail } from "./round-detail"

const DAY_MS = 86400000

const stageDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/London",
})

const PROGRESS_TEXT: Record<Progress, string> = {
  current: "Under way",
  done: "Finished",
  next: "To come",
}

const monthStart = (day: number) => {
  const d = new Date(day * DAY_MS)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / DAY_MS
}

const windows = (round: AwardRound) =>
  [
    { id: "applications", opens: round.opens, closes: round.closes },
    { id: "review", ...round.stages.review },
    { id: "panel", ...round.stages.panel },
    { id: "result", ...round.stages.result },
  ] as { id: StageId; opens: string; closes: string }[]

// How much a round needs attention, by the rules the bar above the panel uses: closing within three days
// or almost out of places is urgent, within two weeks or running low is soon.
type Urgency = "urgent" | "soon" | "normal"

function urgencyOf(round: AwardRound, status: ReturnType<typeof getRoundStatus>): Urgency {
  if (status.state !== "open") return "normal"
  const share = round.applicationLimit > 0 ? applicationsLeft(round) / round.applicationLimit : 1
  if (status.days <= 3 || share <= 0.1) return "urgent"
  return status.days <= 14 || share <= 1 / 3 ? "soon" : "normal"
}

// How many applications a round takes, and once it is open how many are left. The bar fills as they are
// received, and turns red when few are left.
function Capacity({
  round,
  status,
}: {
  round: AwardRound
  status: ReturnType<typeof getRoundStatus>
}) {
  const limit = round.applicationLimit
  if (limit <= 0) return null
  if (status.state === "upcoming") {
    return <span className="text-xs text-muted-foreground">Takes up to {limit} applications</span>
  }
  const full = status.full === true || round.applicationsReceived >= limit
  const nearlyFull = !full && status.state === "open" && isNearlyFull(round)
  const left = applicationsLeft(round)
  const tone = full
    ? "bg-muted-foreground/60"
    : { plenty: "bg-emerald-500", some: "bg-amber-500", low: "bg-destructive" }[capacityTier(round)]
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-white/15"
      >
        <span
          className={cn("block h-full rounded-full", tone)}
          style={{ width: `${Math.min(100, (round.applicationsReceived / limit) * 100)}%` }}
        />
      </span>
      <span
        className={cn(
          "text-xs tabular-nums",
          nearlyFull ? "font-semibold text-red-300" : "text-muted-foreground",
        )}
      >
        {full
          ? `Full: all ${limit} received`
          : status.state === "open"
            ? `${nearlyFull ? "Only " : ""}${left} of ${limit} left`
            : `${round.applicationsReceived} of ${limit} received`}
      </span>
    </span>
  )
}

// "3 awards", which lists them on hover, and still opens the round when it is pressed.
function AwardsCount({ awards, onPick }: { awards: Award[]; onPick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span />}
        onClick={onPick}
        className="group/count pointer-events-auto inline-flex cursor-pointer items-center gap-1 align-bottom"
      >
        <MedalIcon aria-hidden="true" weight="fill" className="size-3 shrink-0 text-primary" />
        <span className="underline decoration-white/40 decoration-dotted underline-offset-4 transition-colors group-hover/count:text-foreground group-hover/count:decoration-foreground">
          {plural(awards.length, "award")}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-80">
        <p className="font-semibold">{plural(awards.length, "award")} in this round</p>
        <ul className="mt-1.5 flex flex-col gap-1.5">
          {awards.map((award) => (
            <li key={award.id} className="flex flex-col">
              <span>{award.name}</span>
              {award.maximum > 0 && (
                <span className="text-violet-300">Up to {formatMoney(award.maximum)}</span>
              )}
            </li>
          ))}
        </ul>
      </TooltipContent>
    </Tooltip>
  )
}

// The rounds as a compact timeline for the panel at the top of every page: one slim row for each, all on
// one scale that fits the width it is given, so there is nothing to scroll. It draws the same stages in
// the same colours as the awards page's timeline, and opens the same sheet for a round, but leaves
// the awards, dates and places to the sheet.
function RoundsWidget({ groups }: { groups: RoundGroup[] }) {
  const [picked, setPicked] = useState<string>()
  const [today] = useState(() => dayOf(currentTime()))
  // Where the page has the full timeline, the link goes down to it rather than to another page. The
  // awards page says when its timeline has been drawn, which can be after this has.
  const [timelineHere, setTimelineHere] = useState(false)
  useEffect(() => {
    const check = () => setTimelineHere(document.getElementById("timeline") !== null)
    check()
    window.addEventListener("awards:timeline-ready", check)
    return () => window.removeEventListener("awards:timeline-ready", check)
  }, [])
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => (list.current ? watchScrollFade(list.current) : undefined), [groups])
  // How wide the axis is, to tell whether a month's name would run into "Today"
  const axis = useRef<HTMLDivElement>(null)
  const [axisWidth, setAxisWidth] = useState(400)
  useEffect(() => {
    const el = axis.current
    if (!el) return
    const observer = new ResizeObserver(() => setAxisWidth(el.clientWidth || 400))
    observer.observe(el)
    return () => observer.disconnect()
  }, [groups])

  // Rounds that are over don't belong in what is coming up
  const shown = upcomingGroups(groups)
  // The bar above says how many rounds there are to see, so it needs to be told when this knows
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("site-status:rounds", { detail: shown.length }))
  }, [shown.length])
  const selected = shown.find((group) => group.round.roundId === picked)

  if (shown.length === 0) {
    return (
      <p className="rounded-2xl border border-white/10 bg-violet-990 px-5 py-6 text-sm text-muted-foreground">
        No rounds are open or planned right now.
      </p>
    )
  }

  // One axis for every round: from today, or the first round to open, to the last decision.
  const origin = Math.min(today, ...shown.map(({ round }) => dayOf(round.opens)))
  const last = Math.max(...shown.map(({ round }) => dayOf(round.stages.result.closes))) + 1
  const span = Math.max(1, last - origin)
  const at = (day: number) => ((day - origin) / span) * 100

  const todayAt = at(today)
  const px = (percent: number) => (percent / 100) * axisWidth
  // "Today" is a pill centred on its line; a month's name starts a little after its line
  const PILL = 21
  const labelWidth = (label: string) => label.length * 6.4 + 10
  const months: { day: number; label: string }[] = []
  let pillBeforeLine = false
  // From the small breakpoint up, a column beside the bars is empty in this row
  const roomOnLeft = matchMedia("(min-width: 640px)").matches
  for (let day = monthStart(origin) + 31; day <= last; day = monthStart(day + 32)) {
    const d = new Date(day * DAY_MS)
    const label = d.toLocaleDateString("en-GB", {
      month: "short",
      timeZone: "UTC",
    })
    const name = d.getUTCMonth() === 0 ? `${label} ${d.getUTCFullYear()}` : label
    const previous = months[months.length - 1]
    if (previous && px(at(day)) - px(at(previous.day)) < labelWidth(previous.label) + 6) continue
    const meetsToday =
      px(at(day)) + 7 < px(todayAt) + PILL + 2 &&
      px(at(day)) + labelWidth(name) > px(todayAt) - PILL
    if (meetsToday) {
      // The pill steps to the left of its line if there is room for it there, and otherwise the month waits
      if (px(todayAt) >= PILL * 2 || roomOnLeft) pillBeforeLine = true
      else continue
    }
    months.push({ day, label: name })
  }

  // Each round with where it has got to, and what each of its stages is doing
  const timeline = shown.map(({ round, rows }) => {
    const status = getRoundStatus(round)
    const urgency = urgencyOf(round, status)
    const stages = windows(round).map((stage) => {
      const progress: Progress =
        today > dayOf(stage.closes) ? "done" : today >= dayOf(stage.opens) ? "current" : "next"
      return {
        ...stage,
        // The first stage is only live while the round is open
        progress:
          stage.id === "applications"
            ? status.state === "open"
              ? ("current" as const)
              : status.state === "upcoming"
                ? ("next" as const)
                : ("done" as const)
            : progress,
        from: at(dayOf(stage.opens)),
        to: at(dayOf(stage.closes) + 1),
      }
    })
    return { round, rows, status, urgency, stages }
  })
  const present = new Set(timeline.flatMap(({ stages }) => stages.map((stage) => stage.progress)))

  const columns = "sm:grid-cols-[12.5rem_minmax(0,1fr)]"

  return (
    <TooltipProvider delay={150}>
      <div className="flex flex-col gap-3">
        <div className="rounded-2xl border border-white/10 bg-violet-990 px-1 py-1">
          {/* The months, over the same column as the bars */}
          <div className={cn("grid px-3 pt-2 sm:gap-x-5", columns)} aria-hidden="true">
            <span className="max-sm:hidden" />
            <div ref={axis} className="relative h-5 text-[11px] text-muted-foreground">
              {months.map(({ day, label }) => (
                <span
                  key={day}
                  className="absolute top-0 border-l border-white/15 pl-1.5 leading-5 whitespace-nowrap"
                  style={{ left: `${at(day)}%` }}
                >
                  {label}
                </span>
              ))}
              {todayAt >= 0 && todayAt <= 100 && (
                <span
                  className={cn(
                    "absolute top-0.5 z-10 rounded bg-destructive px-1.5 py-0.5 text-[10px] leading-none font-medium text-background",
                    pillBeforeLine ? "-translate-x-full" : "-translate-x-1/2",
                  )}
                  style={{ left: `${todayAt}%` }}
                >
                  Today
                </span>
              )}
            </div>
          </div>

          {/* Three rounds are as tall as this gets; any more are scrolled to, under a fade that says so */}
          <ul
            ref={list}
            className="scroll-fade max-h-80 overflow-x-hidden sm:max-h-64 overflow-y-auto overscroll-contain"
          >
            {timeline.map(({ round, rows, status, urgency, stages }) => {
              return (
                <li key={round.roundId} className="relative">
                  {/* The whole row opens the round, as a card does on the full timeline. */}
                  <button
                    type="button"
                    onClick={() => setPicked(round.roundId)}
                    aria-label={`${roundTitle(round)} round: see its awards`}
                    className="absolute inset-0 rounded-xl outline-none transition-colors hover:bg-white/[0.05] focus-visible:bg-white/[0.05] focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50"
                  />
                  <div
                    className={cn(
                      "pointer-events-none relative grid gap-x-5 gap-y-2 px-3 py-3 sm:items-center",
                      columns,
                    )}
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-heading text-sm leading-tight font-semibold text-balance">
                        {roundTitle(round)} round
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {urgency !== "normal" && (
                          <span
                            aria-hidden="true"
                            className={cn(
                              "site-status-pulse relative size-1.5 shrink-0 rounded-full",
                              urgency === "urgent" ? "bg-red-400" : "bg-amber-400",
                            )}
                          />
                        )}
                        <span>
                          <span
                            className={cn(
                              status.state === "open" && "font-semibold text-primary",
                              urgency === "urgent" && "text-red-300",
                              status.state === "upcoming" && "text-primary/90",
                            )}
                          >
                            {statusText(round)}
                          </span>
                          {" · "}
                          <AwardsCount awards={rows} onPick={() => setPicked(round.roundId)} />
                        </span>
                      </span>
                      <Capacity round={round} status={status} />
                      <span className="pointer-events-auto mt-1.5 flex empty:hidden">
                        <RoundApplyButton round={round} size="xs" />
                      </span>
                    </div>

                    <div className="relative h-5" aria-hidden="true">
                      {/* A line joins one stage to the next across any days between them. */}
                      {stages.slice(0, -1).map((stage, i) =>
                        stages[i + 1].from - stage.to > 0.4 ? (
                          <span
                            key={stage.id}
                            className="absolute top-1/2 h-px bg-white/30"
                            style={{
                              left: `${stage.to}%`,
                              width: `${stages[i + 1].from - stage.to}%`,
                            }}
                          />
                        ) : null,
                      )}
                      {stages.map((stage, i) => {
                        const first = dayOf(stage.opens)
                        const final = dayOf(stage.closes)
                        return (
                          <Tooltip key={stage.id}>
                            <TooltipTrigger
                              render={<span />}
                              onClick={() => setPicked(round.roundId)}
                              className={cn(
                                "pointer-events-auto absolute top-1/2 h-3 -translate-y-1/2 cursor-pointer border",
                                // Only the ends of the whole round are rounded, so the stages read as one bar.
                                i === 0 && "rounded-l-full",
                                i === stages.length - 1 && "rounded-r-full",
                                barStyle(stage.id, stage.progress),
                              )}
                              style={{
                                left: `${stage.from}%`,
                                width: `max(4px, calc(${stage.to - stage.from}% - 2px))`,
                              }}
                            />
                            <TooltipContent>
                              <p className="flex items-center gap-1.5 font-semibold">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    "size-2 rounded-full border",
                                    STAGES[stage.id].solid,
                                  )}
                                />
                                {STAGES[stage.id].label}
                                <span className="font-normal text-violet-300">
                                  · {PROGRESS_TEXT[stage.progress].toLowerCase()}
                                </span>
                              </p>
                              <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                                <dt className="text-violet-300">
                                  {first === final ? "Day" : "First day"}
                                </dt>
                                <dd>{stageDate.format(new Date(stage.opens))}</dd>
                                {first !== final && (
                                  <>
                                    <dt className="text-violet-300">Last day</dt>
                                    <dd>{stageDate.format(new Date(stage.closes))}</dd>
                                  </>
                                )}
                              </dl>
                            </TooltipContent>
                          </Tooltip>
                        )
                      })}
                      {todayAt >= 0 && todayAt <= 100 && (
                        <span
                          className="absolute -inset-y-3 z-10 w-px bg-destructive/80"
                          style={{ left: `${todayAt}%` }}
                        />
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] text-muted-foreground">
            {(Object.keys(STAGES) as StageId[]).map((id) => (
              <li key={id} className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={cn("h-3 w-5 rounded-sm border", STAGES[id].solid)}
                />
                {STAGES[id].label}
              </li>
            ))}
            {/* How a stage is drawn, as on the full timeline: only the states there are to be seen */}
            {STATE_KEY.filter(({ progress }) => present.has(progress)).map(
              ({ label, swatch }, i) => (
                <li key={label} className="flex items-center gap-1.5">
                  {i === 0 && (
                    <span
                      aria-hidden="true"
                      className="mr-1.5 hidden h-4 w-px bg-white/15 sm:block"
                    />
                  )}
                  <span aria-hidden="true" className={cn("h-3 w-5 rounded-sm border", swatch)} />
                  {label}
                </li>
              ),
            )}
          </ul>
          <a
            href="/awards"
            onClick={(event) => {
              if (!timelineHere) return
              event.preventDefault()
              window.dispatchEvent(new Event("awards:show-timeline"))
              document.querySelector("site-status")?.dispatchEvent(new Event("site-status:close"))
              // After the panel has folded (it takes 350ms) and the timeline view, if it was not showing, has rendered
              setTimeout(() => {
                document.getElementById("timeline")?.scrollIntoView({
                  behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "auto"
                    : "smooth",
                  block: "start",
                })
              }, 400)
            }}
            className="group/full inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] py-1 pr-2.5 pl-3 text-xs font-medium outline-none transition-colors hover:border-primary/60 hover:bg-white/10 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {timelineHere ? "See the full timeline" : "Go to awards page"}
            {/* Down on the awards page, where the timeline is further down the page */}
            {timelineHere ? (
              <ArrowDownIcon
                aria-hidden="true"
                weight="bold"
                className="size-3 transition-transform group-hover/full:translate-y-0.5 motion-reduce:transition-none"
              />
            ) : (
              <ArrowRightIcon
                aria-hidden="true"
                weight="bold"
                className="size-3 transition-transform group-hover/full:translate-x-0.5 motion-reduce:transition-none"
              />
            )}
          </a>
        </div>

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
    </TooltipProvider>
  )
}

// The widget as the panel at the top of every page shows it. It is given the whole catalogue and works out
// which rounds to show from the day it is in the visitor's browser, so it renders nothing until then: a
// page built a week ago would otherwise be drawn as it was on the day it was built.
export default function RoundsWidgetBanner({ catalogue }: { catalogue: Catalogue }) {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  if (!ready) return null
  return (
    <div className="awards-theme text-foreground">
      <RoundsWidget groups={groupRounds(catalogue).groups} />
    </div>
  )
}
