import type { ReactNode } from "react"
import type { Icon } from "@phosphor-icons/react"
import { ArrowDownIcon } from "@phosphor-icons/react/dist/ssr/ArrowDown"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { ChatsTeardropIcon } from "@phosphor-icons/react/dist/ssr/ChatsTeardrop"
import { EnvelopeSimpleIcon } from "@phosphor-icons/react/dist/ssr/EnvelopeSimple"
import { MapPinIcon } from "@phosphor-icons/react/dist/ssr/MapPin"
import { VideoCameraIcon } from "@phosphor-icons/react/dist/ssr/VideoCamera"

import { CARD_LINK } from "@lib/actions"
import { ENQUIRIES_EMAIL } from "@lib/enquiries"
import { dateParts } from "@lib/site-status"
import { cn } from "@lib/utils"
import { upcomingSessions, type InfoSession } from "./awards-sidebar"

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
    <Way href="#awards-sessions" icon={VideoCameraIcon} title="Come to an information session" onThisPage>
      Anyone can come
      <span className="sr-only">. </span>
      <span className="block">
        {date
          ? `Next one: ${date.weekday} ${date.day} ${date.month}, ${next.start.local.slice(11, 16)}`
          : "New dates are coming soon"}
      </span>
    </Way>
  )
}

// Ways that go together are one box, with a line between them. The one that is pointed at comes forward, so that its
// outline is whole.
const FIRST = "relative rounded-b-none hover:z-10 focus-visible:z-10"
const BETWEEN = "relative -mt-px rounded-none hover:z-10 focus-visible:z-10"
const LAST = "relative -mt-px rounded-t-none hover:z-10 focus-visible:z-10"

// Who to talk to, by who each is for, so that nobody has to open one to find out it isn't for them
export function SpeakToSomeone({ walesLogo }: { walesLogo: Logo }) {
  return (
    <section
      id="application-assistance"
      aria-labelledby="awards-support"
      className="flex scroll-mt-6 flex-col gap-3 pt-3"
    >
      <h2 id="awards-support" className="font-heading text-lg font-semibold">
        Speak to someone
      </h2>
      <ul className="flex flex-col">
        <li>
          <Way
            href="/resources/additional-support/assistance-for-those-with-additional-support-needs"
            icon={ChatsTeardropIcon}
            title="One to one pre-application assistance"
            className={FIRST}
          >
            If you have additional support needs or face barriers to applying
          </Way>
        </li>
        <li>
          <Way
            href="/resources/additional-support/assistance-for-those-living-in-wales"
            icon={MapPinIcon}
            title="Support if you live in Wales"
            className={BETWEEN}
          >
            Help to find funding, advice and signposting with Social Business Wales, especially if you're
            not ready for an UnLtd Award
            <span className="mt-3 flex flex-col items-start gap-1.5 text-xs">
              Supported by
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
          <Way href={`mailto:${ENQUIRIES_EMAIL}`} icon={EnvelopeSimpleIcon} title="Any other Award enquiry" className={LAST}>
            Email <span className="font-medium break-words text-foreground">{ENQUIRIES_EMAIL}</span>
          </Way>
        </li>
      </ul>
    </section>
  )
}
