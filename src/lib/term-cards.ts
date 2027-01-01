import type { RoundPhaseStep } from "./awards.ts";
import { GLOSSARY } from "./glossary.ts";
import type { CurrentProgramme } from "./programmes-runtime.ts";

// The "What is a …?" cards, which say more about a key term than its tooltip has room for. This is how one is
// found and asked for from anywhere; what is in them is in components/awards/term-card.tsx.

export type CardId = "award" | "grant" | "programme" | "round" | "social-entrepreneur" | "social-venture";
/**
 * The icon that stands for each of them, by its Phosphor name, wherever it has one: its question, its card, its
 * drawer and its criteria. React needs them as components, which are in components/awards/award-terms.tsx.
 */
export const TERM_ICONS = {
  award: "medal",
  grant: "currency-gbp",
  programme: "flower",
  round: "calendar-dots",
  "social-entrepreneur": "person-arms-spread",
  "social-venture": "building-office",
} satisfies Record<CardId, string>;

/** A Grant and a Programme are the parts of an Award, so theirs are outlines and the rest are filled in. */
export const termWeight = (id: CardId) => (id === "grant" || id === "programme" ? "bold" : "fill");

export type CardStage = RoundPhaseStep["id"];

export interface CardRef {
  card: CardId;
  /** The stage whose tab is open, on the card about rounds. */
  stage?: CardStage;
}

/** The parts of the cards that come from EmDash. */
export interface TermCardData {
  grants: { id: string; name: string; minimum: number; maximum: number; duration: string }[];
  /** The programmes that haven't closed. */
  programmes: CurrentProgramme[];
  /** The support services they offer, by name. */
  services: string[];
}

// The card each key term is explained on. The stages, and the Panel, are part of what a round is.
const CARDS: Record<string, CardRef> = {
  award: { card: "award" },
  grant: { card: "grant" },
  programme: { card: "programme" },
  round: { card: "round" },
  "round-stage": { card: "round" },
  "application-stage": { card: "round", stage: "apply" },
  "review-stage": { card: "round", stage: "review" },
  "panel-stage": { card: "round", stage: "panel" },
  panel: { card: "round", stage: "panel" },
  "decision-stage": { card: "round", stage: "result" },
  "social-entrepreneur": { card: "social-entrepreneur" },
  "social-venture": { card: "social-venture" },
};

export const cardFor = (term: string | undefined): CardRef | undefined => (term ? CARDS[term] : undefined);

/** The key terms a card explains as it stands, which don't need a link to it. */
export const termsOn = (card: CardId, stage: CardStage) =>
  Object.keys(CARDS).filter((term) => CARDS[term].card === card && (!CARDS[term].stage || CARDS[term].stage === stage));

const hashOf = (term: string) => `#what-is-${/^[aeiou]/.test(term) ? "an" : "a"}-${term}`;

/** Where a term's card can be opened by its address: /awards#what-is-a-round. */
export const cardAddress = (term: string) => `/awards${hashOf(term)}`;

/** The term whose card an address asks for, if it does. */
export const termInHash = (hash: string) => GLOSSARY.find(({ id }) => cardFor(id) && hashOf(id) === hash)?.id;

export const EXPLAIN = "glossary:explain";

/**
 * Opens a term's card over whatever is on show (components/awards/term-cards.tsx, which every page has). It is
 * false if nothing was there to open it, as when the page is still loading.
 */
export const explainTerm = (term: string) =>
  !document.dispatchEvent(new CustomEvent<string>(EXPLAIN, { detail: term, bubbles: true, cancelable: true }));
