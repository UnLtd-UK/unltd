import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { ClockIcon } from "@phosphor-icons/react/dist/ssr/Clock"
import { VideoCameraIcon } from "@phosphor-icons/react/dist/ssr/VideoCamera"

import { LinkButton } from "./link-button"
import EmbedLoader from "@components/EmbedLoader"
import type { Event } from "@data/eventCollections"
import { dateParts } from "@lib/site-status"

export type InfoSession = Pick<Event, "id" | "start" | "end" | "url"> & {
  title: string
  format: string
}

const VIDEO_ID = "leYUo0Wy5SE"

// What sits beside the awards on the public page: a short video from award winners, the open
// information sessions and other ways to get help before applying.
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
      <SupportOptions />
      {children}
    </div>
  )
}

function Video() {
  return (
    <section id="our-award-winners" aria-labelledby="awards-video" className="flex flex-col gap-3">
      <h2 id="awards-video" className="font-heading text-lg font-semibold">
        Hear from award winners
      </h2>
      <div className="relative aspect-video min-h-52 overflow-hidden rounded-xl border bg-muted">
        <EmbedLoader
          src={`https://www.youtube.com/watch?v=${VIDEO_ID}`}
          title="UnLtd Awards: how they can help you on your social entrepreneurship journey"
          className="awards-embed"
        />
      </div>
      <p className="text-sm text-muted-foreground">
        Watch this short video to learn more about how UnLtd Awards can help you on your social
        entrepreneurship journey.
      </p>
    </section>
  )
}

function InfoSessions({ sessions }: { sessions: InfoSession[] }) {
  const upcoming = sessions.filter((s) => Date.parse(s.end.utc) > Date.now())
  return (
    <section aria-labelledby="awards-sessions" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="awards-sessions" className="font-heading text-lg font-semibold">
          Information sessions
        </h2>
        <p className="text-sm text-muted-foreground">
          Come to an open session to find out more about the awards. Anyone can come.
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
    <article className="flex flex-col gap-2 rounded-xl border bg-card px-4 py-3">
      <p className="text-xs font-medium text-primary">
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

function SupportOptions() {
  return (
    <section
      id="application-assistance"
      aria-labelledby="awards-support"
      className="flex flex-col gap-3"
    >
      <h2 id="awards-support" className="font-heading text-lg font-semibold">
        Support before you apply
      </h2>
      <div className="flex flex-col gap-3 rounded-xl bg-muted/60 p-4">
        <div className="flex flex-col gap-1">
          <h3 className="font-heading text-base font-medium">
            One to one pre-application assistance
          </h3>
          <p className="text-sm text-muted-foreground">
            If you have additional support needs or face barriers to applying, you can get help with
            your application.
          </p>
        </div>
        <LinkButton
          href="/resources/additional-support/assistance-for-those-with-additional-support-needs"
          variant="outline"
          className="w-fit"
        >
          Find out more
        </LinkButton>
      </div>
    </section>
  )
}
