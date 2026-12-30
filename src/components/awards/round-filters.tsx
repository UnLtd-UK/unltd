import { Menu } from "@base-ui/react/menu"
import type { Icon } from "@phosphor-icons/react"
import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown"
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"

import { Button } from "@/components/ui/button"
import { usePortalContainer } from "@/components/ui/portal-container"
import { PRESS, TEXT_LINK } from "@lib/actions"
import { cn } from "@lib/utils"

export interface FilterOption {
  value: string
  label: string
  /** Said under the label, such as when a round closed. */
  note?: string
  /** A programme's own colour, which tints it here and once it is chosen. */
  colour?: string
}

export interface Filter {
  id: string
  /** What the button says while nothing is chosen, such as "All Programmes". */
  label: string
  /** What it says beside the count once something is, such as "Programmes". */
  name: string
  /** The one that stands for what it filters (TERM_ICONS in lib/term-cards.ts), drawn as an outline like the other buttons' in its row. */
  icon: Icon
  options: FilterOption[]
  chosen: string[]
  onChange: (chosen: string[]) => void
}

const tinted = (colour?: string) => (colour ? ({ "--tint": colour } as React.CSSProperties) : undefined)

// Several can be ticked at once, and it stays open while they are
function FilterMenu({ filter }: { filter: Filter }) {
  const container = usePortalContainer()
  const { label, name, icon: FilterIcon, options, chosen, onChange } = filter
  return (
    <Menu.Root>
      <Menu.Trigger render={<Button type="button" variant="outline" size="sm" className="group/filter" />}>
        <FilterIcon data-icon="inline-start" aria-hidden="true" />
        {chosen.length > 0 ? name : label}
        {chosen.length > 0 && (
          <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground tabular-nums">
            {chosen.length}
            <span className="sr-only"> chosen</span>
          </span>
        )}
        <CaretDownIcon
          aria-hidden="true"
          className="size-3.5 transition-transform group-aria-expanded/filter:rotate-180 motion-reduce:transition-none"
        />
      </Menu.Trigger>
      <Menu.Portal container={container}>
        <Menu.Positioner side="bottom" align="start" sideOffset={6} className="z-[60]">
          <Menu.Popup className="awards-theme flex max-h-[min(24rem,var(--available-height))] w-max max-w-[min(22rem,calc(100vw-2rem))] min-w-(--anchor-width) flex-col gap-1 overflow-y-auto overscroll-contain rounded-xl border border-border bg-popover p-1.5 text-sm text-foreground shadow-xl outline-none transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none">
            {options.map((option) => (
              <Menu.CheckboxItem
                key={option.value}
                checked={chosen.includes(option.value)}
                onCheckedChange={(on) =>
                  onChange(on ? [...chosen, option.value] : chosen.filter((value) => value !== option.value))
                }
                style={tinted(option.colour)}
                className={cn(
                  "group/option flex cursor-pointer items-center gap-2.5 rounded-lg border border-transparent px-2.5 py-2 outline-none transition-colors data-highlighted:border-highlight",
                  option.colour
                    ? "bg-[color-mix(in_oklab,var(--tint)_16%,transparent)] data-highlighted:bg-[color-mix(in_oklab,var(--tint)_30%,transparent)]"
                    : "data-highlighted:bg-action-hover",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-4.5 shrink-0 items-center justify-center rounded border-2 bg-background text-violet-950",
                    option.colour
                      ? "border-(--tint) group-data-checked/option:bg-(--tint)"
                      : "border-input group-data-checked/option:border-primary group-data-checked/option:bg-primary",
                  )}
                >
                  <Menu.CheckboxItemIndicator>
                    <CheckIcon weight="bold" className="size-3" />
                  </Menu.CheckboxItemIndicator>
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{option.label}</span>
                  {option.note && <span className="text-xs text-muted-foreground">{option.note}</span>}
                </span>
              </Menu.CheckboxItem>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

/** The filters themselves, in a row. */
export function FilterMenus({ filters }: { filters: Filter[] }) {
  return filters.filter(({ options }) => options.length > 0).map((filter) => <FilterMenu key={filter.id} filter={filter} />)
}

/** What has been chosen in any of them, each of which can be taken off again. */
export function ChosenFilters({ filters }: { filters: Filter[] }) {
  const chosen = filters.flatMap((filter) =>
    filter.options.filter(({ value }) => filter.chosen.includes(value)).map((option) => ({ filter, option })),
  )
  if (chosen.length === 0) return null
  return (
    <div role="group" aria-label="Showing only" className="flex flex-wrap items-center gap-2 text-sm">
      <span aria-hidden="true" className="text-muted-foreground">
        Showing
      </span>
      {chosen.map(({ filter, option }) => (
        <button
          key={`${filter.id}-${option.value}`}
          type="button"
          onClick={() => filter.onChange(filter.chosen.filter((value) => value !== option.value))}
          style={tinted(option.colour)}
          className={cn(
            PRESS,
            "inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-action py-1 pr-2 pl-3 font-medium",
            option.colour &&
              "border-(--tint) bg-[color-mix(in_oklab,var(--tint)_18%,transparent)] hover:bg-[color-mix(in_oklab,var(--tint)_32%,transparent)]",
          )}
        >
          {option.label}
          <XIcon aria-hidden="true" weight="bold" className="size-3" />
          <span className="sr-only">. Remove this filter</span>
        </button>
      ))}
      {chosen.length > 1 && (
        <button
          type="button"
          onClick={() => filters.forEach((filter) => filter.chosen.length > 0 && filter.onChange([]))}
          className={cn(TEXT_LINK, "cursor-pointer")}
        >
          Clear all
        </button>
      )}
    </div>
  )
}
