import { Menu } from "@base-ui/react/menu"
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank"
import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown"

import { Button } from "@/components/ui/button"
import {
  applicationsLeft,
  eligibilityCheck,
  getRoundStatus,
  plural,
  roundTitle,
  type AwardRound,
  type RoundGroup,
} from "@/lib/awards"
import { LinkButton } from "./link-button"
import { weekdayDate, weekdayDateTime } from "./round-apply-button"
import { useRounds } from "./rounds-context"

// Said under the button when the check can be done before applying can start
const earlyNote = (round: AwardRound) => `You can't apply until ${weekdayDate(round.opens)}`

// The first thing to do on the page: check your eligibility, which is how an application starts. It
// is at the top so nobody has to find a round first. The check can be started in a round that is
// open, and, where it is a step of its own, in one that is yet to open. Rounds that share a place to
// check are one choice. One choice is a link straight there. More than one is a short list, since you
// can only apply in one round at a time. With none, it can't be pressed, and says when the next
// round opens.
export function StartApplication({ groups }: { groups: RoundGroup[] }) {
  const rounds = groups.map(({ round }) => round)
  const every = useRounds()
  const byOpening = (a: AwardRound, b: AwardRound) => a.opens.localeCompare(b.opens)
  const choices = rounds
    .filter((round) => eligibilityCheck(round, every.length > 0 ? every : rounds).can)
    .sort(byOpening)
    .filter(
      (round, index, all) => all.findIndex((r) => r.route!.url === round.route!.url) === index,
    )

  if (choices.length === 0) {
    // The earliest the check can start in any round yet to open: when it opens, or, where it waits for the
    // round before it, when that closes
    const next = rounds
      .filter((round) => getRoundStatus(round).state === "upcoming")
      .map(
        (round) => eligibilityCheck(round, every.length > 0 ? every : rounds).from ?? round.opens,
      )
      .sort()[0]
    return (
      <Button variant="outline" size="lg" disabled className="w-fit">
        {next && <CalendarBlankIcon aria-hidden="true" data-icon="inline-start" />}
        {next ? `Check eligibility from ${weekdayDate(next)}` : "No round is open right now"}
      </Button>
    )
  }

  if (choices.length === 1) {
    const [round] = choices
    return (
      <div className="flex flex-col items-start gap-2">
        <LinkButton
          href={round.route!.url}
          size="lg"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Check your eligibility (opens in a new tab)${
            getRoundStatus(round).state === "upcoming" ? `. ${earlyNote(round)}.` : ""
          }`}
        >
          Check your eligibility
          <ArrowSquareOutIcon aria-hidden="true" data-icon="inline-end" />
        </LinkButton>
        {getRoundStatus(round).state === "upcoming" && (
          <p className="text-xs text-muted-foreground">{earlyNote(round)}</p>
        )}
      </div>
    )
  }

  return (
    <Menu.Root>
      <Menu.Trigger render={<Button size="lg" className="group/start w-fit" />}>
        Check your eligibility
        <CaretDownIcon
          aria-hidden="true"
          weight="bold"
          data-icon="inline-end"
          className="transition-transform duration-200 group-aria-expanded/start:rotate-180 motion-reduce:transition-none"
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="start" sideOffset={8} className="z-[60]">
          <Menu.Popup className="w-80 max-w-[calc(100vw-2rem)] origin-(--transform-origin) rounded-2xl border border-white/15 bg-violet-950 p-2 text-violet-50 shadow-xl outline-none transition-[opacity,transform] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <p className="px-3 pt-2 pb-2 text-xs text-violet-300">
              Choose a round. You can only apply in one at a time.
            </p>
            {choices.map((round) => {
              const { state, days } = getRoundStatus(round)
              return (
                <Menu.LinkItem
                  key={round.roundId}
                  href={round.route!.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group/item flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 outline-none data-highlighted:bg-white/10"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-heading text-sm leading-snug font-semibold">
                      {roundTitle(round)} round
                    </span>
                    <span className="text-xs text-violet-300 tabular-nums">
                      {state === "upcoming"
                        ? earlyNote(round)
                        : days
                          ? `Closes in ${plural(days, "day")}`
                          : "Closes today"}
                      {state === "open" &&
                        round.applicationLimit > 0 &&
                        ` · ${applicationsLeft(round)} of ${round.applicationLimit} left`}
                    </span>
                  </span>
                  <ArrowSquareOutIcon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-violet-300 group-data-highlighted/item:text-primary"
                  />
                </Menu.LinkItem>
              )
            })}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
