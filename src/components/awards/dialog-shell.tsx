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

// How long a dialog takes to go, with a little to spare in case its transition never says that it has ended
const CLOSE_MS = 400

/**
 * Opens one of these dialogs in place of any other that is open, so there is only ever one and closing it goes back to
 * the page. A drawer is not one of them, so it stays open underneath.
 */
export function showDialog(dialog: HTMLDialogElement | null) {
  if (!dialog) return
  // Asked for again while it was still on its way out: it comes back
  dialog.removeAttribute("data-closing")
  if (dialog.open) return
  // Closed first, so that focus goes back to what opened that one, and from there to this one's return. The page stays
  // covered from the one to the other.
  const others = document.querySelectorAll<HTMLDialogElement>("dialog[data-shell][open]")
  dialog.toggleAttribute("data-swapped", others.length > 0)
  for (const other of others) other.close()
  dialog.showModal()
}

/**
 * Closes one the way it came: it sinks and fades, and then it is closed. Browsers differ in animating a dialog that is
 * being closed (Safari and Firefox just remove it), so that is done while it is still open, as the drawer does it.
 */
export function closeDialog(dialog: HTMLDialogElement | null) {
  if (!dialog?.open || dialog.hasAttribute("data-closing")) return
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return dialog.close()
  const finish = () => {
    clearTimeout(timer)
    dialog.removeEventListener("transitionend", onEnd)
    // It isn't there any more if it was asked for again in the meantime
    if (!dialog.hasAttribute("data-closing")) return
    dialog.close()
    dialog.removeAttribute("data-closing")
  }
  const onEnd = (event: TransitionEvent) => {
    if (event.target === dialog && event.propertyName === "opacity") finish()
  }
  const timer = setTimeout(finish, CLOSE_MS)
  dialog.addEventListener("transitionend", onEnd)
  dialog.setAttribute("data-closing", "")
}

/**
 * A dialog in the middle of the page, with the same bar along its top as the drawer for an award, a grant or
 * a programme (sheet/Sheet.astro) and the page behind it treated the same way. It is a <dialog> of the browser's own,
 * so it opens over anything, an open drawer included, and closing it goes back to that. Open it with `showDialog` and
 * close it with `closeDialog`, so that they all come and go as the drawer does when it is expanded: up a little as they
 * fade in, and back down as they fade out.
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
  beforeClose,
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
  /** Asked when Close, Escape or a press beside it would close it. Returning false keeps it open. */
  beforeClose?: () => boolean
  children: ReactNode
}) {
  const pressed = useRef<EventTarget>(null)
  const close = () => {
    if (beforeClose?.() === false) return
    closeDialog(dialog.current)
  }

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
      // Escape, which would otherwise close it at once
      onCancel={(event) => {
        if (event.target !== dialog.current) return
        event.preventDefault()
        close()
      }}
      // React passes on the close of a dialog inside or over this one as well
      onClose={(event) => event.target === dialog.current && onClose?.()}
      className={cn(
        "group/shell fixed inset-0 m-0 size-full max-h-none max-w-none grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden bg-transparent p-3 text-foreground outline-none open:grid sm:p-6",
        "opacity-0 transition-opacity duration-240 ease-out open:opacity-100 open:data-closing:opacity-0 open:data-closing:duration-260 open:data-closing:ease-in motion-reduce:transition-none starting:open:opacity-0",
        "backdrop:page-behind backdrop:opacity-0 backdrop:transition-opacity backdrop:duration-340 backdrop:ease-out open:backdrop:opacity-100 open:data-closing:backdrop:opacity-0 open:data-closing:backdrop:duration-260 motion-reduce:backdrop:transition-none starting:open:backdrop:opacity-0 data-swapped:backdrop:transition-none open:data-swapped:data-closing:backdrop:transition-opacity",
        fromTop && "items-start sm:pt-[8vh]",
      )}
    >
      <div
        className={cn(
          "flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl shadow-black/30",
          // Up as it opens, which is an animation, as Safari has no transition into what is inside a dialog that opens. Down as it closes.
          "animate-in slide-in-from-bottom-6 transition-[translate] duration-340 ease-[cubic-bezier(0.32,0.72,0,1)] group-data-closing/shell:translate-y-6 group-data-closing/shell:duration-260! group-data-closing/shell:ease-in! motion-reduce:animate-none motion-reduce:transition-none",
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
