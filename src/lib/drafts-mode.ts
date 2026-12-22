// A drafts mode for local development, to see what entries look like before they are published:
//
//   pnpm dev:draft
//
// It adds the draft entries (never-published ones) to every list and lookup, as if they were published
// (see lib/drafts.ts for what is read on demand, and createEmDashClient in lib/emdash.ts for what is read
// at build time). It is only ever on in `astro dev`, so a build can never include a draft. An edit that is
// waiting to be published on an entry that is already live is not shown: EmDash keeps those private, and
// shows them through its preview links.
export const includeDrafts = Boolean(import.meta.env?.DEV) && import.meta.env?.EMDASH_DRAFTS === "1";
