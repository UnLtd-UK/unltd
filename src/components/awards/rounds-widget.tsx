import { useEffect, useRef, useState } from "react"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  getRoundStatus,
  grantAmount,
  groupRounds,
  mostRelevant,
  plural,
  roundTitle,
  type Award,
  type AwardRound,
  type Catalogue,
  type RoundGroup,
  upcomingGroups,
} from "@lib/awards"
import { Terms } from "@/components/glossary/terms"
import { cn } from "@lib/utils"
import { MAX_ROUNDS, currentTime, formatShortDate, londonDay as dayOf } from "@lib/site-status"
import {
  barStyle,
  type Progress,
  type StageId,
} from "./timeline-stages"
import { TimelineKey } from "./timeline-key"
import { AwardGives } from "./award-gives"
import { Applications, RoundStatus } from "./round-facts"
import { LinkButton } from "./link-button"
import { CHECK_HOVER } from "./round-apply-button"
import { roundAddress } from "./round-link"
import { StageTooltipContent } from "./stage-tooltip"

const DAY_MS = 86400000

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

// "3 awards", which lists them on hover
function AwardsCount({ awards }: { awards: Award[] }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span />}
        className="group/count inline-flex items-center gap-1 align-bottom"
      >
        <MedalIcon aria-hidden="true" weight="fill" className="size-3 shrink-0 text-highlight" />
        <span className="underline decoration-current/60 decoration-dotted underline-offset-4 transition-colors group-hover/count:text-foreground">
          {plural(awards.length, "Award")}
        </span>
        {/* The tooltip is only for a mouse, as this isn't something to press */}
        <span className="sr-only">: {awards.map(({ name }) => name).join(", ")}</span>
      </TooltipTrigger>
      <TooltipContent className="max-w-80">
        <p className="flex items-center gap-1.5 font-semibold">
          <MedalIcon aria-hidden="true" weight="fill" className="size-4 shrink-0 text-highlight" />
          {plural(awards.length, "Award")} in this Round
        </p>
        <ul className="mt-1.5 flex flex-col gap-1.5">
          {awards.map((award) => (
            <li key={award.id} className="flex flex-col">
              <span>{award.name}</span>
              <span className="text-muted-foreground">
                <AwardGives amount={grantAmount(award.minimum, award.maximum)} services={award.services} />
              </span>
            </li>
          ))}
        </ul>
      </TooltipContent>
    </Tooltip>
  )
}

