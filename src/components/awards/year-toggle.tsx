import { useId } from "react"

/** Which years the timeline is in: 2027, or 2026/27. */
export type YearKind = "calendar" | "financial"

const KINDS: { id: YearKind; label: string }[] = [
  { id: "calendar", label: "Calendar year" },
  { id: "financial", label: "Financial year" },
]

/**
 * The year a month is in, by its number from 1. A financial year is from 1 April to 31 March, as the government's is and
 * most organisations plan by, so March 2027 is in 2026/27 and April 2027 is in 2027/28.
 */
export function yearName(kind: YearKind, year: number, month: number) {
  if (kind === "calendar") return String(year)
  const start = month >= 4 ? year : year - 1
  return `${start}/${String((start + 1) % 100).padStart(2, "0")}`
}

// Goes between the two on the timeline. It is as tall as the small outline buttons it is in a row with (ui/button.tsx), with
// their corners, colours and words.
export function YearToggle({ kind, onChange }: { kind: YearKind; onChange: (kind: YearKind) => void }) {
  // The timeline can be on the page twice, once expanded, and each has its own
  const name = useId()
  return (
    <fieldset className="inline-flex h-8 w-fit shrink-0 rounded-[min(var(--radius-md),10px)] border border-border bg-action p-0.5">
      <legend className="sr-only">Show the timeline by</legend>
      {KINDS.map(({ id, label }) => (
        <label
          key={id}
          className="flex cursor-pointer items-center rounded-[calc(min(var(--radius-md),10px)-3px)] px-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground has-checked:bg-background has-checked:text-foreground has-checked:ring-1 has-checked:ring-border has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-ring motion-reduce:transition-none"
        >
          <input
            type="radio"
            name={name}
            value={id}
            checked={kind === id}
            onChange={() => onChange(id)}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </fieldset>
  )
}
