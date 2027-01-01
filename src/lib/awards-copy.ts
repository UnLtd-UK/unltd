import copy from "../data/awards-page.json";

// The awards page's own words, and its drawers' and dialogs': headings, descriptions, and the links in them. They are in
// data/awards-page.json, and everything that shows one takes it from here, so that they can move to a singleton
// in EmDash once it has those. It is laid out for that: a group of fields for each part of the page, each of them text
// or a list of records of text, named as EmDash names fields.
//
// What is worked out isn't in there (a Round's name and status, dates and counts), and neither are the names of the
// controls. The key terms' names and definitions are in EmDash's Glossary collection.
//
// In the text, [words](address) is a link where it is shown with `withLinks` (components/awards/linked-text.tsx), and
// {name} is where something worked out goes (`fill`).

export const COPY = copy;

/** Puts what is worked out into a text: fill("Every applicant hears back by {date}", { date }). */
export const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder);
