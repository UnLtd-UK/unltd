import type { CacheHint } from "emdash";
import type { Award } from "../data/awards.ts";
import { listAll, referencedIds } from "./emdash-runtime.ts";
import { sortAwards, toAward, toGrant, type AwardGrant, type AwardProgramme } from "./award-entry.ts";
import { toCriteria } from "./programme-entry.ts";
import { programmeSummary, serviceIcon } from "./programme-icons.ts";

// Reads the awards (products, with their grants, programmes and services)
// straight from EmDash's database in the Worker. Do not import this from a
// prerendered page, and do not import @data/awards or @data/programmes values
// here: those read EmDash over HTTP at build time.

/** Every award, one per published product. */
export async function getAwards(): Promise<{ awards: Award[]; cacheHints: CacheHint[] }> {
  const cacheHints: CacheHint[] = [];
  const [products, grants, programmes, services] = await Promise.all([
    listAll("products", cacheHints),
    listAll("grants", cacheHints),
    listAll("programmes", cacheHints),
    listAll("services", cacheHints),
  ]);

  const grantsById = new Map<string, AwardGrant>(grants.map((grant) => [grant.id, toGrant(grant.data)]));
  const servicesById = new Map(
    services.map((service) => [
      service.id,
      { title: String(service.data.title ?? "").trim(), icon: serviceIcon(String(service.data.icon ?? "").trim()) },
    ]),
  );

  const programmesById = new Map<string, AwardProgramme>();
  await Promise.all(
    programmes.map(async (programme) => {
      const slug = String(programme.data.slug ?? "").trim();
      const serviceIds = await referencedIds("programmes", programme.id, "services", cacheHints);
      programmesById.set(programme.id, {
        slug,
        title: String(programme.data.title ?? "").trim(),
        summary: programmeSummary(String(programme.data.subtitle ?? "").trim()),
        colour: String(programme.data.colour ?? "").trim(),
        services: serviceIds.flatMap((id) => servicesById.get(id) ?? []),
        entrepreneurCriteria: toCriteria(programme.data.entrepreneur_criteria),
        ventureCriteria: toCriteria(programme.data.venture_criteria),
      });
    }),
  );

  const awards = (
    await Promise.all(
      products.map(async (product) => {
        const [[programmeId], [grantId]] = await Promise.all([
          referencedIds("products", product.id, "programme", cacheHints),
          referencedIds("products", product.id, "grant", cacheHints),
        ]);
        return toAward(product, programmesById.get(programmeId), grantsById.get(grantId));
      }),
    )
  ).filter((award): award is Award => award !== null);

  return { awards: sortAwards(awards), cacheHints };
}
