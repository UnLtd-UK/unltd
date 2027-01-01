// <criteria-compare>: compares eligibility criteria side by side, in the award sheet.
//
// It is given the things that can be compared as JSON in `data-columns` (each a
// title and rows of label and requirement) and which one the sheet is showing in
// `data-current` (an optional `data-note`, said under the summary, and `data-empty`, what a column without a criterion says; N/A by default). Chips for
// the others add and take away columns, in groups: the ones that can be applied for now, the ones that will be, and the
// past ones, which are folded away until they are asked for. What matters in a comparison is where the columns differ, so those criteria come first and the
// ones that are the same in every column are folded away. Nothing is compared
// until a chip is chosen: the markup inside [data-compare-default] shows until then.
//
// A criterion sits beside its values when this element is wide enough for them
// (it sets data-beside, and the classes below read it through the group/cmp
// variant), and above them when it is not. The sheet's width is no guide, as
// the panel only gets part of it.
//
// The markup, which EligibilityCompare.astro renders:
//   [data-compare-controls]  hidden until this script runs, holds [data-compare-chips]
//   [data-compare-output]    where the comparison is drawn
//   [data-compare-default]   what shows when nothing is being compared
//   template[data-icon]      the icons used here (check, x, plus, caret-right), rendered by the server

import { PRESS } from "../../../lib/actions";
import { applyStatus, currentTime, type ApplyWindow } from "../../../lib/site-status";

type Row = { label: string; requirement: string };
type Column = { slug: string; title: string; rows: Row[]; windows?: ApplyWindow[]; endsAt?: string };
type Criterion = { label: string; values: string[]; differs: boolean };

/** The width each column of values gets, and the least the criterion beside them needs, in rem. */
const COLUMN_REM = 8;
const LABEL_REM = 14;

const normalise = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text?: string) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
};

const chip =
    `inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-left text-sm font-medium ${PRESS}`;
const chipOff = "border-border bg-action text-foreground";
const chipOn = "border-highlight bg-primary text-primary-foreground hover:bg-primary-hover";
const groupName = "text-sm font-semibold text-muted-foreground";

/** Whether something can be applied for now, will be, or neither. A round that is full is still one that is on. */
const hasEnded = ({ endsAt }: Column, now: Date) => endsAt !== undefined && now >= new Date(endsAt);
const whenOf = (column: Column, now: Date) => {
    const { windows = [] } = column;
    if (hasEnded(column, now)) return "past";
    if (windows.some(({ opens, closes }) => now >= new Date(opens) && now <= new Date(closes))) return "open";
    return applyStatus(windows, now).kind === "upcoming" ? "soon" : "past";
};

class CriteriaCompare extends HTMLElement {
    #columns: Column[] = [];
    #current = "";
    #selected: string[] = [];
    #output!: HTMLElement;
    #default!: HTMLElement;
    #chips!: HTMLElement;

