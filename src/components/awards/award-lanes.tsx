import { useEffect, useState } from "react"
import { CalendarDotsIcon } from "@phosphor-icons/react/dist/ssr/CalendarDots"
import { CurrencyGbpIcon } from "@phosphor-icons/react/dist/ssr/CurrencyGbp"
import { FlowerIcon } from "@phosphor-icons/react/dist/ssr/Flower"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"

import {
  formatShortDate,
  getRoundStatus,
  grantAmount,
  groupRounds,
  plural,
  roundTitle,
  supportServices,
  type Catalogue,
  type RoundGroup,
} from "@lib/awards"
import { Terms } from "@/components/glossary/terms"
import { JOINED_FIRST, JOINED_LAST, LIFT } from "@lib/actions"
import { COPY } from "@lib/awards-copy"
import { grantName, programmeName } from "@lib/names"
import type { TermCardData } from "@lib/term-cards"
import { cn } from "@lib/utils"
import { AwardIntro, AwardQuestions } from "./award-terms"
import { HowApplyingWorks } from "./how-applying-works"
import { AwardsSidebarExtras, type InfoSession } from "./awards-sidebar"
import { withLinks } from "./linked-text"
import { weekdayDate } from "./round-apply-button"
import type { Filter, FilterOption } from "./round-filters"
import { roundInAddress, roundInHash, type LinkedRound } from "./round-link"
import { RoundsTimeline } from "./rounds-timeline"
import { RoundsContext } from "./rounds-context"
import { StartApplication, type RoundsStatus } from "./start-application"
import { InformationSessionLink, SpeakToSomeone, type Logo } from "./ways-to-get-help"

// Where the rounds stand, in the few words that fit on the eligibility button
function roundsStatus(available: RoundGroup[], upcoming: RoundGroup[]): RoundsStatus | undefined {
  const open = available[0]?.round
  if (open) {
    const { days } = getRoundStatus(open)
    // Each half is kept whole, so that a narrow button can only break the line between them
    const whole = (words: string) => words.replaceAll(" ", "\u00a0")
    const closes = `closes ${days ? `in ${plural(days, "day")}` : "today"}`
    return {
      tone: "open",
      text:
        available.length > 1
          ? `${whole(`${available.length} Rounds open,`)} ${whole(`first ${closes}`)}`
          : `${whole("1 Round open,")} ${whole(closes)}`,
    }
  }
  const next = upcoming[0]?.round
  if (next) return { tone: "soon", text: `Next Round opens ${weekdayDate(next.opens)}` }
}

interface Props {
  catalogue: Catalogue
  sessions: InfoSession[]
  /** What the "What is a …?" cards say about the grants, programmes and services. */
  cards: TermCardData
  /** The line under the page's title, the same as the header menu's. */
  subtitle?: string
  /** The Welsh Government's, which supports the help for people in Wales. */
  walesLogo: Logo
  children: React.ReactNode
}

