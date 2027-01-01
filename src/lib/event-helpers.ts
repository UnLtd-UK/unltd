import type { Event } from "@data/eventCollections";
import { currentTime } from "./site-status.ts";

// Kept apart from @data/eventCollections, which fetches from Eventbrite when
// it loads and so can't be imported by an on-demand route.

export function isPastEvent(event: Event): boolean {
  return new Date(event.end.local) < currentTime();
}

export function sortEvents(events: Event[]): Event[] {
  return [...events].sort((a, b) => {
    const aStart = new Date(a.start.local).getTime();
    const bStart = new Date(b.start.local).getTime();
    return aStart - bStart;
  });
}

const normalise = (value: string) => value.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * The programme a session is for, if its name includes one's. The longest name wins, in case one programme's name is
 * part of another's.
 */
export function programmeOfSession<T extends { title: string }>(sessionName: string, programmes: T[]): T | undefined {
  const name = normalise(sessionName);
  return programmes
    .filter(({ title }) => normalise(title) && name.includes(normalise(title)))
    .sort((a, b) => b.title.length - a.title.length)[0];
}

/**
 * The upcoming sessions for one programme, soonest first: the events whose name
 * includes the programme's name (such as "Community Climate Action Programme
 * Information Session").
 */
export function sessionsForProgramme(programmeTitle: string, events: Event[]): Event[] {
  const title = normalise(programmeTitle);
  if (!title) return [];
  return sortEvents(events).filter(
    (event) => event.start?.local && !isPastEvent(event) && normalise(event.name?.text ?? "").includes(title),
  );
}
