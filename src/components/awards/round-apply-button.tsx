import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"

import { LinkButton } from "./link-button"
import { getRoundStatus, roundTitle, type AwardRound } from "@/lib/awards"

// The way into applying for a round. Awards in a round are applied for together, so the button
// belongs to the round and leads to that round's own application route. It only shows while the
// round is open, since that is when someone can check their eligibility, and a round with no route
// has no button.
export function RoundApplyButton({
  round,
  size = "sm",
}: {
  round: AwardRound
  size?: "xs" | "sm" | "default"
}) {
  if (!round.route || getRoundStatus(round).state !== "open") return null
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
