/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />
/// <reference types="@astrojs/cloudflare" />

// Set by astro.config.mjs: true only in a preview build whose branch shows drafts (see lib/drafts-mode.ts)
declare const __PREVIEW_DRAFTS__: boolean;
// Set by astro.config.mjs: the date `astro dev` or a preview build pretends it is, or "" (see lib/site-status.ts)
declare const __SITE_DATE__: string;
