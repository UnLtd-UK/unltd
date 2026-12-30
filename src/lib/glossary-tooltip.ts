import { ICON_LINK, ICON_LINK_TEXT } from "./actions";
import { definitionId, glossaryTerm, splitTerms } from "./glossary";
import { cardAddress, cardFor, explainTerm } from "./term-cards";

// The browser's half of components/glossary/Glossary.astro: it marks the key terms in the page's text, and
// shows the definition of the one that is pointed at, focused or tapped. That is an extract, so it has a link to
// the whole answer: the term's "What is a …?" card (components/awards/term-card.tsx), which opens over the page.

// Text in these is left alone: controls, which can't have a button inside them, and what isn't prose. A React
// component marks its own (see components/glossary/terms.tsx).
const SKIP =
  "a, button, summary, label, select, textarea, script, style, template, noscript, code, pre, svg, nav, form, " +
  "astro-island, [role=tab], [contenteditable], [data-term], [data-no-terms]";

// Where text is marked: the page itself, the sheets that open over it and the bar at the top
const ROOTS = "main, dialog, site-status";

// The first mention of a term in each of these can be reached with the keyboard; the rest are for the pointer
const PART = "[data-panel], dd, article, dialog, main, site-status";

function markTerms(root: Element) {
  if (root.closest(SKIP)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => {
    if (node instanceof Element) return node.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
    return NodeFilter.FILTER_ACCEPT;
  });
  // Collected first, as marking one changes what the walker is walking
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);

  for (const text of texts) {
    const pieces = splitTerms(text.data);
    if (!pieces.some((piece) => typeof piece !== "string")) continue;
    const part = text.parentElement?.closest(PART);
    const marked = document.createDocumentFragment();
    for (const piece of pieces) {
      if (typeof piece === "string") {
        marked.append(piece);
        continue;
      }
      const first = !part?.querySelector(`[tabindex][data-term="${piece.id}"]`) && !marked.querySelector(`[tabindex][data-term="${piece.id}"]`);
      // Not a <button>: that is laid out as one box, so a full stop after it could fall onto the next line
      const mention = document.createElement("span");
      if (first) {
        mention.setAttribute("role", "button");
        mention.tabIndex = 0;
        mention.setAttribute("aria-haspopup", "dialog");
        mention.setAttribute("aria-describedby", definitionId(piece.id));
      }
      mention.dataset.term = piece.id;
      mention.textContent = piece.text;
      marked.append(mention);
    }
    // In a flex or grid container each piece would become an item of its own, so they are kept as one
    if (text.parentElement && /flex|grid/.test(getComputedStyle(text.parentElement).display)) {
      const whole = document.createElement("span");
      whole.appendChild(marked);
      text.replaceWith(whole);
    } else text.replaceWith(marked);
  }
}

// An icon that Glossary.astro has drawn, if there is one
const drawn = (selector: string) =>
  document.querySelector<HTMLTemplateElement>(`template${selector}`)?.content.cloneNode(true) ?? "";

const SHOW_AFTER = 200;
// Long enough to move the pointer from the word onto the tooltip, over another key term on the way
const HIDE_AFTER = 250;
const CHANGE_AFTER = 150;
const GAP = 8;

