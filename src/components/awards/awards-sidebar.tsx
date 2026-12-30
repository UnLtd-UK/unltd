import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { Terms } from "@/components/glossary/terms"
import { ClockIcon } from "@phosphor-icons/react/dist/ssr/Clock"
import { VideoCameraIcon } from "@phosphor-icons/react/dist/ssr/VideoCamera"

import { LinkButton } from "./link-button"
import EmbedLoader from "@components/EmbedLoader"
import type { Event } from "@data/eventCollections"
import { LIFT } from "@lib/actions"
import { dateParts, currentTime } from "@lib/site-status"
import { cn } from "@lib/utils"

export type InfoSession = Pick<Event, "id" | "start" | "end" | "url"> & {
  title: string
  format: string
}

/** The sessions that haven't finished, soonest first. */
export const upcomingSessions = (sessions: InfoSession[]) =>
  sessions.filter((session) => Date.parse(session.end.utc) > currentTime().getTime())

const VIDEO_ID = "leYUo0Wy5SE"

// What sits beside the awards on the public page: a short video from award winners, and the open
// information sessions. The other ways to get help are with the page's main actions (ways-to-get-help.tsx).
export function AwardsSidebarExtras({
  sessions,
  children,
}: {
  sessions: InfoSession[]
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-8">
      <Video />
      <InfoSessions sessions={sessions} />
      {children}
    </div>
  )
}

function Video() {
  return (
    <section id="our-award-winners" aria-labelledby="awards-video" className="flex flex-col gap-3">
      <h2 id="awards-video" className="font-heading text-lg font-semibold">
        <Terms>Hear from Award winners</Terms>
      </h2>
      <div className={cn("relative aspect-video min-h-52 overflow-hidden border bg-muted", LIFT)}>
        <EmbedLoader
          src={`https://www.youtube.com/watch?v=${VIDEO_ID}`}
          title="UnLtd Awards: how they can help you on your social entrepreneurship journey"
          className="awards-embed"
        />
      </div>
      <p className="text-sm text-muted-foreground">
        <Terms>
          Watch this short video to learn more about how UnLtd Awards can help you on your social
          entrepreneurship journey.
        </Terms>
      </p>
    </section>
  )
}

function InfoSessions({ sessions }: { sessions: InfoSession[] }) {
  const upcoming = upcomingSessions(sessions)
  return (
    // An amber line goes round it when a link has led here, to say that this is where
    <section
      id="awards-sessions"
      aria-labelledby="awards-sessions-title"
      className="flex scroll-mt-10 flex-col gap-3 rounded-2xl outline-offset-14 target:outline-2 target:outline-highlight target:outline-solid"
    >
      <div className="flex flex-col gap-1">
        <h2 id="awards-sessions-title" className="font-heading text-lg font-semibold">
          Information sessions
        </h2>
        <p className="text-sm text-muted-foreground">
          <Terms>
            Come to an open session to find out more about the Awards. Anyone can come.
          </Terms>
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {upcoming.map((session) => (
          <li key={session.id}>
            <SessionCard session={session} />
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        More sessions are coming soon. Check back for dates.
      </p>
    </section>
  )
}

function SessionCard({ session }: { session: InfoSession }) {
  const { weekday, day, month } = dateParts(session.start.utc)
  const long = new Date(session.start.utc).toLocaleDateString("en-GB", {
    dateStyle: "full",
    timeZone: "Europe/London",
  })
  return (
    <article className="flex flex-col gap-2 rounded-xl border bg-background px-4 py-3">
      <p className="text-xs font-medium text-accent-text">
        <span className="sr-only">{long}. </span>
        <span aria-hidden="true">
          {weekday} {day} {month}
        </span>
      </p>
      <h3 className="font-heading text-sm leading-snug font-medium">{session.title}</h3>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <ul className="flex flex-col gap-0.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <ClockIcon aria-hidden="true" className="size-3.5 shrink-0" />
            {session.start.local.slice(11, 16)} to {session.end.local.slice(11, 16)}{" "}
            {session.start.timezone}
          </li>
          <li className="flex items-center gap-1.5">
            <VideoCameraIcon aria-hidden="true" className="size-3.5 shrink-0" />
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
