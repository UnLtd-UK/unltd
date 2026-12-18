import type { Award, AwardEligibility } from "../data/awards.ts";
import type { ProgrammeCriterion } from "../data/programmes.ts";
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

/** The age requirement for an award, such as "16 years old or over", or "" when there isn't one. */
export function awardAge(eligibility: AwardEligibility | undefined): string {
  return eligibility?.entrepreneur.find((row) => normaliseLabel(row.label) === "your age")?.requirement ?? "";
}

/** A grant's slug in EmDash is not a good address (it can be "8000"), so its title makes one. */
export const grantSlug = (title: string) =>
  title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const toGrant = (data: Record<string, any>): AwardGrant => ({
  slug: grantSlug(String(data.title ?? "")),
  title: String(data.title ?? ""),
  subtitle: String(data.subtitle ?? "").trim(),
  maximum: Number(data.maximum ?? 0),
  usage: ((data.usage as string[] | null) ?? []).map(String),
  entrepreneurCriteria: toCriteria(data.entrepreneur_criteria),
  ventureCriteria: toCriteria(data.venture_criteria),
});

/**
 * An award from an EmDash product, its programme and its grant. Its eligibility is the
 * grant's criteria, overridden by the programme's, overridden by the product's own. Null (with a
 * warning) when the product has no code.
 */
export function toAward(
  item: { id: string; data: Record<string, any> },
  programme: AwardProgramme | undefined,
  grant: AwardGrant | undefined,
): Award | null {
  const code = String(item.data.code ?? "").trim();
  const title = String(item.data.title ?? "").trim();
  if (!code) {
    console.warn(`Product "${title}" has no code, skipping it`);
    return null;
  }
  if (!programme) console.warn(`Product "${title}" has no programme in EmDash`);
  if (!grant) console.warn(`Product "${title}" has no grant in EmDash`);

  const stage = code.startsWith("st") ? "starting-up" : "scaling-up";
  // The product's title is the award's name; fall back to one built from the stage and programme if it is empty.
  const name =
    title || `${stage === "starting-up" ? "Starting Up" : "Scaling Up"} Award ${programme?.title ?? ""}`.trim();

  return {
    id: item.id,
    code,
    name,
    grantSlug: grant?.slug ?? "",
    grantTitle: grant?.title ?? "",
    grantDescription: (grant?.usage ?? []).join(", "),
    stage,
    grant: grant?.maximum ?? 0,
    programme: {
      name: programme?.title ?? "",
      code: code.split("-")[1] ?? "",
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
    },
  };
}

/** Starting Up before Scaling Up; within a stage, Millennium Awards Trust first. */
export function sortAwards(awards: Award[]): Award[] {
  const rank = (award: Award) => (award.stage === "starting-up" ? 0 : 2) + (award.code.endsWith("-mat") ? 0 : 1);
  return awards.sort((a, b) => rank(a) - rank(b));
}