// The rounds that matter most right now as a compact timeline for the panel at the top of every page: one slim row for each, all on
// one scale that fits the width it is given, so there is nothing to scroll. It draws the same stages in
// the same colours as the awards page's timeline. Hovering shows the dates and the awards. It is there to be read: only
// the button that goes to the round on the awards page is pressed. That page says what applying involves, so checking
// eligibility starts there rather than here.
function RoundsWidget({ groups }: { groups: RoundGroup[] }) {
  const [today] = useState(() => dayOf(currentTime()))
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
  const upcoming = upcomingGroups(groups)
  // Only a couple of them fit. The link above to the full timeline says how many more there are, so it needs to be
  // told when this knows.
  const shown = mostRelevant(upcoming, MAX_ROUNDS)
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("site-status:rounds", { detail: upcoming.length }))
  }, [upcoming.length])

  if (shown.length === 0) {
    return (
      <p className="rounded-2xl border border-border bg-card px-5 py-6 text-sm text-muted-foreground">
        <Terms>No Rounds are open or planned right now.</Terms>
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
      // The pill steps to the left of its line if that is clear of the name and there is room for it there, and
      // otherwise the month goes without one
      if (at(day) >= todayAt && (px(todayAt) >= PILL * 2 || roomOnLeft)) pillBeforeLine = true
      else continue
    }
    months.push({ day, label: name })
  }

  // Each round with where it has got to, and what each of its stages is doing
  const timeline = shown.map(({ round, rows }) => {
    const status = getRoundStatus(round)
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
    return { round, rows, stages }
  })

  // Two rounds share out the height of the cards beside them, so that both sides end together. One would only be mostly empty.
  const fills = timeline.length > 1
  const columns = "sm:grid-cols-[15.75rem_minmax(0,1fr)]"
  const showsToday = todayAt >= 0 && todayAt <= 100

  return (
    <TooltipProvider delay={150}>
      <div className="flex flex-1 flex-col gap-3">
        {/* Laid out as the full timeline is: the months and the column of rounds are the colour of the page, and frame the bars */}
        <div className={cn("flex flex-col overflow-hidden rounded-2xl border border-border bg-card", fills && "lg:flex-1")}>
          {/* The months, over the same column as the bars. Beside them is nothing, so there is no line between the two, and
              "Today" can reach over to there. */}
          <div className={cn("grid border-b border-border bg-background pt-2", columns)} aria-hidden="true">
            <span className="max-sm:hidden" />
            <div className="px-4 sm:px-5">
              <div ref={axis} className="relative h-6 text-[11px] text-muted-foreground">
                {months.map(({ day, label }) => (
                  <span
                    key={day}
                    className="absolute inset-y-0 border-l border-border pl-1.5 leading-5 whitespace-nowrap"
                    style={{ left: `${at(day)}%` }}
                  >
                    {label}
                  </span>
                ))}
                {showsToday && (
                  <span
                    className={cn(
                      // Joined to the line below it, where that comes up to it
                      "absolute bottom-0 z-10 rounded sm:rounded-b-none bg-destructive px-1.5 py-0.5 text-[10px] leading-none font-medium text-background",
                      pillBeforeLine ? "-translate-x-full" : "-translate-x-1/2",
                    )}
                    style={{ left: `${todayAt}%` }}
                  >
                    Today
                  </span>
                )}
              </div>
            </div>
          </div>

          <ul className={cn("divide-y divide-border", fills && "lg:flex lg:flex-1 lg:flex-col")}>
            {timeline.map(({ round, rows, stages }) => {
              return (
                <li key={round.roundId} className={cn("grid lg:flex-1", columns)}>
                  <div className="flex min-w-0 flex-col justify-center gap-0.5 px-4 pt-3 pb-1 sm:border-r sm:border-border sm:bg-background sm:pb-3">
                    <span className="font-heading text-sm leading-tight font-semibold text-balance">
                      <Terms passive>{roundTitle(round)} Round</Terms>
                    </span>
                    <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
                      <RoundStatus round={round} />
                      <AwardsCount awards={rows} />
                    </span>
                    <Applications round={round} className="mt-1" />
                    {/* On the awards page itself, the banner's script goes down to the round instead (SiteStatus.astro) */}
                    <span className="mt-1.5 flex">
                      <LinkButton
                        href={roundAddress(round.slug)}
                        data-go-to-round={round.slug}
                        size="xs"
                        className={cn(CHECK_HOVER, "group/go")}
                        aria-label={`Go to the ${roundTitle(round)} Round`}
                      >
                        Go to Round
                        <ArrowRightIcon
                          aria-hidden="true"
                          weight="bold"
                          data-icon="inline-end"
                          className="transition-transform group-hover/go:translate-x-0.5 group-data-here/status:rotate-90 group-data-here/status:group-hover/go:translate-x-0 group-data-here/status:group-hover/go:translate-y-0.5 motion-reduce:transition-none"
                        />
                      </LinkButton>
                    </span>
                  </div>

                  {/* On a phone this is below what the round is, so the lines only cross its bar */}
                  <div className="relative flex items-center px-4 pt-2 pb-3 sm:px-5 sm:py-3" aria-hidden="true">
                    <div className="pointer-events-none absolute inset-x-4 inset-y-0 sm:inset-x-5">
                      {months.map(({ day }) => (
                        <span
                          key={day}
                          className="absolute inset-y-0 border-l border-dashed border-border"
                          style={{ left: `${at(day)}%` }}
                        />
                      ))}
                      {showsToday && (
                        <span className="absolute inset-y-0 z-10 w-px bg-destructive/80" style={{ left: `${todayAt}%` }} />
                      )}
                    </div>
                    <div className="relative h-5 w-full">
                      {/* A line joins one stage to the next across any days between them. */}
                      {stages.slice(0, -1).map((stage, i) =>
                        stages[i + 1].from - stage.to > 0.4 ? (
                          <span
                            key={stage.id}
                            className="absolute top-1/2 h-px bg-foreground/30"
                            style={{
                              left: `${stage.to}%`,
                              width: `${stages[i + 1].from - stage.to}%`,
                            }}
                          />
                        ) : null,
                      )}
                      {stages.map((stage, i) => {
                        return (
                          <Tooltip key={stage.id} trackCursorAxis="x">
                            <TooltipTrigger
                              render={<span />}
                              className={cn(
                                "absolute top-1/2 h-3 -translate-y-1/2 border",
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
                            <StageTooltipContent
                              stage={stage.id}
                              progress={stage.progress}
                              opens={stage.opens}
                              closes={stage.closes}
                            />
                          </Tooltip>
                        )
                      })}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <TimelineKey bars={timeline.flatMap(({ stages }) => stages)} />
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
  const { groups } = groupRounds(catalogue)
  return (
    <div className="awards-theme flex flex-1 flex-col text-foreground">
      <RoundsWidget groups={groups} />
    </div>
  )
}
