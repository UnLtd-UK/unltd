import type { CssVariables } from "./accent.ts"
import { byRelevance, currentTime, londonDay, urgencyOf } from "./site-status.ts"
export { formatShortDate, plural } from "./site-status.ts"

interface Offering {
  id: string
  name: string
}

/** A programme brings its own colour, which marks what is that programme's (accentTint in accent.ts). */
interface ProgrammeOffering extends Offering {
  tint?: CssVariables
}

export interface Award extends Offering {
  programme: ProgrammeOffering
  grant: Offering
  minimum: number
  maximum: number
  access?: "open" | "invite-only"
}

export interface AwardRound {
  roundId: string
  // The round's address (/awards/rounds/<slug>), made from its name: winter-2027
  slug: string
  round: string
  awardIds: string[]
  opens: string
  closes: string
  applicationLimit: number
  applicationsReceived: number
  // Where this round is applied for. Rounds without a route have no apply button. Where the eligibility
  // check is a separate step from the application, it can be done before the round opens.
  route?: { name: string; url: string; eligibilityAnytime?: boolean }
  // What happens after applications close, up to the day every decision has been sent.
  stages: RoundStages
}

export interface StageWindow {
  opens: string
  closes: string
}

export interface RoundStages {
  review: StageWindow
  panel: StageWindow
  result: StageWindow
}

export interface Catalogue {
  awards: Award[]
  rounds: AwardRound[]
}

export const roundTitle = (round: AwardRound) => round.round

/** Whether a route keeps the eligibility check apart from the application, from where each is done. */
export const separateEligibility = (data: Record<string, unknown>) => {
  const where = String(data.eligibility_where ?? "").trim()
  const applyWhere = String(data.apply_where ?? "").trim()
  return where !== "" && applyWhere !== "" && where !== applyWhere
}

/**
 * Whether the eligibility check can be started for a round, and if not yet, from when.
 *
 * It can while the round is open. Where the check is a step of its own (see separateEligibility) it can
 * also be done before the round opens, but only in the next round on that route: while an earlier round
 * on the same route is open or yet to open, people check for that one, so a later round's check waits
 * until applications close in the earlier one (or it fills up and closes early). `from` is the moment
 * that happens, when it is known.
 */
export function eligibilityCheck(
  round: AwardRound,
  rounds: AwardRound[],
  now = currentTime(),
): { can: boolean; from?: string } {
  if (!round.route) return { can: false }
  const { state } = getRoundStatus(round, now)
  if (state === "open") return { can: true }
  if (state !== "upcoming" || !round.route.eligibilityAnytime) return { can: false }

  const ahead = rounds.filter(
    (other) =>
      other.roundId !== round.roundId &&
      other.route?.url === round.route!.url &&
      other.opens < round.opens &&
      getRoundStatus(other, now).state !== "closed",
  )
  if (ahead.length === 0) return { can: true }
  return { can: false, from: ahead.map((other) => other.closes).sort().at(-1) }
}

export interface RoundGroup {
  round: AwardRound
  rows: Award[]
}

// The rounds worth showing as coming up: those not over, and those that closed because they filled.
export const upcomingGroups = (groups: RoundGroup[]) =>
  groups.filter(({ round }) => {
    const status = getRoundStatus(round)
    return status.state !== "closed" || status.full
  })

// The few that matter most right now (open, then opening soonest, then full), in the order they came in.
export function mostRelevant(groups: RoundGroup[], count: number) {
  const chosen = groups
    .map((group) => ({ group, ...getRoundStatus(group.round), urgency: getRoundUrgency(group.round) }))
    .sort(byRelevance)
    .slice(0, count)
    .map(({ group }) => group)
  return groups.filter((group) => chosen.includes(group))
}

