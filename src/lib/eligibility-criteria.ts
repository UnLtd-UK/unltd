/**
 * Eligibility Criteria Data
 *
 * Transforms award eligibility data from EmDash into a format
 * suitable for rendering the eligibility comparison table.
 */

import type { Award, EligibilityValue } from "../data/awards.ts";
import {
    socialEntrepreneurCriteria,
    socialVentureCriteria,
    categoryNames,
    type CriterionMapping,
} from "../data/criteriaMapping.ts";

export type AwardCode = Award["code"];

export interface EligibilityCriterion {
    slug: string;
    name: string;
    awards: Record<AwardCode, EligibilityValue>;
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

/** The eligibility comparison table for the given awards, organised by category. */
export function buildEligibility(awards: Award[]) {
    const buildCriteria = (mappings: CriterionMapping[]): EligibilityCriterion[] =>
        mappings.map((mapping) => ({
            slug: mapping.slug,
            name: mapping.name,
            learnMoreUrl: mapping.learnMoreUrl,
            awards: Object.fromEntries(
                awards.map((award) => [
                    award.code,
                    award.eligibility[mapping.slug as keyof typeof award.eligibility] ?? null,
                ]),
            ) as Record<AwardCode, EligibilityValue>,
        }));

    const eligibilityData: EligibilityCategory[] = [
        { name: categoryNames.social_entrepreneur, criteria: buildCriteria(socialEntrepreneurCriteria) },
        { name: categoryNames.social_venture, criteria: buildCriteria(socialVentureCriteria) },
    ];

    const awardInfo = new Map<AwardCode, AwardInfo>(
        awards.map((award) => [
            award.code,
            {
                name: award.name,
                stage: award.stage,
                stageLabel: award.stage === "starting-up" ? "Starting up" : "Scaling up",
                programmeName: award.programme.name,
                programmeColour: award.programme.colour,
            },
        ]),
    );

    return { awardKeys: awards.map((award) => award.code), eligibilityData, awardInfo };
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
