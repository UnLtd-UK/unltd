import type { CacheHint } from "emdash";
import { getEmDashEntry } from "./drafts.ts";
import type { Award } from "../data/awards.ts";
import type { NextSteps } from "./apply-flow.ts";
import { STAGES } from "./application-stages.ts";
import { getAwards } from "./awards-runtime.ts";
import { listAll, referencedIds, type Entry } from "./emdash-runtime.ts";

// Reads an application (the page a social venture lands on once the eligibility
// checker says it qualifies) straight from EmDash's database in the Worker.
// Do not import this from a prerendered page, and do not import
// @data/applications values here: that module reads EmDash over HTTP at build time.

export interface RuntimeApplication {
  slug: string;
  title: string;
  /** Describes the stage, including the note about what to expect when selecting it. */
  subtitle: string;
  /** Completes "Your social venture ..." */
  stageText: string | null;
  resources: { slug: string; title: string; subtitle: string }[];
  /** The latest edit to any of the application's sections or fields, as an ISO date, or null. */
  lastUpdated: string | null;
  /** The awards the application's products make up. */
  awards: Award[];
}

/** Only what the eligibility pop-up shows of an application. Its awards only say which Grants are for its stage. */
export const toNextSteps = ({ slug, title, resources, awards, lastUpdated }: RuntimeApplication): NextSteps => ({
  slug,
  title,
  resources,
  grants: [...new Set(awards.map((award) => award.grantSlug).filter(Boolean))],
  lastUpdated,
});

const text = (value: unknown) => String(value ?? "").trim();
const time = (value: unknown) => (value ? new Date(String(value)).getTime() : NaN);

/**
 * One application by slug, with its awards, resources and last-updated date, or
 * null. A draft is returned only for a valid EmDash preview link. The cache
 * hints name everything the page reads, so editing any of it refreshes the page.
 */
export async function getApplication(
  slug: string,
): Promise<{ application: RuntimeApplication | null; isPreview: boolean; cacheHints: CacheHint[] }> {
  const { entry, isPreview, cacheHint } = await getEmDashEntry("applications", slug);
  const cacheHints: CacheHint[] = [cacheHint];
  if (!entry) return { application: null, isPreview, cacheHints };

  const item = entry as unknown as Entry;
  const [resourceIds, productIds, sectionIds, resources, sections, fields, { awards, cacheHints: awardHints }] =
    await Promise.all([
      referencedIds("applications", item.id, "resources", cacheHints),
      referencedIds("applications", item.id, "products", cacheHints),
      referencedIds("applications", item.id, "sections", cacheHints),
      listAll("resources", cacheHints),
      listAll("sections", cacheHints),
      listAll("fields", cacheHints),
      getAwards(),
    ]);
  cacheHints.push(...awardHints);

  const stage = STAGES[text(item.data.stage)];
  if (!stage) console.warn(`Application "${item.data.title}" has an unrecognised stage "${item.data.stage}"`);

  const resourcesById = new Map(resources.map((resource) => [resource.id, resource]));
  const awardsById = new Map(awards.map((award) => [award.id, award]));
  const sectionsById = new Map(sections.map((section) => [section.id, section]));
  const fieldsById = new Map(fields.map((field) => [field.id, field]));

  const linkedSections = sectionIds.flatMap((id) => sectionsById.get(id) ?? []);
  const fieldIds = await Promise.all(
    linkedSections.map((section) => referencedIds("sections", section.id, "fields", cacheHints)),
  );
  const edited = [
    ...linkedSections.map((section) => time(section.data.updatedAt)),
    ...fieldIds.flat().map((id) => time(fieldsById.get(id)?.data.updatedAt)),
  ].filter((value) => !Number.isNaN(value));

  return {
    application: {
      slug: text(item.data.slug) || slug,
      title: text(item.data.title),
      subtitle: text(item.data.subtitle),
      stageText: stage?.stageText ?? null,
      resources: resourceIds.flatMap((id) => {
        const resource = resourcesById.get(id);
        return resource
          ? { slug: text(resource.data.slug), title: text(resource.data.title), subtitle: text(resource.data.subtitle) }
          : [];
      }),
      lastUpdated: edited.length > 0 ? new Date(Math.max(...edited)).toISOString() : null,
      awards: productIds.flatMap((id) => awardsById.get(id) ?? []),
    },
    isPreview,
    cacheHints,
  };
}
