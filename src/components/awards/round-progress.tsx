import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown"
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check"
import { useId, useState } from "react"

import { StageDetails } from "./application-stages"
import { stageOf } from "./timeline-stages"
import { ROUND_PHASES, getRoundPhase, type AwardRound } from "@/lib/awards"
import { Terms } from "@/components/glossary/terms"
import { cn } from "@/lib/utils"

// Where a round is on its journey: taking applications, then review, a panel and the result. It
// says how far a round has got, and whether every decision has been made yet. Selecting a stage
// opens what happens in it, including what to expect if an application isn't successful.
export function RoundProgress({ round }: { round: AwardRound }) {
  const phase = getRoundPhase(round)
  const current = ROUND_PHASES.findIndex((p) => p.id === phase.step)
  const active = ROUND_PHASES[current]
  const [open, setOpen] = useState<number | null>(null)
  const panelId = useId()
  const shown = open === null ? undefined : ROUND_PHASES[open]

  return (
    <div className="flex flex-col gap-2.5">
      <ol className="@container grid grid-cols-4 gap-1.5">
        {ROUND_PHASES.map((step, i) => {
          const done = i < current || (i === current && phase.done)
          const here = i === current && !phase.done
          const selected = open === i
          return (
            <li key={step.id} aria-current={here ? "step" : undefined} className="flex">
              <button
                type="button"
                aria-expanded={selected}
                aria-controls={panelId}
                onClick={() => setOpen(selected ? null : i)}
                className="group/step flex w-full flex-col gap-1.5 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-1 rounded-full transition-colors",
                    done || here ? "bg-primary" : "bg-muted-foreground/20",
                    selected && "ring-2 ring-primary/30",
                  )}
                />
                <span
                  className={cn(
                    "flex items-start gap-1 text-xs leading-tight group-hover/step:text-foreground",
                    here
                      ? "font-medium text-foreground"
                      : done
                        ? "text-foreground/80"
                        : "text-muted-foreground",
                  )}
                >
                  {done && (
                    <CheckIcon
                      aria-hidden="true"
                      weight="bold"
                      className="mt-px hidden size-3 shrink-0 text-highlight @xs:block"
                    />
                  )}
                  <span className="flex-1">
                    {stageOf(step.id).label}
                    <span className="sr-only">
                      {done ? ", done" : here ? ", where this Round is now" : ""}
                    </span>
                  </span>
                  <CaretDownIcon
                    aria-hidden="true"
                    className={cn(
                      "mt-px hidden size-3 shrink-0 text-muted-foreground transition-transform @xs:block",
                      selected && "rotate-180",
                    )}
                  />
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground"><Terms>{phase.text}.</Terms></span>{" "}
        <Terms>{phase.done ? "" : `${active.summary}. `}</Terms>
        {!shown && "Select a Round Stage to see what happens in it."}
      </p>
      <div id={panelId} hidden={!shown}>
        {shown && (
          <div className="flex flex-col gap-3 rounded-lg bg-muted/60 p-3.5">
            <div className="flex flex-col leading-tight">
              <span className="font-heading text-sm font-semibold"><Terms>{stageOf(shown.id).label}</Terms></span>
              <span className="text-xs text-muted-foreground"><Terms>{shown.tagline}</Terms></span>
            </div>
            <StageDetails step={shown} />
          </div>
        )}
      </div>
    </div>
  )
}
