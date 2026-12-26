import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react"

import { definitionId, splitTerms } from "@lib/glossary"

// Marks the key terms in a component's text (Round, Award, Grant, Programme and Panel), so that each shows
// its definition when it is pointed at. The tooltip itself is Glossary.astro's, which is on every page, and
// text outside a React component is marked by it too, without this.
//
// The first mention of each term can be reached with the keyboard and tapped. The rest are only for the
// pointer, so that a paragraph isn't a long row of tab stops. With `passive` they all are, which is for text
// inside something that is itself pressed; `mention` is then what goes on each of them.
export function Terms({
  children,
  passive = false,
  mention,
}: {
  children: ReactNode
  passive?: boolean
  mention?: React.HTMLAttributes<HTMLSpanElement>
}) {
  const seen = new Set<string>()

  const mark = (node: ReactNode): ReactNode => {
    if (typeof node === "string") {
      return splitTerms(node).map((piece, i) => {
        if (typeof piece === "string") return piece
        if (passive || seen.has(piece.id)) {
          return (
            <span key={i} {...mention} data-term={piece.id}>
              {piece.text}
            </span>
          )
        }
        seen.add(piece.id)
        return (
          // Not a <button>: that is laid out as one box, so a full stop after it could fall onto the next line
          <span
            key={i}
            role="button"
            tabIndex={0}
            data-term={piece.id}
            aria-haspopup="dialog"
            aria-describedby={definitionId(piece.id)}
          >
            {piece.text}
          </span>
        )
      })
    }
    if (Array.isArray(node)) return Children.map(node, mark)
    // Into plain elements, but not into links and buttons, which can't have a button inside them
    if (isValidElement(node) && typeof node.type === "string" && !["a", "button"].includes(node.type)) {
      const element = node as ReactElement<{ children?: ReactNode }>
      if (element.props.children === undefined) return element
      return cloneElement(element, undefined, mark(element.props.children))
    }
    return node
  }

  return <>{Children.map(joinText(children), mark)}</>
}

// JSX splits "{name} Round" into two strings. Joined, a name such as "Millennium Awards Trust" is seen whole.
function joinText(children: ReactNode): ReactNode {
  if (!Array.isArray(children)) return children
  const joined: ReactNode[] = []
  for (const child of children) {
    const text = typeof child === "number" ? String(child) : child
    const last = joined.length - 1
    if (typeof text === "string" && typeof joined[last] === "string") joined[last] += text
    else joined.push(text)
  }
  return joined
}
