import { groupRounds, type Catalogue } from "@lib/awards"
import RoundsWidgetBanner from "./rounds-widget"
import { RoundsContext } from "./rounds-context"
import { openRound } from "./sheet-link"

// The status bar's timeline: pressing a round opens it in the awards page's sheet, or goes to its page
// from anywhere else (see openRound). The widget on its own (rounds-widget.tsx) is only for reading.
export default function RoundsWidgetWithSheet({ catalogue }: { catalogue: Catalogue }) {
  const groups = groupRounds(catalogue).groups

  return (
    <RoundsContext.Provider value={groups.map(({ round }) => round)}>
      <RoundsWidgetBanner catalogue={catalogue} onSelect={openRound} />
    </RoundsContext.Provider>
  )
}
