import { useEffect, useState } from "react"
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

// How long the line round the sessions stays once a link has led to them, which is long enough to see it after the page
// has moved
const POINTED_OUT_MS = 4000

// Whether to point something out, as a link on the page or the address has just led to it. That is only for a moment, or
// until something else is pressed. (`:target` in CSS lasts for as long as the address ends in it, and pressing the same
// link again doesn't start it over.)
function usePointedOut(id: string) {
  const [pointedOut, setPointedOut] = useState(false)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const stop = () => {
      clearTimeout(timer)
      setPointedOut(false)
    }
    const start = () => {
      clearTimeout(timer)
      setPointedOut(true)
      timer = setTimeout(stop, POINTED_OUT_MS)
    }
    // Closing a drawer goes back to this page's address, which may still end in it, but no link has led here
    const onAddress = (event: HashChangeEvent) =>
      location.hash === `#${id}` && new URL(event.oldURL).pathname === location.pathname ? start() : stop()
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element).closest?.(`a[href$="#${id}"]`)) start()
    }
    if (location.hash === `#${id}`) start()
    window.addEventListener("hashchange", onAddress)
    // A press comes before its click, so pressing the link again stops it and then starts it over
    document.addEventListener("pointerdown", stop)
    document.addEventListener("click", onClick)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("hashchange", onAddress)
      document.removeEventListener("pointerdown", stop)
      document.removeEventListener("click", onClick)
    }
  }, [id])
  return pointedOut
}

function InfoSessions({ sessions }: { sessions: InfoSession[] }) {
  const upcoming = upcomingSessions(sessions)
  const pointedOut = usePointedOut("awards-sessions")
  return (
    // An amber line goes round it when a link has led here, to say that this is where, and then fades
    <section
      id="awards-sessions"
      aria-labelledby="awards-sessions-title"
      className={cn(
        "flex scroll-mt-10 flex-col gap-3 rounded-2xl outline-2 outline-offset-14 transition-[outline-color] duration-700",
        pointedOut ? "outline-highlight" : "outline-transparent",
      )}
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
