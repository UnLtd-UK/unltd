// How the page's buttons and the pop-up (apply-flow.tsx) work together. A "Check your eligibility" button stays a link
// to the form, so that it still works where there is no pop-up (the banner on other pages), and when someone asks for
// a new tab. Where there is one, it says where they have got to, as the pill does.

import { useSyncExternalStore } from "react"

import { SAVED_EVENT, isTypeform, readSaved, type SavedApplication } from "@lib/apply-flow"
import { COPY, fill } from "@lib/awards-copy"
import { clockTime, weekdayDate } from "@lib/site-status"

export const OPEN_EVENT = "awards:apply"
export const READY_EVENT = "awards:apply-ready"

/** "Fri 1 Jan at 20:10" */
export const when = (date: string) => `${weekdayDate(date)} at ${clockTime(date)}`

const subscribe = (changed: () => void) => {
  const events = [READY_EVENT, SAVED_EVENT, "storage"]
  events.forEach((event) => window.addEventListener(event, changed))
  return () => events.forEach((event) => window.removeEventListener(event, changed))
}

const isReady = () => "applyFlow" in document.documentElement.dataset

/** Whether pressing a link to this form opens the pop-up here. */
export function useOpensHere(form: string | undefined) {
  const ready = useSyncExternalStore(subscribe, isReady, () => false)
  return ready && !!form && isTypeform(form)
}

/** Where someone has got to in this browser, where there is a pop-up to take them back to it. */
export function useSaved() {
  const stored = useSyncExternalStore(
    subscribe,
    () => (isReady() ? JSON.stringify(readSaved()) : "null"),
    () => "null",
  )
  const saved = JSON.parse(stored) as SavedApplication | null
  return saved && !saved.elsewhere ? saved : undefined
}

/** What a button for their form says in place of "Check your eligibility", and the line under it. */
export function nextStep(saved: SavedApplication, singleForm: boolean) {
  const text = COPY.apply_flow
  if (saved.status === "eligible") return { label: text.next_steps_button, note: text.pill_eligible }
  return {
    label: singleForm ? text.continue_form_button : text.continue_check_button,
    note: fill(text.started_note, { date: when(saved.since) }),
  }
}

export function openApply(event: React.MouseEvent, form: string) {
  // A press that asks for a new tab or window gets one
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const handled = !window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: form, cancelable: true }))
  if (handled) event.preventDefault()
}
