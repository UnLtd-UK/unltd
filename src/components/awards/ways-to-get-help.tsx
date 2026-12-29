import type { ReactNode } from "react"
import type { Icon } from "@phosphor-icons/react"
import { ArrowDownIcon } from "@phosphor-icons/react/dist/ssr/ArrowDown"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { ChatsTeardropIcon } from "@phosphor-icons/react/dist/ssr/ChatsTeardrop"
import { EnvelopeSimpleIcon } from "@phosphor-icons/react/dist/ssr/EnvelopeSimple"
import { MapPinIcon } from "@phosphor-icons/react/dist/ssr/MapPin"

import { dateParts } from "@lib/site-status"
import { upcomingSessions, type InfoSession } from "./awards-sidebar"
import { LinkButton } from "./link-button"

const ENQUIRIES_EMAIL = "awardapplications@unltd.org.uk"

export interface Logo {
  url: string
  alt: string
  width?: number
  height?: number
}

// The other thing anyone can do for themselves, under checking their eligibility. The sessions and their dates are
// further down the page (awards-sidebar.tsx), so this says when the next one is and goes to them.
export function InformationSessionLink({ sessions }: { sessions: InfoSession[] }) {
  const [next] = upcomingSessions(sessions)
  const date = next && dateParts(next.start.utc)
  return (
    <LinkButton
      href="#awards-sessions"
      variant="outline"
      size="lg"
      className="h-auto w-full justify-between gap-3 bg-foreground/5 px-5 py-4 text-left whitespace-normal hover:border-primary/60 hover:bg-foreground/10 dark:bg-foreground/5 dark:hover:border-primary/60 dark:hover:bg-foreground/10"
    >
      <span className="flex flex-col gap-1">
        <span className="text-base/snug font-semibold">Come to an information session</span>
        <span className="text-sm/snug font-normal text-muted-foreground">
          Anyone can come
          <span className="sr-only">. </span>
          <span className="block">
            {date
              ? `Next one: ${date.weekday} ${date.day} ${date.month}, ${next.start.local.slice(11, 16)}`
              : "New dates are coming soon"}
          </span>
        </span>
      </span>
      <ArrowDownIcon aria-hidden="true" weight="bold" className="size-5 text-highlight" />
    </LinkButton>
  )
}

function Way({
  href,
  icon: WayIcon,
  title,
  children,
}: {
  href: string
  icon: Icon
  title: string
  children: ReactNode
}) {
  return (
    <li>
      <a
        href={href}
        className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-foreground/10 focus-visible:-outline-offset-2"
      >
        <WayIcon aria-hidden="true" weight="fill" className="mt-px size-4.5 shrink-0 text-highlight" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm/snug font-semibold">{title}</span>
          <span className="text-sm/snug text-pretty text-muted-foreground">{children}</span>
        </span>
        <ArrowRightIcon aria-hidden="true" weight="bold" className="mt-0.5 size-4 shrink-0 text-highlight" />
      </a>
    </li>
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
        Speak to someone
      </h2>
      <ul className="divide-y overflow-hidden rounded-xl border bg-foreground/5">
        <Way
          href="/resources/additional-support/assistance-for-those-with-additional-support-needs"
          icon={ChatsTeardropIcon}
          title="One to one pre-application assistance"
        >
          If you have additional support needs or face barriers to applying
        </Way>
        <Way
          href="/resources/additional-support/assistance-for-those-living-in-wales"
          icon={MapPinIcon}
          title="Support if you live in Wales"
        >
          Help to find funding, advice and signposting with Social Business Wales, especially if you're
          not ready for an UnLtd Award
          <span className="mt-2 flex items-center gap-2.5 text-xs">
            Supported by
            <img
              src={walesLogo.url}
              alt={walesLogo.alt}
              width={walesLogo.width}
              height={walesLogo.height}
              loading="lazy"
              className="h-9 w-auto"
            />
          </span>
        </Way>
        <Way href={`mailto:${ENQUIRIES_EMAIL}`} icon={EnvelopeSimpleIcon} title="Any other Award enquiry">
          Email <span className="font-medium break-words text-foreground">{ENQUIRIES_EMAIL}</span>
        </Way>
      </ul>
    </section>
  )
}
