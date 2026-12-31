/**
 * How long on-demand CMS pages are cached (astro.config.mjs enables Cloudflare
 * route caching). EmDash also purges a page when its content is saved or
 * published, so this is only the fallback for anything not purged: the header
 * and footer come from the build. It is set on found pages only,
 * so a 404 is never cached and a page published later shows straight away.
 */
export const CMS_PAGE_CACHE = { maxAge: 600, swr: 3600 } as const;

/** For a page that says something which depends on the time, such as whether a round is open: a minute, and not ten. */
export const TIMED_PAGE_CACHE = { maxAge: 60 } as const;
