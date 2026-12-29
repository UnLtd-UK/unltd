import type { Icon } from "@phosphor-icons/react"
import { CalendarDotsIcon } from "@phosphor-icons/react/dist/ssr/CalendarDots"
import { CoinsIcon } from "@phosphor-icons/react/dist/ssr/Coins"
import { HandshakeIcon } from "@phosphor-icons/react/dist/ssr/Handshake"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"
import { PersonArmsSpreadIcon } from "@phosphor-icons/react/dist/ssr/PersonArmsSpread"
import { PlantIcon } from "@phosphor-icons/react/dist/ssr/Plant"
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus"
import { QuestionIcon } from "@phosphor-icons/react/dist/ssr/Question"

import { cn } from "@lib/utils"
import { explainTerm, type CardId, type TermCardData } from "@lib/term-cards"
import TermCards from "./term-cards"

const PARTS = [
  { name: "Grant", meaning: "Money you don't pay back" },
  { name: "Programme", meaning: "Access to support services" },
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

// Two things side by side, with what joins them in between
export function Pair({
  parts,
  joiner: Joiner,
  current,
}: {
  parts: typeof PARTS
  joiner: typeof PlusIcon
  /** The one being explained, which is outlined. */
  current?: string
}) {
  return (
    <div className="relative">
      <dl className="grid h-full grid-cols-2 gap-2">
        {parts.map(({ name, meaning }) => (
          <div
            key={name}
            className={cn(
              "flex flex-col gap-1.5 rounded-xl border bg-card p-3 first:pr-5 last:pl-5",
              name === current && "border-primary",
            )}
          >
            <dt className="font-heading text-base leading-tight font-bold">{name}</dt>
            <dd className="text-sm/snug font-semibold text-pretty">{meaning}</dd>
          </div>
        ))}
      </dl>
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 flex size-7 -translate-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-background"
      >
        <Joiner weight="bold" className="size-4" />
      </span>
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

// A question for each of the words, each opening its card, and the cards themselves. Last is the way to every
// other question, further down the page (AwardFaqs.astro).
export function AwardQuestions({ cards }: { cards: TermCardData }) {
  return (
    <div className="flex flex-col">
      {QUESTIONS.map((group) => (
        <ul
          key={group[0].id}
          className="mt-2 flex flex-col items-start border-t pt-2 first:mt-0 first:border-t-0 first:pt-0"
        >
          {group.map(({ id, question, icon: TermIcon }) => (
            <li key={id}>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => explainTerm(id)}
                className="flex cursor-pointer items-center gap-2 py-1 text-sm font-semibold underline decoration-foreground/40 underline-offset-4 hover:decoration-primary"
              >
                <TermIcon aria-hidden="true" weight="fill" className="size-4.5 shrink-0 text-highlight" />
                {question}
              </button>
            </li>
          ))}
        </ul>
      ))}
      <div className="mt-2 flex border-t pt-2">
        <a
          href="#faq"
          className="flex items-center gap-2 py-1 text-sm font-semibold underline decoration-foreground/40 underline-offset-4 hover:decoration-primary"
        >
          <QuestionIcon aria-hidden="true" weight="fill" className="size-4.5 shrink-0 text-highlight" />
          Frequently asked questions
        </a>
      </div>
      <TermCards data={cards} />
    </div>
  )
}
