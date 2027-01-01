// The screens of the eligibility pop-up (apply-flow.tsx): the steps down its side, what someone is told when
// Typeform has said whether they are eligible, and the reminder when they close it part way.

import { useEffect, useRef, type ReactNode } from "react"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut"
import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown"
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check"
import { DevicesIcon } from "@phosphor-icons/react/dist/ssr/Devices"
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/ssr/DownloadSimple"
import { FileTextIcon } from "@phosphor-icons/react/dist/ssr/FileText"
import { PaperPlaneTiltIcon } from "@phosphor-icons/react/dist/ssr/PaperPlaneTilt"
import { RobotIcon } from "@phosphor-icons/react/dist/ssr/Robot"
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck"
import { UserPlusIcon } from "@phosphor-icons/react/dist/ssr/UserPlus"
import { WarningIcon } from "@phosphor-icons/react/dist/ssr/Warning"

import { Button } from "@/components/ui/button"
import { APPLICATION_PORTAL_URL } from "@config/links"
import { CARD_LINK, FOLD, FOLD_CARET, FOLD_SUMMARY, PRESS } from "@lib/actions"
import type { NextSteps } from "@lib/apply-flow"
import type { Award } from "@lib/awards"
import { COPY, fill } from "@lib/awards-copy"
import { cn } from "@lib/utils"
import { LinkButton } from "../link-button"
import { RoundAwards } from "../round-awards"
import { CHECK_HOVER } from "../round-apply-button"

const TEXT = COPY.apply_flow
const TILE = cn(CARD_LINK, "flex w-full items-center gap-3.5 px-4 py-3.5 text-left")
const MAIN_BUTTON = cn(
  CHECK_HOVER,
  "h-auto min-h-14 w-full justify-between gap-3 px-4 py-3.5 text-left text-base font-bold whitespace-normal",
)

export interface Step {
  title: string
  text: string
  state?: "done" | "current"
  /** Nobody has to do it, so the circle round its number is dashed, as the outline of the PDF's tile is. */
  optional?: boolean
}

