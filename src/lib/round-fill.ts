// How full a round is. The applications are counted in the CRM, which the site can't read, so nobody knows the exact number
// here. Whoever looks after the rounds picks one of five steps in EmDash ("Capacity filled") as each is passed, and the
// site only ever says that much: a quarter at a time, then full.

/** 1 to 4 are the quarters, as the filled parts of the bar, and 5 is full. */
export type Filled = 1 | 2 | 3 | 4 | 5;

/** The quarters a round's bar is drawn in. */
export const QUARTERS = [1, 2, 3, 4] as const;

export const FULL = 5;

// The options of the field in EmDash, word for word and in order
const STEPS = ["0 to 25%", "26 to 50%", "51 to 75%", "76 to 99%", "100% (full)"];

/** The step chosen in EmDash. A round where none has been chosen yet is in the first. */
export function toFilled(value: unknown): Filled {
  const chosen = String(value ?? "").trim();
  const index = STEPS.indexOf(chosen);
  if (index < 0 && chosen) console.warn(`"${chosen}" is not a step of "Capacity filled", using "${STEPS[0]}"`);
  return (Math.max(0, index) + 1) as Filled;
}

/** "26 to 50% full", or "Full". */
export const filledText = (filled: Filled) => (filled === FULL ? "Full" : `${STEPS[filled - 1]} full`);

/** Whether a round has taken all the applications it can. One without a limit never has. */
export const isFull = (limit: number, filled: Filled) => limit > 0 && filled === FULL;

/** How much room is left, which is the colour of the bar: plenty in the first half, some in the third quarter, low in the last. */
export type CapacityTier = "plenty" | "some" | "low";

export const capacityTier = (filled: Filled): CapacityTier => (filled <= 2 ? "plenty" : filled === 3 ? "some" : "low");

export const TIER_COLOURS: Record<CapacityTier, string> = {
  plenty: "bg-emerald-500",
  some: "bg-primary",
  low: "bg-destructive",
};
