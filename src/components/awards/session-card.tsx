import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { ClockIcon } from "@phosphor-icons/react/dist/ssr/Clock"
import { MapPinIcon } from "@phosphor-icons/react/dist/ssr/MapPin"
import { VideoCameraIcon } from "@phosphor-icons/react/dist/ssr/VideoCamera"

import type { Event } from "@data/eventCollections"
import { dateParts } from "@lib/site-status"
import { cn } from "@lib/utils"
import { LinkButton } from "./link-button"

export type InfoSession = Pick<Event, "id" | "start" | "end" | "url"> & {
  title: string
  /** "Online", or where it is. */
  format: string
}

// An information session: when it is, what it's about and the way to book a place. The awards page has it beside the
// rounds (awards-sidebar.tsx), and a programme's drawer has it in the programme's own colour, where it is drawn on the
// server (programme/ProgrammeView.astro), so it has no hooks.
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
  const WhereIcon = session.format === "Online" ? VideoCameraIcon : MapPinIcon
  return (
    <article className={cn("flex flex-col gap-2 rounded-xl border bg-background px-4 py-3", className)}>
      <p className="text-xs font-medium text-accent-text">
        <span className="sr-only">{long}. </span>
        <span aria-hidden="true">
          {weekday} {day} {month}
        </span>
      </p>
      <h3 className="font-heading text-sm leading-snug font-medium">{session.title}</h3>
      {summary && <p className="text-sm/snug text-pretty text-muted-foreground">{summary}</p>}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <ul className="flex flex-col gap-0.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <ClockIcon aria-hidden="true" className="size-3.5 shrink-0" />
            {session.start.local.slice(11, 16)} to {session.end.local.slice(11, 16)}{" "}
            {session.start.timezone}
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
          aria-label={`Reserve a spot: ${long}`}
        >
          Reserve spot
          <ArrowSquareOutIcon data-icon="inline-end" />
        </LinkButton>
      </div>
    </article>
  )
}
