import { TooltipContent } from "@/components/ui/tooltip"
import { currentTime, ukTimeZone } from "@/lib/site-status"
import { cn } from "@/lib/utils"
import { STAGES, type Progress, type StageId } from "./timeline-stages"

// "Wed, 6 Jan 2027, 09:00 GMT": the weekday, the day and the time, on London's clock (so GMT or BST)
const dateAndTime = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
})
const moment = (value: string) => `${dateAndTime.format(new Date(value))} ${ukTimeZone(value)}`

const PROGRESS_TEXT: Record<Progress, string> = {
  current: "Under way",
  done: "Finished",
  next: "To come",
}

// What hovering a stage shows on either timeline: which stage it is, where it has got to, and the exact
// moment it opens and closes. The bar is drawn across the whole of the last day, so the times say when
// in that day it ends.
export function StageTooltipContent({
  stage,
  progress,
  opens,
  closes,
}: {
  stage: StageId
  progress: Progress
  opens: string
  closes: string
}) {
  // The Application Stage of a round that filled up finished before the day it was meant to
  const early = progress === "done" && currentTime() < new Date(closes)
  return (
    <TooltipContent>
      <p className="flex items-center gap-1.5 font-semibold">
        <span
          aria-hidden="true"
          className={cn("size-2 rounded-full border", STAGES[stage].solid)}
        />
        {STAGES[stage].label}
        <span className="font-normal text-muted-foreground">
          · {PROGRESS_TEXT[progress].toLowerCase()}
        </span>
      </p>
      <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 tabular-nums">
        <dt className="text-muted-foreground">Opens</dt>
        <dd>{moment(opens)}</dd>
        <dt className="text-muted-foreground">{early ? "Was due to close" : "Closes"}</dt>
        <dd>{moment(closes)}</dd>
      </dl>
    </TooltipContent>
  )
}