// On a narrow screen only the numbers show, and the words of the one they are on
export function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex gap-2 lg:flex-col lg:gap-0">
      {steps.map(({ title, text, state, optional }, i) => (
        <li
          key={title}
          aria-current={state === "current" ? "step" : undefined}
          className={cn("flex gap-3 lg:relative lg:pb-5 lg:last:pb-0", state === "current" && "max-lg:min-w-0 max-lg:flex-1")}
        >
          {i < steps.length - 1 && (
            <span aria-hidden="true" className="absolute top-9 bottom-1 left-4 w-0.5 rounded-full bg-foreground/15 max-lg:hidden" />
          )}
          <span
            aria-hidden="true"
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-border text-sm font-bold",
              optional && "border-dashed border-muted-foreground/60 text-muted-foreground",
              state === "current" && "border-primary bg-primary text-primary-foreground",
              state === "done" && "border-emerald-400 bg-emerald-400 text-emerald-950",
            )}
          >
            {state === "done" ? <CheckIcon weight="bold" /> : i + 1}
          </span>
          <span className={cn("flex min-w-0 flex-col gap-0.5", state !== "current" && "max-lg:sr-only")}>
            <span className="text-sm/snug font-bold lg:pt-1.5">
              {title}
              {state === "done" && <span className="sr-only"> (done)</span>}
            </span>
            <span className="text-xs/relaxed text-muted-foreground max-lg:hidden">{text}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

function Panel({ title, icon, footer, children }: { title: string; icon?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  // It takes the place of the form, so focus and screen readers are brought to it
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8">
        <div className="flex flex-col gap-4">
          <h3 ref={heading} tabIndex={-1} className="flex items-start gap-2.5 font-heading text-2xl/tight font-bold tracking-tight text-balance outline-none">
            {icon}
            {title}
          </h3>
          {children}
        </div>
      </div>
      {/* What to do next, which stays put while the rest scrolls */}
      {footer && <div className="flex shrink-0 flex-col gap-1.5 border-t border-border px-5 py-3 sm:px-8">{footer}</div>}
    </div>
  )
}

const Label = ({ children }: { children: ReactNode }) => (
  <h4 className="pt-2 text-xs font-bold tracking-wider text-muted-foreground uppercase">{children}</h4>
)

export function Eligible({
  steps,
  loading,
  email,
  taken,
  round,
  awards,
  portal,
  onPdf,
  onPortal,
  onResource,
  onAward,
}: {
  /** Null when there is nothing particular to this result to show. */
  steps: NextSteps | null
  loading: boolean
  email: string | null
  /** When they took the checker, if it was in this browser. */
  taken?: string
  /** The Round they would apply in, by name, and the Awards in it they would be considered for. */
  round?: string
  awards: Award[]
  /** Whether the portal takes applications just now, and if not, why. */
  portal: { open: boolean; note: string }
  onPdf: () => void
  onPortal: () => void
  onResource: (title: string) => void
  onAward: () => void
}) {
  const action = portal.open ? (
    <>
      <LinkButton href={APPLICATION_PORTAL_URL} target="_blank" rel="noopener noreferrer" size="lg" onClick={onPortal} className={cn(MAIN_BUTTON, "min-h-12 py-2.5")}>
        <span className="flex items-center gap-3">
          <UserPlusIcon aria-hidden="true" weight="bold" className="size-5" />
          <span>
            {TEXT.portal_button}
            <span className="sr-only"> (opens in a new tab)</span>
          </span>
        </span>
        <ArrowSquareOutIcon aria-hidden="true" className="size-5" />
      </LinkButton>
      {/* With the button, as it can be pressed without reading what is above */}
      <p className="text-center text-xs/relaxed font-semibold">{TEXT.portal_button_note}</p>
    </>
  ) : (
    <Button variant="outline" size="lg" disabled className="h-auto min-h-12 w-full whitespace-normal">
      {portal.note}
    </Button>
  )

  return (
    <Panel title={TEXT.eligible_title} icon={<SealCheckIcon aria-hidden="true" weight="fill" className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />} footer={action}>
      <p className="text-sm/relaxed text-muted-foreground">{TEXT.eligible_text}</p>
      {taken && <p className="text-sm font-semibold">{fill(TEXT.taken_text, { date: taken })}</p>}
      {email && (
        <p className="text-sm text-muted-foreground">
          {TEXT.emailed_text} <strong className="ph-no-capture font-semibold text-foreground">{email}</strong>
        </p>
      )}

      {/* Near the top, so that it is seen before they start writing */}
      <details className={FOLD}>
        <summary className={cn(FOLD_SUMMARY, "py-2.5")}>
          <RobotIcon aria-hidden="true" weight="fill" className="size-4.5 shrink-0 text-highlight" />
          {TEXT.ai_title}
          <CaretDownIcon aria-hidden="true" weight="bold" className={FOLD_CARET} />
        </summary>
        <p className="px-4 py-3 text-sm/relaxed text-muted-foreground">{TEXT.ai_text}</p>
      </details>

      {loading && <p role="status" className="animate-pulse text-sm text-muted-foreground">Loading your next steps…</p>}
      {!loading && round && awards.length > 0 && (
        <>
          <Label>{TEXT.awards_title}</Label>
          <p className="-mt-2 text-sm/relaxed text-muted-foreground">
            {fill(TEXT.awards_text, { round })} {steps && TEXT.awards_trading_text}
          </p>
          {/* The same cards as on the Round. The drawer for one (sheet/Sheet.astro) opens over the page once this has closed. */}
          <RoundAwards label={TEXT.awards_title} awards={awards} onPick={onAward} />
          <p className="-mt-2 text-xs/relaxed text-muted-foreground">{TEXT.awards_note}</p>
        </>
      )}

      {steps && (
        // Nobody has to do this, so it is an outline with no fill, apart from the boxes around it
        <a
          href={`/awards/downloads/${steps.slug}.pdf`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onPdf}
          className={cn(PRESS, "flex w-full items-center gap-3.5 rounded-xl border border-dashed border-border px-4 py-3 text-left")}
        >
          <DownloadSimpleIcon aria-hidden="true" weight="bold" className="size-5 shrink-0 text-muted-foreground" />
          <span className="flex flex-1 flex-col text-muted-foreground">
            <span className="font-semibold">{TEXT.draft_title}</span>
            <span className="text-xs">{fill(TEXT.pdf_text, { stage: steps.title })}</span>
          </span>
          <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
            {TEXT.optional_label}
          </span>
        </a>
      )}

      {/* The email they gave the checker is often taken for an account, so this comes before the way to the portal */}
      <div className="flex gap-3 rounded-xl border border-border bg-card px-4 py-3.5">
        <WarningIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-highlight" />
        <div className="flex flex-col gap-2 text-sm/relaxed">
          <h4 className="text-base font-bold">{TEXT.account_warning_title}</h4>
          <p>{TEXT.account_warning_text}</p>
          <p>
            <strong>{TEXT.account_first_title}</strong> {TEXT.account_first_text}
          </p>
          <p>
            <strong>{TEXT.account_returning_title}</strong> {TEXT.account_returning_text}
          </p>
        </div>
      </div>

      {steps && steps.resources.length > 0 && (
        <>
          <Label>{TEXT.resources_title}</Label>
          <ul className="grid gap-2 sm:grid-cols-2">
            {steps.resources.map(({ slug, title, subtitle }) => (
              <li key={slug} className="flex">
                <a href={`/resources/${slug}`} target="_blank" rel="noopener noreferrer" onClick={() => onResource(title)} className={TILE}>
                  <FileTextIcon aria-hidden="true" className="size-5 shrink-0 text-highlight" />
                  <span className="flex flex-col">
                    <span className="text-sm font-bold">{title}</span>
                    {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
                  </span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  )
}

export function Ineligible({ href, onRestart }: { href: string; onRestart: () => void }) {
  return (
    <Panel title={TEXT.ineligible_title}>
      <p className="text-sm/relaxed text-muted-foreground">{TEXT.ineligible_text}</p>
      <LinkButton href={href} size="lg" className={MAIN_BUTTON}>
        {TEXT.ineligible_link}
        <ArrowRightIcon aria-hidden="true" weight="bold" className="size-5" />
      </LinkButton>
      <Button variant="outline" size="lg" onClick={onRestart} className="h-auto min-h-12 w-full whitespace-normal">
        Retake the checker
      </Button>
    </Panel>
  )
}

export function Sent({ hearBack, awards, onAward }: { hearBack: string; awards: Award[]; onAward: () => void }) {
  return (
    <Panel title={TEXT.sent_title} icon={<PaperPlaneTiltIcon aria-hidden="true" weight="fill" className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />}>
      <p className="text-sm/relaxed text-muted-foreground">
        {TEXT.sent_text} {hearBack}
      </p>
      {awards.length > 0 && (
        <>
          <Label>{TEXT.sent_awards_title}</Label>
          <p className="-mt-2 text-sm/relaxed text-muted-foreground">{TEXT.awards_trading_text}</p>
          <RoundAwards label={TEXT.sent_awards_title} awards={awards} onPick={onAward} />
          <p className="-mt-2 text-xs/relaxed text-muted-foreground">{TEXT.awards_note}</p>
        </>
      )}
    </Panel>
  )
}

export function ConfirmRetake({ onKeep, onRetake }: { onKeep: () => void; onRetake: () => void }) {
  const keep = useRef<HTMLButtonElement>(null)
  useEffect(() => keep.current?.focus(), [])
  return (
    <div role="alertdialog" aria-labelledby="apply-retake" aria-describedby="apply-retake-text" className="absolute inset-0 z-10 flex overflow-y-auto bg-background px-5 py-6">
      <div className="m-auto flex w-full max-w-md flex-col gap-4">
        <h3 id="apply-retake" className="font-heading text-2xl/tight font-bold tracking-tight text-balance">
          {TEXT.retake_title}
        </h3>
        <p id="apply-retake-text" className="text-sm/relaxed text-muted-foreground">
          {TEXT.retake_text}
        </p>
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button variant="outline" size="lg" onClick={onRetake}>
            Retake the checker
          </Button>
          <Button ref={keep} size="lg" onClick={onKeep} className={CHECK_HOVER}>
            Keep my result
          </Button>
        </div>
      </div>
    </div>
  )
}

export function Reminder({
  title,
  days,
  until,
  closes,
  onStay,
  onLeave,
}: {
  title: string
  days: number
  until: string
  closes?: string
  onStay: () => void
  onLeave: () => void
}) {
  const stay = useRef<HTMLButtonElement>(null)
  useEffect(() => stay.current?.focus(), [])
  return (
    <div role="alertdialog" aria-labelledby="apply-reminder" className="absolute inset-0 z-10 flex overflow-y-auto bg-background px-5 py-6">
      <div className="m-auto flex w-full max-w-md flex-col gap-4">
        <h3 id="apply-reminder" className="font-heading text-2xl/tight font-bold tracking-tight text-balance">
          {title}
        </h3>
        <p className="text-sm/relaxed text-muted-foreground">{TEXT.leave_text}</p>
        <div className="flex items-center gap-4">
          <span className="font-heading text-5xl leading-none font-bold text-highlight">{days}</span>
          <p className="flex flex-col">
            <strong>{days === 1 ? "day left" : "days left"}</strong>
            <span className="text-sm text-muted-foreground">
              {fill(TEXT.leave_until_text, { date: until })}
              {closes && ` ${fill(TEXT.leave_closes_text, { date: closes })}`}
            </span>
          </p>
        </div>
        <div className="flex gap-3 rounded-xl border border-border bg-card px-4 py-3.5">
          <DevicesIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-highlight" />
          <p className="flex flex-col gap-1">
            <strong>{TEXT.leave_device_title}</strong>
            <span className="text-sm/relaxed text-muted-foreground">{TEXT.leave_device_text}</span>
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button variant="outline" size="lg" onClick={onLeave}>
            Close for now
          </Button>
          <Button ref={stay} size="lg" onClick={onStay} className={CHECK_HOVER}>
            Keep going
          </Button>
        </div>
      </div>
    </div>
  )
}