    connectedCallback() {
        try {
            this.#columns = JSON.parse(this.dataset.columns ?? "[]") as Column[];
        } catch {
            return;
        }
        this.#current = this.dataset.current ?? "";
        const controls = this.querySelector<HTMLElement>("[data-compare-controls]");
        this.#chips = this.querySelector<HTMLElement>("[data-compare-chips]")!;
        this.#output = this.querySelector<HTMLElement>("[data-compare-output]")!;
        this.#default = this.querySelector<HTMLElement>("[data-compare-default]")!;
        const others = this.#columns.filter((column) => column.slug !== this.#current);
        // Only the criteria of this one, so there is nothing to compare with
        if (!controls || !this.#columns.some((column) => column.slug === this.#current) || others.length === 0) return;

        const now = currentTime();
        const groups = { open: [] as Column[], soon: [] as Column[], past: [] as Column[] };
        for (const column of others) groups[whenOf(column, now)].push(column);
        if (groups.open.length > 0) this.#addGroup("Open now", groups.open);
        if (groups.soon.length > 0) this.#addGroup("Opening soon", groups.soon);
        if (groups.past.length > 0) this.#addPast(groups.past);
        controls.hidden = false;
        new ResizeObserver(() => this.#fit()).observe(this);
    }

    #addGroup(name: string, columns: Column[]) {
        const group = el("div", "flex flex-col gap-2");
        group.append(el("p", groupName, name), this.#chipsFor(name, columns));
        this.#chips.append(group);
    }

    /** The ones that can't be applied for, folded away so that they are only compared with on purpose. */
    #addPast(columns: Column[]) {
        const kind = this.dataset.kind ?? "Award";
        // One that has never been in a round isn't past, unless it is a programme that has ended
        const now = currentTime();
        const past = columns.every((column) => (column.windows ?? []).length > 0 || hasEnded(column, now));
        const name = past ? `Past ${kind}s` : `Past ${kind}s and others with no Round planned`;
        const details = el("details", "group/past");
        const summary = el(
            "summary",
            `inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-border bg-action px-3 py-1.5 text-sm font-medium [&::-webkit-details-marker]:hidden ${PRESS}`,
        );
        const caret = el("span", "inline-flex text-highlight transition-transform group-open/past:rotate-90 motion-reduce:transition-none");
        caret.append(this.#icon("caret-right"));
        summary.append(caret, el("span", "", name));
        const chips = this.#chipsFor(name, columns);
        chips.classList.add("pt-3");
        details.append(summary, chips);
        this.#chips.append(details);
    }

    #chipsFor(name: string, columns: Column[]) {
        const list = el("div", "flex flex-wrap gap-2");
        list.setAttribute("role", "group");
        list.setAttribute("aria-label", `Compare with: ${name}`);
        for (const column of columns) {
            const button = el("button", `${chip} ${chipOff}`);
            button.type = "button";
            button.dataset.slug = column.slug;
            button.setAttribute("aria-pressed", "false");
            button.append(this.#icon("plus"), el("span", "", column.title));
            button.addEventListener("click", () => this.#toggle(column.slug));
            list.append(button);
        }
        return list;
    }

    /** Puts criteria beside their values only when there is room for both. */
    #fit() {
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const needed = (LABEL_REM + this.#shown().length * COLUMN_REM) * rem;
        this.toggleAttribute("data-beside", this.clientWidth >= needed);
    }

    #icon(name: "check" | "x" | "plus" | "caret-right") {
        const template = this.querySelector<HTMLTemplateElement>(`template[data-icon=${name}]`);
        return (template?.content.cloneNode(true) as DocumentFragment | undefined) ?? document.createDocumentFragment();
    }

    #toggle(slug: string) {
        this.#selected = this.#selected.includes(slug) ? this.#selected.filter((item) => item !== slug) : [...this.#selected, slug];
        for (const button of this.#chips.querySelectorAll<HTMLButtonElement>("button")) {
            const on = this.#selected.includes(button.dataset.slug ?? "");
            button.setAttribute("aria-pressed", String(on));
            button.className = `${chip} ${on ? chipOn : chipOff}`;
            // A tick when it is in the comparison, a plus when it can be added
            button.firstElementChild?.replaceWith(this.#icon(on ? "check" : "plus"));
        }
        this.#render();
    }

    /** The columns on show: this one, then the others in the order they were added. */
    #shown() {
        const bySlug = new Map(this.#columns.map((column) => [column.slug, column]));
        return [this.#current, ...this.#selected].flatMap((slug) => bySlug.get(slug) ?? []);
    }

    /** One entry per criterion any column has, in the order they first appear. */
    #criteria(columns: Column[]): Criterion[] {
        const labels = new Map<string, string>();
        for (const column of columns) {
            for (const row of column.rows) if (!labels.has(normalise(row.label))) labels.set(normalise(row.label), row.label);
        }
        return [...labels].map(([key, label]) => {
            const values = columns.map((column) => column.rows.find((row) => normalise(row.label) === key)?.requirement.trim() ?? "");
            return { label, values, differs: new Set(values.map(normalise)).size > 1 };
        });
    }

    #render() {
        const columns = this.#shown();
        const comparing = columns.length > 1;
        this.#default.hidden = comparing;
        this.#output.hidden = !comparing;
        this.#output.replaceChildren();
        this.#fit();
        if (!comparing) return;

        const criteria = this.#criteria(columns);
        const differing = criteria.filter((criterion) => criterion.differs);
        const same = criteria.filter((criterion) => !criterion.differs);
        const names = columns.map((column) => column.title);
        const grid = `grid-template-columns: repeat(${columns.length}, minmax(0, 1fr))`;

        // How alike they are at a glance: a tick for each criterion, lit where the columns differ
        const summary = el("div", "mb-6");
        const headline = el("p", "text-lg/7 font-bold text-foreground");
        headline.setAttribute("aria-live", "polite");
        headline.textContent =
            differing.length === 0
                ? `${names.join(" and ")} have the same criteria`
                : `${differing.length} of ${criteria.length} criteria differ`;
        const strip = el("div", "mt-3 flex h-5 gap-0.5");
        strip.setAttribute("aria-hidden", "true");
        for (const criterion of criteria) strip.append(el("span", `flex-1 rounded-xs ${criterion.differs ? "bg-highlight" : "bg-foreground/15"}`));
        summary.append(headline, strip);
        if (this.dataset.note) summary.append(el("p", "mt-3 text-sm/6 text-muted-foreground", this.dataset.note));
        this.#output.append(summary);

        // The columns' names, kept in view while the criteria scroll beneath them
        const head = el(
            "div",
            "sticky top-15 z-10 max-sm:top-20 -mx-2 mb-1 grid gap-4 bg-background/90 px-2 py-3 backdrop-blur-md group-data-[beside]/cmp:grid-cols-[minmax(0,1fr)_var(--values)]",
        );
        head.style.setProperty("--values", `${columns.length * COLUMN_REM}rem`);
        const titles = el("div", "grid gap-3");
        titles.setAttribute("style", grid);
        columns.forEach((column, index) => {
            titles.append(el("p", `border-b-2 pb-1.5 text-sm font-bold ${index === 0 ? "border-highlight text-foreground" : "border-border text-body"}`, column.title));
        });
        head.append(el("span", "hidden group-data-[beside]/cmp:block"), titles);
        this.#output.append(head);

        if (differing.length > 0) {
            const list = el("ul", "divide-y divide-border border-b border-border");
            for (const criterion of differing) list.append(this.#row(criterion, columns.length, grid, true));
            this.#output.append(list);
        }

        if (same.length > 0) {
            const details = el("details", "group mt-6");
            const summaryLine = el(
                "summary",
                "flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-body transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-details-marker]:hidden",
            );
            const caret = el("span", "inline-flex transition-transform group-open:rotate-90");
            caret.append(this.#icon("caret-right"));
            summaryLine.append(
                caret,
                el("span", "", differing.length === 0 ? `All ${same.length} criteria` : `${same.length} criteria are the same`),
            );
            const list = el("ul", "mt-3 divide-y divide-border border-y border-border");
            for (const criterion of same) list.append(this.#row(criterion, columns.length, grid, false));
            details.append(summaryLine, list);
            this.#output.append(details);
        }
    }

    // With little room the criterion sits above its values; with enough, beside them, under the columns' names
    #row(criterion: Criterion, count: number, grid: string, differs: boolean) {
        // The rail hangs in the gutter, so the values stay under their column's name
        const rail = "before:absolute before:inset-y-3.5 before:-left-4 before:w-1 before:rounded-full before:bg-highlight";
        const item = el("li", `relative grid gap-x-4 gap-y-2 py-3.5 group-data-[beside]/cmp:grid-cols-[minmax(0,1fr)_var(--values)] ${differs ? rail : ""}`);
        item.style.setProperty("--values", `${count * COLUMN_REM}rem`);
        item.append(el("p", "text-base/6 text-foreground", criterion.label));
        const values = el("div", "grid gap-3");
        values.setAttribute("style", grid);
        // The same in every column, so it is said once rather than repeated
        const shown = differs ? criterion.values : [criterion.values[0]];
        if (!differs) values.style.gridTemplateColumns = "minmax(0, 1fr)";
        for (const value of shown) values.append(this.#value(value, differs));
        item.append(values);
        return item;
    }

    #value(requirement: string, emphasise: boolean) {
        const cell = el("p", "flex items-start gap-1.5 text-sm/6");
        if (!requirement) {
            cell.className += " text-muted-foreground";
            cell.textContent = this.dataset.empty || "N/A";
        } else if (/^yes$/i.test(requirement)) {
            cell.className += ` font-bold ${emphasise ? "text-accent-text" : "text-body"}`;
            cell.append(this.#icon("check"), el("span", "", "Yes"));
        } else if (/^no$/i.test(requirement)) {
            cell.className += ` font-bold ${emphasise ? "text-foreground" : "text-body"}`;
            cell.append(this.#icon("x"), el("span", "", "No"));
        } else {
            cell.className += ` font-semibold ${emphasise ? "text-accent-text" : "text-body"}`;
            cell.textContent = requirement;
        }
        return cell;
    }
}

if (!customElements.get("criteria-compare")) customElements.define("criteria-compare", CriteriaCompare);