// Rounds arrive in opening order. Show each award in its current round or
// the first one to come. A full round also points ahead to the next opening.
export function groupRounds({ rounds, awards }: Catalogue, now = currentTime()) {
  const groups = rounds
    .map((round) => ({
      round,
      rows: awards.filter((award) => round.awardIds.includes(award.id)),
      status: getRoundStatus(round, now),
    }))
    .filter((group) => group.rows.length)
  const available: RoundGroup[] = []
  const upcoming: RoundGroup[] = []
  const fullRounds: RoundGroup[] = []
  const noRound: Award[] = []
  const add = (list: RoundGroup[], round: AwardRound, award: Award) => {
    const group = list.find((g) => g.round === round)
    if (group) group.rows.push(award)
    else list.push({ round, rows: [award] })
  }
  for (const award of awards) {
    const runs = groups.filter((group) => group.rows.includes(award))
    if (!runs.length) continue
    const current = runs.findLast((g) => g.status.state !== "upcoming")
    const next = runs.find((g) => g.status.state === "upcoming")
    if (current?.status.state === "open") {
      add(available, current.round, award)
    } else {
      if (current?.status.full) add(fullRounds, current.round, award)
      if (next) add(upcoming, next.round, award)
      else if (!current?.status.full) noRound.push(award)
    }
  }
  const closing = (a: RoundGroup, b: RoundGroup) => a.round.closes.localeCompare(b.round.closes)
  const pastRounds = groups.filter(({ status }) => status.state === "closed" && !status.full)
  return {
    groups,
    available: available.sort(closing),
    upcoming: upcoming.sort((a, b) => a.round.opens.localeCompare(b.round.opens)),
    fullRounds: fullRounds.sort(closing),
    pastRounds: pastRounds.sort((a, b) => closing(b, a)),
    noRound,
  }
}

export interface RoundPhaseStep {
  id: "apply" | "review" | "panel" | "result"
  // What happens at this stage, in a line.
  tagline: string
  // Where a round is in this stage, said when it's the one it has reached.
  summary: string
  items: { id: string; title: string; text: string }[]
  // What an applicant can expect if they don't go any further.
  ifUnsuccessful?: string
}

// The stages every round goes through, in order. This is the same for every round, so it's
// written here rather than held in the CMS.
export const ROUND_PHASES: RoundPhaseStep[] = [
  {
    id: "apply",
    tagline: "Prepare your application",
    summary: "Applications are taken",
    items: [
      {
        id: "eligibility",
        title: "Check your eligibility",
        text: "Complete our eligibility checker. It's a required first step before you can apply.",
      },
      {
        id: "submit",
        title: "Submit your application",
        text: "Complete all sections of the application form through our portal. We assess applications in Rounds, so submit before the Round closes or capacity is full to be considered.",
      },
    ],
  },
  {
    id: "review",
    tagline: "We review your application",
    summary: "Suitability check, then Support Managers assess each application",
    items: [
      {
        id: "suitability",
        title: "Suitability check",
        text: "Your application is reviewed against our eligibility criteria and our three key assessment areas: social impact, inclusion and financial sustainability.",
      },
      {
        id: "assessment",
        title: "Support Manager assessment",
        text: "Support Managers discuss your application together. Strong applications are invited to Panel.",
      },
    ],
    ifUnsuccessful:
      "Receive feedback on the main reason your application was unsuccessful and links to other funding and support available.",
  },
  {
    id: "panel",
    tagline: "Meet with our Panel",
    summary: "Strong applications meet the Panel, and recommendations go to the Awards Committee",
    items: [
      {
        id: "meeting",
        title: "Panel meeting",
        text: "Discuss your venture with staff and experienced Social Entrepreneurs in a supportive setting.",
      },
      {
        id: "committee",
        title: "Committee approval",
        text: "Final recommendations go to our Awards Committee for approval.",
      },
    ],
    ifUnsuccessful:
      "Receive feedback on your venture highlighting strengths, suggestions for improvement and links to other funding and support available.",
  },
  {
    id: "result",
    tagline: "Receive your decision",
    summary: "Awards are approved and every applicant is told the decision",
    items: [
      {
        id: "approval",
        title: "Award approval",
        text: "Receive your Award amount, approved budget and details on how to accept our offer.",
      },
      {
        id: "winner",
        title: "You are an Award winner",
        text: "Welcome to the community. You get an invitation to our welcome workshop and an introduction to your dedicated Support Manager.",
      },
    ],
    ifUnsuccessful:
      "Receive our decision and feedback on your venture highlighting strengths, suggestions for improvement and links to other funding and support available.",
  },
]

