import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { ClockIcon } from "@phosphor-icons/react/dist/ssr/Clock"
import { FlowerIcon } from "@phosphor-icons/react/dist/ssr/Flower"
import { MapPinIcon } from "@phosphor-icons/react/dist/ssr/MapPin"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"
import { VideoCameraIcon } from "@phosphor-icons/react/dist/ssr/VideoCamera"

import type { Event } from "@data/eventCollections"
import type { CssVariables } from "@lib/accent"
import { tintOutline } from "@lib/accent-text"
import { clockTime, dateParts, ukTimeZone } from "@lib/site-status"
import { cn } from "@lib/utils"
import { LinkButton } from "./link-button"

export type InfoSession = Pick<Event, "id" | "start" | "end" | "url"> & {
  title: string
  /** "Online", or where it is. */
  format: string
  /** The colour of the programme it is for (accentTint in lib/accent.ts). One about the Awards in general has none. */
  tint?: CssVariables
}

// An information session: when it is, what it's about and the way to book a place. The awards page has it beside the
// rounds (awards-sidebar.tsx), and a programme's drawer has it in the programme's own colour, where it is drawn on the
// server (programme/ProgrammeView.astro), so it has no hooks. One for a programme has the programme's icon in its colour, as
// an award's medal is, and its date and the outline of its button are in that colour too.
export function SessionCard({
  session,
  summary,
  className,
}: {
  session: InfoSession
  /** A few words on what it covers, where there is room for them. */
  summary?: string
  className?: string
}) {
  const { weekday, day, month } = dateParts(session.start.utc)
  const long = new Date(session.start.utc).toLocaleDateString("en-GB", {
    dateStyle: "full",
    timeZone: "Europe/London",
  })
  const tint = session.tint as React.CSSProperties | undefined
  const WhereIcon = session.format === "Online" ? VideoCameraIcon : MapPinIcon
  return (
    <article className={cn("flex flex-col gap-2 rounded-xl border bg-background px-4 py-3", className)}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          style={tint}
          className={cn(
            "mt-0.5 -ml-0.5 flex size-9 shrink-0 items-center justify-center rounded-full",
            tint ? "bg-[color-mix(in_oklab,var(--tint)_35%,var(--background))] text-highlight" : "bg-foreground/5 text-muted-foreground",
          )}
        >
          {tint ? <FlowerIcon weight="bold" className="size-5" /> : <MedalIcon weight="fill" className="size-5" />}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <p style={tint} className="text-xs font-semibold text-accent-text">
            <span className="sr-only">{long}. </span>
            <span aria-hidden="true">
              {weekday} {day} {month}
            </span>
          </p>
          <h3 className="font-heading text-sm leading-snug font-medium">{session.title}</h3>
        </div>
      </div>
      {summary && <p className="text-sm/snug text-pretty text-muted-foreground">{summary}</p>}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <ul className="flex flex-col gap-0.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <ClockIcon aria-hidden="true" className="size-3.5 shrink-0" />
            {clockTime(session.start.utc)} to {clockTime(session.end.utc)} {ukTimeZone(session.start.utc)}
          </li>
          <li className="flex items-center gap-1.5">
            <WhereIcon aria-hidden="true" className="size-3.5 shrink-0" />
            {session.format}
          </li>
        </ul>
        <LinkButton
          href={session.url}
          target="_blank"
          rel="noreferrer"
          variant="outline"
          size="sm"
          style={tintOutline(session.tint) as React.CSSProperties | undefined}
          aria-label={`Go to Eventbrite to reserve a spot: ${session.title}, ${long}`}
        >
          Go to Eventbrite
          <ArrowSquareOutIcon data-icon="inline-end" />
        </LinkButton>
      </div>
    </article>
  )
}
