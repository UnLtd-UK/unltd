import { createContext, useContext, type RefObject } from "react"

// Where a menu or a tooltip is drawn. That is the end of the page, except inside an open <dialog>: everything
// outside one is behind it and can't be pressed, so there it is the dialog itself.
export const PortalContainer = createContext<RefObject<HTMLElement | null> | undefined>(undefined)

export const usePortalContainer = () => useContext(PortalContainer)
