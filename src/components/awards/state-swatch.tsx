import type { Progress } from "./timeline-stages"

// How the key shows a stage that is finished or still to come, whichever stage it is: the shape the stages' own swatches
// have (timeline-key.tsx), drawn as such a bar is but in the quiet violet of the words, which no stage has. In the four
// colours it was too busy to read at this size.
export function StateSwatch({ progress }: { progress: Progress }) {
  if (progress !== "next")
    return <span aria-hidden="true" className="h-3 w-5 shrink-0 rounded-sm bg-muted-foreground/45" />
  // An SVG so that the dashes are even and meet, which a border's don't in a box this small
  return (
    <svg aria-hidden="true" width="20" height="12" className="shrink-0 text-muted-foreground">
      <rect
        x="0.75"
        y="0.75"
        width="18.5"
        height="10.5"
        // The corners of rounded-sm, less half the line, and at most half the height
        className="[rx:min(calc(var(--radius-sm)-0.75px),5.25px)]"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.5"
        // Ten dashes round it, with half of one at the start so that both ends look the same
        pathLength="10"
        strokeDasharray="0.58 0.42"
        strokeDashoffset="0.29"
      />
    </svg>
  )
}
