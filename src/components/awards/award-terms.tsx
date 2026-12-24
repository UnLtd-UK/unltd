import { useRef, useState, type MouseEvent } from "react"
import { Dialog } from "@base-ui/react/dialog"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank"
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus"
import { QuestionIcon } from "@phosphor-icons/react/dist/ssr/Question"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatMoney, type Award } from "@lib/awards"
import { grantName, programmeName } from "@lib/names"
import type { CurrentProgramme } from "@lib/programmes-runtime"
import { cn } from "@lib/utils"

const PARTS = [
  { name: "Grant", meaning: "Money you don't pay back" },
  { name: "Programme", meaning: "Access to support services" },
]

// The person and the thing, which are easy to take for each other
const WHO = [
  { name: "Social entrepreneur", meaning: "The person" },
  { name: "Social venture", meaning: "What they start or grow" },
]

// Two sets of questions that are never mixed: what you can get, and who it's for
const GROUPS = [
  [
    { id: "award", tab: "Award", question: "What is an award?" },
    { id: "grant", tab: "Grant", question: "What is a grant?" },
    { id: "programme", tab: "Programme", question: "What is a programme?" },
  ],
  [
    { id: "entrepreneur", tab: "Social entrepreneur", question: "What is a social entrepreneur?" },
    { id: "venture", tab: "Social venture", question: "What is a social venture?" },
  ],
] as const

const TERMS = GROUPS.flat()

type Term = (typeof TERMS)[number]["id"]

