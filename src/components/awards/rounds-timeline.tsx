import { useState } from "react"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { getRoundStatus, roundTitle as titleOf, type RoundGroup } from "@lib/awards"
import { AwardsTimeline, statusText, type TimelineRound } from "./awards-timeline"
import { RoundBlock } from "./round-block"

// Every round laid out by date, with its awards. Select a round to see them. This is the one timeline
// the site has: the awards page and the bar at the top of every page both render it, so a change here
// changes both.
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
  const visible = all.filter((r) => showPast || !r.past)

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
        rounds={visible}
        axisRounds={all}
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

// A round chosen on the timeline, with its awards. It's the same round card as in the list.
export function RoundDetail({ group }: { group: RoundGroup }) {
  const { round } = group
  const status = getRoundStatus(round)
  const state = status.full ? "full" : status.state
  return (
    <>
      <SheetHeader className="gap-1 border-b p-6 pr-14">
        <SheetTitle className="text-2xl font-semibold tracking-tight">
          {titleOf(round)} round
        </SheetTitle>
        <SheetDescription className="text-base">{statusText(round)}</SheetDescription>
      </SheetHeader>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <RoundBlock group={group} state={state} hideTitle />
      </div>
    </>
  )
}
