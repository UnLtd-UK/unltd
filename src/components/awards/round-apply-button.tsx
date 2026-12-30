import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank"

import { Button } from "@/components/ui/button"
import { LinkButton } from "./link-button"
import { eligibilityCheck, getRoundStatus, roundTitle, type AwardRound } from "@/lib/awards"
import { useRounds } from "./rounds-context"

const day = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Europe/London",
})

const time = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
})

// "Mon 1 Feb, 17:00"
export const weekdayDateTime = (value: string | Date) =>
  `${weekdayDate(value)}, ${time.format(new Date(value))}`

// "Wed 6 Jan"
export function weekdayDate(value: string | Date) {
  const part = Object.fromEntries(day.formatToParts(new Date(value)).map((p) => [p.type, p.value]))
  return `${part.weekday} ${part.day} ${part.month}`
}

// How every "Check your eligibility" button answers the pointer: as everything else that can be pressed does
// (PRESS in lib/actions.ts), with an amber outline on its own edge. The button is amber itself, so it goes lighter for that to show.
export const CHECK_HOVER =
  "hover:border-highlight hover:bg-primary-hover hover:ring-1 hover:ring-highlight"

// The way into applying for a round. Awards in a round are applied for together, so the button
// belongs to the round and leads to that round's own application route: the eligibility check is
// the first step. While the round is open it is a link. With `always`, a round that is not open
// shows the button too. Where the eligibility check is its own step, before the application, it can
// be started before the round opens, and a note says when applying can start. Otherwise it can't be
// pressed yet (or any more), and says when it can be: from the day it opens, or that it has closed.
// A round with no route has no link.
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
  const rounds = useRounds()
  const check = eligibilityCheck(round, rounds.length > 0 ? rounds : [round])
  if (status.state === "open") {
    if (!round.route) return null
    return (
      <LinkButton
        href={round.route.url}
        size={size}
        className={CHECK_HOVER}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Check your eligibility: ${roundTitle(round)} Round (opens in a new tab)`}
      >
        Check your eligibility
        <ArrowSquareOutIcon aria-hidden="true" data-icon="inline-end" />
      </LinkButton>
    )
  }
  if (!always) return null

  if (status.state === "upcoming" && check.can && round.route) {
    return (
      <span className="flex flex-col items-start gap-1.5">
        <LinkButton
          href={round.route.url}
          size={size}
          className={CHECK_HOVER}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Check your eligibility: ${roundTitle(round)} Round (opens in a new tab). You can't apply until ${weekdayDate(round.opens)}.`}
        >
          Check your eligibility
          <ArrowSquareOutIcon aria-hidden="true" data-icon="inline-end" />
        </LinkButton>
        <span className="text-xs text-muted-foreground">
          You can't apply until {weekdayDate(round.opens)}
        </span>
      </span>
    )
  }

  // A round whose check waits for the round before it says when that closes; otherwise when it opens
  const label =
    status.state === "upcoming"
      ? `Check eligibility from ${check.from ? weekdayDateTime(check.from) : weekdayDate(round.opens)}`
      : status.full
        ? "Round full"
        : "Applications closed"
  return (
    <Button variant="outline" size={size} disabled>
      {status.state === "upcoming" && (
        <CalendarBlankIcon aria-hidden="true" data-icon="inline-start" />
      )}
      {label}
      <span className="sr-only"> for the {roundTitle(round)} Round</span>
    </Button>
  )
}
