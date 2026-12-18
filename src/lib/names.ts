// How the things we offer are named wherever they are mentioned: the name as it is in EmDash, then what
// it is, in lower case.
//
//   Winter 2027 round                          (see round-name.ts)
//   Starting Up Community Climate Action award
//   Starting Up grant
//   Community Climate Action programme
//
// Pure and free of imports, so it works at build time, in the Worker and in the browser.

export type Kind = "award" | "grant" | "programme" | "round";

/**
 * The name with its kind after it. A name that already ends with the kind, in any case ("Starting Up
 * Award"), is put into the same form rather than saying it twice.
 */
export function withKind(name: string, kind: Kind): string {
  const bare = name.trim().replace(new RegExp(`\\s+${kind}$`, "i"), "").replace(/\s+/g, " ");
  return bare ? `${bare} ${kind}` : "";
}

/** "Starting Up Community Climate Action award": the grant's name, the programme's, then award. */
export const awardName = (grantTitle: string, programmeTitle: string) =>
  withKind(`${grantTitle} ${programmeTitle}`, "award");

export const grantName = (title: string) => withKind(title, "grant");
export const programmeName = (title: string) => withKind(title, "programme");

/**
 * A line about an award, made from its grant and programme as an award has no subtitle of its own: "A
 * Starting Up grant with support from the Community Climate Action programme." Empty when it has neither.
 */
export function awardSummary(grantTitle: string, programmeTitle: string): string {
  const grant = grantTitle.trim() ? grantName(grantTitle) : "";
  const programme = programmeTitle.trim() ? programmeName(programmeTitle) : "";
  if (grant && programme) return `A ${grant} with support from the ${programme}.`;
  if (grant) return `A ${grant}.`;
  if (programme) return `Support from the ${programme}.`;
  return "";
}