// Two things side by side, with what joins them in between
function Pair({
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
function AwardParts() {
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

const partnerList = new Intl.ListFormat("en-GB", { type: "conjunction" })

// The programmes under one heading, each opening its own sheet in place of the dialog
function ProgrammeList({
  title,
  note,
  programmes,
  onOpen,
}: {
  title: string
  note: string
  programmes: CurrentProgramme[]
  onOpen: (event: MouseEvent) => void
}) {
  if (programmes.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-heading text-base font-bold">{title}</h3>
      <p className="text-muted-foreground">{note}</p>
      <ul className="flex flex-col gap-2">
        {programmes.map((programme) => (
          <li key={programme.slug}>
            <a
              href={`/awards/programmes/${programme.slug}`}
              data-programme-sheet={programme.slug}
              onClick={onOpen}
              className="flex items-center gap-3 rounded-xl border border-l-4 bg-white/5 px-4 py-3 transition-colors hover:border-primary/60 hover:bg-white/10"
              style={{ borderLeftColor: programme.colour }}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-base font-semibold">{programmeName(programme.title)}</span>
                  {programme.starts && (
                    <span className="text-xs font-medium text-primary">
                      Starts {programme.starts}
                    </span>
                  )}
                </span>
                <span className="text-muted-foreground">{programme.summary}</span>
                {programme.partners.length > 0 && (
                  <span className="text-xs font-medium">
                    With {partnerList.format(programme.partners)}
                  </span>
                )}
              </span>
              <ArrowRightIcon aria-hidden="true" weight="bold" className="size-4 shrink-0 text-primary" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

// A question for each of the words, answered in a dialog that can move between the ones in its group
export function AwardQuestions({
  awards,
  programmes,
  services,
}: {
  awards: Award[]
  programmes: CurrentProgramme[]
  services: string[]
}) {
  const [term, setTerm] = useState<Term>("award")
  const [open, setOpen] = useState(false)
  const questions = useRef<HTMLDivElement>(null)
  const tabs = GROUPS.find((group) => group.some(({ id }) => id === term)) ?? GROUPS[0]
  const grants = [...new Map(awards.map((award) => [award.grant.id, award])).values()].sort(
    (a, b) => a.maximum - b.maximum,
  )

  // A programme's sheet takes over from the dialog, and hands focus back to the question when it closes
  const leaveForProgramme = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    setOpen(false)
    questions.current?.querySelectorAll("button")[TERMS.findIndex(({ id }) => id === "programme")]?.focus()
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <div ref={questions} className="flex flex-col">
        {GROUPS.map((group) => (
          <ul
            key={group[0].id}
            className="mt-2 flex flex-col items-start border-t pt-2 first:mt-0 first:border-t-0 first:pt-0"
          >
            {group.map(({ id, question }) => (
              <li key={id}>
                <Dialog.Trigger
                  onClick={() => setTerm(id)}
                  className="flex cursor-pointer items-center gap-2 py-1 text-sm font-semibold underline decoration-foreground/40 underline-offset-4 hover:decoration-primary"
                >
                  <QuestionIcon aria-hidden="true" weight="bold" className="size-4 text-primary" />
                  {question}
                </Dialog.Trigger>
              </li>
            ))}
          </ul>
        ))}
      </div>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-violet-990/70 backdrop-blur-sm transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-3 sm:p-6">
          <Dialog.Popup
            data-slot="dialog-content"
            className="relative flex w-full max-w-md flex-col gap-5 rounded-3xl border border-white/10 bg-background p-6 text-foreground shadow-2xl shadow-black/50 outline-none transition duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
          >
            <Dialog.Close
              aria-label="Close"
              className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full bg-white/10 text-foreground outline-none transition-colors hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <XIcon aria-hidden="true" weight="bold" className="size-4" />
            </Dialog.Close>
            <Dialog.Title className="pr-12 font-heading text-2xl font-bold tracking-tight">
              {TERMS.find(({ id }) => id === term)?.question}
            </Dialog.Title>

            <Tabs value={term} onValueChange={(value) => setTerm(value as Term)} className="flex-col gap-5">
              <TabsList aria-label="Choose what to explain" className="h-10 w-full">
                {tabs.map(({ id, tab }) => (
                  <TabsTrigger key={id} value={id}>
                    {tab}
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="award" className="flex flex-col gap-4">
                <p className="text-lg/snug font-semibold text-pretty">
                  An award is a grant and a programme. You get both together, from one application.
                </p>
                <AwardParts />
                <p className="text-muted-foreground">
                  So it's more than money. To apply, you need to want both the funding and the
                  support.
                </p>
              </TabsContent>

              <TabsContent value="grant" className="flex flex-col gap-4">
                <p className="text-lg/snug font-semibold text-pretty">
                  A grant is money you don't pay back. It isn't a loan.
                </p>
                <p className="text-muted-foreground">
                  How much you can apply for depends on the grant in your award.
                </p>
                <ul className="divide-y rounded-xl border bg-card px-4">
                  {grants.map(({ grant, minimum, maximum }) => (
                    <li key={grant.id} className="flex flex-wrap justify-between gap-x-4 py-2.5">
                      <span className="font-semibold">{grantName(grant.name)}</span>
                      <span className="tabular-nums">
                        {formatMoney(minimum)} to {formatMoney(maximum)}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="flex items-start gap-2.5 font-semibold">
                  <CalendarBlankIcon
                    aria-hidden="true"
                    weight="bold"
                    className="mt-0.5 size-4 shrink-0 text-primary"
                  />
                  You must spend it within 12 months of approval.
                </p>
                <a
                  className="flex items-center justify-between gap-3 rounded-xl border bg-white/5 px-4 py-3 transition-colors hover:border-primary/60 hover:bg-white/10"
                  href="/resources/prepare-your-budget/introduction-to-your-budget"
                >
                  <span className="flex flex-col">
                    <span className="font-semibold">Introduction to your budget</span>
                    <span className="text-muted-foreground">
                      What you can and can't spend a grant on
                    </span>
                  </span>
                  <ArrowRightIcon
                    aria-hidden="true"
                    weight="bold"
                    className="size-4 shrink-0 text-primary"
                  />
                </a>
              </TabsContent>

              <TabsContent value="programme" className="flex flex-col gap-4">
                <p className="text-lg/snug font-semibold text-pretty">
                  With your grant, you join one of our programmes. Each one has its own focus.
                </p>
                <p className="text-muted-foreground">
                  A focus is often a sector, an age group or a place, and some programmes are
                  branded with our partners. When you apply in a round, we consider you for every
                  award you qualify for and match you to one.
                </p>
                <ProgrammeList
                  title="Our general programme"
                  note="Always running, and suits nearly every social entrepreneur."
                  programmes={programmes.filter((programme) => programme.alwaysRunning)}
                  onOpen={leaveForProgramme}
                />
                <ProgrammeList
                  title="Our focused programmes"
                  note="These change over time."
                  programmes={programmes.filter((programme) => !programme.alwaysRunning)}
                  onOpen={leaveForProgramme}
                />
                {services.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <h3 className="font-heading text-base font-bold">Support you could get</h3>
                    <p className="text-muted-foreground">
                      Which support services you get depends on the programme.
                    </p>
                    <ul className="flex flex-wrap gap-2">
                      {services.map((service) => (
                        <li key={service} className="rounded-full bg-muted px-3 py-1 text-sm font-medium">
                          {service}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="entrepreneur" className="flex flex-col gap-4">
                <p className="text-lg/snug font-semibold text-pretty">
                  A social entrepreneur is a person with a solution that changes society for the
                  better.
                </p>
                <Pair parts={WHO} joiner={ArrowRightIcon} current="Social entrepreneur" />
                <p className="text-muted-foreground">
                  They come from all kinds of backgrounds. What unites them is a passion to solve a
                  social problem, and the entrepreneurial flair to make it happen.
                </p>
                <p className="text-muted-foreground">
                  When you apply, this is you: the founder or leader of the venture.
                </p>
              </TabsContent>

              <TabsContent value="venture" className="flex flex-col gap-4">
                <p className="text-lg/snug font-semibold text-pretty">
                  A social venture is what a social entrepreneur starts or grows to solve a social
                  problem.
                </p>
                <Pair parts={WHO} joiner={ArrowRightIcon} current="Social venture" />
                <div className="flex flex-col gap-2">
                  <p>To get an award, your venture needs to:</p>
                  <ul className="flex list-disc flex-col gap-1 pl-5 font-semibold marker:text-primary">
                    <li>be clearly driven by a social purpose</li>
                    <li>do more than raise awareness of a social issue</li>
                    <li>have the potential to be financially sustainable with our support</li>
                  </ul>
                </div>
                <p className="text-muted-foreground">
                  It doesn't need a legal structure yet. You can apply before you've decided on one.
                </p>
              </TabsContent>
            </Tabs>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
