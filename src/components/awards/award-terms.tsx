import { useState } from "react"
import { Dialog } from "@base-ui/react/dialog"
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check"
import { CoinsIcon } from "@phosphor-icons/react/dist/ssr/Coins"
import { FlowerIcon } from "@phosphor-icons/react/dist/ssr/Flower"
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus"
import { QuestionIcon } from "@phosphor-icons/react/dist/ssr/Question"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatMoney, type Award } from "@lib/awards"
import { grantName } from "@lib/names"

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

// A question for each of the three words, answered in a dialog that can move between them
export function AwardQuestions({ awards, services }: { awards: Award[]; services: string[] }) {
  const [term, setTerm] = useState<Term>("award")
  const grants = [...new Map(awards.map((award) => [award.grant.id, award])).values()].sort(
    (a, b) => a.maximum - b.maximum,
  )

  return (
    <Dialog.Root>
      <ul className="flex flex-col items-start">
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
                <a
                  className="w-fit underline underline-offset-4"
                  href="/resources/prepare-your-budget/introduction-to-your-budget"
                >
                  What you can spend a grant on
                </a>
              </TabsContent>

              <TabsContent value="programme" className="flex flex-col gap-4">
                <p className="text-lg/snug font-semibold text-pretty">
                  A programme is the support that comes with your grant.
                </p>
                <p className="text-muted-foreground">
                  It gives you access to support services for you and your venture. Which ones you
                  get depends on the programme.
                </p>
                {services.length > 0 && (
                  <ul
                    aria-label="Support services across our programmes"
                    className="flex flex-col gap-2 rounded-xl border bg-card p-4"
                  >
                    {services.map((service) => (
                      <li key={service} className="flex items-start gap-2.5 font-semibold">
                        <CheckIcon
                          aria-hidden="true"
                          weight="bold"
                          className="mt-0.5 size-4 shrink-0 text-primary"
                        />
                        {service}
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
            </Tabs>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
