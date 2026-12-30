import {
  applicationsLeft,
  capacityTier,
  getRoundStatus,
  isNearlyFull,
  type AwardRound,
} from "@lib/awards"
import { roundTone } from "@lib/round-tone"
import type { Urgency } from "@lib/site-status"
import { cn } from "@lib/utils"
import { statusText } from "./timeline-stages"

// What there is to know about a round at a glance, said and drawn the same way on the full timeline
// (awards-timeline.tsx) and the compact one (rounds-widget.tsx). The bar at the top of every page, which is drawn
// without React, follows it (SiteStatus.astro).

// Closing within three days or almost out of places is urgent, within two weeks or running low is soon. These are the
// bar's own rules (lib/site-status.ts).
function urgencyOf(round: AwardRound): Urgency {
  const status = getRoundStatus(round)
  if (status.state !== "open") return "normal"
  const share = round.applicationLimit > 0 ? applicationsLeft(round) / round.applicationLimit : 1
  if (status.days <= 3 || share <= 0.1) return "urgent"
  return status.days <= 14 || share <= 1 / 3 ? "soon" : "normal"
}

/** Where a round has got to: "Open, 21 days left". */
export function RoundStatus({ round }: { round: AwardRound }) {
  const urgency = urgencyOf(round)
  const tone = roundTone(getRoundStatus(round).state, urgency)
  return (
    <span className={cn("inline-flex items-baseline gap-1.5 text-xs font-semibold", tone.text)}>
      <span
        aria-hidden="true"
        className={cn("relative size-2 shrink-0 rounded-full", tone.dot, urgency !== "normal" && "site-status-pulse")}
      />
      {statusText(round)}
    </span>
  )
}

/** How many applications a round has had, as a short bar that fills as they arrive and a few words. */
export function Applications({ round, className }: { round: AwardRound; className?: string }) {
  const status = getRoundStatus(round)
  const limit = round.applicationLimit
  if (limit <= 0) return null
  const full = status.full || round.applicationsReceived >= limit
  const text =
    status.state === "upcoming"
      ? `Takes up to ${limit} applications`
      : full
        ? `Full: all ${limit} applications received`
        : status.state === "open"
          ? `${applicationsLeft(round)} of ${limit} applications left`
          : `${round.applicationsReceived} of ${limit} applications received`
  const tone = full
    ? "bg-muted-foreground/60"
    : { plenty: "bg-emerald-500", some: "bg-primary", low: "bg-destructive" }[capacityTier(round)]
  return (
    <span className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", className)}>
      {status.state !== "upcoming" && (
        <span aria-hidden="true" className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-muted-foreground/25">
          <span
            className={cn("block h-full rounded-full", tone)}
            style={{ width: `${Math.min(100, (round.applicationsReceived / limit) * 100)}%` }}
          />
        </span>
      )}
      <span
        className={cn(
          "text-xs tabular-nums",
          status.state === "open" && !full && isNearlyFull(round)
            ? "font-semibold text-destructive"
            : "text-muted-foreground",
        )}
      >
        {text}
      </span>
    </span>
  )
}
