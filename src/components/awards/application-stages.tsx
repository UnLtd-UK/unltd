import { ClipboardTextIcon } from "@phosphor-icons/react/dist/ssr/ClipboardText"
import { EnvelopeOpenIcon } from "@phosphor-icons/react/dist/ssr/EnvelopeOpen"
import { GavelIcon } from "@phosphor-icons/react/dist/ssr/Gavel"
import { HandshakeIcon } from "@phosphor-icons/react/dist/ssr/Handshake"
import { HourglassMediumIcon } from "@phosphor-icons/react/dist/ssr/HourglassMedium"
import { InfoIcon } from "@phosphor-icons/react/dist/ssr/Info"
import { ListChecksIcon } from "@phosphor-icons/react/dist/ssr/ListChecks"
import { NotePencilIcon } from "@phosphor-icons/react/dist/ssr/NotePencil"
import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr/SealCheck"
import { UsersThreeIcon } from "@phosphor-icons/react/dist/ssr/UsersThree"
import type { Icon } from "@phosphor-icons/react"

import type { RoundPhaseStep } from "@/lib/awards"
import { Terms } from "@/components/glossary/terms"
import { cn } from "@/lib/utils"

const ITEM_ICONS: Record<string, Icon> = {
  eligibility: ListChecksIcon,
  submit: NotePencilIcon,
  deadline: HourglassMediumIcon,
  suitability: ClipboardTextIcon,
  assessment: UsersThreeIcon,
  meeting: UsersThreeIcon,
  committee: GavelIcon,
  approval: SealCheckIcon,
}

// What happens in one stage of a round: its steps, what comes at the end, and what to expect if an
// application doesn't go further.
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
                className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-highlight"
              >
                <Icon className="size-4" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-medium"><Terms>{item.title}</Terms></span>
                <span className="text-xs text-muted-foreground"><Terms>{item.text}</Terms></span>
              </div>
            </li>
          )
        })}
      </ul>
      {step.welcome && (
        <div className="flex gap-2.5 rounded-lg border border-primary/30 bg-secondary/70 px-3 py-2.5">
          <HandshakeIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-highlight" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">{step.welcome.title}</span>
            <span className="text-xs text-muted-foreground"><Terms>{step.welcome.text}</Terms></span>
          </div>
        </div>
      )}
      {step.ifUnsuccessful && (
        <div className="flex gap-2.5 rounded-lg border bg-card px-3 py-2.5">
          <EnvelopeOpenIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          />
          <div className="flex flex-col">
            <span className="text-sm font-medium">If unsuccessful</span>
            <span className="text-xs text-muted-foreground"><Terms>{step.ifUnsuccessful}</Terms></span>
          </div>
        </div>
      )}
    </div>
  )
}
