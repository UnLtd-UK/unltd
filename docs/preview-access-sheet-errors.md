# Preview: "This award could not be loaded"

An open investigation. On the branch preview (`https://feature-jan-2027.unltd.workers.dev`), pressing an
award, grant, programme or round sometimes opens the drawer with "This <thing> could not be loaded."
It is intermittent. It has not been seen on the live site.

## What is known

- The whole preview host sits behind Cloudflare Access. A request with no session gets a `302` to
  `https://unltd.cloudflareaccess.com/cdn-cgi/access/login/<host>` (checked with `curl`, for `/` and for
  `/award-sheet/<slug>`). `https://unltd.org.uk` has no Access and returns `200`.
- The drawer loads its content with a background `fetch` to `/award-sheet/<slug>`, `/grant-sheet/<slug>`
  or `/programme-sheet/<slug>` (see `#load` in `src/components/awards/sheet/Sheet.astro`).
- The failing console output (Safari) is the Access redirect being refused, not a server error:

  ```
  Origin https://feature-jan-2027.unltd.workers.dev is not allowed by Access-Control-Allow-Origin. Status code: 200
  Fetch API cannot load https://unltd.cloudflareaccess.com/cdn-cgi/access/login/feature-jan-2027.unltd.workers.dev?... &redirect_url=%2Faward-sheet%2Ffuture-pathways-scaling-up-award due to access control checks.
  ```

  A `fetch` cannot follow a redirect to another origin that sends no CORS headers, so it fails and the drawer
  shows its error. A normal page navigation to the same address would just show the login page.
- The sheet endpoints themselves are fine. Every award, grant and programme fragment (17 of them, 4 requests
  each) returned `200` with the full content in about 0.5 to 1 second on a local dev server in drafts mode.
- The Access redirect response is `no-store`, so a browser cache of an old redirect is not the cause.

## What is not known

Why a person who is signed in sometimes has the request treated as signed out. The Access session length is
already a week, so a plain expiry does not explain it by itself.

## Ideas to check

1. **Access logs.** Cloudflare Zero Trust, Logs, Access: look for login or denied events on the preview host at
   the times people hit the error. Check which Access application covers `*.unltd.workers.dev` and what its
   session duration is. A Worker's built-in workers.dev Access policy may have its own session length.
2. **Does the failing request carry a `CF_Authorization` cookie?** In Safari's Web Inspector, Network tab,
   open the failed `/award-sheet/...` request and look at its request headers. If the cookie is missing, the
   browser is not keeping or sending it (Safari's tracking prevention is a candidate).
3. **Which browsers.** Ask who sees it, in which browser, and whether it happens in Chrome.
4. **Which hostnames.** The cookie is per host. Confirm everyone opens exactly
   `feature-jan-2027.unltd.workers.dev` and not another preview address, then follows a link from there.
5. **A bypass for the fragments.** Last resort: an Access policy that lets `/award-sheet/*`, `/grant-sheet/*`
   and `/programme-sheet/*` through. Not recommended while the preview shows unpublished drafts, because
   those paths would then be public.

## What has been done

- `Sheet.astro` now fetches with `redirect: "manual"`. A redirect to a login page shows up as an opaque
  redirect, and the drawer then opens the item's own page (`/awards/<slug>` and so on). That page signs the
  person in again, so they land on the content instead of a dead end. It does not stop the redirect from
  happening; it only recovers from it. Commit `ff3a0753`.

## When it is solved

Record the cause here. If it was an Access setting, say which one was changed.
