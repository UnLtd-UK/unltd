// How the things we offer are named wherever they are mentioned: the name as it is in EmDash, then what
// it is, with a capital: these are key terms, which are capitalised wherever they are mentioned (see
// data/glossary.json).
//
//   Winter 2027 Round                          (see round-name.ts)
//   Community Climate Action Starting Up Award
//   Starting Up Grant
//   Community Climate Action Programme
//
// Pure and free of imports, so it works at build time, in the Worker and in the browser.

export type Kind = "award" | "grant" | "programme" | "round";

const KIND_LABEL: Record<Kind, string> = { award: "Award", grant: "Grant", programme: "Programme", round: "Round" };

/**
 * The name with its kind after it. A name that already ends with the kind, in any case ("Starting Up
 * award"), is put into the same form rather than saying it twice.
 */
export function withKind(name: string, kind: Kind): string {
  const bare = name.trim().replace(new RegExp(`\\s+${kind}$`, "i"), "").replace(/\s+/g, " ");
  return bare ? `${bare} ${KIND_LABEL[kind]}` : "";
}

/** "Community Climate Action Starting Up Award": the programme's name, the grant's, then Award. */
export const awardName = (grantTitle: string, programmeTitle: string) =>
  withKind(`${programmeTitle} ${grantTitle}`, "award");

/**
 * An award's name in the two lines it has on a card and above its drawer: the programme's, then the grant's with Award
 * ("Starting Up Award"). The second is "" for one that isn't named from its grant.
 */
export function awardNameLines(name: string, grantTitle: string): [string, string] {
  const last = withKind(grantTitle, "award");
  return last && name.endsWith(` ${last}`) ? [name.slice(0, -last.length).trim(), last] : [name, ""];
}

export const grantName = (title: string) => withKind(title, "grant");
export const programmeName = (title: string) => withKind(title, "programme");

/**
 * A line about an award, made from its grant and programme as an award has no subtitle of its own: "A
 * Starting Up Grant with support from the Community Climate Action Programme." Empty when it has neither.
 */
export function awardSummary(grantTitle: string, programmeTitle: string): string {
  const grant = grantTitle.trim() ? grantName(grantTitle) : "";
  const programme = programmeTitle.trim() ? programmeName(programmeTitle) : "";
  if (grant && programme) return `A ${grant} with support from the ${programme}.`;
  if (grant) return `A ${grant}.`;
  if (programme) return `Support from the ${programme}.`;
  return "";
}