function watchTerms() {
  const tip = document.createElement("div");
  tip.className = "glossary-tip";
  // Not a "tooltip", which can't have a link in it. A mention is described by its definition (Glossary.astro).
  tip.setAttribute("role", "group");
  tip.dataset.noTerms = "";
  // In the top layer, so it is over an open sheet
  tip.popover = "manual";
  const name = document.createElement("strong");
  const definition = document.createElement("span");
  tip.appendChild(name);
  tip.appendChild(definition);
  // A real address, so it can be opened in a new tab, and still goes somewhere if there are no cards here yet
  const more = document.createElement("a");
  more.className = ICON_LINK;
  const words = document.createElement("span");
  words.className = ICON_LINK_TEXT;
  words.textContent = "Learn more";
  more.append(words, drawn("[data-term-arrow]"));
  tip.appendChild(more);

  let shown: HTMLElement | null = null;
  let seen = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The mention whose card was opened. It gets focus back when that closes, and doesn't need its tooltip again.
  let answered: HTMLElement | null = null;
  // Where the pointer was when a card opened. What the card then puts under it hasn't been pointed at.
  let resting: { x: number; y: number } | null = null;

  const place = () => {
    if (!shown) return;
    if (!shown.isConnected) return hide();
    // A word can be broken over two lines, so it is the first of its boxes that counts
    const word = shown.getClientRects()[0];
    if (!word || word.bottom < 0 || word.top > innerHeight) {
      // Reached with the keyboard, the word may still be on its way into view
      if (seen) hide();
      return;
    }
    seen = true;
    tip.style.visibility = "";
    const { width, height } = tip.getBoundingClientRect();
    const left = Math.min(Math.max(GAP, word.left + word.width / 2 - width / 2), document.documentElement.clientWidth - width - GAP);
    const above = word.top - height - GAP;
    tip.style.left = `${left}px`;
    tip.style.top = `${above >= GAP ? above : word.bottom + GAP}px`;
  };

  // Whether there is a card to open, other than the one the mention is on
  const hasMore = (mention: HTMLElement) => {
    const id = mention.dataset.term ?? "";
    const answers = mention.closest<HTMLElement>("[data-answers]")?.dataset.answers ?? "";
    return Boolean(cardFor(id)) && !answers.split(" ").includes(id);
  };

  const explain = (mention: HTMLElement) => {
    const id = mention.dataset.term ?? "";
    answered = mention;
    if (mention.tabIndex >= 0) mention.focus({ preventScroll: true });
    hide();
    // With nothing here to open it yet, it opens on the awards page
    if (!explainTerm(id)) location.assign(cardAddress(id));
  };

  const show = (mention: HTMLElement) => {
    clearTimeout(timer);
    const term = glossaryTerm(mention.dataset.term);
    if (!term || shown === mention) return;
    hide();
    // With the icon that stands for it, if it has one
    name.replaceChildren(drawn(`[data-term-icon="${term.id}"]`), term.term);
    definition.textContent = term.definition;
    tip.setAttribute("aria-label", term.term);
    more.href = cardAddress(term.id);
    more.setAttribute("aria-label", `Learn more about what ${/^[aeiou]/i.test(term.term) ? "an" : "a"} ${term.term} is`);
    more.hidden = !hasMore(mention);
    // Beside the word when that is in a dialog, as everything outside an open one can't be pointed at
    (mention.closest("dialog, [role=dialog]") ?? document.body).appendChild(tip);
    tip.style.visibility = "hidden";
    tip.showPopover();
    shown = mention;
    seen = false;
    place();
  };

  function hide() {
    clearTimeout(timer);
    if (!shown) return;
    shown = null;
    if (tip.isConnected) tip.hidePopover();
    tip.remove();
  }

  const mentionAt = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLElement>("[data-term]") : null;
  const later = (action: () => void, wait: number) => {
    clearTimeout(timer);
    timer = setTimeout(action, wait);
  };

  document.addEventListener("pointerover", (event) => {
    if (event.pointerType === "touch") return;
    if (resting && Math.hypot(event.clientX - resting.x, event.clientY - resting.y) < 3) return;
    resting = null;
    const mention = mentionAt(event.target);
    if (mention) answered = null;
    if (mention && mention === shown) clearTimeout(timer);
    else if (mention) later(() => show(mention), shown ? CHANGE_AFTER : SHOW_AFTER);
    else if (shown && tip.contains(event.target as Node)) clearTimeout(timer);
    else later(hide, HIDE_AFTER);
  });
  document.documentElement.addEventListener("pointerleave", () => later(hide, HIDE_AFTER));

  document.addEventListener("focusin", (event) => {
    const mention = mentionAt(event.target);
    if (mention && mention !== answered && mention.matches(":focus-visible")) show(mention);
  });
  document.addEventListener("focusout", (event) => {
    const to = event.relatedTarget as Node | null;
    if (!shown || (event.target !== shown && event.target !== more)) return;
    if (to !== shown && !tip.contains(to)) hide();
  });

  // Pressing the link leaves focus where it is, so that the tooltip is still there to be pressed
  more.addEventListener("mousedown", (event) => event.preventDefault());
  more.addEventListener("click", (event) => {
    if (!shown || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    resting = { x: event.clientX, y: event.clientY };
    explain(shown);
  });

  // A tap shows it, and a tap anywhere else puts it away. A mention inside something that is pressed for
  // another reason leaves the tap to that.
  document.addEventListener("click", (event) => {
    const mention = mentionAt(event.target);
    if (mention && !mention.closest("a, button, [data-opens-round]")) {
      // A press that no pointer made is a screen reader's, which has read the definition out already
      if (event.detail === 0 && hasMore(mention)) explain(mention);
      else show(mention);
    } else if (!tip.contains(event.target as Node)) hide();
  });

  // Escape puts away the tooltip first, and only then the sheet it is over
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || !shown) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      hide();
    },
    true,
  );

  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab") answered = null;
    const mention = event.target instanceof HTMLElement && event.target.matches("[data-term][role=button]") ? event.target : null;
    // It is a button: pressing it opens the card
    if (mention && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (hasMore(mention)) explain(mention);
      else show(mention);
      return;
    }
    // The tooltip is at the end of the page, so Tab is taken to its link and back by hand
    if (event.key !== "Tab" || !shown || more.hidden) return;
    if (mention === shown && !event.shiftKey) {
      event.preventDefault();
      more.focus();
    } else if (event.target === more) {
      // From the word, Tab then goes on to what is after it
      if (event.shiftKey) event.preventDefault();
      shown.focus({ preventScroll: true });
    }
  });
  document.addEventListener("scroll", place, { capture: true, passive: true });
  window.addEventListener("resize", place);
}

export function startGlossary() {
  watchTerms();
  // EmDash's visual editing reads the page's text back, so it is left as it was written
  if (new URLSearchParams(location.search).has("_edit")) return;

  for (const root of document.querySelectorAll(ROOTS)) markTerms(root);
  // A sheet's content arrives when it is opened
  new MutationObserver((changes) => {
    const added = new Set<Element>();
    for (const { addedNodes } of changes) {
      for (const node of addedNodes) {
        if (node instanceof Element && node.isConnected && node.closest(ROOTS)) added.add(node);
      }
    }
    added.forEach(markTerms);
  }).observe(document.body, { childList: true, subtree: true });
}
