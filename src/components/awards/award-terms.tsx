import type { Icon } from "@phosphor-icons/react"
import { ArrowDownIcon } from "@phosphor-icons/react/dist/ssr/ArrowDown"
import { BuildingOfficeIcon } from "@phosphor-icons/react/dist/ssr/BuildingOffice"
import { CalendarDotsIcon } from "@phosphor-icons/react/dist/ssr/CalendarDots"
import { CurrencyGbpIcon } from "@phosphor-icons/react/dist/ssr/CurrencyGbp"
import { FlowerIcon } from "@phosphor-icons/react/dist/ssr/Flower"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"
import { PersonArmsSpreadIcon } from "@phosphor-icons/react/dist/ssr/PersonArmsSpread"
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus"
import { QuestionIcon } from "@phosphor-icons/react/dist/ssr/Question"

import { ICON_LINK, ICON_LINK_ARROW, ICON_LINK_TEXT } from "@lib/actions"
import { COPY } from "@lib/awards-copy"
import { glossaryTerm } from "@lib/glossary"
import { explainTerm, termWeight, type CardId, type TermCardData } from "@lib/term-cards"
import { cn } from "@lib/utils"
import TermCards from "./term-cards"

interface Part {
  id: CardId
  name: string
  meaning: string
  icon: Icon
}

/** What a key term is called (EmDash's Glossary collection). */
export const termName = (id: CardId) => glossaryTerm(id)?.term ?? ""

const PARTS: Part[] = [
  { id: "grant", name: termName("grant"), meaning: COPY.award_parts.grant_text, icon: CurrencyGbpIcon },
  { id: "programme", name: termName("programme"), meaning: COPY.award_parts.programme_text, icon: FlowerIcon },
]

interface Question {
  id: CardId
  tab: string
  question: string
  /** The same one as in TERM_ICONS (lib/term-cards.ts). */
  icon: Icon
}

// Three sets of questions that are never mixed: what you can get, how it is given out, and who it's for
export const QUESTIONS: Question[][] = [
  [
    { id: "award", tab: termName("award"), question: COPY.award_card.question, icon: MedalIcon },
    { id: "grant", tab: termName("grant"), question: COPY.grant_card.question, icon: CurrencyGbpIcon },
    { id: "programme", tab: termName("programme"), question: COPY.programme_card.question, icon: FlowerIcon },
  ],
  [{ id: "round", tab: termName("round"), question: COPY.round_card.question, icon: CalendarDotsIcon }],
  [
    {
      id: "social-entrepreneur",
      tab: termName("social-entrepreneur"),
      question: COPY.social_entrepreneur_card.question,
      icon: PersonArmsSpreadIcon,
    },
    {
      id: "social-venture",
      tab: termName("social-venture"),
      question: COPY.social_venture_card.question,
      icon: BuildingOfficeIcon,
    },
  ],
]

// The outline of what is only there to be read, and with `split` the line down its middle: round dots with room between
// them, so that it can't be taken for the solid line of something to press. It is drawn, as the dots of a CSS border
// can't be moved apart, and at this size they run into one.
function DottedOutline({ split = false, className }: { split?: boolean; className?: string }) {
  const dots = { stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round", strokeDasharray: "0 8" } as const
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 size-full overflow-visible text-foreground/30", className)}
    >
      <rect width="100%" height="100%" rx="16" fill="none" {...dots} />
      {split && <line x1="50%" x2="50%" y1="8" y2="100%" {...dots} />}
    </svg>
  )
}

