import { Menu } from "@base-ui/react/menu"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank"
import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  eligibilityCheck,
  getRoundStatus,
  plural,
  roundTitle,
  type AwardRound,
  type RoundGroup,
} from "@/lib/awards"
import { COPY } from "@lib/awards-copy"
import { filledText } from "@lib/round-fill"
import { weekdayDate } from "@lib/site-status"
import { cn } from "@/lib/utils"
import { nextStep, openApply, useOpensHere, useSaved } from "./apply/apply-link"
import { LinkButton } from "./link-button"
import { CHECK_HOVER } from "./round-apply-button"
import { useRounds } from "./rounds-context"

// As wide as the page's other actions, and as tall as its two lines need
const BIG =
  "h-auto min-h-14 w-full justify-between gap-3 px-5 py-4 text-left text-base font-bold whitespace-normal has-data-[icon=inline-end]:pr-5"

// It is joined to the box above it, so pressing it doesn't move it, which would open a gap between them
const HOVER = cn(CHECK_HOVER, "active:not-aria-[haspopup]:translate-y-0")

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
      <span className="text-base/snug">{COPY.eligibility_check.button}</span>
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
  const here = useOpensHere(choices[0]?.route!.url)
  const saved = useSaved()
  // Someone part way through, or already told they are eligible, is taken back to where they were
  const mine = saved && choices.find((round) => round.route!.url === saved.form)

  if (mine) {
    const { label, note } = nextStep(saved, !mine.route!.eligibilityAnytime)
    return (
      <LinkButton
        href={mine.route!.url}
        size="lg"
        className={cn(BIG, HOVER, className)}
        target="_blank"
        rel="noopener noreferrer"
        aria-haspopup="dialog"
        onClick={(event) => openApply(event, mine.route!.url)}
      >
        <span className="flex flex-col gap-1">
          <span className="text-base/snug">{label}</span>
          <span className="text-sm/snug font-semibold">{note}</span>
        </span>
        <ArrowRightIcon aria-hidden="true" weight="bold" data-icon="inline-end" className="size-5" />
      </LinkButton>
    )
  }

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
        {next ? `Check eligibility from ${weekdayDate(next)}` : COPY.eligibility_check.no_round_text}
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
        aria-haspopup={here ? "dialog" : undefined}
        onClick={(event) => openApply(event, round.route!.url)}
      >
        <Label status={status} />
        <span className="sr-only">
          {here ? "" : "(opens in a new tab)"}
          {getRoundStatus(round).state === "upcoming" ? `. ${earlyNote(round)}.` : ""}
        </span>
        {here ? (
          <ArrowRightIcon aria-hidden="true" weight="bold" data-icon="inline-end" className="size-5" />
        ) : (
          <ArrowSquareOutIcon aria-hidden="true" data-icon="inline-end" className="size-5" />
        )}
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
          <Menu.Popup className="awards-theme flex w-(--anchor-width) max-w-[calc(100vw-2rem)] origin-(--transform-origin) flex-col gap-2 rounded-xl border border-border bg-card p-2.5 text-foreground shadow-xl outline-none transition-[opacity,transform] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <p className="px-1 pt-0.5 pb-1 text-xs text-muted-foreground">
              {COPY.eligibility_check.choose_text}
            </p>
            {choices.map((round) => {
              const { state, days } = getRoundStatus(round)
              return (
                <Menu.LinkItem
                  key={round.roundId}
                  href={round.route!.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  closeOnClick
                  onClick={(event) => openApply(event, round.route!.url)}
                  // The "Check your eligibility" button of a round on the timeline (round-apply-button.tsx), with room in it
                  // for which round it is
                  className={cn(
                    buttonVariants({ size: "sm" }),
                    "h-auto cursor-pointer justify-between gap-3 px-3 py-2 text-left whitespace-normal has-data-[icon=inline-end]:pr-3 data-highlighted:border-highlight data-highlighted:bg-primary-hover data-highlighted:ring-1 data-highlighted:ring-highlight",
                  )}
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm/snug font-medium">
                      {roundTitle(round)} Round
                    </span>
                    <span className="text-xs/snug font-normal tabular-nums">
                      {state === "upcoming"
                        ? earlyNote(round)
                        : days
                          ? `Closes in ${plural(days, "day")}`
                          : "Closes today"}
                      {state === "open" &&
                        round.applicationLimit > 0 &&
                        ` · ${filledText(round.filled)}`}
                    </span>
                  </span>
                  {here ? (
                    <ArrowRightIcon aria-hidden="true" weight="bold" data-icon="inline-end" />
                  ) : (
                    <ArrowSquareOutIcon aria-hidden="true" data-icon="inline-end" />
                  )}
                </Menu.LinkItem>
              )
            })}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
