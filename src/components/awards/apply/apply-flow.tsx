// Checking eligibility without leaving the awards page: a pop-up with the Typeform in it and the steps beside it,
// and a pill to come back to it. Typeform tells the page when someone starts and where it would have sent them
// afterwards, which is how the page knows whether they are eligible. What is remembered stays in this browser
// (lib/apply-flow.ts).

import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowCounterClockwise"
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { FloppyDiskIcon } from "@phosphor-icons/react/dist/ssr/FloppyDisk"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"

import EmbedLoader from "@components/EmbedLoader"
import { BAR_BUTTON } from "@lib/actions"
import {
  KEPT_DAYS,
  STORAGE_KEY,
  checkerForm,
  daysLeft,
  embedAddress,
  isTypeform,
  keptUntil,
  outcomeOf,
  readSaved,
  roundFor,
  tabAddress,
  writeSaved,
  type NextSteps,
  type Outcome,
  type SavedApplication,
} from "@lib/apply-flow"
import { consideredFor, getRoundStatus, plural, type Catalogue } from "@lib/awards"
import { COPY, fill } from "@lib/awards-copy"
import { currentTime, formatShortDate, weekdayDate } from "@lib/site-status"
import { DialogShell, closeDialog, showDialog } from "../dialog-shell"
import { weekdayDateTime } from "../round-apply-button"
import { OPEN_EVENT, READY_EVENT, when } from "./apply-link"
import { ApplyPill } from "./apply-pill"
import { ConfirmRetake, Eligible, Ineligible, Reminder, Sent, Steps, type Step } from "./apply-screens"

const TEXT = COPY.apply_flow
const EMBED_ID = "unltd-apply"

// On a local copy or a branch preview, nothing filled in is recorded in Typeform. The live Worker answers on
// unltd.org.uk, so it is never one of these for an applicant.
const isTestCopy = () => import.meta.env.DEV || location.hostname.endsWith(".workers.dev")

type View = "check" | "eligible" | "ineligible" | "sent"

const capture = (event: string, properties?: Record<string, unknown>) => window.posthog?.capture(event, properties)

function pillText(saved: SavedApplication) {
  const until = weekdayDate(keptUntil(saved))
  if (saved.status === "started") return fill(TEXT.pill_started_text, { date: when(saved.since), until })
  return saved.taken ? fill(TEXT.pill_taken_text, { date: when(saved.taken), until }) : fill(TEXT.pill_text, { date: until })
}

interface Props {
  catalogue: Catalogue
  /** The application whose address was opened (/awards/<slug>), which is where an eligible person is sent. */
  result?: NextSteps
  /** A whole application has just been sent (/awards/application-sent). */
  sent?: boolean
}

