import { Terms } from "@/components/glossary/terms"
import { cn } from "@/lib/utils"
import { StateSwatch } from "./state-swatch"
import { STAGES, STATE_KEY, type Progress, type StageId } from "./timeline-stages"

// The key to what is on a timeline as it stands, the same for the full one and the compact one in the status bar: today,
// the stages, then how one that is over or still to come is drawn, whichever it is. Anything with no bar to
// match is left out, so nobody goes looking for it. One that is under way is simply solid, as its swatch is.
export function TimelineKey({ bars, className }: { bars: { id: StageId; progress: Progress }[]; className?: string }) {
  const stages = (Object.keys(STAGES) as StageId[]).filter((id) => bars.some((bar) => bar.id === id))
  const states = STATE_KEY.filter(({ progress }) => bars.some((bar) => bar.progress === progress))
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground", className)}>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="h-3 w-0.5 rounded-full bg-destructive" />
        Today
      </li>
      {stages.map((id) => (
        <li key={id} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("h-3 w-5 rounded-sm border", STAGES[id].solid)} />
          <Terms>{STAGES[id].label}</Terms>
        </li>
      ))}
      {states.map(({ progress, label }) => (
        <li key={label} className="flex items-center gap-1.5">
          <StateSwatch progress={progress} />
          {label}
        </li>
      ))}
    </ul>
  )
}
