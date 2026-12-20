import { useState } from "react"

import { Sheet, SheetContent } from "@/components/ui/sheet"
import { getRoundStatus, type RoundGroup } from "@lib/awards"
import { AwardsTimeline, type TimelineRound } from "./awards-timeline"
import { RoundDetail } from "./round-detail"

// Every round laid out by date, with its awards. Select a round to see them. The bar at the top of
// every page has a compact version of this (rounds-widget.tsx), which draws its stages the same way
// (timeline-stages.ts) and opens the same sheet for a round (round-detail.tsx).
export function RoundsTimeline({ groups, showPast }: { groups: RoundGroup[]; showPast: boolean }) {
  const [picked, setPicked] = useState<string>()
  const all: TimelineRound[] = groups.map(({ round, rows }) => {
    const status = getRoundStatus(round)
    return {
      round,
      awardList: rows,
      past: status.state === "closed" && !status.full,
    }
  })

  // A round opens in a sheet when it's chosen, so it's always clear what was selected.
  const selected = groups.find((r) => r.round.roundId === picked)

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-prose text-sm text-muted-foreground">
        Each round runs from the day applications open until every decision has been sent. The first
        bar is when you can apply. The bars after it are what happens next. Select a round to see
        its awards.
      </p>
      <AwardsTimeline
        rounds={all}
        showPast={showPast}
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
