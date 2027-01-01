// The pill at the bottom of the awards pages, which leads back to an eligibility check or application that has been
// started, or to the next steps of someone who has been told they are eligible (see apply-flow.tsx).

import { useEffect, useRef, useState } from "react"
import { HourglassMediumIcon } from "@phosphor-icons/react/dist/ssr/HourglassMedium"
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"

import { Button } from "@/components/ui/button"
import { COPY } from "@lib/awards-copy"
import { cn } from "@lib/utils"
import { CHECK_HOVER } from "../round-apply-button"

export function ApplyPill({
  eligible,
  singleForm,
  title,
  text,
  onOpen,
  onRemove,
}: {
  eligible: boolean
  /** Whether what they started is a whole application, rather than the eligibility check. */
  singleForm: boolean
  title: string
  text: string
  onOpen: () => void
  onRemove: () => void
}) {
  const [asking, setAsking] = useState(false)
  const keep = useRef<HTMLButtonElement>(null)
  useEffect(() => keep.current?.focus(), [asking])
  const Icon = eligible ? SealCheckIcon : HourglassMediumIcon
  const copy = COPY.apply_flow
  // What goes, and what it takes to get it back
  const remove = eligible
    ? { title: copy.remove_result_title, text: copy.remove_result_text, keep: "Keep my result", go: "Remove result" }
    : {
        title: singleForm ? copy.remove_form_title : copy.remove_check_title,
        text: copy.remove_started_text,
        keep: "Keep it",
        go: "Remove reminder",
      }
  return (
    <aside
      aria-label="Your application"
      className="awards-theme pointer-events-none fixed inset-x-3 bottom-3 z-40 flex justify-center sm:bottom-5"
    >
      <div
        className={cn(
          "pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-3xl border bg-card text-foreground shadow-2xl shadow-black/40",
          asking ? "w-full max-w-md px-5 py-4" : "py-2 pr-2 pl-3 sm:rounded-full",
          eligible ? "border-emerald-500" : "border-highlight",
        )}
      >
        {asking ? (
          <>
            <p className="flex w-full flex-col gap-1 text-left">
              <strong className="text-sm/snug">{remove.title}</strong>
              <span className="text-xs/relaxed text-muted-foreground">{remove.text}</span>
            </p>
            <div className="flex w-full flex-wrap justify-end gap-2">
              <Button ref={keep} variant="outline" size="sm" onClick={() => setAsking(false)}>
                {remove.keep}
              </Button>
              <Button size="sm" onClick={onRemove} className={CHECK_HOVER}>
                {remove.go}
              </Button>
            </div>
          </>
        ) : (
          <>
            <Icon aria-hidden="true" weight="fill" className={cn("size-6 shrink-0", eligible ? "text-emerald-500" : "text-highlight")} />
            <p className="flex min-w-0 flex-1 flex-col text-left">
              <span className="text-sm/snug font-bold">{title}</span>
              <span className="text-xs/snug text-muted-foreground">{text}</span>
            </p>
            <Button size="sm" aria-haspopup="dialog" onClick={onOpen} className={cn(CHECK_HOVER, "rounded-full px-4")}>
              {eligible ? COPY.apply_flow.next_steps_button : "Continue"}
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={eligible ? "Remove your result" : "Remove this reminder"} onClick={() => setAsking(true)} className="rounded-full">
              <XIcon aria-hidden="true" weight="bold" />
            </Button>
          </>
        )}
      </div>
    </aside>
  )
}
