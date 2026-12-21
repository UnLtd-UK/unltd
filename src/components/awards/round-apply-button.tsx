import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank"

import { Button } from "@/components/ui/button"
import { LinkButton } from "./link-button"
import { getRoundStatus, roundTitle, type AwardRound } from "@/lib/awards"

const day = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Europe/London",
})

// "Wed 6 Jan"
export function weekdayDate(value: string | Date) {
  const part = Object.fromEntries(day.formatToParts(new Date(value)).map((p) => [p.type, p.value]))
  return `${part.weekday} ${part.day} ${part.month}`
}

// The way into applying for a round. Awards in a round are applied for together, so the button
// belongs to the round and leads to that round's own application route: the eligibility check is
// the first step. While the round is open it is a link. With `always`, a round that is not open
// shows the button too, but as something that can't be pressed yet (or any more), and says when it
// can be: from the day it opens, or that it has closed. A round with no route has no link.
export function RoundApplyButton({
  round,
  size = "sm",
  always = false,
}: {
  round: AwardRound
  size?: "xs" | "sm" | "default"
  always?: boolean
}) {
  const status = getRoundStatus(round)
  if (status.state === "open") {
    if (!round.route) return null
    return (
      <LinkButton
        href={round.route.url}
        size={size}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Check your eligibility: ${roundTitle(round)} round (opens in a new tab)`}
      >
        Check your eligibility
        <ArrowSquareOutIcon aria-hidden="true" data-icon="inline-end" />
      </LinkButton>
    )
  }
  if (!always) return null

  const label =
    status.state === "upcoming"
      ? `Check eligibility from ${weekdayDate(round.opens)}`
      : status.full
        ? "Round full"
        : "Applications closed"
  return (
    <Button variant="outline" size={size} disabled>
      {status.state === "upcoming" && (
        <CalendarBlankIcon aria-hidden="true" data-icon="inline-start" />
      )}
      {label}
      <span className="sr-only"> for the {roundTitle(round)} round</span>
    </Button>
  )
}
