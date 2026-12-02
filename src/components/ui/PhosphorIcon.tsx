import type { ComponentType, SVGProps } from 'react'
import { ArrowSquareOut } from '@phosphor-icons/react/dist/ssr/ArrowSquareOut'
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle'
import { Envelope } from '@phosphor-icons/react/dist/ssr/Envelope'
import { Warning } from '@phosphor-icons/react/dist/ssr/Warning'
import { XCircle } from '@phosphor-icons/react/dist/ssr/XCircle'
import { parsePhosphorIcon, type PhosphorWeight } from '@lib/phosphor-name'

type IconComponent = ComponentType<SVGProps<SVGSVGElement> & { weight?: PhosphorWeight }>

// Islands can't read the icon files the way PhosphorIcon.astro does, so an icon
// chosen by name has to be imported here. Add an icon to this list to make it
// available by name; icons that never change can just be imported where they
// are used.
const ICONS: Record<string, IconComponent> = {
  'arrow-square-out': ArrowSquareOut,
  'check-circle': CheckCircle,
  envelope: Envelope,
  warning: Warning,
  'x-circle': XCircle,
}

interface PhosphorIconProps extends SVGProps<SVGSVGElement> {
  /** A Phosphor name ("envelope") or class form ("ph-fill ph-envelope"). */
  name: string
  weight?: PhosphorWeight
}

/** A Phosphor icon chosen by name, for icons whose name arrives as data. */
export default function PhosphorIcon({ name, weight = 'regular', ...props }: PhosphorIconProps) {
  const parsed = parsePhosphorIcon(name, weight)
  const Icon = parsed && ICONS[parsed.name]
  if (!Icon || !parsed) {
    console.warn(`[PhosphorIcon] No icon registered for "${name}" (src/components/ui/PhosphorIcon.tsx)`)
    return null
  }
  return <Icon weight={parsed.weight} {...props} />
}
