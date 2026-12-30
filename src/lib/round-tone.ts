import type { Urgency } from "./site-status.ts";

// How a round's status is marked, on the timeline, the compact one and in the bar at the top of every page: a dot and
// plain words, so it can't be taken for a button.
const TONES = {
  open: { dot: "bg-emerald-500", text: "text-emerald-800 dark:text-emerald-300" },
  soon: { dot: "bg-primary", text: "text-accent-text" },
  urgent: { dot: "bg-red-400", text: "text-red-700 dark:text-red-300" },
  upcoming: { dot: "border-2 border-highlight", text: "text-muted-foreground" },
  closed: { dot: "bg-muted-foreground/50", text: "text-muted-foreground" },
};

export const roundTone = (state: "open" | "upcoming" | "closed", urgency: Urgency = "normal") =>
  TONES[state === "open" && urgency !== "normal" ? urgency : state];
