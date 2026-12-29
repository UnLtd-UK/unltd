# Preview: "This award could not be loaded"

The cause was found and the setting behind it changed on 29 December 2026. Still to confirm: that a person who
signs in to the preview now stays signed in.

On the branch preview (`https://feature-jan-2027.unltd.workers.dev`), pressing an award, grant, programme or
round sometimes opened the drawer with "This <thing> could not be loaded." Since commit `ff3a0753` the same
problem shows as the drawer opening, the whole page reloading, and the drawer sliding in again. It cannot
happen on the live site, which has no Cloudflare Access.

## The cause

The previews used the Access policy "UnLtd Employees". Its session duration is `0s`, which Cloudflare describes
as an immediate timeout. A policy's session duration takes precedence over the application's, so the week set on
the "Branch previews (workers.dev)" application was ignored and people were sent to sign in again within minutes.
The Access log for 29 December shows one person signing in to the preview 19 times, about 85 seconds apart (the
median).

See [Access session durations](https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/).

## The fix

"UnLtd Employees" was shared by 8 applications, so it was left as it is. "Branch previews (workers.dev)" now uses
a copy of it, "UnLtd Employees (previews, 7 days)", which lets the same people in (anyone with an `unltd.org.uk`
address) and has a session of a week (`168h`). That application covers `feature-*`, `fix-*` and `chore-*` on
`unltd.workers.dev`.

To undo it, put "UnLtd Employees" back on "Branch previews (workers.dev)" and delete the copy.

The other 7 applications still use the `0s` policy, including "All preview URLs". "Big Issue Invest Employees",
which 2 of them also use, is set to `0s` too. If who may see the previews changes, change both policies.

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

## What not to do

Do not add an Access policy that lets `/award-sheet/*`, `/grant-sheet/*`, `/programme-sheet/*` and `/round-sheet/*`
through. The preview shows unpublished drafts, so those paths would then be public.

## What has been done

- `Sheet.astro` now fetches with `redirect: "manual"`. A redirect to a login page shows up as an opaque
  redirect, and the drawer then opens the item's own page (`/awards/<slug>` and so on). That page signs the
  person in again, so they land on the content instead of a dead end. It does not stop the redirect from
  happening; it only recovers from it. Commit `ff3a0753`.
- The awards page now fetches its drawers just after it loads, while the sign-in is still fresh, so fewer of them
  should meet the redirect. It stops at the first redirect.
