import { ClipboardTextIcon } from "@phosphor-icons/react/dist/ssr/ClipboardText"
import { EnvelopeOpenIcon } from "@phosphor-icons/react/dist/ssr/EnvelopeOpen"
import { GavelIcon } from "@phosphor-icons/react/dist/ssr/Gavel"
import { HandshakeIcon } from "@phosphor-icons/react/dist/ssr/Handshake"
import { HourglassMediumIcon } from "@phosphor-icons/react/dist/ssr/HourglassMedium"
import { InfoIcon } from "@phosphor-icons/react/dist/ssr/Info"
import { NotePencilIcon } from "@phosphor-icons/react/dist/ssr/NotePencil"
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck"
import { UsersThreeIcon } from "@phosphor-icons/react/dist/ssr/UsersThree"
import type { Icon } from "@phosphor-icons/react"

import { SHEET_LINK } from "./sheet-link"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { ROUND_PHASES, type RoundPhaseStep } from "@/lib/awards"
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

// The whole journey from applying to a decision, for someone deciding whether to apply. It opens
// in a side sheet from wherever it's named.
export function HowApplyingWorks({ className }: { className?: string }) {
  return (
    <Sheet>
      <SheetTrigger id="how-applying-works" className={cn(SHEET_LINK, className)}>
        How applying works
        <InfoIcon aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="sr-only">. See each stage from applying to getting a decision</span>
      </SheetTrigger>
      <SheetContent className="data-[side=right]:w-full gap-0 data-[side=right]:sm:max-w-xl">
        <SheetHeader className="gap-1 border-b p-6 pr-14">
          <SheetTitle className="text-2xl font-semibold tracking-tight">
            How applying works
          </SheetTitle>
          <SheetDescription className="text-base">
            Our application process has clear stages so you know exactly what to expect at every
            step.
          </SheetDescription>
        </SheetHeader>
        <ol className="flex flex-1 flex-col gap-7 overflow-y-auto p-6">
          {ROUND_PHASES.map((step, i) => (
            <li key={step.id} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-heading text-sm font-semibold text-primary"
                >
                  {i + 1}
                </span>
                <div className="flex flex-col leading-tight">
                  <h3 className="font-heading text-base font-semibold">{step.title}</h3>
                  <span className="text-sm text-muted-foreground">{step.tagline}</span>
                </div>
              </div>
              <StageDetails step={step} className="pl-11" />
            </li>
          ))}
        </ol>
      </SheetContent>
    </Sheet>
  )
}
