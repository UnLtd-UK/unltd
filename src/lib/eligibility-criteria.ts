/**
 * Eligibility Criteria Data
 *
 * Transforms award eligibility data from EmDash into a format
 * suitable for rendering the eligibility comparison table.
 */

import type { Award } from "../data/awards.ts";
import type { ProgrammeCriterion } from "../data/programmes.ts";
import { slugify } from "./award-entry.ts";

/** What an award requires: true for "Yes", false for "No", the words otherwise, or null when it has no such criterion. */
export type EligibilityValue = boolean | string | string[] | null;

export type AwardKey = Award["slug"];

export interface EligibilityCriterion {
    slug: string;
    name: string;
    awards: Record<AwardKey, EligibilityValue>;
    learnMoreUrl?: string;
}

export interface EligibilityCategory {
    name: string;
    criteria: EligibilityCriterion[];
}

export interface AwardInfo {
    name: string;
    stage: Award["stage"];
    stageLabel: string;
    programmeName: string;
    programmeColour: string;
}

const toValue = (requirement: string): EligibilityValue =>
    /^yes$/i.test(requirement) ? true : /^no$/i.test(requirement) ? false : requirement || null;

const normalise = (label: string) => label.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * One category of the comparison table. Its rows are every criterion any of the
 * awards has, in the order they first appear, and an award without one shows N/A.
 */
function buildCategory(
    name: string,
    awards: Award[],
    rowsOf: (award: Award) => ProgrammeCriterion[],
): EligibilityCategory {
    const criteria = new Map<string, EligibilityCriterion>();
    for (const award of awards) {
        for (const row of rowsOf(award)) {
            const key = normalise(row.label);
            if (!criteria.has(key)) {
                criteria.set(key, { slug: slugify(row.label), name: row.label, awards: {} });
            }
        }
    }
    for (const award of awards) {
        const requirements = new Map(rowsOf(award).map((row) => [normalise(row.label), row.requirement]));
        for (const [key, criterion] of criteria) {
            const requirement = requirements.get(key);
            criterion.awards[award.slug] = requirement === undefined ? null : toValue(requirement);
        }
    }
    return { name, criteria: [...criteria.values()] };
}

/** The eligibility comparison table for the given awards, organised by category. */
export function buildEligibility(awards: Award[]) {
    const eligibilityData = [
        buildCategory("Social entrepreneur", awards, (award) => award.eligibility.entrepreneur),
        buildCategory("Social venture", awards, (award) => award.eligibility.venture),
        buildCategory("Award", awards, (award) => award.eligibility.award),
    ].filter((category) => category.criteria.length > 0);

    const awardInfo = new Map<AwardKey, AwardInfo>(
        awards.map((award) => [
            award.slug,
            {
                name: award.name,
                stage: award.stage,
                stageLabel: award.stage === "starting-up" ? "Starting up" : "Scaling up",
                programmeName: award.programme.name,
                programmeColour: award.programme.colour,
            },
        ]),
    );

    return { awardKeys: awards.map((award) => award.slug), eligibilityData, awardInfo };
}

// Helper function to render criterion values
export function renderCriterionValue(value: EligibilityValue): {
    type: "null" | "true" | "false" | "array" | "string";
    text?: string;
    count?: number;
} {
    if (value === null) return { type: "null" };
    if (value === true) return { type: "true" };
    if (value === false) return { type: "false" };
    if (Array.isArray(value)) return { type: "array", count: value.length };
    return { type: "string", text: value };
}
