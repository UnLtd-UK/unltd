import type { Icon } from "@phosphor-icons/react"
import { ArrowDownIcon } from "@phosphor-icons/react/dist/ssr/ArrowDown"
import { CalendarDotsIcon } from "@phosphor-icons/react/dist/ssr/CalendarDots"
import { CoinsIcon } from "@phosphor-icons/react/dist/ssr/Coins"
import { HandshakeIcon } from "@phosphor-icons/react/dist/ssr/Handshake"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"
import { PersonArmsSpreadIcon } from "@phosphor-icons/react/dist/ssr/PersonArmsSpread"
import { PlantIcon } from "@phosphor-icons/react/dist/ssr/Plant"
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus"
import { QuestionIcon } from "@phosphor-icons/react/dist/ssr/Question"

import { TEXT_LINK } from "@lib/actions"
import { explainTerm, termWeight, type CardId, type TermCardData } from "@lib/term-cards"
import { cn } from "@lib/utils"
import TermCards from "./term-cards"

interface Part {
  id: CardId
  name: string
  meaning: string
  icon: Icon
}

const PARTS: Part[] = [
  { id: "grant", name: "Grant", meaning: "Money you don't pay back", icon: CoinsIcon },
  { id: "programme", name: "Programme", meaning: "Access to support services", icon: HandshakeIcon },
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
    { id: "award", tab: "Award", question: "What is an Award?", icon: MedalIcon },
    { id: "grant", tab: "Grant", question: "What is a Grant?", icon: CoinsIcon },
    { id: "programme", tab: "Programme", question: "What is a Programme?", icon: HandshakeIcon },
  ],
  [{ id: "round", tab: "Round", question: "What is a Round?", icon: CalendarDotsIcon }],
  [
    {
      id: "social-entrepreneur",
      tab: "Social Entrepreneur",
      question: "What is a Social Entrepreneur?",
      icon: PersonArmsSpreadIcon,
    },
    { id: "social-venture", tab: "Social Venture", question: "What is a Social Venture?", icon: PlantIcon },
  ],
]

// Two things side by side, with what joins them in between if anything does. They are only there to be read, so they
// are the colour of the page: what can be pressed never is (lib/actions.ts).
export function Pair({
  parts,
  joiner: Joiner,
  current,
}: {
  parts: Part[]
  joiner?: Icon
  /** The one being explained, which is outlined. */
  current?: string
}) {
  return (
    <div className="relative">
      <dl className="grid h-full grid-cols-2 gap-2">
        {parts.map(({ id, name, meaning, icon: PartIcon }) => (
          <div
            key={id}
            className={cn(
              "flex flex-col gap-1.5 rounded-xl border bg-background p-3",
              Joiner && "first:pr-5 last:pl-5",
              name === current && "border-highlight",
            )}
          >
            <dt className="flex items-start gap-1.5 font-heading text-base leading-tight font-bold">
              <PartIcon aria-hidden="true" weight={termWeight(id)} className="mt-px size-4.5 shrink-0 text-highlight" />
              {name}
            </dt>
            <dd className="text-sm/snug font-semibold text-pretty">{meaning}</dd>
          </div>
        ))}
      </dl>
      {Joiner && (
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 flex size-7 -translate-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-background"
        >
          <Joiner weight="bold" className="size-4" />
        </span>
      )}
    </div>
  )
}

// The two things every award is made of, joined by a plus
export function AwardParts() {
  return <Pair parts={PARTS} joiner={PlusIcon} />
}

// No hooks, so the page can also render it on the server: it's there before the lanes load and without JavaScript
export function AwardIntro({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex flex-col gap-3">
      {subtitle && (
        <p className="font-heading text-2xl/tight font-bold tracking-tight text-balance">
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
    <div className="flex flex-col">
      {QUESTIONS.map((group) => (
        <ul
          key={group[0].id}
          className="mt-2 flex flex-col items-start border-t pt-2 first:mt-0 first:border-t-0 first:pt-0"
        >
          {group.map(({ id, question, icon: TermIcon }) => (
            <li key={id} className={cn((id === "grant" || id === "programme") && "ml-2 border-l pl-3.5")}>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => explainTerm(id)}
                className={cn(TEXT_LINK, "flex cursor-pointer items-center gap-2 py-1 text-sm font-semibold")}
              >
                <TermIcon aria-hidden="true" weight={termWeight(id)} className="size-4.5 shrink-0 text-highlight" />
                {question}
              </button>
            </li>
          ))}
        </ul>
      ))}
      <div className="mt-2 flex border-t pt-2">
        <a
          href="#faq"
          className={cn(TEXT_LINK, "group/faqs flex items-center gap-2 py-1 text-sm font-semibold")}
        >
          <QuestionIcon aria-hidden="true" weight="fill" className="size-4.5 shrink-0 text-highlight" />
          Frequently asked questions
          <ArrowDownIcon
            aria-hidden="true"
            weight="bold"
            className="size-3.5 text-highlight transition-transform group-hover/faqs:translate-y-0.5 motion-reduce:transition-none"
          />
          <span className="sr-only">, further down this page</span>
        </a>
      </div>
      <TermCards data={cards} />
    </div>
  )
}
