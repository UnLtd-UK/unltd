import {
  formatShortDate,
  getRoundPhase,
  getRoundStatus,
  type AwardRound,
  type RoundPhaseStep,
} from "@/lib/awards"
import { glossaryTerm } from "@/lib/glossary"
import { statusWords } from "@/lib/site-status"
import { cn } from "@/lib/utils"

// What both timelines, the full one on the awards page and the compact one in the status bar, draw
// the same way: the four stages of a round, how each is drawn while it is under way, finished or
// still to come, and the words for where a round has got to.

export function statusText(round: AwardRound) {
  const status = getRoundStatus(round)
  if (status.state !== "closed") return statusWords(status.state, status.days)
  return `${status.full ? "It's full, so the Application Stage finished early" : "Closed"}. ${getRoundPhase(round).short}`
}

// "11–29 Jan" when both days are in one month, otherwise "17 Feb – 4 Mar".
export function dateRange(from: string, to: string) {
  const [fromDay, fromMonth] = formatShortDate(from).split(" ")
  const [toDay, toMonth] = formatShortDate(to).split(" ")
  if (fromMonth !== toMonth) return `${fromDay} ${fromMonth} – ${toDay} ${toMonth}`
  return fromDay === toDay ? `${fromDay} ${fromMonth}` : `${fromDay}–${toDay} ${toMonth}`
}

export { dayAndTime } from "@/lib/site-status"

export type Progress = "current" | "done" | "next"
export type StageId = "applications" | "review" | "panel" | "result"

// What a stage is called and what happens in it, which are key terms with a definition of their own. The name
// always ends in "Stage" ("Review Stage"), so it is clear that it's a stage of a round.
const named = (term: string) => {
  const entry = glossaryTerm(term)
  return { label: entry?.term ?? "", definition: entry?.definition ?? "" }
}

// Each stage has its own colour, explained once in the key rather than written on every round. What
// state a stage is in shows in how its bar is drawn: solid with a darker edge while it is under way,
// muted once it is finished, and dashed and lightly tinted while it is still to come.
export const STAGES: Record<
  StageId,
  { label: string; definition: string; solid: string; underWay: string; coming: string }
> = {
  applications: {
    ...named("application-stage"),
    solid: "border-highlight bg-primary",
    underWay: "border-highlight",
    coming: "border-highlight bg-primary/25",
  },
  review: {
    ...named("review-stage"),
    solid: "border-sky-400 bg-sky-400",
    underWay: "border-sky-600",
    coming: "border-sky-400 bg-sky-400/25",
  },
  panel: {
    ...named("panel-stage"),
    solid: "border-pink-400 bg-pink-400",
    underWay: "border-pink-600",
    coming: "border-pink-400 bg-pink-400/25",
  },
  result: {
    ...named("decision-stage"),
    solid: "border-emerald-400 bg-emerald-400",
    underWay: "border-emerald-600",
    coming: "border-emerald-400 bg-emerald-400/25",
  },
}

/** The stage a step of the application journey belongs to (ROUND_PHASES in lib/awards.ts). */
export const stageOf = (step: RoundPhaseStep["id"]) => STAGES[step === "apply" ? "applications" : step]

export const barStyle = (stage: StageId, progress: Progress) => {
  const { solid, underWay, coming } = STAGES[stage]
  if (progress === "current") return cn(solid, "border-2", underWay)
  if (progress === "done") return cn(solid, "brightness-75 saturate-50")
  return cn(coming, "border-2 border-dashed")
}

// The same three states, drawn in neutral grey for the key. One to come is wider and square, as a stage on the timeline
// is, so that there is room for enough of its dashes to see that they are dashes.
export const STATE_KEY: { progress: Progress; label: string; swatch: string }[] = [
  {
    progress: "current",
    label: "Under way",
    swatch: "border-2 border-foreground bg-muted-foreground",
  },
  {
    progress: "done",
    label: "Finished",
    swatch: "border-muted-foreground bg-muted-foreground opacity-60",
  },
  {
    progress: "next",
    label: "To come",
    swatch: "h-4 w-10 rounded-none border-2 border-dashed border-muted-foreground bg-muted-foreground/20",
  },
]
