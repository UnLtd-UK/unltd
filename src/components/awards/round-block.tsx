import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight"
import { InfoIcon } from "@phosphor-icons/react/dist/ssr/Info"
import { ListChecksIcon } from "@phosphor-icons/react/dist/ssr/ListChecks"

import { Badge } from "@/components/ui/badge"
import { grantName, programmeName } from "@lib/names"
import {
  applicationsLeft,
  capacityTier,
  formatMoney,
  formatShortDate,
  isNearlyFull,
  roundTitle as titleOf,
  type Award,
  type AwardRound,
  type RoundGroup,
} from "@lib/awards"
import { Terms } from "@/components/glossary/terms"
import { cn } from "@lib/utils"
import { RoundApplyButton } from "./round-apply-button"
import { RoundProgress } from "./round-progress"
import { SHEET_LINK, openRound, preloadRound } from "./sheet-link"

// A round and the awards in it. A round has one pool of places that all its awards share, so the
// places are shown once, on the round, and not repeated on every award.
export function RoundBlock({
  group,
  state,
  hideTitle = false,
}: {
  group: RoundGroup
  state: "open" | "upcoming" | "full" | "closed"
  // Leaves the round's name to whatever surrounds the card, such as a sheet's title.
  hideTitle?: boolean
}) {
  const { round, rows } = group
  const total = round.awardIds.length

  // A round of invite-only awards has nothing to apply for.
  const inviteOnly = rows.every((award) => award.access === "invite-only")
  const past = state === "closed"
  const nearlyFull = state === "open" && isNearlyFull(round)
  const when =
    state === "full"
      ? "Round full"
      : past
        ? `Closed ${formatShortDate(round.closes)}`
        : state === "open"
          ? `Closes ${formatShortDate(round.closes)}`
          : `Opens ${formatShortDate(round.opens)}`
  const open = () => openRound(round.slug)
  // A key term in what is said about the round opens it too, as pressing the space around it does
  const mention = { "data-opens-round": true, className: "pointer-events-auto cursor-pointer", onClick: open }
  return (
    <section
      aria-labelledby={`round-${state}-${round.roundId}`}
      className="flex flex-col overflow-hidden rounded-xl border bg-card"
    >
      {/* What is said about the round opens it, and lights up as an award does. The apply link and the stages
          sit above the button, since neither can be inside one. */}
      <div
        onPointerEnter={() => preloadRound(round.slug)}
        className="relative rounded-t-[calc(var(--radius-xl)-1px)] border border-transparent bg-muted/40 transition-colors has-[[data-opens-round]:hover]:border-primary/60 has-[[data-opens-round]:hover]:bg-foreground/10 has-[>button:focus-visible]:border-primary motion-reduce:transition-none"
      >
        <button
          type="button"
          data-opens-round
          onClick={open}
          aria-label={`${titleOf(round)} Round: see its dates and Awards`}
          className="absolute inset-0 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        />
        <div className="pointer-events-none relative flex flex-col gap-2 px-5 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h3
              id={`round-${state}-${round.roundId}`}
              className={cn(
                "font-heading text-base font-medium text-balance",
                hideTitle && "sr-only",
              )}
            >
              <Terms passive mention={mention}>{titleOf(round)} Round</Terms>
            </h3>
            <span
              className={cn(
                "text-sm tabular-nums",
                nearlyFull ? "font-medium text-destructive" : "text-muted-foreground",
              )}
            >
              {when}
            </span>
          </div>
          {state !== "closed" && round.applicationLimit > 0 && (
            <ApplicationsMeter round={round} state={state === "upcoming" ? "upcoming" : "open"} />
          )}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="max-w-prose text-xs text-muted-foreground">
              <Terms passive mention={mention}>
                {past
                  ? `${total === 1 ? "This Round held one Award" : `This Round had ${total} Awards`}. It received ${round.applicationsReceived} of ${round.applicationLimit} applications.`
                  : `${total === 1 ? "This Round holds one Award." : `This Round has ${total} Awards.${round.applicationLimit > 0 ? " The limit on applications covers all of them together." : ""}`} ${
                      inviteOnly
                        ? `${total === 1 ? "This Award is" : "These Awards are"} by invitation only. We contact the Social Ventures we'd like to invite.`
                        : ""
                    }`}
              </Terms>
            </p>
            {!inviteOnly && (
              <span className="flex *:pointer-events-auto empty:hidden">
                <RoundApplyButton round={round} always />
              </span>
            )}
          </div>
          {(past || state === "full") && (
            <div className="pointer-events-auto border-t pt-3">
              <RoundProgress round={round} />
            </div>
          )}
        </div>
      </div>
      <ul className="divide-y border-t">
        {rows.map((row) => (
          <li key={row.id}>
            <AwardRow award={row} />
          </li>
        ))}
      </ul>
    </section>
  )
}

// An award in a round, as the list view and the round's sheet (round/RoundView.astro) both show it: its
// name, then where to learn more about it. Each link is its own target, with room round it, so pressing
// next to one never opens another.
export function AwardRow({ award }: { award: Award }) {
  const { grant, programme } = award
  const href = `/awards/${award.id}`
  const link = cn(SHEET_LINK, "py-1.5 hover:text-foreground")
  return (
    <div className="flex flex-col px-5 py-3">
      <div className="grid gap-x-4 sm:grid-cols-[1fr_auto] sm:items-baseline">
        <a
          href={href}
          data-award-sheet={award.id}
          className="group/row -mx-2 flex min-w-0 items-center gap-2 rounded-lg border border-transparent px-[7px] py-1.5 text-left outline-none transition-colors hover:border-primary/60 hover:bg-foreground/10 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <CaretRightIcon
            aria-hidden="true"
            className="size-3.5 shrink-0 text-muted-foreground motion-safe:transition-transform group-hover/row:translate-x-0.5"
          />
          <span className="font-heading text-base font-medium">{award.name}</span>
          {award.access === "invite-only" && <Badge variant="outline">By invitation</Badge>}
        </a>
        <span className="pl-6 text-sm font-medium tabular-nums sm:pl-0 sm:text-right">
          {/* The minimum isn't shown until it has been signed off */}
          Up to {formatMoney(award.maximum)}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 pl-6 text-sm text-muted-foreground">
        <a href={`/awards/grants/${grant.id}`} data-grant-sheet={grant.id} className={link}>
          {grantName(grant.name)}
          <InfoIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="sr-only">. See how much it pays and what it's for</span>
        </a>
        <a
          href={`/awards/programmes/${programme.id}`}
          data-programme-sheet={programme.id}
          className={link}
        >
          {programmeName(programme.name)}
          <InfoIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="sr-only">. See what this Programme offers</span>
        </a>
        <a
          href={`${href}#eligibility`}
          data-award-sheet={award.id}
          data-sheet-tab="eligibility"
          className={cn(link, "sm:ml-auto")}
        >
          Eligibility criteria
          <ListChecksIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="sr-only">. See who can apply for the {award.name}</span>
        </a>
      </div>
    </div>
  )
}

