import type { ReactNode } from "react"
import type { Icon } from "@phosphor-icons/react"
import { ArrowDownIcon } from "@phosphor-icons/react/dist/ssr/ArrowDown"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { ChatsTeardropIcon } from "@phosphor-icons/react/dist/ssr/ChatsTeardrop"
import { EnvelopeSimpleIcon } from "@phosphor-icons/react/dist/ssr/EnvelopeSimple"
import { MapPinIcon } from "@phosphor-icons/react/dist/ssr/MapPin"
import { VideoCameraIcon } from "@phosphor-icons/react/dist/ssr/VideoCamera"

import { CARD_LINK, JOINED_BETWEEN, JOINED_FIRST, JOINED_LAST, LIFT } from "@lib/actions"
import { COPY } from "@lib/awards-copy"
import { ENQUIRIES_EMAIL } from "@lib/enquiries"
import { dateParts } from "@lib/site-status"
import { cn } from "@lib/utils"
import { upcomingSessions, type InfoSession } from "./awards-sidebar"

const { information_sessions: SESSIONS, speak_to_someone: SPEAK } = COPY

export interface Logo {
  url: string
  alt: string
  width?: number
  height?: number
}

// One way to get help: an icon for what it is on the left, and an arrow for where it goes on the right, which points
// down if that is further down the page
function Way({
  href,
  icon: WayIcon,
  title,
  onThisPage = false,
  className,
  children,
}: {
  href: string
  icon: Icon
  title: string
  onThisPage?: boolean
  className?: string
  children: ReactNode
}) {
  const Arrow = onThisPage ? ArrowDownIcon : ArrowRightIcon
  return (
    <a href={href} className={cn(CARD_LINK, "flex items-start gap-3 px-4 py-3.5", className)}>
      <WayIcon aria-hidden="true" weight="fill" className="mt-px size-4.5 shrink-0 text-highlight" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-sm/snug font-semibold">{title}</span>
        <span className="text-sm/snug text-pretty text-muted-foreground">{children}</span>
      </span>
      <Arrow aria-hidden="true" weight="bold" className="mt-0.5 size-4 shrink-0 text-highlight" />
    </a>
  )
}

// The sessions and their dates are further down the page (awards-sidebar.tsx), so this says when the next one is and
// goes to them.
export function InformationSessionLink({ sessions }: { sessions: InfoSession[] }) {
  const [next] = upcomingSessions(sessions)
  const date = next && dateParts(next.start.utc)
  return (
    <div className={LIFT}>
      <Way href="#awards-sessions" icon={VideoCameraIcon} title={SESSIONS.link_title} onThisPage>
        {SESSIONS.link_text}
        <span className="sr-only">. </span>
        <span className="block">
          {date
            ? `Next one: ${date.weekday} ${date.day} ${date.month}, ${next.start.local.slice(11, 16)}`
            : SESSIONS.no_dates_text}
        </span>
      </Way>
    </div>
  )
}

// Who to talk to, by who each is for, so that nobody has to open one to find out it isn't for them
export function SpeakToSomeone({ walesLogo }: { walesLogo: Logo }) {
  return (
    <section
      id="application-assistance"
      aria-labelledby="awards-support"
      className="flex scroll-mt-6 flex-col gap-3 pt-3"
    >
      <h2 id="awards-support" className="font-heading text-lg font-semibold">
        {SPEAK.title}
      </h2>
      <ul className={cn("flex flex-col", LIFT)}>
        <li>
          <Way
            href={SPEAK.assistance_url}
            icon={ChatsTeardropIcon}
            title={SPEAK.assistance_title}
            className={JOINED_FIRST}
          >
            {SPEAK.assistance_text}
          </Way>
        </li>
        <li>
          <Way
            href={SPEAK.wales_url}
            icon={MapPinIcon}
            title={SPEAK.wales_title}
            className={JOINED_BETWEEN}
          >
            {SPEAK.wales_text}
            <span className="mt-3 flex flex-col items-start gap-1.5 text-xs">
              {SPEAK.wales_logo_text}
              <img
                src={walesLogo.url}
                alt={walesLogo.alt}
                width={walesLogo.width}
                height={walesLogo.height}
                loading="lazy"
                className="h-14 w-auto"
              />
            </span>
          </Way>
        </li>
        <li>
          <Way href={`mailto:${ENQUIRIES_EMAIL}`} icon={EnvelopeSimpleIcon} title={SPEAK.question_title} className={JOINED_LAST}>
            Email <span className="font-medium break-words text-foreground">{ENQUIRIES_EMAIL}</span>
          </Way>
        </li>
      </ul>
    </section>
  )
}
