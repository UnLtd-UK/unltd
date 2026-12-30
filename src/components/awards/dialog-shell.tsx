import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react"
import { createPortal } from "react-dom"
import type { Icon, IconWeight } from "@phosphor-icons/react"
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check"
import { LinkIcon } from "@phosphor-icons/react/dist/ssr/Link"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"

import { PortalContainer } from "@/components/ui/portal-container"
import { BAR, BAR_BUTTON } from "@lib/actions"
import { cn } from "@lib/utils"

// "Copy link", which says so once it has
function CopyLink({ address }: { address: string }) {
  const [message, setMessage] = useState("")
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(""), 2000)
    return () => clearTimeout(timer)
  }, [message])
  const copy = () =>
    navigator.clipboard.writeText(new URL(address, location.origin).href).then(
      () => setMessage("Link copied"),
      () => setMessage("Could not copy the link"),
    )
  const CopyIcon = message === "Link copied" ? CheckIcon : LinkIcon
  return (
    <button type="button" onClick={copy} className={BAR_BUTTON}>
      <CopyIcon aria-hidden="true" weight="bold" className="size-3.5" />
      <span className="max-sm:sr-only" role="status">
        {message || "Copy link"}
      </span>
    </button>
  )
}

/**
 * Opens one of these dialogs in place of any other that is open, so there is only ever one and closing it goes back to
 * the page. A drawer is not one of them, so it stays open underneath.
 */
export function showDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return
  // Closed first, so that focus goes back to what opened that one, and from there to this one's return
  for (const other of document.querySelectorAll<HTMLDialogElement>("dialog[data-shell][open]")) other.close()
  dialog.showModal()
}

/**
 * A dialog in the middle of the page, with the same bar along its top as the drawer for an award, a round, a grant or
 * a programme (sheet/Sheet.astro) and the page behind it treated the same way. It is a <dialog> of the browser's own,
 * so it opens over anything, an open drawer included, and closing it goes back to that. Open it with `showDialog`.
 */
export function DialogShell({
  dialog,
  scroller,
  icon: BarIcon,
  weight = "fill",
  label,
  labelledBy,
  address,
  actions,
  className,
  bodyClassName,
  fromTop = false,
  answers,
  onClose,
  children,
}: {
  dialog: RefObject<HTMLDialogElement | null>
  /** What scrolls when there is more than fits. */
  scroller?: RefObject<HTMLDivElement | null>
  icon: Icon
  weight?: IconWeight
  /** What the bar says is open. */
  label: string
  /** The id of its heading, if it has one. Without, it is called by its label. */
  labelledBy?: string
  /** Where it can be opened again, for "Copy link". */
  address?: string
  /** More that can be done with it, before "Copy link" and "Close". */
  actions?: ReactNode
  className?: string
  bodyClassName?: string
  /** Kept near the top, for one whose height changes as it is used. */
  fromTop?: boolean
  /** The key terms it explains, which don't need a link to it. */
  answers?: string
  onClose?: () => void
  children: ReactNode
}) {
  const pressed = useRef<EventTarget>(null)
  const close = () => dialog.current?.close()

  return createPortal(
    // Pressing beside it is only a shortcut: the Close button and Escape do the same with the keyboard
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      data-slot="dialog-content"
      data-shell
      data-no-terms
      data-answers={answers}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      // It fills the screen, with what is seen in the middle of it, so a press on the dialog is one beside that
      onPointerDown={(event) => {
        pressed.current = event.target
      }}
      onClick={(event) => {
        if (event.target === dialog.current && pressed.current === dialog.current) close()
      }}
      // Escape closes a menu that is open in it, and only then the dialog
      onKeyDownCapture={(event) => {
        if (event.key === "Escape" && dialog.current?.querySelector("[role=menu]")) event.preventDefault()
      }}
      // React passes on the close of a dialog inside or over this one as well
      onClose={(event) => event.target === dialog.current && onClose?.()}
      className={cn(
        "fixed inset-0 m-0 size-full max-h-none max-w-none grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden bg-transparent p-3 text-foreground outline-none open:grid sm:p-6",
        "opacity-0 transition-[opacity,display,overlay] transition-discrete duration-200 open:opacity-100 motion-reduce:transition-none starting:open:opacity-0",
        "backdrop:page-behind backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
        fromTop && "items-start sm:pt-[8vh]",
      )}
    >
      <div
        className={cn(
          "flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl shadow-black/30",
          className,
        )}
      >
        <div className={cn(BAR, "shrink-0 border-b border-border")}>
          <p className="flex min-w-0 flex-1 items-center gap-2 font-heading text-base font-bold">
            <BarIcon aria-hidden="true" weight={weight} className="size-4.5 shrink-0 text-highlight" />
            <span className="truncate">{label}</span>
          </p>
          {actions}
          {address && <CopyLink address={address} />}
          <button type="button" onClick={close} className={BAR_BUTTON}>
            <XIcon aria-hidden="true" weight="bold" className="size-3.5" />
            Close
          </button>
        </div>
        <div
          ref={scroller}
          className={cn("min-h-0 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7", bodyClassName)}
        >
          <PortalContainer.Provider value={dialog}>{children}</PortalContainer.Provider>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
