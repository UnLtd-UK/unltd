/**
 * Awards Data
 * 
 * Reads Award types from the EmDash products collection. Each product points
 * at a programme (with its services) and a grant.
 * 
 * Award codes follow the pattern: {stage}-{programme}
 * - st = Starting Up
 * - sc = Scaling Up
 * - mat = Millennium Awards Trust
 * - ffp = Funding Futures Programme
 */

import { createEmDashClient, referenceChildIds } from '../lib/emdash.ts';
import { programmes } from './programmes.ts';
import { sortAwards, toAward, toGrant, type AwardGrant } from '../lib/award-entry.ts';

export interface ProgrammeService {
    name: string;
    icon: string;
}

export interface Programme {
    icon: string;
    name: string;
    code: string;
    slug: string;
    colour: string;
    description: string;
}

export type EligibilityValue = boolean | string | string[] | null;

export interface EligibilityCriteria {
    // Social entrepreneur criteria
    age: EligibilityValue;
    living_in_uk: EligibilityValue;
    founder_or_leader: EligibilityValue;
    reason_for_funding: EligibilityValue;
    funding_academic_qualifications: EligibilityValue;
    funding_overseas_travel: EligibilityValue;
    funding_pay_others_delivery: EligibilityValue;
    needs_financial_non_financial_support: EligibilityValue;
    // Social venture criteria
    social_purpose_driven: EligibilityValue;
    clear_need_demonstrated: EligibilityValue;
    benefits_uk_people_places: EligibilityValue;
    activities_running_4_years: EligibilityValue;
    lawful_not_discriminatory: EligibilityValue;
    no_political_religious_campaign: EligibilityValue;
    more_than_awareness_raising: EligibilityValue;
    financially_sustainable: EligibilityValue;
    incorporation_timeframe: EligibilityValue;
    started_trading: EligibilityValue;
    sector_classification: EligibilityValue;
    last_year_turnover: EligibilityValue;
    earned_18k_traded_income: EligibilityValue;
    financial_data_projections: EligibilityValue;
    social_venture_previously: EligibilityValue;
}

export interface Award {
    /** EmDash product id. */
    id: string;
    code: string;
    name: string;
    grantTitle: string;
    grantDescription: string;
    stage: 'starting-up' | 'scaling-up';
    grant: number;
    programme: Programme;
    grantUsability: Record<string, boolean>;
    programmeServices: ProgrammeService[];
    eligibility: EligibilityCriteria;
}

const PROGRAMME_RELATION = 'products_programmes';
const GRANT_RELATION = 'products_grants';

async function fetchAwards(): Promise<Award[]> {
    const client = createEmDashClient('awards');

    const grantsById = new Map<string, AwardGrant>();
    for await (const item of client.listAll('grants', { status: 'published', limit: 100 })) {
        grantsById.set(item.id, toGrant(item.data));
    }

    const result: Award[] = [];
    for await (const item of client.listAll('products', { status: 'published', limit: 100 })) {
        const [programmeId] = await referenceChildIds(client, 'products', item.id, PROGRAMME_RELATION);
        const [grantId] = await referenceChildIds(client, 'products', item.id, GRANT_RELATION);
        const programme = programmes.find((p) => p.id === programmeId);
        const award = toAward(item, programme, grantId ? grantsById.get(grantId) : undefined);
        if (award) result.push(award);
    }

    sortAwards(result);

    console.log(`Loaded ${result.length} awards from EmDash products`);
    return result;
}

/** The awards, one per EmDash product. */
export const awards: Award[] = await fetchAwards();

/**
 * Helper to get an award by its code
 */
export const getAwardByCode = (code: string): Award | undefined => {
    return awards.find(award => award.code === code);
};

/**
 * Helper to get multiple awards by codes
 */
export const getAwardsByCodes = (codes: string[]): Award[] => {
    return codes.map(code => getAwardByCode(code)).filter((a): a is Award => a !== undefined);
};

/**
 * Helper to get an award by its name
 */
export const getAwardByName = (name: string): Award | undefined => {
    return awards.find(award => award.name === name);
};

/**
 * Helper to get awards by programme code
 */
export const getAwardsByProgramme = (code: string): Award[] => {
    return awards.filter(award => award.programme.code === code);
};
