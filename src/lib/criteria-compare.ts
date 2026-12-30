import type { Award } from "../data/awards.ts";
import type { ProgrammeCriterion } from "../data/programmes.ts";
import type { AwardGrant } from "./award-entry.ts";
import { grantName, programmeName } from "./names.ts";

// What the sheet's comparison (sheet/compare.ts) reads: the things that can be
// compared, each a title and its rows of criteria. A comparison is always of
// one kind of thing with the same kind (grants with grants, programmes with
// programmes), and each is shown as it is stored: nothing from the other layers
// is mixed in. Only an award is the combination of all three (see mergeCriteria).

export interface CompareColumn {
  slug: string;
  title: string;
  rows: ProgrammeCriterion[];
  /** The awards it is applied for through, by slug: itself, or those with this grant or programme. */
  awards?: string[];
  /** When a programme ends, if it does. From then on it can't be applied for, whatever its rounds say. */
  endsAt?: string;
}

/** A programme with its criteria, as it is compared. */
export interface ProgrammeCriteria {
  slug: string;
  title: string;
  entrepreneurCriteria: ProgrammeCriterion[];
  ventureCriteria: ProgrammeCriterion[];
  /** When it ends, unless it runs indefinitely or the end isn't known. */
  endsAt?: string;
}

/** Each grant's own criteria. */
export function grantColumns(grants: AwardGrant[]): CompareColumn[] {
  return grants.map((grant) => ({
    slug: grant.slug,
    title: grantName(grant.title),
    rows: [...grant.entrepreneurCriteria, ...grant.ventureCriteria],
  }));
}

/** Each programme's own criteria, which are only the ones it changes. */
export function programmeColumns(programmes: ProgrammeCriteria[]): CompareColumn[] {
  return programmes.map((programme) => ({
    slug: programme.slug,
    title: programmeName(programme.title),
    endsAt: programme.endsAt,
    rows: [...programme.entrepreneurCriteria, ...programme.ventureCriteria],
  }));
}

/** Each award's criteria as an applicant meets them: the grant's, the programme's and its own merged, and its award criteria. */
export function awardColumns(awards: Award[]): CompareColumn[] {
  return awards.map((award) => ({
    slug: award.slug,
    title: award.name,
    awards: [award.slug],
    rows: [...award.eligibility.entrepreneur, ...award.eligibility.venture, ...award.eligibility.award],
  }));
}

/** Grants' or programmes' columns, with the awards that have each of them. */
export const withAwards = (columns: CompareColumn[], awards: Award[], slugOf: (award: Award) => string): CompareColumn[] =>
  columns.map((column) => ({
    ...column,
    awards: awards.filter((award) => slugOf(award) === column.slug).map((award) => award.slug),
  }));
