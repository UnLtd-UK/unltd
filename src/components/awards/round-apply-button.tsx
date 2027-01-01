import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank"

import { Button } from "@/components/ui/button"
import { nextStep, openApply, useOpensHere, useSaved } from "./apply/apply-link"
import { LinkButton } from "./link-button"
import { eligibilityCheck, getRoundStatus, roundTitle, type AwardRound } from "@/lib/awards"
import { COPY } from "@lib/awards-copy"
import { clockTime, weekdayDate } from "@lib/site-status"
import { cn } from "@lib/utils"
import { useRounds } from "./rounds-context"

// "Mon 1 Feb, 17:00"
export const weekdayDateTime = (value: string | Date) => `${weekdayDate(value)}, ${clockTime(value)}`

// How every "Check your eligibility" button answers the pointer: as everything else that can be pressed does
// (PRESS in lib/actions.ts), with an amber outline on its own edge. The button is amber itself, so it goes lighter for that to show.
export const CHECK_HOVER =
  "hover:border-highlight hover:bg-primary-hover hover:ring-1 hover:ring-highlight"

// The way into applying for a round. Awards in a round are applied for together, so the button
// belongs to the round and leads to that round's own application route: the eligibility check is
// the first step. While the round is open it is a link. A round that is not open shows the button too. Where the eligibility check is its own step, before the application, it can
// be started before the round opens, and a note says when applying can start. Otherwise it can't be
// pressed yet (or any more), and says when it can be: from the day it opens, or that it has closed.
// A round with no route has no link.
export function RoundApplyButton({ round }: { round: AwardRound }) {
  const status = getRoundStatus(round)
  const rounds = useRounds()
  const here = useOpensHere(round.route?.url)
  const saved = useSaved()
  const check = eligibilityCheck(round, rounds.length > 0 ? rounds : [round])
  const opens = here ? "" : " (opens in a new tab)"
  const Icon = here ? ArrowRightIcon : ArrowSquareOutIcon

  // Where they have already got somewhere with this Round's form, the button goes back there. It says where
  // they are inside it, which sets it apart from the buttons that only start.
  const startable = status.state === "open" || (status.state === "upcoming" && check.can)
  if (round.route && startable && saved?.form === round.route.url) {
    const { url, eligibilityAnytime } = round.route
    const { label, note } = nextStep(saved, !eligibilityAnytime)
    return (
      <span className="flex w-full flex-col items-start gap-1.5">
        <LinkButton
          href={url}
          size="sm"
          className={cn(CHECK_HOVER, "h-auto w-full justify-between gap-3 px-3 py-2 text-left whitespace-normal has-data-[icon=inline-end]:pr-3")}
          target="_blank"
          rel="noopener noreferrer"
          aria-haspopup="dialog"
          onClick={(event) => openApply(event, url)}
          aria-label={`${label}: ${roundTitle(round)} Round. ${note}`}
        >
          <span className="flex flex-col gap-0.5">
            <span className="text-sm/snug font-bold">{label}</span>
            <span className="text-xs/snug font-semibold">{note}</span>
          </span>
          <ArrowRightIcon aria-hidden="true" weight="bold" data-icon="inline-end" />
        </LinkButton>
        {status.state === "upcoming" && (
          <span className="text-xs text-muted-foreground">You can't apply until {weekdayDate(round.opens)}</span>
        )}
      </span>
    )
  }

  if (status.state === "open") {
    if (!round.route) return null
    const { url } = round.route
    return (
      <LinkButton
        href={url}
        size="sm"
        className={CHECK_HOVER}
        target="_blank"
        rel="noopener noreferrer"
        aria-haspopup={here ? "dialog" : undefined}
        onClick={(event) => openApply(event, url)}
        aria-label={`${COPY.eligibility_check.button}: ${roundTitle(round)} Round${opens}`}
      >
        {COPY.eligibility_check.button}
        <Icon aria-hidden="true" data-icon="inline-end" />
      </LinkButton>
    )
  }

  if (status.state === "upcoming" && check.can && round.route) {
    const { url } = round.route
    return (
      <span className="flex flex-col items-start gap-1.5">
        <LinkButton
          href={url}
          size="sm"
          className={CHECK_HOVER}
          target="_blank"
          rel="noopener noreferrer"
          aria-haspopup={here ? "dialog" : undefined}
          onClick={(event) => openApply(event, url)}
          aria-label={`${COPY.eligibility_check.button}: ${roundTitle(round)} Round${opens}. You can't apply until ${weekdayDate(round.opens)}.`}
        >
          {COPY.eligibility_check.button}
          <Icon aria-hidden="true" data-icon="inline-end" />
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
    <Button variant="outline" size="sm" disabled>
      {status.state === "upcoming" && (
        <CalendarBlankIcon aria-hidden="true" data-icon="inline-start" />
      )}
      {label}
      <span className="sr-only"> for the {roundTitle(round)} Round</span>
    </Button>
  )
}
