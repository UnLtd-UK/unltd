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
import { cn } from "@/lib/utils"
import { LinkButton } from "./link-button"
import { weekdayDate, weekdayDateTime } from "./round-apply-button"
import { useRounds } from "./rounds-context"

// As wide as the page's other actions, and as tall as its two lines need
const BIG =
  "h-auto min-h-14 w-full justify-between gap-3 px-5 py-4 text-left text-base font-bold whitespace-normal has-data-[icon=inline-end]:pr-5"

// It is joined to the box above it, so it answers the pointer as that does, with an outline on its own edge. (The outline of
// the other "Check your eligibility" buttons stands off them.) It only goes part of the way to the outline's amber, or the
// outline wouldn't show on it. Pressing it doesn't move it, which would open a gap between them.
const HOVER =
  "hover:border-highlight hover:bg-[color-mix(in_oklab,var(--primary),var(--primary-hover)_45%)] hover:ring-1 hover:ring-highlight active:not-aria-[haspopup]:translate-y-0"

/** Where the rounds stand, said on the button. */
export interface RoundsStatus {
  tone: "open" | "soon"
  text: string
}

// On the amber button: a dot for open, a ring for not yet
const STATUS_DOT = {
  open: "bg-emerald-700",
  soon: "border-2 border-current",
}

function Label({ status }: { status?: RoundsStatus }) {
  return (
    <span className="flex flex-col gap-1">
      <span className="text-base/snug">Check your eligibility</span>
      {status && (
        <span className="flex items-start gap-1.5 text-sm/snug font-semibold">
          <span
            aria-hidden="true"
            className={cn("mt-[0.3em] size-2 shrink-0 rounded-full", STATUS_DOT[status.tone])}
          />
          {status.text}
        </span>
      )}
    </span>
  )
}

// Said for a round whose check can be done before applying can start
const earlyNote = (round: AwardRound) => `You can't apply until ${weekdayDate(round.opens)}`

// The first thing to do on the page: check your eligibility, which is how an application starts. It
// is at the top so nobody has to find a round first. The check can be started in a round that is
// open, and, where it is a step of its own, in one that is yet to open. Rounds that share a place to
// check are one choice. One choice is a link straight there. More than one is a short list, since you
// can only apply in one round at a time. With none, it can't be pressed, and says when the next
// round opens.
export function StartApplication({
  groups,
  status,
  className,
}: {
  groups: RoundGroup[]
  status?: RoundsStatus
  className?: string
}) {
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
      <Button variant="outline" size="lg" disabled className={cn(BIG, "justify-center", className)}>
        {next && <CalendarBlankIcon aria-hidden="true" data-icon="inline-start" />}
        {next ? `Check eligibility from ${weekdayDate(next)}` : "No Round is open right now"}
      </Button>
    )
  }

  if (choices.length === 1) {
    const [round] = choices
    return (
      <LinkButton
        href={round.route!.url}
        size="lg"
        className={cn(BIG, HOVER, className)}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Label status={status} />
        <span className="sr-only">
          (opens in a new tab)
          {getRoundStatus(round).state === "upcoming" ? `. ${earlyNote(round)}.` : ""}
        </span>
        <ArrowSquareOutIcon aria-hidden="true" data-icon="inline-end" className="size-5" />
      </LinkButton>
    )
  }

  return (
    <Menu.Root>
      <Menu.Trigger render={<Button size="lg" className={cn("group/start", BIG, HOVER, className)} />}>
        <Label status={status} />
        <CaretDownIcon
          aria-hidden="true"
          weight="bold"
          data-icon="inline-end"
          className="size-5 transition-transform duration-200 group-aria-expanded/start:rotate-180 motion-reduce:transition-none"
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="start" sideOffset={8} className="z-[60]">
          {/* It's drawn outside the page, so it needs the awards' theme to get their amber */}
          <Menu.Popup className="awards-theme flex w-(--anchor-width) max-w-[calc(100vw-2rem)] origin-(--transform-origin) flex-col gap-2 rounded-2xl border border-border bg-card p-2 text-foreground shadow-xl outline-none transition-[opacity,transform] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <p className="px-3 pt-2 text-xs text-muted-foreground">
              Choose a Round. You can only apply in one at a time.
            </p>
            {choices.map((round) => {
              const { state, days } = getRoundStatus(round)
              return (
                <Menu.LinkItem
                  key={round.roundId}
                  href={round.route!.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex cursor-pointer items-center gap-3 rounded-xl bg-primary px-3 py-2.5 text-primary-foreground outline-none transition-colors data-highlighted:bg-primary-hover data-highlighted:ring-2 data-highlighted:ring-highlight data-highlighted:ring-offset-2 data-highlighted:ring-offset-card"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-heading text-sm leading-snug font-bold">
                      {roundTitle(round)} Round
                    </span>
                    <span className="text-xs font-medium tabular-nums">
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
                  <ArrowSquareOutIcon aria-hidden="true" weight="bold" className="size-4 shrink-0" />
                </Menu.LinkItem>
              )
            })}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
