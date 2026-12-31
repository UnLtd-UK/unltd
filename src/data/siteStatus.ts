import { addedAt, createEmDashClient, emdashRequest, referenceChildIds } from "../lib/emdash.ts";
import { accentFor, accentTint } from "../lib/accent.ts";
import { toGrant } from "../lib/award-entry.ts";
import { toPartner, type Partner } from "../lib/partners.ts";
import { awardNameLines, grantName, programmeName } from "../lib/names.ts";
import { roundName } from "../lib/round-name.ts";
import { grantAmount, separateEligibility, supportServices } from "../lib/awards.ts";
import { catalogueFromCms, type CatalogueRound } from "../lib/awards-from-cms.ts";
import { currentTime, type ApplyWindow, type ShowcaseItem, type SiteStatus, type StatusRound } from "../lib/site-status.ts";
import { awards } from "./awards.ts";
import { programmes } from "./programmes.ts";

/**
 * What the status bar at the top of every page shows, read from EmDash when the site is built. It is
 * not read on each visit: the bar only needs to change when something is published, and the site is
 * rebuilt daily. The countdowns are worked out in the visitor's browser (see lib/site-status.ts).
 */

const PROGRAMME_ORGANISATIONS = "programmes_organisations";
const ROUTE_ROUNDS = "application_routes_rounds";

async function fetchSiteStatus(): Promise<SiteStatus> {
  const client = createEmDashClient("the site status");

  // The awards each round takes applications for. A round names its awards through the products' side of
  // the relation, which the client has no method for, so ask for them directly.
  const awardsById = new Map(awards.map((award) => [award.id, award]));
  const rounds: StatusRound[] = [];
  // The rounds each award can be applied for in, by the award's address
  const windowsByAward = new Map<string, ApplyWindow[]>();

  // Where each round is applied for: the route that lists it. A round is applied for through one route,
  // so if it is listed by several the first wins.
  const routeOf = new Map<string, { name: string; url: string; eligibilityAnytime: boolean }>();
  for await (const item of client.listAll("application_routes", { status: "published", limit: 100 })) {
    const url = String(item.data.url ?? "");
    if (!/^https?:\/\//i.test(url)) continue;
    for (const roundId of await referenceChildIds(client, "application_routes", item.id, ROUTE_ROUNDS)) {
      if (!routeOf.has(roundId)) routeOf.set(roundId, {
        name: String(item.data.name ?? "").trim(),
        url,
        eligibilityAnytime: separateEligibility(item.data),
      });
    }
  }

  // Every round, for the timeline in the panel, which draws the ones that are over as well as the ones
  // that are coming (it decides from the visitor's day which to show)
  const catalogueRounds: CatalogueRound[] = [];
  for await (const item of client.listAll("rounds", { status: "published", limit: 100 })) {
    const opens = String(item.data.apply_open ?? "");
    const closes = String(item.data.apply_close ?? "");
    if (!opens || !closes) continue;

    const { parents } = await emdashRequest<{ parents: { id: string }[] }>(
      client,
      "GET",
      `/content/rounds/${encodeURIComponent(item.id)}/references/products_rounds/parents`,
    );
    catalogueRounds.push({
      id: item.id,
      productIds: parents.map((parent) => parent.id),
      applyOpen: opens,
      applyClose: closes,
      capacity: Number(item.data.capacity ?? 0),
      capacity_status: Number(item.data.applications ?? 0),
      route: routeOf.get(item.id),
      stages: {
        review: { opens: String(item.data.application_review_open), closes: String(item.data.application_review_close) },
        panel: { opens: String(item.data.panel_recommendation_open), closes: String(item.data.panel_recommendation_close) },
        result: { opens: String(item.data.result_open), closes: String(item.data.result_close) },
      },
    });

    // A round that has already closed has nothing left to say in the bar
    if (Date.parse(closes) < currentTime().getTime()) continue;
    const roundAwards = parents.flatMap((parent) => awardsById.get(parent.id) ?? []);
    // A round with no awards has nothing to apply for, so the bar has nothing to say about it
    if (roundAwards.length === 0) continue;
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
  if (noticeProgrammes.length > 0) {
    for await (const item of client.listAll("organisations", { status: "published", limit: 100 })) {
      const partner = toPartner(item);
      if (partner) organisations.set(item.id, partner);
    }
  }

  const programmeItem = async (programme: (typeof programmes)[number]): Promise<ShowcaseItem> => {
    const ids = await referenceChildIds(client, "programmes", programme.id, PROGRAMME_ORGANISATIONS);
    return {
      kind: "programme" as const,
      id: programme.slug,
      name: programmeName(programme.title),
      href: `/awards/programmes/${programme.slug}`,
      summary: programme.summary,
      amount: "",
      support: programme.services.length > 0 ? supportServices(programme.services.length) : "",
      accent: programme.accent[500],
      accentLight: programme.accent[300],
      accentDark: programme.accent[800],
      accentHighlight: accentTint(programme.colour)["--highlight"],
      partners: ids.flatMap((id) => organisations.get(id) ?? []),
      windows: windowsFor((award) => award.programme.slug === programme.slug),
      added: programme.added,
    };
  };
  const programmeItems = await Promise.all(noticeProgrammes.map(programmeItem));

  const awardItems: ShowcaseItem[] = awards
    .filter((award) => award.inNotice)
    .map((award) => {
      const accent = accentFor(award.programme.colour);
      return {
        kind: "award" as const,
        id: award.slug,
        name: award.name,
        nameLines: awardNameLines(award.name, award.grantTitle),
        href: `/awards/${award.slug}`,
        // Its name says which grant and programme it is, and the line below what the two give
        summary: "",
        amount: grantAmount(award.minimum, award.grant),
        support: supportServices(award.programmeServices.length),
        accent: accent[500],
        accentLight: accent[300],
        accentDark: accent[800],
        accentHighlight: accentTint(award.programme.colour)["--highlight"],
        partners: [],
        windows: windowsByAward.get(award.slug) ?? [],
        added: award.added,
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
      amount: grantAmount(grant.minimum, grant.maximum),
      support: "",
      accent: violet[500],
      accentLight: violet[300],
      accentDark: violet[800],
      accentHighlight: accentTint("violet")["--highlight"],
      partners: [],
      windows: windowsFor((award) => award.grantSlug === grant.slug),
      added: addedAt(item),
    });
  }

  // Every promoted item: the bar keeps the newest two (see sortShowcase), leaving out the one whose page it is on
  const showcase = [...programmeItems, ...awardItems, ...grantItems];
  console.log(`Loaded the status bar: ${rounds.length} open or upcoming rounds, ${showcase.length} promoted`);
  return { rounds, timeline: catalogueFromCms(awards, catalogueRounds), showcase };
}

export const siteStatus: SiteStatus = await fetchSiteStatus();
