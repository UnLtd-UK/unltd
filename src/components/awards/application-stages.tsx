import { ClipboardTextIcon } from "@phosphor-icons/react/dist/ssr/ClipboardText"
import { EnvelopeOpenIcon } from "@phosphor-icons/react/dist/ssr/EnvelopeOpen"
import { Dialog } from "@base-ui/react/dialog"
import { GavelIcon } from "@phosphor-icons/react/dist/ssr/Gavel"
import { HandshakeIcon } from "@phosphor-icons/react/dist/ssr/Handshake"
import { HourglassMediumIcon } from "@phosphor-icons/react/dist/ssr/HourglassMedium"
import { InfoIcon } from "@phosphor-icons/react/dist/ssr/Info"
import { PathIcon } from "@phosphor-icons/react/dist/ssr/Path"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"
import { NotePencilIcon } from "@phosphor-icons/react/dist/ssr/NotePencil"
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck"
import { UsersThreeIcon } from "@phosphor-icons/react/dist/ssr/UsersThree"
import type { Icon } from "@phosphor-icons/react"

import { buttonVariants } from "@/components/ui/button"
import { ROUND_PHASES, type RoundPhaseStep } from "@/lib/awards"
import { STAGES, type StageId } from "./timeline-stages"
import { cn } from "@/lib/utils"

const ITEM_ICONS: Record<string, Icon> = {
  submit: NotePencilIcon,
  deadline: HourglassMediumIcon,
  suitability: ClipboardTextIcon,
  assessment: UsersThreeIcon,
  meeting: UsersThreeIcon,
  committee: GavelIcon,
  approval: SealCheckIcon,
}

// What happens in one stage of a round: its steps, and what to expect if it doesn't go further or
// what comes at the end.
export function StageDetails({ step, className }: { step: RoundPhaseStep; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <ul className="flex flex-col gap-2.5">
        {step.items.map((item) => {
          const Icon = ITEM_ICONS[item.id] ?? InfoIcon
          return (
            <li key={item.id} className="flex gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
              >
                <Icon className="size-4" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-medium">{item.title}</span>
                <span className="text-xs text-muted-foreground">{item.text}</span>
              </div>
            </li>
          )
        })}
      </ul>
      {step.ifUnsuccessful && (
        <div className="flex gap-2.5 rounded-lg border bg-card px-3 py-2.5">
          <EnvelopeOpenIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          />
          <div className="flex flex-col">
            <span className="text-sm font-medium">If unsuccessful</span>
            <span className="text-xs text-muted-foreground">{step.ifUnsuccessful}</span>
          </div>
        </div>
      )}
      {step.welcome && (
        <div className="flex gap-2.5 rounded-lg border border-primary/30 bg-secondary/70 px-3 py-2.5">
          <HandshakeIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">{step.welcome.title}</span>
            <span className="text-xs text-muted-foreground">{step.welcome.text}</span>
          </div>
        </div>
      )}
    </div>
  )
}

// The colours are the ones the timelines use for the same four stages, so the key there and the
// journey here read as one thing.
const JOURNEY: Record<
  string,
  { stage: StageId; icon: Icon; node: string; text: string; line: string }
> = {
  apply: {
    stage: "applications",
    icon: NotePencilIcon,
    node: "bg-amber-400",
    text: "text-amber-300",
    line: "from-amber-400 to-sky-400",
  },
  review: {
    stage: "review",
    icon: ClipboardTextIcon,
    node: "bg-sky-400",
    text: "text-sky-300",
    line: "from-sky-400 to-pink-400",
  },
  panel: {
    stage: "panel",
    icon: UsersThreeIcon,
    node: "bg-pink-400",
    text: "text-pink-300",
    line: "from-pink-400 to-emerald-400",
  },
  result: {
    stage: "result",
    icon: SealCheckIcon,
    node: "bg-emerald-400",
    text: "text-emerald-300",
    line: "",
  },
}

