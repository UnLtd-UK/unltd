// What the awards page's eligibility pop-up (components/awards/apply) works out: what to remember on this device,
// what Typeform's answer means, and which Round a form is for. Nothing here holds an email or any answer.

import { eligibilityCheck, getRoundStatus, type AwardRound } from "./awards.ts"
import { currentTime, londonDay } from "./site-status.ts"

/** How long it is remembered, which is how long Typeform keeps unfinished answers in a browser. */
export const KEPT_DAYS = 15

export const STORAGE_KEY = "unltd.application"
/** Said on the window when what is remembered changes in this tab, as `storage` only tells the others. */
export const SAVED_EVENT = "awards:apply-saved"

export interface SavedApplication {
  status: "started" | "eligible"
  /** The form's address, which is what ties it to an application route and so to its Rounds. */
  form: string
  /** Which of the applications they are eligible for, by its slug. */
  stage?: string
  /** When it was started, or when they were told they are eligible (ISO). */
  since: string
  /** When the check was taken in this browser (ISO). Not known for someone who only followed the emailed link. */
  taken?: string
  /** They went to the form in a new tab without starting it here, so there is nothing here to go back to. */
  elsewhere?: boolean
}

/** What the next steps show about one of the applications (see /next-steps/<slug>.json). */
export interface NextSteps {
  slug: string
  title: string
  resources: { slug: string; title: string; subtitle: string }[]
  /** The Grants for its stage of trading, by slug: what picks the awards out of a Round (consideredFor). */
  grants: string[]
  /** When the application's questions were last edited (ISO), for the PDF. */
  lastUpdated: string | null
}

export const keptUntil = ({ since }: SavedApplication) => new Date(Date.parse(since) + KEPT_DAYS * 86_400_000)

export const daysLeft = (saved: SavedApplication, now = currentTime()) =>
  Math.max(0, londonDay(keptUntil(saved)) - londonDay(now))

/** What this browser remembers, unless it has run out. Storage can be switched off, so reading it can fail. */
export function readSaved(now = currentTime()): SavedApplication | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as SavedApplication | null
    if (saved?.form && keptUntil(saved) > now) return saved
    if (saved) localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Without storage the pop-up still works; it just isn't remembered
  }
  return null
}

export function writeSaved(saved: SavedApplication | null) {
  try {
    if (saved) localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // As above
  }
  window.dispatchEvent(new Event(SAVED_EVENT))
}

/** Where a form that is the whole application can send someone once they have sent it. */
export const SENT_PATH = "/awards/application-sent"

export type Outcome =
  | { kind: "eligible"; stage: string; email: string | null }
  | { kind: "ineligible"; href: string }
  | { kind: "sent"; stage?: string }

/**
 * What the address Typeform was going to send someone to says about them: /awards/<application> when they are
 * eligible, a resource about other funding when they aren't, and SENT_PATH once a whole application has gone,
 * with ?stage=<application> to say which of them they are.
 */
export function outcomeOf(address: string): Outcome | null {
  let url: URL
  try {
    url = new URL(address, "https://unltd.org.uk")
  } catch {
    return null
  }
  if (url.pathname.replace(/\/$/, "") === SENT_PATH) return { kind: "sent", stage: url.searchParams.get("stage") || undefined }
  const stage = /^\/awards\/([a-z0-9-]+)\/?$/.exec(url.pathname)?.[1]
  if (stage) return { kind: "eligible", stage, email: url.searchParams.get("email") }
  if (url.pathname.startsWith("/resources/")) return { kind: "ineligible", href: url.pathname }
  return null
}

export function isTypeform(address: string) {
  try {
    return /(^|\.)typeform\.com$/.test(new URL(address).hostname)
  } catch {
    return false
  }
}

/** A form's address for its own tab. `sandbox` records no response. */
export function tabAddress(form: string, sandbox: boolean) {
  if (!sandbox) return form
  const url = new URL(form)
  url.searchParams.set("enable-sandbox", "true")
  return url.href
}

/**
 * A form's address for showing on the page. With `typeform-embed-handles-redirect`, Typeform hands over the address
 * it would have gone to in a message, instead of going there. `sandbox` records no response.
 */
export function embedAddress(form: string, { id, host, sandbox }: { id: string; host: string; sandbox: boolean }) {
  const url = new URL(form)
  url.searchParams.set("typeform-embed", "embed-widget")
  url.searchParams.set("typeform-embed-id", id)
  url.searchParams.set("typeform-embed-handles-redirect", "1")
  url.searchParams.set("typeform-source", host)
  if (sandbox) url.searchParams.set("enable-sandbox", "true")
  return url.href
}

/** The Round a form is for just now: one that is open, or the next one whose check can already be done, or to come. */
export function roundFor(rounds: AwardRound[], form: string, now = currentTime()) {
  const own = rounds.filter((round) => round.route?.url === form)
  return (
    own.find((round) => getRoundStatus(round, now).state === "open") ??
    own.find((round) => eligibilityCheck(round, rounds, now).can) ??
    own.find((round) => getRoundStatus(round, now).state === "upcoming")
  )
}

/** The form for an eligibility check that is a step of its own, for someone arriving from an emailed link. */
export function checkerForm(rounds: AwardRound[], now = currentTime()) {
  const checked = rounds.filter((round) => round.route?.eligibilityAnytime)
  const current = checked.find((round) => getRoundStatus(round, now).state !== "closed")
  return (current ?? checked.at(-1))?.route?.url
}
