import { getRoundStatus, getRoundUrgency, type AwardRound } from "@lib/awards"
import { capacityTier, filledText, isFull, QUARTERS, TIER_COLOURS } from "@lib/round-fill"
import { roundTone } from "@lib/round-tone"
import { cn } from "@lib/utils"
import { statusText } from "./timeline-stages"

// What there is to know about a round at a glance, said and drawn the same way on the full timeline
// (awards-timeline.tsx) and the compact one (rounds-widget.tsx). The bar at the top of every page, which is drawn
// without React, follows it (SiteStatus.astro).

/** Where a round has got to: "Open, 21 days left". */
export function RoundStatus({ round }: { round: AwardRound }) {
  const urgency = getRoundUrgency(round)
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

/** How full a round is, as a short bar of four quarters and a few words. */
export function Applications({ round, className }: { round: AwardRound; className?: string }) {
  const { state } = getRoundStatus(round)
  const { applicationLimit: limit, filled } = round
  if (limit <= 0) return null
  const full = isFull(limit, filled)
  const tier = capacityTier(filled)
  const text =
    state === "upcoming"
      ? `Takes up to ${limit} applications`
      : full
        ? `Full: all ${limit} applications received`
        : state === "open"
          ? filledText(filled)
          : `Closed at ${filledText(filled)}`
  return (
    <span className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", className)}>
      {state !== "upcoming" && (
        <span aria-hidden="true" className="flex w-16 shrink-0 gap-0.5">
          {QUARTERS.map((quarter) => (
            <span
              key={quarter}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                quarter > filled ? "bg-muted-foreground/25" : full ? "bg-muted-foreground/60" : TIER_COLOURS[tier],
              )}
            />
          ))}
        </span>
      )}
      <span
        className={cn(
          "text-xs tabular-nums",
          state === "open" && tier === "low" ? "font-semibold text-destructive" : "text-muted-foreground",
        )}
      >
        {text}
      </span>
    </span>
  )
}
