import { useState } from "react"

import { Sheet, SheetContent } from "@/components/ui/sheet"
import { groupRounds, type Catalogue } from "@lib/awards"
import { RoundDetail } from "./round-detail"
import RoundsWidgetBanner from "./rounds-widget"
import { RoundsContext } from "./rounds-context"

// The status bar's timeline with the round sheet: pressing a round opens it, with its awards, dates and
// places. The widget on its own (rounds-widget.tsx) is only for reading.
export default function RoundsWidgetWithSheet({ catalogue }: { catalogue: Catalogue }) {
  const [picked, setPicked] = useState<string>()
  const groups = groupRounds(catalogue).groups
  const selected = groups.find((group) => group.round.roundId === picked)

  return (
    <RoundsContext.Provider value={groups.map(({ round }) => round)}>
      <RoundsWidgetBanner catalogue={catalogue} onSelect={setPicked} />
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
    </RoundsContext.Provider>
  )
}
