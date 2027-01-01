import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"

import { AwardGives } from "./award-gives"
import { CARD_LINK } from "@lib/actions"
import { grantAmount, type Award } from "@/lib/awards"
import { cn } from "@/lib/utils"
import { tintOutline } from "@lib/accent-text"
import { awardNameLines } from "@lib/names"

// Its programme on one line and its grant on the next, with a space between for a screen reader
function AwardName({ award }: { award: Award }) {
  const [first, second] = awardNameLines(award.name, award.grant.name)
  return (
    <>
      <span className="block">{first}</span> {second && <span className="block">{second}</span>}
    </>
  )
}

// The awards of a round, one under another, each of which opens its own drawer. The medal has the colour of their
// programme, and so does the outline when one is pointed at. They are on the timeline, and in the eligibility pop-up.
// `quiet` ones are those the filters aren't for: they have no fill, and their words are as quiet as the round's details.
export function RoundAwards({
  label,
  awards,
  quiet,
  onPick,
}: {
  label: string
  awards: Award[]
  quiet?: boolean
  /** Told as one is pressed, by whatever has to get out of the drawer's way. */
  onPick?: () => void
}) {
  return (
    <ul
      aria-label={label}
      className="flex w-full max-w-76 flex-col gap-1.5"
    >
      {awards.map((award) => (
        <li key={award.id} className="flex">
          <a
            href={`/awards/${award.id}`}
            data-award-sheet={award.id}
            onClick={onPick}
            style={tintOutline(award.programme.tint) as React.CSSProperties | undefined}
            className={cn(CARD_LINK, "flex w-full items-start gap-2 px-2.5 py-2 text-left", quiet && "bg-transparent text-muted-foreground")}
          >
            {/* Mixed with the page's colour rather than let the violet of the card through, which would muddy it */}
            <span
              aria-hidden="true"
              style={quiet ? undefined : (award.programme.tint as React.CSSProperties | undefined)}
              className={cn(
                "flex size-5.5 shrink-0 items-center justify-center rounded-full",
                quiet ? "bg-foreground/5 text-muted-foreground" : "bg-[color-mix(in_oklab,var(--tint)_35%,var(--background))] text-highlight",
              )}
            >
              <MedalIcon weight="fill" className="size-3.5" />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5 pt-0.5">
              <span className="text-xs leading-snug font-semibold"><AwardName award={award} /></span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                <AwardGives amount={grantAmount(award.minimum, award.maximum)} services={award.services} />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
