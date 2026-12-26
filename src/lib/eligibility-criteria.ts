/**
 * Eligibility Criteria Data
 *
 * Turns the awards' eligibility into the rows of the comparison table (AwardsCompare.astro).
 */

import { TERM_ICONS } from "./term-cards.ts";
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
        { name: "Social Entrepreneur", heading: "Social Entrepreneur requirements", icon: TERM_ICONS["social-entrepreneur"], criteria: buildCriteria("entrepreneur") },
        { name: "Social Venture", heading: "Social Venture requirements", icon: TERM_ICONS["social-venture"], criteria: buildCriteria("venture") },
        { name: "This Award", heading: "Award requirements", icon: "medal", criteria: buildCriteria("award") },
    ];

    return { awardKeys: awards.map((award) => award.slug), eligibilityData };
}