// Two things side by side. They are only there to be read, so they are the colour of the page: what can be pressed
// never is (lib/actions.ts). Their dotted outline says the same, as the dotted line under a key term does.
export function Pair({
  parts,
  current,
}: {
  parts: Part[]
  /** The one being explained, which is outlined. */
  current?: CardId
}) {
  return (
    <dl className="grid grid-cols-2 gap-3">
      {parts.map(({ id, name, meaning, icon: PartIcon }) => (
        <div
          key={id}
          className="relative flex flex-col gap-1.5 rounded-xl bg-background p-3.5"
        >
          <DottedOutline className={cn(id === current && "text-highlight")} />
          <dt className="flex items-start gap-1.5 font-heading text-base leading-tight font-bold">
            <PartIcon aria-hidden="true" weight={termWeight(id)} className="mt-px size-4.5 shrink-0 text-highlight" />
            {name}
          </dt>
          <dd className="text-sm/snug font-semibold text-pretty">{meaning}</dd>
        </div>
      ))}
    </dl>
  )
}

// The two things every award is made of. An award is both of them together, so they are the halves of one box, with
// a plus on the line between them. The plus is only amber, with no disc behind it, as that looks like a button. The page's
// colour round it leaves a gap in the line. The two words are what should be seen first, so they are larger and bolder than
// what is said under them, which is in the quieter colour.
export function AwardParts() {
  return (
    <div className="@container relative">
      <DottedOutline split />
      <dl className="grid grid-cols-2">
        {PARTS.map(({ id, name, meaning, icon: PartIcon }) => (
          <div
            key={id}
            className="flex flex-col items-center gap-1 px-3 py-4.5 text-center @xs:px-4"
          >
            <dt className="flex flex-col items-center gap-1 font-heading text-base leading-tight font-bold @xs:text-lg">
              <PartIcon aria-hidden="true" weight={termWeight(id)} className="size-6 shrink-0 text-highlight" />
              {name}
            </dt>
            <dd className="max-w-36 text-sm/snug text-balance text-muted-foreground">{meaning}</dd>
          </div>
        ))}
      </dl>
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 flex size-7 -translate-1/2 items-center justify-center rounded-full bg-background text-highlight"
      >
        <PlusIcon weight="bold" className="size-5" />
      </span>
    </div>
  )
}

// No hooks, so the page can also render it on the server: it's there before the lanes load and without JavaScript
export function AwardIntro({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex flex-col gap-4">
      {subtitle && (
        <p className="font-heading text-xl/snug font-bold tracking-tight text-balance">
          {subtitle}
        </p>
      )}
      <AwardParts />
    </div>
  )
}

// A question for each of the words, each opening its card, and the cards themselves. A Grant and a Programme are the
// parts of an Award, so theirs are set in under it. Last is the way to every other question, which is further down the
// page (AwardFaqs.astro) and not on a card, so it has an arrow that says so.
export function AwardQuestions({ cards }: { cards: TermCardData }) {
  return (
    <div className="flex flex-col gap-4">
      {QUESTIONS.map((group) => (
        <ul
          key={group[0].id}
          className="flex flex-col items-start"
        >
          {group.map(({ id, question, icon: TermIcon }) => (
            <li key={id} className={cn((id === "grant" || id === "programme") && "ml-2 border-l pl-3.5")}>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => explainTerm(id)}
                className={cn(ICON_LINK, "flex gap-2 py-1")}
              >
                <TermIcon aria-hidden="true" weight={termWeight(id)} className="size-4.5 shrink-0 text-highlight" />
                <span className={ICON_LINK_TEXT}>{question}</span>
              </button>
            </li>
          ))}
        </ul>
      ))}
      <div className="flex">
        <a
          href="#faq"
          className={cn(ICON_LINK, "flex gap-2 py-1")}
        >
          <QuestionIcon aria-hidden="true" weight="fill" className="size-4.5 shrink-0 text-highlight" />
          <span className={ICON_LINK_TEXT}>{COPY.faqs.title}</span>
          <ArrowDownIcon
            aria-hidden="true"
            weight="bold"
            className={cn(ICON_LINK_ARROW, "group-hover/link:translate-x-0 group-hover/link:translate-y-0.5")}
          />
          <span className="sr-only">, further down this page</span>
        </a>
      </div>
      <TermCards data={cards} />
    </div>
  )
}