// The whole journey from applying to a decision, for someone deciding whether to apply. It opens
// in a dialog from wherever it's named. (The side drawer is kept for awards, grants, programmes and
// rounds.)
export function HowApplyingWorks({ className }: { className?: string }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        id="how-applying-works"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "h-12 w-full max-w-72 cursor-pointer justify-between bg-white/5 px-4 text-base font-semibold hover:border-primary/60 hover:bg-white/10 dark:bg-white/5 dark:hover:border-primary/60 dark:hover:bg-white/10",
          className,
        )}
      >
        How applying works
        <span className="sr-only">. See each stage from applying to getting a decision</span>
        <PathIcon aria-hidden="true" weight="bold" className="size-5 text-primary" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-violet-990/70 backdrop-blur-sm transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-3 sm:p-6">
          <Dialog.Popup
            data-slot="dialog-content"
            className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-background text-foreground shadow-2xl shadow-black/50 outline-none transition duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 sm:max-h-[calc(100dvh-3rem)]"
          >
            <Dialog.Close
              aria-label="Close"
              className="absolute top-4 right-4 z-10 flex size-9 items-center justify-center rounded-full bg-white/10 text-foreground outline-none transition-colors hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <XIcon aria-hidden="true" weight="bold" className="size-4" />
            </Dialog.Close>

            <header className="flex flex-col gap-5 border-b border-white/10 p-6 pr-16 sm:p-8 sm:pr-20">
              <div className="flex flex-col gap-2">
                <Dialog.Title className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
                  How applying works
                </Dialog.Title>
                <Dialog.Description className="max-w-prose text-base text-muted-foreground">
                  Our application process has clear stages so you know exactly what to expect at
                  every step.
                </Dialog.Description>
              </div>
              <div aria-hidden="true" className="flex flex-col gap-2">
                <div className="flex gap-1">
                  {ROUND_PHASES.map((step) => (
                    <span
                      key={step.id}
                      className={cn(
                        "h-2 flex-1 first:rounded-l-full last:rounded-r-full",
                        JOURNEY[step.id].node,
                      )}
                    />
                  ))}
                </div>
                <div className="flex gap-1 text-xs font-semibold text-muted-foreground">
                  {ROUND_PHASES.map((step) => (
                    <span key={step.id} className="flex-1 truncate">
                      {STAGES[JOURNEY[step.id].stage].label}
                    </span>
                  ))}
                </div>
              </div>
            </header>

            <ol className="flex-1 overflow-y-auto p-6 sm:p-8">
              {ROUND_PHASES.map((step, i) => {
                const look = JOURNEY[step.id]
                const StageIcon = look.icon
                const last = i === ROUND_PHASES.length - 1
                return (
                  <li key={step.id} className="grid grid-cols-[2.5rem_1fr] gap-x-4 sm:gap-x-5">
                    <div className="flex flex-col items-center">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-full text-violet-975",
                          look.node,
                        )}
                      >
                        <StageIcon weight="bold" className="size-5" />
                      </span>
                      {!last && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-1 w-0.5 flex-1 rounded-full bg-gradient-to-b",
                            look.line,
                          )}
                        />
                      )}
                    </div>
                    <div className={cn("flex min-w-0 flex-col gap-4", !last && "pb-9")}>
                      <div className="flex flex-col pt-0.5">
                        <h3 className="font-heading text-xl leading-tight font-bold">
                          {step.title}
                        </h3>
                        <span className={cn("text-sm font-semibold", look.text)}>
                          {step.tagline}
                        </span>
                      </div>
                      <ul className="flex flex-col gap-3">
                        {step.items.map((item) => (
                          <li key={item.id} className="flex flex-col gap-0.5">
                            <span className="font-semibold">{item.title}</span>
                            <span className="max-w-prose text-sm/relaxed text-muted-foreground">
                              {item.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {step.ifUnsuccessful && (
                        <div className="flex gap-3 rounded-2xl border border-dashed border-white/20 bg-white/[0.03] p-4">
                          <EnvelopeOpenIcon
                            aria-hidden="true"
                            className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                          />
                          <div className="flex flex-col gap-0.5">
                            <span className="font-semibold">If unsuccessful</span>
                            <span className="max-w-prose text-sm/relaxed text-muted-foreground">
                              {step.ifUnsuccessful}
                            </span>
                          </div>
                        </div>
                      )}
                      {step.welcome && (
                        <div className="flex gap-3 rounded-2xl bg-emerald-400/15 p-4 ring-1 ring-emerald-400/40 ring-inset">
                          <HandshakeIcon
                            aria-hidden="true"
                            weight="fill"
                            className="mt-0.5 size-5 shrink-0 text-emerald-300"
                          />
                          <div className="flex flex-col gap-0.5">
                            <span className="font-semibold">{step.welcome.title}</span>
                            <span className="max-w-prose text-sm/relaxed text-muted-foreground">
                              {step.welcome.text}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
