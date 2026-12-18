/**
 * Eligibility Criteria Data
 *
 * Transforms award eligibility data from EmDash into a format
 * suitable for rendering the eligibility comparison table.
 */

import type { Award } from "../data/awards.ts";

export type AwardCode = Award["slug"];

/** What an award asks of an applicant for one criterion; null when the award doesn't have it. */
export type EligibilityValue = boolean | string | null;

export interface EligibilityCriterion {
    slug: string;
    name: string;
    awards: Record<AwardCode, EligibilityValue>;
    learnMoreUrl?: string;
}

export interface EligibilityCategory {
    name: string;
    /** The heading over its table, and the Phosphor icon beside it. */
    heading: string;
    icon: string;
    criteria: EligibilityCriterion[];
}

export interface AwardInfo {
    name: string;
    stage: Award["stage"];
    stageLabel: string;
    programmeName: string;
    programmeColour: string;
}

/** Where a criterion's question mark links to, keyed by its label in lower case. */
const LEARN_MORE_URLS: Record<string, string> = {
    "you are applying to fund activities that have already been running for more than four years":
        "/awards#faq-how-do-you-determine-whether-activities-have-been-running-for-four-years-or-more",
};

const normalise = (label: string) => label.trim().toLowerCase().replace(/\s+/g, " ");

/** "Yes" and "No" are shown as a tick and a cross, anything else as written. */
const toValue = (requirement: string): EligibilityValue => {
    const text = requirement.trim();
    if (/^yes$/i.test(text)) return true;
    if (/^no$/i.test(text)) return false;
    return text || null;
};

/** The eligibility comparison table for the given awards: one row per label any of them has, in the order they first appear. */
export function buildEligibility(awards: Award[]) {
    const buildCriteria = (group: keyof Award["eligibility"]): EligibilityCriterion[] => {
        const labels = new Map<string, string>();
        for (const award of awards) {
            for (const row of award.eligibility[group]) {
                if (!labels.has(normalise(row.label))) labels.set(normalise(row.label), row.label);
            }
        }
        return [...labels].map(([key, name]) => ({
            slug: key.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
            name,
            learnMoreUrl: LEARN_MORE_URLS[key],
            awards: Object.fromEntries(
                awards.map((award) => {
                    const row = award.eligibility[group].find((item) => normalise(item.label) === key);
                    return [award.slug, row ? toValue(row.requirement) : null];
                }),
            ),
        }));
    };

    const eligibilityData: EligibilityCategory[] = [
        { name: "Social entrepreneur", heading: "Social entrepreneur requirements", icon: "user", criteria: buildCriteria("entrepreneur") },
        { name: "Social venture", heading: "Social venture requirements", icon: "buildings", criteria: buildCriteria("venture") },
        { name: "This award", heading: "Award requirements", icon: "trophy", criteria: buildCriteria("award") },
    ];

    const awardInfo = new Map<AwardCode, AwardInfo>(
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
    type: "null" | "true" | "false" | "string";
    text?: string;
} {
    if (value === null) return { type: "null" };
    if (value === true) return { type: "true" };
    if (value === false) return { type: "false" };
    return { type: "string", text: value };
}
