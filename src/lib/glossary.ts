import glossary from "virtual:glossary";

// The key terms (Round, Award, Grant, Programme, Panel, the Round Stages, Social Entrepreneur and Social
// Venture) and how they are found in text. The words and their definitions are in the
// Glossary collection in EmDash, read when the site is built (glossary-plugin.ts). A term's id is its slug there.
//
// The capital letter is what marks a key term: "Grant" is ours and has a definition, and "grant" is only the
// word ("turnover, including grants and donations"). Pure, so it works in the browser and on the server.

export interface GlossaryTerm {
  id: string;
  term: string;
  plural: string;
  definition: string;
}

export const GLOSSARY: GlossaryTerm[] = glossary;

/** Names that have a key term in them but are not a mention of it. */
const NAMES = ["Millennium Awards Trust", "Awards Committee", "Foundation for Social Entrepreneurs"];

const idOf = new Map(GLOSSARY.flatMap(({ id, term, plural }) => [[term, id], [plural, id]] as [string, string][]));
const byId = new Map(GLOSSARY.map((entry) => [entry.id, entry]));

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Longest first, so a plural is matched whole. "Award-winning" is not a mention of an Award.
const words = [...idOf.keys()].sort((a, b) => b.length - a.length).map(escape).join("|");
const MENTION = new RegExp(`${NAMES.map(escape).join("|")}|(?<![\\p{L}\\p{N}_-])(?:${words})(?![\\p{L}\\p{N}_-])`, "gu");

export const glossaryTerm = (id: string | undefined): GlossaryTerm | undefined => (id ? byId.get(id) : undefined);

/** The id of the hidden element that holds a term's definition, which each mention is described by. */
export const definitionId = (id: string) => `glossary-${id}`;

/** Text cut into plain pieces and mentions of key terms, in order. */
export function splitTerms(text: string): (string | { id: string; text: string })[] {
  const pieces: (string | { id: string; text: string })[] = [];
  let from = 0;
  for (const match of text.matchAll(MENTION)) {
    const id = idOf.get(match[0]);
    if (!id) continue;
    if (match.index > from) pieces.push(text.slice(from, match.index));
    pieces.push({ id, text: match[0] });
    from = match.index + match[0].length;
  }
  if (from < text.length) pieces.push(text.slice(from));
  return pieces;
}
