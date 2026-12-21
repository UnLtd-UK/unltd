// A drafts mode, to see what entries look like before they are published:
//
//   pnpm dev:draft                 locally
//   PREVIEW_DRAFTS (see below)     in the preview of a branch
//
// It adds the draft entries (never-published ones) to every list and lookup, as if they were published
// (see lib/drafts.ts for what is read on demand, and createEmDashClient in lib/emdash.ts for what is read
// at build time). It is on in `astro dev` with EMDASH_DRAFTS=1, and in a preview build of a branch that
// the preview workflow lists (.github/workflows/deploy-preview.yml): astro.config.mjs only sets
// __PREVIEW_DRAFTS__ when WORKER_NAME is set too, and only a preview build sets that, so the production
// build can never include a draft. An edit that is waiting to be published on an entry that is already
// live is not shown: EmDash keeps those private, and shows them through its preview links.
export const includeDrafts =
  (Boolean(import.meta.env?.DEV) && import.meta.env?.EMDASH_DRAFTS === "1") ||
  (typeof __PREVIEW_DRAFTS__ !== "undefined" && __PREVIEW_DRAFTS__);
