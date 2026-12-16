import type { AstroGlobal } from "astro";

import { parsePhosphorIcon, type PhosphorWeight } from "./phosphor-name";

type Context = Pick<AstroGlobal, "url" | "isPrerendered">;

const escapeAttribute = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * Adds what a page needs to an icon's SVG: the data-ph hook for the default
 * 1em size, the classes, and either an accessible name (title) or aria-hidden.
 */
export function decoratePhosphorSvg(svg: string, className = "", title?: string): string {
  if (!svg) return "";
  const a11y = title ? `role="img" aria-label="${escapeAttribute(title)}"` : 'aria-hidden="true"';
  return svg.replace("<svg ", `<svg data-ph ${a11y} class="${escapeAttribute(className)}" `);
}

// An icon never changes, so each is kept for as long as the Worker instance lives.
// Only the finished SVG is kept, never the pending promise: a Worker request that
// has ended can no longer settle a promise it started, so a later request waiting
// on that promise would fail, and the failure would stick for the whole instance.
const cache = new Map<string, string>();

/**
 * The SVG for a Phosphor icon, or "" if there is no such icon. Prerendered
 * pages read the file from the package. On-demand pages run in the Worker,
 * which reads the files written at build time (see src/pages/ph) from the
 * assets rather than bundling them. `astro dev` serves them from its own server.
 */
export function loadPhosphorIcon(context: Context, icon: string, defaultWeight: PhosphorWeight = "regular"): Promise<string> {
  const parsed = parsePhosphorIcon(icon, defaultWeight);
  if (!parsed) return Promise.resolve("");
  const { name, weight } = parsed;

  const key = `${weight}/${name}`;
  const cached = cache.get(key);
  if (cached !== undefined) return Promise.resolve(cached);

  return (async () => {
    const result =
      (context.isPrerendered ? await readFromPackage(weight, name) : "") ||
      (await fetchIcon(new URL(`/ph/${key}.svg`, context.url)));
    // Don't remember a failure: a missing file today may exist after the next deploy.
    if (result) cache.set(key, result);
    return result;
  })();
}

/** Phosphor names the files <name>.svg for regular and <name>-<weight>.svg for the rest. */
export const phosphorFileName = (weight: string, name: string) => (weight === "regular" ? `${name}.svg` : `${name}-${weight}.svg`);

async function readFromPackage(weight: PhosphorWeight, name: string): Promise<string> {
  try {
    const [fs, path] = await Promise.all([import("node:fs/promises"), import("node:path")]);
    const file = path.resolve("node_modules/@phosphor-icons/core/assets", weight, phosphorFileName(weight, name));
    const text = await fs.readFile(file, "utf8");
    return text.startsWith("<svg") ? text : "";
  } catch {
    return "";
  }
}

async function fetchIcon(url: URL): Promise<string> {
  try {
    const response = import.meta.env.DEV
      ? await fetch(url)
      : await (await import("cloudflare:workers")).env.ASSETS.fetch(url);
    if (!response.ok) return "";
    const text = await response.text();
    return text.startsWith("<svg") ? text : "";
  } catch {
    return "";
  }
}