export type RoundState = "upcoming" | "open" | "closed"

// Match the site's status bar at the actual opening and closing times. Count
// calendar days in London, including when the visitor is in another time zone.
export function getRoundStatus(
  round: AwardRound,
  now = currentTime(),
): {
  state: RoundState
  days: number
  full?: boolean
} {
  if (now < new Date(round.opens)) {
    return { state: "upcoming", days: londonDay(round.opens) - londonDay(now) }
  }
  if (now > new Date(round.closes)) return { state: "closed", days: 0 }
  if (round.applicationLimit > 0 && round.applicationsReceived >= round.applicationLimit) {
    return { state: "closed", days: 0, full: true }
  }
  return { state: "open", days: londonDay(round.closes) - londonDay(now) }
}

function closedPhase({ stages }: AwardRound, now: Date) {
  const day = londonDay(now)
  if (day > londonDay(stages.result.closes)) return "complete"
  if (day >= londonDay(stages.result.opens)) return "result"
  if (day >= londonDay(stages.panel.opens)) return "panel"
  return "review"
}

// Where a round is in its journey: taking applications, or one of the stages after it closes.
export function getRoundPhase(
  round: AwardRound,
  now: Date = currentTime(),
): { step: RoundPhaseStep["id"]; done: boolean; text: string; short: string } {
  const status = getRoundStatus(round, now)
  if (status.state === "upcoming") {
    return {
      step: "apply",
      done: false,
      text: "Not open yet",
      short: "Opening soon",
    }
  }
  if (status.state === "open") {
    return {
      step: "apply",
      done: false,
      text: "Taking applications",
      short: "Open",
    }
  }
  switch (closedPhase(round, now)) {
    case "review":
      return {
        step: "review",
        done: false,
        text: "Closed. Applications are being reviewed",
        short: "In review",
      }
    case "panel":
      return {
        step: "panel",
        done: false,
        text: "Closed. Strong applications are with the Panel",
        short: "At Panel",
      }
    case "result":
      return {
        step: "result",
        done: false,
        text: "Closed. Award decisions are being sent out",
        short: "Sending decisions",
      }
    case "complete":
      return {
        step: "result",
        done: true,
        text: "Complete. Every decision has been made",
        short: "Complete",
      }
  }
}

export const applicationsLeft = (round: AwardRound) =>
  Math.max(0, round.applicationLimit - round.applicationsReceived)

/** How much a round needs attention, by the bar's own rules (lib/site-status.ts). */
export function getRoundUrgency(round: AwardRound) {
  const { state, days } = getRoundStatus(round)
  return urgencyOf(state, days, round.applicationLimit > 0 ? applicationsLeft(round) / round.applicationLimit : 1)
}

// How much of a round's application limit is still free, in thirds: plenty (more than two
// thirds left), some (between a third and two thirds) and low (a third or fewer).
export type CapacityTier = "plenty" | "some" | "low"

export function capacityTier(round: AwardRound): CapacityTier {
  const share = applicationsLeft(round) / round.applicationLimit
  return share > 2 / 3 ? "plenty" : share > 1 / 3 ? "some" : "low"
}

export const isNearlyFull = (round: AwardRound) =>
  round.applicationLimit > 0 && capacityTier(round) === "low"

const formatMoney = (n: number) => `£${n.toLocaleString("en-GB")}`

/**
 * What a grant gives, said the same way everywhere: "£500 to £8,000", or "Up to £8,000" when it has no minimum. "" when
 * it has no maximum.
 */
export function grantAmount(minimum: number, maximum: number) {
  if (maximum <= 0) return ""
  if (minimum <= 0) return `Up to ${formatMoney(maximum)}`
  return minimum < maximum ? `${formatMoney(minimum)} to ${formatMoney(maximum)}` : formatMoney(maximum)
}
