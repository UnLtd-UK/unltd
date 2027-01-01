import { defineConfig, envField, fontProviders } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import alpinejs from "@astrojs/alpinejs";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import cloudflare from "@astrojs/cloudflare";
import { cacheCloudflare } from "@astrojs/cloudflare/cache";
import fs from "node:fs";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";

import emdash from "emdash/astro";
import { d1, r2, sandbox } from "@emdash-cms/cloudflare";
import { cloudflareEmail } from "@emdash-cms/cloudflare/plugins";
import { formsPlugin } from "@emdash-cms/plugin-forms";

// Host of the EmDash site the build reads posts from (EMDASH_URL, as set in CI
// or .dev.vars). Post images are served from it, so astro:assets must be
// allowed to fetch from it.
function readEmdashHost() {
  let url = process.env.EMDASH_URL;
  if (!url) {
    try {
      url = fs.readFileSync(".dev.vars", "utf8").match(/^EMDASH_URL\s*=\s*(.+)$/m)?.[1];
    } catch {
      // no .dev.vars (e.g. in CI, where EMDASH_URL is set in the environment)
    }
  }
  try {
    return new URL(url.trim().replace(/^["']|["']$/g, "")).hostname;
  } catch {
    return null;
  }
}
const emdashHost = readEmdashHost();

// The date the site pretends it is, to see rounds and the like as they will be (see src/lib/site-status.ts).
// `astro dev` takes it from --date=2027-01-11, or DEV_DATETIME (in the environment or .env); a preview build
// from PREVIEW_DATE. Nothing else reads any of them, so the production build always has the real date.
// It is read when the server starts, so restart `astro dev` after changing it.
function readSiteDate() {
  let value;
  if (process.argv.includes("dev")) {
    value = process.argv.find((arg) => arg.startsWith("--date="))?.slice("--date=".length) ?? process.env.DEV_DATETIME;
    if (value === undefined && fs.existsSync(".env")) value = parseEnv(fs.readFileSync(".env", "utf8")).DEV_DATETIME;
  } else if (process.env.WORKER_NAME) {
    value = process.env.PREVIEW_DATE;
  }
  if (!value) return "";
  // A day on its own means midday, so that whatever opens that morning is open
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00` : value);
  if (Number.isNaN(date.getTime())) throw new Error(`Not a date: "${value}". Use 2027-01-11 or 2027-01-11T09:30.`);
  return date.toISOString();
}

// The "Newsletter sign-up" block of the Broadcasts plugin (src/broadcasts).
const signUp = fileURLToPath(new URL("./src/broadcasts/sign-up.ts", import.meta.url));

// Prerendered pages render in Node (prerenderEnvironment: "node" below), where
// the `cloudflare:workers` module EmDash's middleware imports doesn't exist.
// Stub it for that environment only; on-demand routes still run in workerd.
const stubCloudflareWorkersInPrerender = {
  name: "stub-cloudflare-workers-in-prerender",
  enforce: "pre",
  resolveId(id) {
    if (id === "cloudflare:workers" && this.environment?.name === "prerender") {
      return "\0stub:cloudflare-workers";
    }
  },
  load(id) {
    if (id === "\0stub:cloudflare-workers") {
      // The sandbox runner (registry plugins) also imports these classes and
      // `exports`; they are never used while prerendering.
      return "export const waitUntil = undefined; export const env = {}; export const exports = {}; export class RpcTarget {}; export class WorkerEntrypoint {}; export class DurableObject {}";
    }
  },
};

// Pages are prerendered in Node and read content over EmDash's HTTP API, so
// EmDash's request middleware has nothing to do there. Left in, it reads
// `Astro.request.headers` (warning on every page) and tries to open the D1
// binding, which only exists in workerd ("runtime init failed"). Replace it
// with a pass-through for the prerender environment only; on-demand routes
// (the admin, API and live content) keep the real middleware.
const EMDASH_MIDDLEWARE = new Set([
  "emdash/middleware",
  "emdash/internal/middleware/redirect",
  "emdash/internal/middleware/setup",
  "emdash/internal/middleware/auth",
  "emdash/internal/middleware/media-usage-write-fence",
  "emdash/internal/middleware/request-context",
]);
const skipEmdashMiddlewareInPrerender = {
  name: "skip-emdash-middleware-in-prerender",
  enforce: "pre",
  resolveId(id) {
    if (EMDASH_MIDDLEWARE.has(id) && this.environment?.name === "prerender") {
      return "\0stub:emdash-middleware";
    }
  },
  load(id) {
    if (id === "\0stub:emdash-middleware") {
      return "export const onRequest = (_context, next) => next(); export default onRequest;";
    }
  },
};

// Works around a bug in Astro 7.5.2: when the dev server restarts itself (Vite's own restart, which the
// Cloudflare plugin also asks for), the old server's `buildEnd` runs after the new one has loaded the fonts, and
// clears them. Every font file is then a 404, and later every page is an error ("No data was found for the
// --font-nunito family"). All `buildEnd` does in dev is that clearing, so it is left out there. Builds need
// it, as it copies the fonts to the output, and keep it. Try without this after upgrading Astro.
const keepFontsWhenDevRestarts = {
  name: "keep-fonts-when-dev-restarts",
  apply: "serve",
  configResolved({ plugins }) {
    const fonts = plugins.find(({ name }) => name === "astro:fonts");
    if (fonts) delete fonts.buildEnd;
  },
};

// https://astro.build/config
export default defineConfig({
  integrations: [alpinejs(), react(), sitemap({
    customSitemaps: ["https://unltd.org.uk/sitemap-dynamic.xml"],
    // The icon files (src/pages/ph) are not pages, the email preview is only for
    // editors, and the newsletter confirm and unsubscribe pages are reached from
    // links in emails.
    filter: (page) => {
      const { pathname } = new URL(page);
      return !pathname.startsWith("/ph/")
        && !page.includes("/email-preview")
        && !/\/newsletters\/(confirm|unsubscribe)$/.test(pathname);
    },
  }), emdash({
    database: d1({ binding: "DB" }),
    storage: r2({ binding: "MEDIA" }),
    // Runs registry plugins in isolated Worker Loader sandboxes. Needs the
    // LOADER binding (Workers paid plan) in cloudflare.config.ts.
    sandboxRunner: sandbox(),
    // Uses the `EMAIL` send_email binding in cloudflare.config.ts. The sender domain
    // must be onboarded for Cloudflare Email Sending.
    plugins: [
      cloudflareEmail({
        from: { email: "cms@unltd.org.uk", name: "UnLtd CMS" },
        replyTo: "digital@unltd.org.uk",
      }),
      formsPlugin({
        optional: { defaultSpamProtection: "turnstile" }
      }),
      { id: "broadcasts-sign-up", version: "1.0.0", format: "native", entrypoint: signUp, componentsEntry: signUp },
    ],
    admin: {
      hiddenNavItems: ["comments", "widgets"],
    },
    // Public HTML is the same for everyone, so Cloudflare's route cache keeps
    // working; editors get an "Edit" pill that opens an uncached `?_edit` view
    // with the visual-editing toolbar. The default ("server") injects the toolbar
    // only on uncached responses, so behind the cache it comes and goes.
    toolbar: "client",
    // Several editors can work on the same entry at once. Needs the
    // EMDASH_ROOMS Durable Object binding (development and production, in
    // cloudflare.config.ts);
    // without it the editor uses single-editor mode with edit locks.
    coEditing: true,
    // Previews and local dev share the production database, so they must not
    // migrate it: "check" serves a 503 instead of running migrations when the
    // database is behind the code. Production applies them ("auto"). The deployed
    // Workers get their mode from EMDASH_MIGRATIONS_MODE in cloudflare.config.ts.
    migrations: { runtime: "auto", dev: "check" },
  })],
  site: 'https://unltd.org.uk',
  trailingSlash: 'never',
  // Output stays fully static by default; @astrojs/cloudflare only adds
  // on-demand rendering capability for routes that opt in via
  // `export const prerender = false` (EmDash's own routes do).
  // The Worker (bindings, domains, cron) is configured in cloudflare.config.ts.
  // prerenderEnvironment stays "node" (not the adapter's default "workerd")
  // because existing build-time code (src/lib/generate-application-pdf.ts)
  // uses Node's fs/path APIs, which the workerd sandbox doesn't support.
  // cloudflare.config.ts enables nodejs_compat, which EmDash needs.
  adapter: cloudflare({
    prerenderEnvironment: "node",
  }),
  env: {
    schema: {
      // Newsletter sign-up (see docs/newsletter.md). All optional so workers
      // without them (e.g. branch previews) return a graceful 503 from the
      // newsletter API instead of failing schema validation.
      RESEND_API_KEY: envField.string({ context: "server", access: "secret", optional: true }),
      RESEND_SEGMENT_ID: envField.string({ context: "server", access: "secret", optional: true }),
      RESEND_TOPIC_IDS: envField.string({ context: "server", access: "secret", optional: true }),
      NEWSLETTER_FROM: envField.string({ context: "server", access: "secret", optional: true }),
      NEWSLETTER_TOKEN_SECRET: envField.string({ context: "server", access: "secret", optional: true }),
      TURNSTILE_SECRET_KEY: envField.string({ context: "server", access: "secret", optional: true }),
      // Public Turnstile site key; baked into the static HTML at build time.
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({ context: "client", access: "public", optional: true }),
    },
  },
  // Route caching for on-demand pages (the blog and CMS pages). Cloudflare's
  // cache keeps repeat visits fast. EmDash tags each response with the content it
  // read and purges those tags when content is saved or published, so edits show
  // up without a rebuild. Pages set their own fallback lifetime (src/lib/route-cache.ts).
  cache: {
    provider: cacheCloudflare(),
  },
  vite: {
    // Drafts show only in a preview build (WORKER_NAME is only set for those) that asks for them, never in
    // the production build: see src/lib/drafts-mode.ts
    define: {
      __PREVIEW_DRAFTS__: JSON.stringify(Boolean(process.env.WORKER_NAME) && process.env.PREVIEW_DRAFTS === "1"),
      __SITE_DATE__: JSON.stringify(readSiteDate()),
    },
    plugins: [
      tailwindcss(),
      stubCloudflareWorkersInPrerender,
      skipEmdashMiddlewareInPrerender,
      keepFontsWhenDevRestarts,
    ],
    ssr: {
      noExternal: ['react', 'react-dom']
    }
  },
  image: {
    // Allows astro:assets <Image>/<Picture> to fetch, resize and reformat
    // remote images at build time instead of passing them through unprocessed:
    // images served by the EmDash site.
    domains: emdashHost ? [emdashHost] : [],
  },
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Nunito",
      cssVariable: "--font-nunito",
      weights: ["200 1000"],
      styles: ["normal", "italic"],
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Unbounded",
      cssVariable: "--font-unbounded",
      weights: ["200 900"],
      styles: ["normal"],
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Caveat",
      cssVariable: "--font-caveat",
      weights: ["400 700"],
      styles: ["normal"],
      fallbacks: ["cursive"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Outfit",
      cssVariable: "--font-outfit",
      weights: ["100 900"],
      styles: ["normal"],
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Inter",
      cssVariable: "--font-inter",
      weights: ["100 900"],
      styles: ["normal", "italic"],
      fallbacks: ["sans-serif"],
    },
  ],
  // CSP disabled: Alpine.js requires unsafe-eval (uses new Function() for expressions),
  // which is incompatible with Astro 6's hash-based CSP. Migrating to @alpinejs/csp
  // would be needed to re-enable this. See: https://alpinejs.dev/essentials/csp
});