import { formatShortDate, getRoundPhase, getRoundStatus, plural, type AwardRound } from "@/lib/awards"
import { cn } from "@/lib/utils"

// What both timelines, the full one on the awards page and the compact one in the status bar, draw
// the same way: the four stages of a round, how each is drawn while it is under way, finished or
// still to come, and the words for where a round has got to.

export function statusText(round: AwardRound) {
  const status = getRoundStatus(round)
  if (status.state === "open")
    return status.days ? `Open, ${plural(status.days, "day")} left` : "Closes today"
  if (status.state === "upcoming")
    return status.days ? `Opens in ${plural(status.days, "day")}` : "Opens today"
  return `${status.full ? "Closed early, it's full" : "Closed"}. ${getRoundPhase(round).short}`
}

// "11–29 Jan" when both days are in one month, otherwise "17 Feb – 4 Mar".
export function dateRange(from: string, to: string) {
  const [fromDay, fromMonth] = formatShortDate(from).split(" ")
  const [toDay, toMonth] = formatShortDate(to).split(" ")
  if (fromMonth !== toMonth) return `${fromDay} ${fromMonth} – ${toDay} ${toMonth}`
  return fromDay === toDay ? `${fromDay} ${fromMonth}` : `${fromDay}–${toDay} ${toMonth}`
}

export type Progress = "current" | "done" | "next"
export type StageId = "applications" | "review" | "panel" | "result"

// Each stage has its own colour, explained once in the key rather than written on every round. What
// state a stage is in shows in how its bar is drawn: solid with a darker edge while it is under way,
// muted once it is finished, and dashed and lightly tinted while it is still to come.
export const STAGES: Record<
  StageId,
  { label: string; solid: string; underWay: string; coming: string }
> = {
  applications: {
    label: "Applications",
    solid: "border-amber-400 bg-amber-400",
    underWay: "border-amber-600",
    coming: "border-amber-400 bg-amber-400/25",
  },
  review: {
    label: "Review",
    solid: "border-sky-400 bg-sky-400",
    underWay: "border-sky-600",
    coming: "border-sky-400 bg-sky-400/25",
  },
  panel: {
    label: "Panel",
    solid: "border-pink-400 bg-pink-400",
    underWay: "border-pink-600",
    coming: "border-pink-400 bg-pink-400/25",
  },
  result: {
    label: "Result",
    solid: "border-emerald-400 bg-emerald-400",
    underWay: "border-emerald-600",
    coming: "border-emerald-400 bg-emerald-400/25",
  },
}

export const barStyle = (stage: StageId, progress: Progress) => {
  const { solid, underWay, coming } = STAGES[stage]
  if (progress === "current") return cn(solid, "border-2", underWay)
  if (progress === "done") return cn(solid, "brightness-75 saturate-50")
  return cn(coming, "border-2 border-dashed")
}

// The same three states, drawn in neutral grey for the key.
export const STATE_KEY: { progress: Progress; label: string; swatch: string }[] = [
  {
    progress: "current",
    label: "Under way",
    swatch: "border-2 border-[oklch(0.55_0.06_291)] bg-muted-foreground",
  },
  {
    progress: "done",
    label: "Finished",
    swatch: "border-muted-foreground bg-muted-foreground opacity-60",
  },
  {
    progress: "next",
    label: "To come",
    swatch: "border-2 border-dashed border-muted-foreground bg-muted-foreground/20",
  },
]