// The colour of each dash, by which third of the round's applications it stands for.
const dashColour = (index: number, total: number) =>
  index < total / 3 ? "bg-emerald-500" : index < (total * 2) / 3 ? "bg-primary" : "bg-destructive"

// Rounds that take more applications than this share dashes, so each one stands for several.
const MAX_DASHES = 200

// How full a round is, with one dash for each application it takes, up to MAX_DASHES. Dashes fill
// from the left as applications arrive: the first third are green, the second amber and the last red, so the
// colour shows how far along the round is.
function ApplicationsMeter({ round, state }: { round: AwardRound; state: "open" | "upcoming" }) {
  if (state === "upcoming") {
    return (
      <span className="text-xs text-muted-foreground sm:col-span-2">
        Takes up to {round.applicationLimit} applications
      </span>
    )
  }
  const total = Math.min(round.applicationLimit, MAX_DASHES)
  // A full round has lost its urgency, so it drops the colours and shows as plainly full.
  const isFull = round.applicationsReceived >= round.applicationLimit
  const label = isFull
    ? `Full: all ${round.applicationLimit} applications received`
    : `${applicationsLeft(round)} of ${round.applicationLimit} applications left`
  const received = Math.min(round.applicationsReceived, round.applicationLimit)
  // A round that has started shows at least one dash, and only a full round fills them all.
  const filled =
    received === 0
      ? 0
      : received >= round.applicationLimit
        ? total
        : Math.min(total - 1, Math.max(1, Math.round((received / round.applicationLimit) * total)))
  return (
    <span className="flex flex-col gap-1.5 sm:col-span-2">
      <span
        role="img"
        aria-label={label}
        className="grid h-2"
        style={{
          gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))`,
          gap: total > 100 ? "min(1px, 0.2%)" : "min(2px, 0.5%)",
        }}
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "rounded-[1px]",
              i < filled ? (isFull ? "bg-muted-foreground/50" : dashColour(i, total)) : "bg-muted",
            )}
          />
        ))}
      </span>
      <span
        className={cn(
          "text-xs tabular-nums",
          !isFull && capacityTier(round) === "low"
            ? "font-medium text-destructive"
            : "text-muted-foreground",
        )}
      >
        {label}
      </span>
    </span>
  )
}
