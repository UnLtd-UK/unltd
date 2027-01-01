/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />
/// <reference types="@astrojs/cloudflare" />

// Set by astro.config.mjs: true only in a preview build whose branch shows drafts (see lib/drafts-mode.ts)
declare const __PREVIEW_DRAFTS__: boolean;
// Set by astro.config.mjs: the date `astro dev` or a preview build pretends it is, or "" (see lib/site-status.ts)
declare const __SITE_DATE__: string;

// The Worker's own types (.cloudflare/types) have an `Element` too, for HTMLRewriter, which merges with the
// browser's and hides its `append`. This puts the browser's back for the scripts that run there.
interface Element {
    append(...nodes: (Node | string)[]): void;
}

// The key terms, from EmDash's Glossary collection (see lib/glossary-plugin.ts)
declare module "virtual:glossary" {
    const glossary: { id: string; term: string; plural: string; definition: string }[];
    export default glossary;
}

// PostHog's snippet puts itself here once it has loaded, if the visitor allows it
interface Window {
    posthog?: import("posthog-js").PostHog;
}

// The static files' binding, which the Astro adapter adds, so cloudflare.config.ts doesn't declare it
declare namespace Cloudflare {
    interface Env {
        ASSETS: Fetcher;
    }
}
