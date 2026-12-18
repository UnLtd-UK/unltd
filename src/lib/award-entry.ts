import type { Award } from "../data/awards.ts";
import type { ProgrammeCriterion } from "../data/programmes.ts";
import { awardName, withKind } from "./names.ts";
import { toCriteria } from "./programme-entry.ts";

/** A grant, as an award needs it. */
export interface AwardGrant {
  /** What the grant is found at in the sheet and its address: the title, lower-cased with hyphens. */
  slug: string;
  title: string;
  subtitle: string;
  /** The most the grant gives, from its "Maximum" field. */
  maximum: number;
  usage: string[];
  entrepreneurCriteria: ProgrammeCriterion[];
  ventureCriteria: ProgrammeCriterion[];
  /** Ticked "Show in site notice": promoted in the status bar on every page. */
  inNotice: boolean;
}

/** A programme with its services, as an award needs it. */
export interface AwardProgramme {
  slug: string;
  title: string;
  summary: string;
  /** The name picked in the programme's "Colour" field, or "" when none is. */
  colour: string;
  services: { title: string; icon: string }[];
  entrepreneurCriteria: ProgrammeCriterion[];
  ventureCriteria: ProgrammeCriterion[];
}

const normaliseLabel = (label: string) => label.trim().toLowerCase().replace(/\s+/g, " ");

interface CriteriaLayers {
  grant: ProgrammeCriterion[];
  programme: ProgrammeCriterion[];
  award: ProgrammeCriterion[];
}

/**
 * Combines an award's criteria. The award's rows win over the programme's, which win
 * over the grant's. A row matches another by label (ignoring case and spacing) and
 * keeps the position and label of the first one, so rows are in the grant's order followed by
 * any only the programme or the award has. A row with no requirement is left out, so
 * a layer can be left blank to inherit.
 */
export function mergeCriteria({ grant, programme, award }: CriteriaLayers): ProgrammeCriterion[] {
  const rows = new Map<string, ProgrammeCriterion>();
  for (const row of [...grant, ...programme, ...award]) {
    if (!row.requirement) continue;
    const key = normaliseLabel(row.label);
    rows.set(key, { label: rows.get(key)?.label ?? row.label, requirement: row.requirement });
  }
  return [...rows.values()];
}

// EmDash boolean fields come back as 1/0 (or true/false), and as null when never set
const isTicked = (value: unknown) => value === true || value === 1 || value === "1";

/** Lower case with hyphens, for addresses. */
export const slugify = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A grant's slug in EmDash is not a good address (it can be "8000"), so its title makes one. */
export const grantSlug = slugify;

export const toGrant = (data: Record<string, any>): AwardGrant => ({
  slug: grantSlug(String(data.title ?? "")),
  title: String(data.title ?? ""),
  subtitle: String(data.subtitle ?? "").trim(),
  maximum: Number(data.maximum ?? 0),
  usage: ((data.usage as string[] | null) ?? []).map(String),
  entrepreneurCriteria: toCriteria(data.entrepreneur_criteria),
  ventureCriteria: toCriteria(data.venture_criteria),
  inNotice: isTicked(data.show_in_notice),
});

/**
 * An award from an EmDash product, its programme and its grant. Null when it has no name. Its
 * entrepreneur and venture criteria are the grant's, overridden by the programme's, overridden
 * by the product's own; its award criteria are the product's own.
 */
export function toAward(
  item: { id: string; data: Record<string, any> },
  programme: AwardProgramme | undefined,
  grant: AwardGrant | undefined,
): Award | null {
  const title = String(item.data.title ?? "").trim();
  if (!programme) console.warn(`Product "${title}" has no programme in EmDash`);
  if (!grant) console.warn(`Product "${title}" has no grant in EmDash`);

  // An award is named from its grant and programme ("Starting Up Funding Futures award", see names.ts), so renaming either
  // renames the award. The product's own title is only a label for editors, and the name if it has no grant or programme.
  const name = grant && programme ? awardName(grant.title, programme.title) : withKind(title, "award");
  if (!name) {
    console.warn(`Product ${item.id} has no grant, programme or title, skipping it`);
    return null;
  }
  // Starting Up awards are the light cards; every other grant's are the dark ones
  const stage = grant?.slug === "starting-up" ? "starting-up" : "scaling-up";

  return {
    id: item.id,
    slug: slugify(name),
    // Products not ticked "Show on the awards page" are unlisted: published in EmDash and reachable by their
    // address, but kept out of every list, so an award can be ready before it is shown off
    listed: isTicked(item.data.show_on_awards_page),
    inNotice: isTicked(item.data.show_in_notice),
    name,
    grantSlug: grant?.slug ?? "",
    grantTitle: grant?.title ?? "",
    grantDescription: (grant?.usage ?? []).join(", "),
    stage,
    grant: grant?.maximum ?? 0,
    programme: {
      name: programme?.title ?? "",
      slug: programme?.slug ?? "",
      colour: programme?.colour ?? "",
      description: programme?.summary ?? "",
    },
    grantUsability: Object.fromEntries((grant?.usage ?? []).map((usage) => [usage, true])),
    programmeServices: (programme?.services ?? []).map((service) => ({ name: service.title, icon: service.icon })),
    eligibility: {
      entrepreneur: mergeCriteria({
        grant: grant?.entrepreneurCriteria ?? [],
        programme: programme?.entrepreneurCriteria ?? [],
        award: toCriteria(item.data.entrepreneur_criteria),
      }),
      venture: mergeCriteria({
        grant: grant?.ventureCriteria ?? [],
        programme: programme?.ventureCriteria ?? [],
        award: toCriteria(item.data.venture_criteria),
      }),
      award: toCriteria(item.data.award_criteria),
    },
  };
}

/** The awards that are listed (see Award.listed): the ones the site shows off in its lists. */
export const listedAwards = (awards: Award[]) => awards.filter((award) => award.listed);

// The programme that tells the story of the endowment that funds UnLtd
const FUNDER_PROGRAMME = "millennium-awards-trust";

/** The smallest grant first; within a grant, the Millennium Awards Trust first, then by name. */
export function sortAwards(awards: Award[]): Award[] {
  const funder = (award: Award) => (award.programme.slug === FUNDER_PROGRAMME ? 0 : 1);
  return awards.sort((a, b) => a.grant - b.grant || funder(a) - funder(b) || a.name.localeCompare(b.name));
}
