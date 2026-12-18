import type { ProgrammeCriterion } from "../data/programmes.ts";
import type { AwardGrant } from "./award-entry.ts";

// What the sheet's comparison (sheet/compare.ts) reads: the things that can be
// compared, each a title and its rows of criteria. A comparison is always of
// one kind of thing with the same kind (grants with grants, programmes with
// programmes), and each is shown as it is stored: nothing from the other layers
// is mixed in. The combined criteria of an award are the awards' to compare.

export interface CompareColumn {
  slug: string;
  title: string;
  rows: ProgrammeCriterion[];
}

/** A programme with its criteria, as it is compared. */
export interface ProgrammeCriteria {
  slug: string;
  title: string;
  entrepreneurCriteria: ProgrammeCriterion[];
  ventureCriteria: ProgrammeCriterion[];
}

/** Each grant's own criteria. */
export function grantColumns(grants: AwardGrant[]): CompareColumn[] {
  return grants.map((grant) => ({
    slug: grant.slug,
    title: grant.title,
    rows: [...grant.entrepreneurCriteria, ...grant.ventureCriteria],
  }));
}

/** Each programme's own criteria, which are only the ones it changes. */
export function programmeColumns(programmes: ProgrammeCriteria[]): CompareColumn[] {
  return programmes.map((programme) => ({
    slug: programme.slug,
    title: programme.title,
    rows: [...programme.entrepreneurCriteria, ...programme.ventureCriteria],
  }));
}