export default function AwardsPage({
  catalogue,
  children,
  sessions,
  cards,
  subtitle,
  walesLogo,
}: Props) {
  // What has been ticked in each filter. With nothing ticked, a filter leaves everything in, except past rounds,
  // which are only there once they have been asked for.
  const [programmes, setProgrammes] = useState<string[]>([])
  const [grants, setGrants] = useState<string[]>([])
  const [shownPast, setShownPast] = useState<string[]>([])

  // Direct links may arrive before this client-only island has replaced its fallback.
  useEffect(() => {
    const target = location.hash.slice(1)
    if (target === "how-applying-works") document.getElementById(target)?.click()
    else if (["timeline", "our-award-winners", "application-assistance", "awards-sessions"].includes(target)) {
      document.getElementById(target)?.scrollIntoView({ behavior: "instant" })
    }
  }, [])

  // The status bar's "See the full timeline" needs to know when there is one to go to
  useEffect(() => {
    window.dispatchEvent(new Event("awards:timeline-ready"))
  }, [])

  const matching = catalogue.awards.filter(
    (award) =>
      (programmes.length === 0 || programmes.includes(award.programme.id)) &&
      (grants.length === 0 || grants.includes(award.grant.id)),
  )
  // Every round, whatever the filters leave showing, for the rounds that wait for the one before them
  const everything = groupRounds(catalogue)
  const everyRound = everything.groups.map(({ round }) => round)
  // The filters choose which rounds are shown. Each still has all its awards, as one application is for every award in a
  // round, and a round with some of them missing would look like a smaller one.
  const groups = everything.groups.filter(({ rows }) => rows.some((award) => matching.includes(award)))
  // Checking eligibility and where the rounds stand are for the page as a whole, so the filters leave them alone
  const status = roundsStatus(everything.available, everything.upcoming)

  // The programmes and grants to choose from are the ones in the rounds that are shown, so one that has only been in
  // past rounds is only there once one of those is
  const past = new Set(everything.pastRounds.map(({ round }) => round.roundId))
  const awardsIn = (rounds: RoundGroup[]) => new Set(rounds.flatMap(({ rows }) => rows))
  const current = awardsIn(everything.groups.filter(({ round }) => !past.has(round.roundId)))
  const choicesWith = (shown: string[]) => {
    const inPast = awardsIn(everything.groups.filter(({ round }) => shown.includes(round.roundId)))
    return [...current, ...[...inPast].filter((award) => !current.has(award))]
  }
  const choices = choicesWith(shownPast)
  // Taking a past round away takes what only it had out of the other filters too
  const showPast = (shown: string[]) => {
    const left = choicesWith(shown)
    setShownPast(shown)
    setProgrammes((chosen) => chosen.filter((id) => left.some(({ programme }) => programme.id === id)))
    setGrants((chosen) => chosen.filter((id) => left.some(({ grant }) => grant.id === id)))
  }

  const unique = (options: FilterOption[]) => [...new Map(options.map((option) => [option.value, option])).values()]
  const filters: Filter[] = [
    {
      id: "grant",
      label: "All Grants",
      name: "Grants",
      icon: CurrencyGbpIcon,
      options: unique(
        choices.map(({ grant: { id, name }, minimum, maximum }) => ({
          value: id,
          label: grantName(name),
          note: grantAmount(minimum, maximum),
        })),
      ),
      chosen: grants,
      onChange: setGrants,
    },
    {
      id: "programme",
      label: "All Programmes",
      name: "Programmes",
      icon: FlowerIcon,
      options: unique(
        choices.map(({ programme: { id, name, tint }, services }) => ({
          value: id,
          label: programmeName(name),
          note: services > 0 ? supportServices(services) : "Support services to be confirmed",
          tint,
        })),
      ),
      chosen: programmes,
      onChange: setProgrammes,
    },
    {
      id: "past",
      label: "Past Rounds",
      name: "Past Rounds",
      icon: CalendarDotsIcon,
      // The latest first
      options: everything.pastRounds.map(({ round }) => ({
        value: round.roundId,
        label: `${roundTitle(round)} Round`,
        note: `Closed ${formatShortDate(round.closes)}`,
      })),
      chosen: shownPast,
      onChange: showPast,
    },
  ]

  // A link to a round leads to it on the timeline, where it is outlined until something else is pressed. Whatever would
  // keep it from being there, such as a filter, is taken off first.
  const [linked, setLinked] = useState<LinkedRound>()
  const goToRound = (slug: string, arrived = false) => {
    const round = everyRound.find((item) => item.slug === slug)
    if (!round) return
    setProgrammes([])
    setGrants([])
    if (past.has(round.roundId)) setShownPast((shown) => [...new Set([...shown, round.roundId])])
    setLinked((last) => ({ slug, arrived, asked: (last?.asked ?? 0) + 1 }))
  }
  useEffect(() => {
    goToRound(roundInAddress(location), true)
    // The older kind of link, /awards#rounds/<slug>. Closing a drawer can change what is after the # too, along with the rest.
    const onAddress = (event: HashChangeEvent) => {
      if (location.hash.startsWith("#rounds/") && new URL(event.oldURL).pathname === location.pathname) {
        goToRound(roundInHash(location.hash))
      }
    }
    // From a drawer, which closes first (sheet/RoundLink.astro)
    const onLink = (event: Event) => goToRound((event as CustomEvent<string>).detail)
    const onPress = () => setLinked(undefined)
    window.addEventListener("hashchange", onAddress)
    window.addEventListener("awards:go-to-round", onLink)
    document.addEventListener("pointerdown", onPress)
    return () => {
      window.removeEventListener("hashchange", onAddress)
      window.removeEventListener("awards:go-to-round", onLink)
      document.removeEventListener("pointerdown", onPress)
    }
  }, [])

  const header = (
    // In sections with room between them: what an Award is, how to get one, what the words mean and who to speak to
    <header className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3.5">
          <MedalIcon
            weight="fill"
            aria-hidden="true"
            className="-ml-1.5 size-9 shrink-0 text-highlight sm:size-11"
          />
          <h1
            id="awards-lane"
            className="font-heading text-4xl leading-none font-bold tracking-tight sm:text-5xl"
          >
            {COPY.page.title}
          </h1>
        </div>
        <AwardIntro subtitle={subtitle} />
      </div>
      {/* What most people come to do is first, so that it is on show however short the screen is: how applying works,
          and the check that starts it, which are one box as the one leads to the other. Then the words it all uses,
          then who to speak to. */}
      <div className={cn("flex flex-col", LIFT)}>
        <HowApplyingWorks className={JOINED_FIRST} />
        <StartApplication
          groups={everything.groups}
          status={status}
          className={cn("rounded-b-xl bg-clip-border", JOINED_LAST)}
        />
      </div>
      {/* Beside the way to start, for anyone wondering whether an Award is for someone like them */}
      <div className="-mt-2 flex flex-col gap-2 text-sm/relaxed text-pretty text-muted-foreground">
        <p>
          <strong className="font-semibold text-foreground">{COPY.page.idea_title}</strong>{" "}
          <Terms>{withLinks(COPY.page.idea_text)}</Terms>
        </p>
        <p>{withLinks(COPY.page.equity_text)}</p>
      </div>
      <AwardQuestions cards={cards} />
      <div className="flex flex-col gap-3">
        <InformationSessionLink sessions={sessions} />
        <SpeakToSomeone walesLogo={walesLogo} />
      </div>
    </header>
  )

  // The introduction and what helps people decide sit in a column beside the rounds. On narrow
  // screens the rounds come first and the extras follow them. The columns are the page's own
  // (AwardsPage.astro), which puts the frequently asked questions under the rounds.
  return (
    <RoundsContext.Provider value={everyRound}>
      <section aria-labelledby="awards-lane" className="contents">
        <div className="contents lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-10">
          <div className="order-1">{header}</div>
          <div className="order-3">
            <AwardsSidebarExtras sessions={sessions}>{children}</AwardsSidebarExtras>
          </div>
        </div>
        <div id="timeline" tabIndex={-1} className="order-2 flex outline-none min-w-0 scroll-mt-6 flex-col gap-6 lg:col-start-2 lg:row-start-1">
          <RoundsTimeline groups={groups} matching={matching} shownPast={shownPast} onShowPast={showPast} filters={filters} linked={linked} />
        </div>
      </section>
    </RoundsContext.Provider>
  )
}