export default function ApplyFlow({ catalogue, result, sent }: Props) {
  const { rounds } = catalogue
  const dialog = useRef<HTMLDialogElement>(null)
  const [saved, setSaved] = useState<SavedApplication | null>(null)
  const [form, setForm] = useState<string>()
  const [view, setView] = useState<View>("check")
  const [open, setOpen] = useState(false)
  // The Typeform is kept once shown, so that closing the pop-up and coming back finds the same question
  const [shown, setShown] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [started, setStarted] = useState(false)
  const [reminding, setReminding] = useState(false)
  // Asking whether they mean to retake the checker, which loses their result
  const [confirming, setConfirming] = useState(false)
  const [email, setEmail] = useState<string | null>(null)
  const [otherFunding, setOtherFunding] = useState("")
  const [steps, setSteps] = useState<NextSteps | null>(result ?? null)
  const [loading, setLoading] = useState(false)

  const remember = useCallback((next: SavedApplication | null) => {
    writeSaved(next)
    setSaved(next)
  }, [])

  // A result from one form says nothing about another, so only that form's own record goes
  const forget = useCallback(
    (done: string) => {
      if (readSaved()?.form === done) remember(null)
    },
    [remember],
  )

  const reportEligible = useCallback(
    (stage: string | undefined, form: string, grants?: string[]) => {
      const round = roundFor(catalogue.rounds, form)
      capture("eligibility_confirmed", {
        application_slug: stage,
        awards_count: round ? consideredFor(catalogue, round, grants).length : 0,
      })
    },
    [catalogue],
  )

  // The form is the one being filled in, which says which Round the awards are counted from
  const loadSteps = useCallback(async (stage: string | undefined, confirmedOn?: string) => {
    setLoading(true)
    setSteps(null)
    let found: NextSteps | null = null
    if (stage) {
      // With no application of that name, the next steps that are the same for everyone still show
      found = await fetch(`/next-steps/${stage}.json`).then(
        (response) => (response.ok ? (response.json() as Promise<NextSteps>) : null),
        () => null,
      )
    }
    setSteps(found)
    setLoading(false)
    if (confirmedOn) reportEligible(stage, confirmedOn, found?.grants)
  }, [reportEligible])

  const show = useCallback(
    (next: string, view: View) => {
      if (next !== form) {
        setForm(next)
        setStarted(false)
      }
      setView(view)
      setShown(true)
      setReminding(false)
      setOpen(true)
      showDialog(dialog.current)
    },
    [form],
  )

  const openFor = useCallback(
    (next: string) => {
      const record = readSaved()
      setSaved(record)
      if (record?.status === "eligible" && (record.form === next || !isTypeform(next))) {
        if (steps?.slug !== record.stage) loadSteps(record.stage)
        show(next, "eligible")
      } else {
        show(next, "check")
      }
    },
    [loadSteps, show, steps?.slug],
  )

  // Starting over forgets what they were told, so the buttons and the pill go back to where they were before
  const restart = () => {
    if (form) forget(form)
    setConfirming(false)
    setStarted(false)
    setEmail(null)
    setAttempt((count) => count + 1)
    const next = form && isTypeform(form) ? form : checkerForm(rounds)
    if (next) show(next, "check")
  }

  // The pop-up is on this page, so links to a Typeform open it (apply-link.ts)
  useEffect(() => {
    const onOpen = (event: Event) => {
      const next = (event as CustomEvent<string>).detail
      if (!isTypeform(next)) return
      event.preventDefault()
      openFor(next)
    }
    window.addEventListener(OPEN_EVENT, onOpen)
    document.documentElement.dataset.applyFlow = ""
    window.dispatchEvent(new Event(READY_EVENT))
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen)
      delete document.documentElement.dataset.applyFlow
    }
  }, [openFor])

  // What was remembered, or what arriving at this address says: eligible for an application, or a whole one sent
  useEffect(() => {
    const record = readSaved()
    setSaved(record)
    if (!result && !sent) return
    // The address would open it again on a reload, after it has been removed
    const stage = new URLSearchParams(location.search).get("stage") || result?.slug
    history.replaceState(history.state, "", "/awards")
    const singleForms = rounds.flatMap(({ route }) => (route && !route.eligibilityAnytime ? [route.url] : []))
    // Sent here by Typeform, so they have just done it. From the emailed link there is no telling when they did.
    const fresh = isTypeform(document.referrer)
    const wentTo = record?.status === "started" && singleForms.includes(record.form) ? record.form : undefined
    // A form that is the whole application may still send people to an eligibility address once it has gone
    if (sent || !result || (fresh && wentTo)) {
      remember(null)
      loadSteps(stage)
      show(wentTo ?? singleForms[0] ?? "sent", "sent")
      return
    }
    const where = record?.status === "eligible" ? record.form : (checkerForm(rounds) ?? "portal")
    const known = record?.status === "eligible" && record.stage === result.slug ? record : undefined
    const at = currentTime().toISOString()
    remember({
      status: "eligible",
      form: where,
      stage: result.slug,
      since: known && !fresh ? known.since : at,
      taken: fresh ? at : known?.taken,
    })
    setEmail((window as { __redactedQueryParams?: { email?: string } }).__redactedQueryParams?.email ?? null)
    show(where, "eligible")
    reportEligible(result.slug, where, result.grants)
    // Only as the page loads
  }, [])

  // Another tab may have finished the check
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return
      const record = readSaved()
      setSaved(record)
      if (record?.status === "eligible" && record.form === form && view === "check") {
        loadSteps(record.stage)
        setView("eligible")
      }
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [form, view, loadSteps])

  // What Typeform says
  useEffect(() => {
    if (!form || view !== "check") return
    const round = roundFor(rounds, form)
    const singleForm = !!round?.route && !round.route.eligibilityAnytime

    const finish = (outcome: Outcome) => {
      setStarted(false)
      setReminding(false)
      if (outcome.kind === "ineligible") {
        forget(form)
        setOtherFunding(outcome.href)
        setView("ineligible")
      } else if (outcome.kind === "sent" || singleForm) {
        forget(form)
        loadSteps(outcome.stage)
        setView("sent")
        capture("application_sent", { application_slug: outcome.stage })
      } else {
        const at = currentTime().toISOString()
        remember({ status: "eligible", form, stage: outcome.stage, since: at, taken: at })
        setEmail(outcome.email)
        loadSteps(outcome.stage, form)
        setView("eligible")
      }
    }

    const onMessage = (event: MessageEvent) => {
      if (!isTypeform(event.origin) || event.data?.embedId !== EMBED_ID) return
      const { type, url } = event.data as { type: string; url?: string }
      if (type === "form-started") {
        setStarted(true)
        const record = readSaved()
        // Being told they are eligible is worth more than having started another
        if (record?.status !== "eligible" && (record?.form !== form || record.elsewhere)) {
          remember({ status: "started", form, since: currentTime().toISOString() })
        }
      } else if (type === "redirect-after-submit" || type === "thank-you-screen-redirect") {
        const outcome = url ? outcomeOf(url) : null
        if (outcome) finish(outcome)
        // Somewhere else the form sends people, so they go there
        else if (url) window.location.assign(url)
      }
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [form, view, rounds, remember, forget, loadSteps])

  const round = form ? roundFor(rounds, form) : undefined
  const status = round && getRoundStatus(round)
  const singleForm = !!round?.route && !round.route.eligibilityAnytime
  const closes = status?.state === "open" ? weekdayDateTime(round!.closes) : undefined
  const hearBack = round ? fill(TEXT.result_text, { date: formatShortDate(round.stages.result.closes) }) : ""
  const portal = {
    open: status?.state === "open",
    note: status?.state === "upcoming" ? fill(TEXT.portal_opens_text, { date: weekdayDate(round!.opens) }) : TEXT.portal_closed_text,
  }
  const unfinished = view === "check" && (started || (saved?.status === "started" && !saved.elsewhere && saved.form === form))
  const tab = form && isTypeform(form) ? tabAddress(form, isTestCopy()) : undefined
  // A new tab keeps its own answers. Which form they went to is remembered, for when they come back from it.
  const leftFor = () => {
    const record = readSaved()
    if (!form || record?.status === "eligible" || record?.form === form) return
    remember({ status: "started", form, since: currentTime().toISOString(), elsewhere: true })
  }

  const checked = view === "eligible" || view === "sent"
  const now = (state: boolean): Step["state"] => (state ? "current" : undefined)
  const sideSteps: Step[] = [
    {
      title: TEXT.check_title,
      text: view === "eligible" && steps ? fill(TEXT.check_done_text, { stage: steps.title }) : singleForm ? TEXT.form_check_text : TEXT.check_text,
      state: checked ? "done" : "current",
    },
    ...(singleForm
      ? [{ title: TEXT.form_apply_title, text: TEXT.form_apply_text, state: view === "sent" ? ("done" as const) : undefined }]
      : [
          { title: TEXT.draft_title, text: TEXT.draft_text, optional: true },
          { title: TEXT.account_title, text: TEXT.account_text, state: now(view === "eligible") },
          { title: TEXT.portal_title, text: closes ? `Closes ${closes}` : portal.note },
        ]),
    { title: TEXT.result_title, text: hearBack, state: now(view === "sent") },
  ]

  const heading = checked ? "Your application" : singleForm ? "Apply" : TEXT.check_title
  const savedUntil = saved ? weekdayDate(keptUntil(saved)) : ""
  const note =
    view === "check"
      ? { title: TEXT.saved_title, text: fill(TEXT.saved_text, { days: String(KEPT_DAYS) }) }
      : view === "eligible" && saved?.status === "eligible"
        ? { title: "", text: fill(TEXT.kept_text, { date: savedUntil }) }
        : null
  const savedSingle = !!saved && rounds.some((item) => item.route?.url === saved.form && !item.route.eligibilityAnytime)

  return (
    <>
      <DialogShell
        dialog={dialog}
        icon={MedalIcon}
        label={round ? `${round.round} Round` : "Your application"}
        labelledBy="apply-heading"
        className="h-full max-w-5xl sm:max-h-[48rem]"
        bodyClassName="relative flex flex-1 flex-col overflow-hidden p-0 sm:px-0 lg:flex-row"
        beforeClose={() => {
          // Escape from the question about retaking only puts the question away
          if (confirming) {
            setConfirming(false)
            return false
          }
          if (!unfinished || reminding || saved?.status === "eligible") return true
          // The reminder counts from when they started, which Typeform doesn't always say
          if (!saved) remember({ status: "started", form: form!, since: currentTime().toISOString() })
          setReminding(true)
          return false
        }}
        onClose={() => {
          setOpen(false)
          setReminding(false)
          setConfirming(false)
          setSaved(readSaved())
        }}
        actions={
          view === "check" && tab ? (
            <a href={tab} target="_blank" rel="noopener noreferrer" onClick={leftFor} className={BAR_BUTTON}>
              <ArrowSquareOutIcon aria-hidden="true" weight="bold" className="size-3.5" />
              <span className="max-sm:sr-only">{unfinished ? "Start again in a new tab" : "Open in a new tab"}</span>
            </a>
          ) : view === "eligible" && checkerForm(rounds) ? (
            <button type="button" onClick={() => setConfirming(true)} className={BAR_BUTTON}>
              <ArrowCounterClockwiseIcon aria-hidden="true" weight="bold" className="size-3.5" />
              <span className="max-sm:sr-only">Retake the checker</span>
            </button>
          ) : null
        }
      >
        <div inert={reminding || confirming} className="flex shrink-0 flex-col gap-4 border-b border-border px-5 py-4 lg:w-76 lg:overflow-y-auto lg:border-r lg:border-b-0 lg:py-6">
          <div className="flex flex-col gap-1 max-lg:sr-only">
            <h2 id="apply-heading" className="font-heading text-xl/tight font-bold">
              {heading}
            </h2>
            {status?.state === "open" && (
              <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                {status.days ? `Open, ${plural(status.days, "day")} left` : "Closes today"}
              </p>
            )}
            {status?.state === "upcoming" && <p className="text-sm font-bold">Opens {weekdayDate(round!.opens)}</p>}
            {view === "check" && <p className="text-sm text-muted-foreground">{singleForm ? TEXT.form_intro : TEXT.portal_intro}</p>}
          </div>
          {view !== "ineligible" && <Steps steps={sideSteps} />}
          {note && (
            <p className="flex gap-2.5 rounded-xl border border-border bg-card px-3 py-2.5 text-xs/relaxed text-muted-foreground">
              <FloppyDiskIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                {note.title && <strong className="text-foreground">{note.title}. </strong>}
                {note.text}
              </span>
            </p>
          )}
        </div>
        <div inert={reminding || confirming} className="relative min-h-0 flex-1">
          {view === "check" && shown && form && (
            // The loader has its own links to the form, for anyone who would rather not load it here
            <div
              key={`${form} ${attempt}`}
              className="absolute inset-0"
              onClickCapture={(event) => {
                if ((event.target as Element).closest("a")?.getAttribute("href") === tab) leftFor()
              }}
            >
              <EmbedLoader
                src={embedAddress(form, { id: EMBED_ID, host: location.host, sandbox: isTestCopy() })}
                openHref={tab}
                title={singleForm ? "Application form" : "Eligibility checker"}
                className="awards-embed"
              />
            </div>
          )}
          {view === "eligible" && (
            <Eligible
              steps={steps}
              loading={loading}
              email={email}
              taken={saved?.status === "eligible" && saved.taken ? when(saved.taken) : undefined}
              round={round?.round}
              awards={round ? consideredFor(catalogue, round, steps?.grants) : []}
              portal={portal}
              onPdf={() => capture("application_pdf_downloaded")}
              onPortal={() => capture("apply_now_clicked")}
              onResource={(title) => capture("eligibility_resource_clicked", { resource_name: title, resource_type: "internal" })}
              onAward={() => dialog.current?.close()}
            />
          )}
          {view === "ineligible" && <Ineligible href={otherFunding} onRestart={restart} />}
          {view === "sent" && (
            <Sent
              hearBack={hearBack}
              // With no application to go by, there is no telling which of the Round's awards are theirs
              awards={round && steps ? consideredFor(catalogue, round, steps.grants) : []}
              onAward={() => dialog.current?.close()}
            />
          )}
        </div>
        {confirming && <ConfirmRetake onKeep={() => setConfirming(false)} onRetake={restart} />}
        {reminding && saved && (
          <Reminder
            title={singleForm ? TEXT.leave_form_title : TEXT.leave_check_title}
            days={daysLeft(saved)}
            until={weekdayDate(keptUntil(saved))}
            closes={closes}
            onStay={() => setReminding(false)}
            onLeave={() => closeDialog(dialog.current)}
          />
        )}
      </DialogShell>

      {saved && !saved.elsewhere && !open && (
        <ApplyPill
          key={saved.status}
          eligible={saved.status === "eligible"}
          singleForm={savedSingle}
          title={
            saved.status === "eligible" ? TEXT.pill_eligible : savedSingle ? TEXT.pill_started_form : TEXT.pill_started_check
          }
          text={pillText(saved)}
          onOpen={() => openFor(saved.form)}
          onRemove={() => {
            remember(null)
            setStarted(false)
            setAttempt((count) => count + 1)
            setShown(false)
          }}
        />
      )}
    </>
  )
}
