import { useLayoutEffect, useRef, useState } from "react"
import { CalendarDotsIcon } from "@phosphor-icons/react/dist/ssr/CalendarDots"

import { TEXT_LINK } from "@lib/actions"
import { getRoundStatus, type Award, type RoundGroup } from "@lib/awards"
import { cn } from "@lib/utils"
import { AwardsTimeline, type TimelineRound } from "./awards-timeline"
import { DialogShell, showDialog } from "./dialog-shell"
import { ChosenFilters, FilterMenus, type Filter } from "./round-filters"
import type { LinkedRound } from "./round-link"
import type { YearKind } from "./year-toggle"

// Every round laid out by date, with its awards, under what filters them. It
// can be expanded to fill the screen, since a timeline gains from every bit of width: that is the same timeline again,
// in a dialog, with the same filters. The bar at the top of every page has a compact version of this
// (rounds-widget.tsx), which draws its stages the same way (timeline-stages.ts).
export function RoundsTimeline({
  groups,
  matching,
  shownPast,
  onShowPast,
  filters,
  linked,
}: {
  groups: RoundGroup[]
  /** The awards the filters are for: all of them when nothing is chosen. */
  matching: Award[]
  /** The past rounds that have been asked for, by id. */
  shownPast: string[]
  onShowPast: (ids: string[]) => void
  filters: Filter[]
  /** The round a link has led to. */
  linked?: LinkedRound
}) {
  const [expanded, setExpanded] = useState(false)
  // The same on the page and expanded
  const [yearKind, setYearKind] = useState<YearKind>("calendar")
  const dialog = useRef<HTMLDialogElement>(null)
  // The timeline is only drawn once its dialog is open, as it has to know how wide it is, and all of that is done before
  // anything is shown. Drawn again a moment later, it would hold up the dialog's animation, which then seems to skip its start.
  const [open, setOpen] = useState(false)
  useLayoutEffect(() => {
    if (!expanded) return
    showDialog(dialog.current)
    setOpen(true)
    return () => setOpen(false)
  }, [expanded])

  const all: TimelineRound[] = groups.map(({ round, rows }) => {
    const status = getRoundStatus(round)
    return {
      round,
      awardList: rows.filter((award) => matching.includes(award)),
      otherAwards: rows.filter((award) => !matching.includes(award)),
      past: status.state === "closed" && !status.full,
    }
  })
  const past = all.filter((entry) => entry.past)

  const timeline = (onExpand?: () => void) => (
    <AwardsTimeline
      rounds={all}
      shownPast={shownPast}
      linked={linked}
      filters={<FilterMenus filters={filters} />}
      chosen={<ChosenFilters filters={filters} />}
      yearKind={yearKind}
      onYearKind={setYearKind}
      onExpand={onExpand}
      empty={
        past.length > 0 ? (
          <>
            No open or planned Round matches these filters.{" "}
            <button
              type="button"
              onClick={() => onShowPast(past.map(({ round }) => round.roundId))}
              className={cn(TEXT_LINK, "cursor-pointer text-foreground")}
            >
              Show the past ones that do
            </button>
          </>
        ) : groups.length === 0 && filters.some(({ chosen }) => chosen.length > 0) ? (
          "No Round matches these filters. Try another Programme or Grant."
        ) : (
          "No Rounds are listed yet. Check back for new dates."
        )
      }
    />
  )

  return (
    <>
      {timeline(() => setExpanded(true))}
      {expanded && (
        <DialogShell
          dialog={dialog}
          icon={CalendarDotsIcon}
          label="Timeline"
          onClose={() => setExpanded(false)}
          className="h-full max-w-none"
          // The room above it is its own, not the body's, so that its short header stays right at the top
          bodyClassName="flex-1 pt-0"
        >
          <div className="pt-6">{open && timeline()}</div>
        </DialogShell>
      )}
    </>
  )
}
