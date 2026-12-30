import { useEffect, useState } from "react"
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check"
import { LinkIcon } from "@phosphor-icons/react/dist/ssr/Link"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { roundTitle, type AwardRound } from "@lib/awards"
import { cn } from "@lib/utils"

// A round has no page or drawer of its own, since the timeline says everything about it. Its address
// (/awards/rounds/<slug>) is the awards page, with the round outlined on the timeline.

/** Where a link to a round leads. */
export const roundAddress = (slug: string) => `/awards/rounds/${slug}`

/** Its row on the page's timeline. */
export const roundRowId = (slug: string) => `round-${slug}`

/** The round a link has led to. */
export interface LinkedRound {
  slug: string
  /** Whether the page was opened at its address, rather than a link on the page followed. */
  arrived: boolean
  /** Counts the links followed, so that following one to the same round again still does something. */
  asked: number
}

/** The round an older address is for: /awards#rounds/<slug>. */
export const roundInHash = (hash: string) => decodeURIComponent(/^#rounds\/(.+)$/.exec(hash)?.[1] ?? "")

/** The round the page has been opened for, if it has been: /awards/rounds/<slug>, or an older address. */
export const roundInAddress = ({ pathname, hash }: Location) =>
  decodeURIComponent(/^\/awards\/rounds\/([^/]+)\/?$/.exec(pathname)?.[1] ?? "") || roundInHash(hash)

/** Copies the address of a round, to send to someone. */
export function CopyRoundLink({ round }: { round: AwardRound }) {
  const [message, setMessage] = useState("")
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(""), 2000)
    return () => clearTimeout(timer)
  }, [message])
  const copy = () =>
    navigator.clipboard.writeText(new URL(roundAddress(round.slug), location.origin).href).then(
      () => setMessage("Link copied"),
      () => setMessage("Could not copy the link"),
    )
  const CopyIcon = message === "Link copied" ? CheckIcon : LinkIcon
  return (
    <span className="relative -mt-1.5 -mr-1.5 shrink-0">
      <Tooltip>
        <TooltipTrigger
          // It says "Link copied" once pressed, in place of what pressing it does
          closeOnClick={false}
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={copy}
              aria-label={`Copy a link to the ${roundTitle(round)} Round`}
              className={cn("text-muted-foreground", message && "text-foreground")}
            />
          }
        >
          <CopyIcon aria-hidden="true" weight="bold" />
        </TooltipTrigger>
        <TooltipContent>{message || "Copy a link to this Round"}</TooltipContent>
      </Tooltip>
      <span role="status" className="sr-only">
        {message}
      </span>
    </span>
  )
}
