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

import { addedAt, createEmDashClient, referenceChildIds } from '../lib/emdash.ts';
import { programmes, type ProgrammeCriterion, type ProgrammeService } from './programmes.ts';
import { sortAwards, toAward, toGrant, type AwardGrant } from '../lib/award-entry.ts';

export interface Programme {
    name: string;
    slug: string;
    colour: string;
    description: string;
}

/**
 * An award's eligibility. The entrepreneur and venture criteria are the grant's, overridden by the
 * programme's, overridden by the product's own. The award criteria (such as the Awards someone
 * has had before) are only ever the product's own.
 */
export interface AwardEligibility {
    entrepreneur: ProgrammeCriterion[];
    venture: ProgrammeCriterion[];
    award: ProgrammeCriterion[];
}

export interface Award {
    /** EmDash product id. */
    id: string;
    /** The award's address, from its name, as in /awards/<slug>. */
    slug: string;
    /**
     * Whether the award is shown as a card in the "Our Awards" section of the awards page, and nowhere else:
     * an unlisted award is still in its programme's and grant's Awards tabs, the comparison, the rounds and
     * the sitemap, and opens at its own address (/awards/<slug>). Set by "Show on the awards page" in EmDash.
     */
    listed: boolean;
    /** Ticked "Show in site notice": promoted in the status bar on every page. */
    inNotice: boolean;
    name: string;
    /** The grant's address, as in /awards/grants/<slug>. */
    grantSlug: string;
    grantTitle: string;
    grantDescription: string;
    stage: 'starting-up' | 'scaling-up';
    /** The most the award's grant gives. */
    grant: number;
    minimum: number;
    programme: Programme;
    grantUsability: Record<string, boolean>;
    /** The support that comes with the programme, with how long the programme gives each part of it for. */
    programmeServices: ProgrammeService[];
    eligibility: AwardEligibility;
}

/** An award as the build reads it, with when it was added (see addedAt). */
type LoadedAward = Award & { added: string };

const PROGRAMME_RELATION = 'products_programmes';
const GRANT_RELATION = 'products_grants';

async function fetchAwards(): Promise<LoadedAward[]> {
    const client = createEmDashClient('awards');

    const grantsById = new Map<string, AwardGrant>();
    for await (const item of client.listAll('grants', { status: 'published', limit: 100 })) {
        grantsById.set(item.id, toGrant(item.data));
    }

    const result: LoadedAward[] = [];
    for await (const item of client.listAll('products', { status: 'published', limit: 100 })) {
        const [programmeId] = await referenceChildIds(client, 'products', item.id, PROGRAMME_RELATION);
        const [grantId] = await referenceChildIds(client, 'products', item.id, GRANT_RELATION);
        const programme = programmes.find((p) => p.id === programmeId);
        const award = toAward(item, programme, grantId ? grantsById.get(grantId) : undefined);
        if (award) result.push({ ...award, added: addedAt(item) });
    }

    sortAwards(result);

    console.log(`Loaded ${result.length} awards from EmDash products`);
    return result;
}

/** The awards, one per EmDash product. */
export const awards: LoadedAward[] = await fetchAwards();

/**
 * Helper to get an award by its name
 */
export const getAwardByName = (name: string): Award | undefined => {
    return awards.find(award => award.name === name);
};
