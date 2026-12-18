import { createEmDashClient, emdashRequest, referenceChildIds } from "../lib/emdash.ts";
import { accentFor } from "../lib/accent.ts";
import { toGrant } from "../lib/award-entry.ts";
import { toPartner, type Partner } from "../lib/partners.ts";
import { awardSummary, grantName, programmeName } from "../lib/names.ts";
import { roundName } from "../lib/round-name.ts";
import { type ApplyWindow, type ShowcaseItem, type SiteStatus, type StatusRound } from "../lib/site-status.ts";
import { awards } from "./awards.ts";
import { programmes } from "./programmes.ts";

/**
 * What the status bar at the top of every page shows, read from EmDash when the site is built. It is
 * not read on each visit: the bar only needs to change when something is published, and the site is
 * rebuilt daily. The countdowns are worked out in the visitor's browser (see lib/site-status.ts).
 */

const PROGRAMME_ORGANISATIONS = "programmes_organisations";

const money = (amount: number) => `£${amount.toLocaleString("en-GB")}`;

async function fetchSiteStatus(): Promise<SiteStatus> {
  const client = createEmDashClient("the site status");

  // The awards each round takes applications for. A round names its awards through the products' side of
  // the relation, which the client has no method for, so ask for them directly.
  const awardsById = new Map(awards.map((award) => [award.id, award]));
  const rounds: StatusRound[] = [];
  // The rounds each award can be applied for in, by the award's address
  const windowsByAward = new Map<string, ApplyWindow[]>();
  for await (const item of client.listAll("rounds", { status: "published", limit: 100 })) {
    const opens = String(item.data.apply_open ?? "");
    const closes = String(item.data.apply_close ?? "");
    // A round that has already closed has nothing left to say
    if (!opens || !closes || Date.parse(closes) < Date.now()) continue;

    const { parents } = await emdashRequest<{ parents: { id: string }[] }>(
      client,
      "GET",
      `/content/rounds/${encodeURIComponent(item.id)}/references/products_rounds/parents`,
    );
    const roundAwards = parents.flatMap((parent) => awardsById.get(parent.id) ?? []);
    const capacity = Number(item.data.capacity ?? 0);
    const applications = Number(item.data.applications ?? 0);
    for (const award of roundAwards) {
      const list = windowsByAward.get(award.slug) ?? [];
      list.push({ opens, closes, full: capacity > 0 && applications >= capacity });
      windowsByAward.set(award.slug, list);
    }
    rounds.push({
      id: item.id,
      title: roundName(opens, roundAwards, closes),
      opens,
      closes,
      capacity: Number(item.data.capacity ?? 0),
      applications: Number(item.data.applications ?? 0),
      awards: roundAwards.map((award) => ({ name: award.name, href: `/awards/${award.slug}` })),
    });
  }
  rounds.sort((a, b) => a.opens.localeCompare(b.opens));

  // A programme or a grant is applied for through its awards
  const windowsFor = (match: (award: (typeof awards)[number]) => boolean) =>
    awards.filter(match).flatMap((award) => windowsByAward.get(award.slug) ?? []);

  const organisations = new Map<string, Partner>();
  const noticeProgrammes = programmes.filter((programme) => programme.inNotice);
  const barProgrammes = programmes.filter((programme) => programme.inBar);
  if (noticeProgrammes.length > 0) {
    for await (const item of client.listAll("organisations", { status: "published", limit: 100 })) {
      const partner = toPartner(item);
      if (partner) organisations.set(item.id, partner);
    }
  }

  // The bar's card has no partners, so only the panel's programmes need theirs looked up
  const programmeItem = async (programme: (typeof programmes)[number], withPartners: boolean): Promise<ShowcaseItem> => {
    const ids = withPartners ? await referenceChildIds(client, "programmes", programme.id, PROGRAMME_ORGANISATIONS) : [];
    return {
      kind: "programme" as const,
      id: programme.slug,
      name: programmeName(programme.title),
      href: `/awards/programmes/${programme.slug}`,
      summary: programme.summary,
      amount: "",
      accent: programme.accent[500],
      accentLight: programme.accent[300],
      accentDark: programme.accent[800],
      partners: ids.flatMap((id) => organisations.get(id) ?? []),
      windows: windowsFor((award) => award.programme.slug === programme.slug),
    };
  };
  const programmeItems = await Promise.all(noticeProgrammes.map((programme) => programmeItem(programme, true)));
  const barItems = await Promise.all(barProgrammes.map((programme) => programmeItem(programme, false)));

  const awardItems: ShowcaseItem[] = awards
    .filter((award) => award.inNotice)
    .map((award) => {
      const accent = accentFor(award.programme.colour);
      return {
        kind: "award" as const,
        id: award.slug,
        name: award.name,
        href: `/awards/${award.slug}`,
        summary: awardSummary(award.grantTitle, award.programme.name),
        amount: award.grant ? money(award.grant) : "",
        accent: accent[500],
        accentLight: accent[300],
        accentDark: accent[800],
        partners: [],
        windows: windowsByAward.get(award.slug) ?? [],
      };
    });

  // A grant has no colour of its own, so it is violet
  const violet = accentFor("violet");
  const grantItems: ShowcaseItem[] = [];
  for await (const item of client.listAll("grants", { status: "published", limit: 100 })) {
    const grant = toGrant(item.data);
    if (!grant.inNotice) continue;
    grantItems.push({
      kind: "grant",
      id: grant.slug,
      name: grantName(grant.title),
      href: `/awards/grants/${grant.slug}`,
      summary: grant.subtitle,
      amount: grant.maximum ? money(grant.maximum) : "",
      accent: violet[500],
      accentLight: violet[300],
      accentDark: violet[800],
      partners: [],
      windows: windowsFor((award) => award.grantSlug === grant.slug),
    });
  }

  // Every promoted item: the bar puts them in order of when they open and keeps the first few (see sortShowcase)
  const showcase = [...programmeItems, ...awardItems, ...grantItems];
  console.log(`Loaded the status bar: ${rounds.length} open or upcoming rounds, ${showcase.length} promoted, ${barItems.length} in the bar`);
  return { rounds, showcase, bar: barItems };
}

export const siteStatus: SiteStatus = await fetchSiteStatus();
