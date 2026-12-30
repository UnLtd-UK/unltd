import { cn } from "@/lib/utils"
import { STAGES, barStyle, type Progress, type StageId } from "./timeline-stages"

// How the key shows a stage that is finished or still to come: a small round, with every stage drawn that way in its own
// colour. In a single colour, or in grey, it reads as one more stage, which nobody can then find on the timeline.
export function StateSwatch({ progress }: { progress: Progress }) {
  return (
    <span aria-hidden="true" className="flex shrink-0 gap-px">
      {(Object.keys(STAGES) as StageId[]).map((id) => (
        <span
          key={id}
          className={cn(
            "h-3.5 w-4.5 border first:rounded-l-full last:rounded-r-full",
            barStyle(id, progress),
            // At this size its dashes are only clear along the top and the bottom
            progress === "next" && "not-first:border-l-0 not-last:border-r-0",
          )}
        />
      ))}
    </span>
  )
}
