import { getRoundStatus, type RoundGroup } from "@lib/awards"
import { AwardsTimeline, type TimelineRound } from "./awards-timeline"
import { openRound } from "./sheet-link"

// Every round laid out by date, with its awards. Select a round to see them in the sheet. The bar at the top of
// every page has a compact version of this (rounds-widget.tsx), which draws its stages the same way
// (timeline-stages.ts) and opens the same sheet for a round.
export function RoundsTimeline({ groups, showPast }: { groups: RoundGroup[]; showPast: boolean }) {
  const all: TimelineRound[] = groups.map(({ round, rows }) => {
    const status = getRoundStatus(round)
    return {
      round,
      awardList: rows,
      past: status.state === "closed" && !status.full,
    }
  })

  return <AwardsTimeline rounds={all} showPast={showPast} onSelect={openRound} />
}
