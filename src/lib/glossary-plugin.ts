import fs from "node:fs";
import { parseEnv } from "node:util";
import { EmDashClient } from "emdash/client";

// Reads the key terms from EmDash's Glossary collection for `virtual:glossary`, which lib/glossary.ts takes them from.
// They are needed in the browser as well as on the server, and as soon as a page's code runs, so they are read
// once when the site is built (or `astro dev` starts) and are part of its code. An edit shows after the next build.

const ID = "virtual:glossary";

// The terms the site's code knows by their slugs: their icons, their cards and the names of the stages. A build
// without one of them would have empty names in it, so it stops and says so, and the site stays as it was.
const NEEDED = [
  "award",
  "grant",
  "programme",
  "round",
  "panel",
  "round-stage",
  "application-stage",
  "review-stage",
  "panel-stage",
  "decision-stage",
  "social-entrepreneur",
  "social-venture",
];

// From the environment, or the local files that Node doesn't read by itself. This is what resolveEnvVar (env.ts) does, but that
// imports a module as it runs, which isn't possible any more once Astro has loaded its config.
function envVar(key: string): string | undefined {
  const fromFiles = [".dev.vars", ".env.local", ".env"]
    .filter((file) => fs.existsSync(file))
    .map((file) => parseEnv(fs.readFileSync(file, "utf8"))[key]);
  return [process.env[key], ...fromFiles].map((value) => value?.trim()).find(Boolean);
}

async function fetchGlossary(dev: boolean) {
  const baseUrl = envVar("EMDASH_URL") ?? (dev ? "http://localhost:4321" : "");
  if (!baseUrl) throw new Error("EMDASH_URL is required to read the glossary (the EmDash site to read from).");
  const token = envVar("EMDASH_TOKEN");
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(baseUrl);
  const client = new EmDashClient({ baseUrl: baseUrl.replace(/\/$/, ""), token, devBypass: !token && isLocal });

  const text = (value: unknown) => String(value ?? "").trim();
  const terms: { id: string; term: string; plural: string; definition: string }[] = [];
  for await (const { slug, data } of client.listAll("glossary", { status: "published", limit: 100 })) {
    terms.push({ id: text(slug), term: text(data.title), plural: text(data.plural), definition: text(data.definition) });
  }
  const missing = NEEDED.filter((id) => !terms.some((entry) => entry.id === id && entry.term && entry.definition));
  if (missing.length > 0) {
    throw new Error(`The Glossary in EmDash has no published term with the slug ${missing.map((id) => `"${id}"`).join(", ")}.`);
  }
  // In the same order in every build
  terms.sort((a, b) => a.id.localeCompare(b.id, "en-GB"));
  console.log(`Loaded ${terms.length} glossary terms from EmDash (${baseUrl})`);
  return terms;
}

export function glossaryFromEmDash() {
  let dev = false;
  let loading: ReturnType<typeof fetchGlossary> | undefined;
  return {
    name: "glossary-from-emdash",
    config(_config: unknown, { command }: { command: string }) {
      dev = command === "serve";
    },
    resolveId(id: string) {
      if (id === ID) return `\0${ID}`;
    },
    async load(id: string) {
      if (id !== `\0${ID}`) return;
      // The server and the browser's code each ask for it. One that failed is tried again.
      loading ??= fetchGlossary(dev).catch((error) => {
        loading = undefined;
        throw error;
      });
      return `export default ${JSON.stringify(await loading)};`;
    },
  };
}
