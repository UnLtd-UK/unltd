import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { getRoundStatus, roundTitle as titleOf, type RoundGroup } from "@lib/awards"
import { RoundBlock } from "./round-block"
import { statusText } from "./timeline-stages"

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
