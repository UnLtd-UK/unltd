import { useRef, useState, type MouseEvent } from "react"
import { Dialog } from "@base-ui/react/dialog"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank"
import { CoinsIcon } from "@phosphor-icons/react/dist/ssr/Coins"
import { FlowerIcon } from "@phosphor-icons/react/dist/ssr/Flower"
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus"
import { QuestionIcon } from "@phosphor-icons/react/dist/ssr/Question"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatMoney, type Award } from "@lib/awards"
import { grantName, programmeName } from "@lib/names"
import type { CurrentProgramme } from "@lib/programmes-runtime"

const PARTS = [
  { name: "Grant", icon: CoinsIcon, meaning: "Money you don't pay back" },
  { name: "Programme", icon: FlowerIcon, meaning: "Access to support services" },
]

const TERMS = [
  { id: "award", tab: "Award", question: "What is an award?" },
  { id: "grant", tab: "Grant", question: "What is a grant?" },
  { id: "programme", tab: "Programme", question: "What is a programme?" },
] as const

type Term = (typeof TERMS)[number]["id"]

// The two things every award is made of, joined by a plus
function AwardParts() {
  return (
    <div className="@container relative">
      <dl className="grid h-full grid-cols-2 gap-2">
        {PARTS.map(({ name, icon: Icon, meaning }) => (
          <div
            key={name}
            className="flex flex-col gap-1.5 rounded-xl border bg-card p-3 first:pr-5 last:pl-5"
          >
            <dt className="flex flex-col items-start gap-1.5 font-heading text-base font-bold @2xs:flex-row @2xs:items-center">
              <Icon aria-hidden="true" weight="fill" className="size-5 shrink-0 text-primary" />
              {name}
            </dt>
            <dd className="text-sm/snug font-semibold text-pretty">{meaning}</dd>
          </div>
        ))}
      </dl>
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 flex size-7 -translate-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-background"
      >
        <PlusIcon weight="bold" className="size-4" />
      </span>
    </div>
  )
}

// No hooks, so the page can also render it on the server: it's there before the lanes load and without JavaScript
export function AwardStatement() {
  return (
    <div className="flex flex-col gap-3">
      <p className="font-heading text-2xl/tight font-bold tracking-tight text-balance">
        An award is a grant and a programme.
      </p>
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

// A question for each of the three words, answered in a dialog that can move between them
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
  const questions = useRef<HTMLUListElement>(null)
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
      <ul ref={questions} className="flex flex-col items-start">
        {TERMS.map(({ id, question }) => (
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
                {TERMS.map(({ id, tab }) => (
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
            </Tabs>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
