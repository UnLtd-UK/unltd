# UnLtd

The UnLtd website, built with [Astro](https://astro.build) and deployed to Cloudflare Workers. All editable content lives in [EmDash](https://emdashcms.com), the CMS that runs alongside the site (admin at `/_emdash/admin`). Most of the site is static: it reads content from EmDash's HTTP API when it builds, so published changes appear on the next deploy. The blog, pages, resources and contact (email) pages are rendered on demand, so they update without a rebuild.

## EmDash links

| What | URL |
| ---- | --- |
| Admin | https://unltd.org.uk/_emdash/admin |
| MCP server | https://unltd.org.uk/_emdash/api/mcp |

The MCP server is for connecting an AI client (such as VS Code) to the CMS. Sign-in uses OAuth, and the connection reads and writes the same content as the admin. Locally, `astro dev` serves both at `http://localhost:4321/_emdash/...`.

## Content

| Content                    | EmDash collection(s)                 | Loaded by                                            |
| -------------------------- | ------------------------------------ | ---------------------------------------------------- |
| Pages                      | `pages`                              | [src/lib/pages-runtime.ts](src/lib/pages-runtime.ts) (on demand; menus use [src/data/pages.ts](src/data/pages.ts)) |
| Blog posts                 | `posts` (+ `tag` taxonomy, bylines)  | [src/lib/posts-runtime.ts](src/lib/posts-runtime.ts) (on demand; the home page uses [src/data/posts.ts](src/data/posts.ts)) |
| Resources                  | `resources`                          | [src/lib/resources-runtime.ts](src/lib/resources-runtime.ts) (on demand; the application PDFs use [src/data/resources.ts](src/data/resources.ts)) |
| Newsletters                | `newsletters`                        | [src/lib/newsletters-runtime.ts](src/lib/newsletters-runtime.ts) (on demand; the archive is `/newsletters`) |
| Programmes and services    | `programmes`, `services`             | [src/data/programmes.ts](src/data/programmes.ts)     |
| Awards                     | `products`, `grants`, `programmes`, `services` | [src/lib/awards-runtime.ts](src/lib/awards-runtime.ts) (on demand) |
| Award rounds               | `rounds`, `application_routes`       | [src/lib/rounds-runtime.ts](src/lib/rounds-runtime.ts) (on demand) and [src/data/siteStatus.ts](src/data/siteStatus.ts) (the status bar, at build time) |
| Application forms and PDFs | `applications`, `sections`, `fields` | [src/data/applications.ts](src/data/applications.ts) |
| Award panels               | `panels`, `people`, `social_entrepreneurs` | [src/lib/panels-runtime.ts](src/lib/panels-runtime.ts) (on demand; saving a panel or anyone on it refreshes the page) |
| People and teams           | `people`, `teams`, `organisations`   | [src/data/people.ts](src/data/people.ts)             |
| FAQs                       | `faqs`                               | [src/data/faq.ts](src/data/faq.ts)                   |
| Key terms                  | `glossary`                           | [src/lib/glossary-plugin.ts](src/lib/glossary-plugin.ts) (at build time) |
| Emails (contact pages)     | `forms`                              | [src/lib/emails-runtime.ts](src/lib/emails-runtime.ts) (on demand; the menu uses [src/data/forms.ts](src/data/forms.ts)) |

The home page content is not in EmDash; edit [src/data/home.ts](src/data/home.ts). The shared EmDash client is in [src/lib/emdash.ts](src/lib/emdash.ts).

The `/awards` timeline shows every published product (with a grant, a programme and a round). The round owns the shared application limit and dates. How full it is (**Capacity filled** on a round in EmDash) is one of five steps, a quarter at a time and then full, as the applications are counted in the CRM, which the site can't read: pick the next step when it is passed. "100% (full)" closes the round to applications ([round-fill.ts](src/lib/round-fill.ts)). Information sessions come from Eventbrite at build time. One whose name includes a current Programme's name has that Programme's icon and colour (`programmeOfSession` in [event-helpers.ts](src/lib/event-helpers.ts)). In development, use `/awards?status-now=2027-01-15` to preview the timeline on a different date (to move the whole site, see [Pretending it is another date](#pretending-it-is-another-date)). The timeline on the awards page is laid out as the one in the status bar is: a column on the left says everything about a round (its name, status, how full it is, awards and eligibility button), and the axis beside it has only its stages, each with its name, and the date and time it opens and closes. The axis is zoomed in far enough for those to fit, so it scrolls sideways while the column on the left stays where it is. It fades into its background at either edge that has more past it, gradually as it is scrolled away from that end, and is clear again once it is back there. Once its header (the years, seasons and months) has been scrolled past, a short version of it stays at the top of the page, or of the dialog, for as long as any of the rounds are in view. It only reaches back to the start of this month (or the last one in its first few days, or the month the earliest round opens in). The filters above it ([round-filters.tsx](src/components/awards/round-filters.tsx)) are menus of checkboxes for Grants, Programmes and past rounds, and what is ticked is listed under them, to be taken off one at a time or all at once. They choose which rounds are shown: a round with any Award that matches still lists all of them, the ones that don't match under "Also in this Round". A Programme or Grant that has only been in past rounds isn't offered until one of those is ticked. "Financial year" above the timeline changes its years to financial ones, from 1 April to 31 March ("2026/27", in [year-toggle.tsx](src/components/awards/year-toggle.tsx)); a Round is still named by its season and calendar year. The timeline's header turns into a short one that stays at the top as it is scrolled past, by exactly as much as it is scrolled (`--turn` in [awards-timeline.tsx](src/components/awards/awards-timeline.tsx)). Past rounds are only drawn once they are ticked: they grow in and the view goes back to them, and when none are left it goes forward to this month. "Expand" opens the same timeline, with the same filters, in a dialog nearly as big as the screen. Applying starts with the eligibility check, so it is at the top of the page ([start-application.tsx](src/components/awards/start-application.tsx): one open round is a link, several are a short list to choose from, none says when the next opens; the button also says how many rounds are open and when the first closes) and beside every round. A route whose eligibility check is done somewhere other than its application (`eligibility_where` differs from `apply_where` on the application route, as for the UnLtd Portal) can be checked before the round opens, with a note of the day applying starts, but only in the next round on that route: a later round's check waits until applications close in the earlier one (or it fills up), and the greyed-out button says when; otherwise a round that is not open shows the button greyed out, with the day it opens or that it has closed. The timeline on the awards page is [rounds-timeline.tsx](src/components/awards/rounds-timeline.tsx).

The "Coming up" panel of the status bar at the top of every page ([SiteStatus.astro](src/components/SiteStatus.astro)) shows the two rounds that matter most (those open, then those opening soonest) on one compact timeline, [rounds-widget.tsx](src/components/awards/rounds-widget.tsx): one slim row for each round, with a bar for each stage (the Application, Review, Panel and Decision Stages; solid while under way, muted when finished, dashed when to come, from [timeline-stages.ts](src/components/awards/timeline-stages.ts)). Hovering a stage shows its first and last day, and hovering "3 awards" lists them; the only thing to press in a row is "Go to Round". It goes to the round on the awards page, outlined, rather than straight to the eligibility check, so that people see what a Round and its Awards are first (on the awards page itself it folds the panel and scrolls down to it). Each row also says how many applications the round takes and, once it is open, how many are left, in red with a pulsing dot when the round is about to close or almost full. The bar itself says the same of a round in short (its name, status, awards and applications left), with a second one beside it where there is room. Both timelines and the bar take the words and colours for that from [round-facts.tsx](src/components/awards/round-facts.tsx) and [round-tone.ts](src/lib/round-tone.ts). Its key is the full timeline's ([timeline-key.tsx](src/components/awards/timeline-key.tsx)), and so is its layout: the header and the column of rounds are the colour of the page, and frame the bars. Beside it are the two newest programmes, grants and awards with "Show in site notice" ticked in EmDash, by when each was first published (editing one later doesn't make it new again), or made if it is a draft; the newest is also in the bar. Each has the icon of what it is, in its programme's colour, and says what it gives as an award's card on the timeline does ("£8,000 to £18,000 + 6 support services"). The panel never gets bigger than two of each (`MAX_ROUNDS` and `MAX_SHOWCASE` in [site-status.ts](src/lib/site-status.ts)). When there are more rounds, "See the full timeline" says so instead: "See 2 more Rounds". A click anywhere on the bar opens the panel, which takes the place of what the bar says, so that nothing is there twice. Closed, it has no button to see, only an arrow, and how many more things the panel has if the bar doesn't show them all. "Close", Escape, a click on the page and scrolling right past it all fold it up again. While it is open the page behind it is blurred, as it is behind every drawer and dialog (`page-behind` in [theme.css](src/styles/theme.css)), and a click on the page, away from the bar, folds it back up. With no rounds the bar says so (and the panel too, if there is something new to show beside it); with no rounds and nothing new the bar has nothing to open, and with rounds but nothing new the timeline has the whole width. The rounds come from [awards-from-cms.ts](src/lib/awards-from-cms.ts) when the site is built, so a change in EmDash shows in the panel after the next build. "See the full timeline" goes to `/awards#timeline`; where the page has the full timeline it scrolls down to it instead (the page announces it with an `awards:timeline-ready` event and an element with the id `timeline`).

"How applying works" ([how-applying-works.tsx](src/components/awards/how-applying-works.tsx)) is at the top of the page, joined to "Check your eligibility", which it leads to: five steps from the applicant's side, which explain each key term where it first comes up, so it can be read without knowing any of them. What happens inside each stage is in the answer to "What is a Round?" ([term-card.tsx](src/components/awards/term-card.tsx)), which the guide leads to. What a Round is stays on that card, with a tab under it for each stage. `/awards#how-applying-works` opens it.

On the awards pages, "Check your eligibility" opens the Typeform in a pop-up with the steps beside it ([apply-flow.tsx](src/components/awards/apply/apply-flow.tsx)); elsewhere it opens the form in a new tab. Typeform tells the page when someone starts, and the address it would have sent them to, so the checker needs no Typeform setting for this: `/awards/<application>` means they are eligible, and an address under `/resources/` that they aren't. A Typeform that is the whole application should end on `/awards/application-sent?stage={{var:award_trade}}`, which lets the page list their awards. The awards listed to someone eligible are those in the Round whose Grant is one of their application's (`consideredFor` in [awards.ts](src/lib/awards.ts)), and the application's PDF lists the same. What is kept (the form, the application and dates, for 15 days) is in that browser only; a pill at the bottom of the page and the "Check your eligibility" buttons lead back to it, and "Retake the checker" clears it. `/awards/<application>`, which the checker emails, opens the awards page with their next steps. In a tab of its own Typeform sends people to the live site, which tells from where they came that they have just done it, and a resource page reached that way forgets an earlier result. In development and on branch previews (`*.workers.dev`) the form is in Typeform's sandbox, so nothing you send is recorded.

### The awards page's words

The headings, descriptions, button text and links on the awards page, and in its dialogs and drawers, that don't come from EmDash are in [awards-page.json](src/data/awards-page.json), so edit them there. It has a group for each part of the page, and each field is text or a list of records of text, with names EmDash allows, so that it can become an EmDash singleton once those are supported. Components take it from `COPY` in [awards-copy.ts](src/lib/awards-copy.ts).

In the texts that already have one, `[words](/address)` is a link, and `{date}`, `{amount}`, `{duration}` and `{programme}` are where something worked out goes. In the lists, leave each `stage` and `id` as it is: they choose the colour, tab and icon. What is worked out (a Round's name, its status, dates and counts) and the names of controls such as "Copy link" are still in the code, and the key terms are in EmDash's **Glossary** collection (see [Key terms](#key-terms)).

### Drawers and their links

An award, a grant and a programme each open in a drawer ([Sheet.astro](src/components/awards/sheet/Sheet.astro)) over whatever page the reader is on. It has two views: the narrow one it opens in, and an expanded one, a dialog as wide as the page's content with the page blurred behind it. A phone only has the first.

Every drawer and dialog has the same bar along its top, with what is open on the left and "Copy link", "Expand" and "Close" on the right. The dialogs get it from [dialog-shell.tsx](src/components/awards/dialog-shell.tsx). Only one dialog is open at a time: opening another from it, such as "What is a Round?" from "How applying works", takes its place (`showDialog`), and closing that goes back to the page. One opened from a drawer goes over it, and closing it goes back to the drawer. How anything that can be pressed looks (the violet tint, and the amber outline when it is pointed at), how a box that folds open looks (`FOLD`) and how links look are in [actions.ts](src/lib/actions.ts), so use those rather than writing the classes again.

They all come and go in the same way (`closeDialog` for the way out): up a little as they fade in, and back down as they fade out, as the drawer does when it is expanded. A programme's drawer is in the programme's own colour throughout: `accentTheme` in [accent.ts](src/lib/accent.ts) gives it the site's theme with the programme's shades in place of violet and amber. Anywhere else that has a programme's colour behind it takes `accentTint`, so that the words on it are a shade of that colour too.

Following a link from one to another, such as from an award to its programme, changes what the drawer shows, and a line under the bar then names the last one ("Back to Millennium Awards Trust Starting Up Award"). It goes back one at a time, as the browser's Back does, to the tab and the place that were being read. "Close", Escape and a click on the page behind still close the drawer altogether.

How long there is to spend a grant, from the first payment, is its **Duration** in EmDash (such as "12 months"). The drawers of the grant and its awards show it ([GrantDuration.astro](src/components/awards/sheet/GrantDuration.astro)), laid out as the support services' durations are, and so does "What is a Grant?". The definition of a Grant in the **Glossary** collection says 12 months in words, so change it there too.

The eligibility tab of an award, a grant or a programme can compare it with others of its kind ([compare.ts](src/components/awards/sheet/compare.ts)): the ones open now, the ones opening soon, and, folded away, the past ones. There is no separate comparison page, and `/awards/eligibility-criteria` redirects to `/awards`.

While it is open the address is that of what it shows, so it can be copied and shared: `/awards/<slug>`, `/awards/grants/<slug>` or `/awards/programmes/<slug>`. Opened directly, each of those is the awards page with the drawer open in its narrow view. Add `?view=full` for the expanded one, which is what "Copy link" gives while it is expanded, and `#eligibility` (or another tab's id) to open on that tab.

A round has no drawer, as the timeline says everything about it, and it isn't something to press. Each has a button that copies its address, `/awards/rounds/<slug>` ([round-link.tsx](src/components/awards/round-link.tsx)). That is the awards page, which goes to the round on the timeline and outlines it until something is pressed. The "Apply in" links in an award's drawer close the drawer and do the same.

What to get ready before applying, a budget and (for a Scaling Up or Growth Grant) financial data, is linked to from step 2 of "How applying works" and from the drawers of awards and grants. Which grants need financial data is in [prepare.ts](src/lib/prepare.ts).

### Key terms

Round, Award, Grant, Programme and Panel are key terms, and so are Round Stage and the four of them (Application Stage, Review Stage, Panel Stage and Decision Stage), which are always written with "Stage". So are Social Entrepreneur and Social Venture ("social entrepreneurship" stays lower case). They are capitalised wherever they mean ours, and pointing at one, tapping it or reaching it with the keyboard shows its definition. The words and definitions are in the **Glossary** collection in EmDash, one entry each. They are read when the site is built ([glossary-plugin.ts](src/lib/glossary-plugin.ts)), so an edit shows after the next deploy, or the daily rebuild. The site knows each term by its slug, so don't change the slug or delete any of the twelve: the build stops if one is missing, and the live site stays as it was. After editing one, restart `astro dev` to see it.

The tooltip starts with the term's icon, for the six that have one in `TERM_ICONS` (Award, Grant, Programme, Round, Social Entrepreneur and Social Venture). It is an extract, so it ends with "Learn more", which opens the term's "What is a …?" card over any page or an open sheet, or in place of another dialog. The stages, and Panel, open "What is a Round?" on their tab. Which card explains which term is in [term-cards.ts](src/lib/term-cards.ts), so a new term in the Glossary collection needs a line there to get the link. Each card also has an address, such as `/awards#what-is-a-round` or `/awards#what-is-a-decision-stage`. The cards ([term-cards.tsx](src/components/awards/term-cards.tsx)) are on every page but only load when one is asked for, and away from the awards page they fetch their Grants, Programmes and services from `/term-cards.json`.

The capital is what makes a word a key term: "Grant" gets a definition, and "grant" doesn't, for when it is only the word ("turnover, including grants and donations"). So content written in EmDash needs the capital too. Text from Astro and EmDash is marked in the browser ([glossary-tooltip.ts](src/lib/glossary-tooltip.ts)); React components wrap theirs in `<Terms>` ([terms.tsx](src/components/glossary/terms.tsx)). Links, buttons and anything inside `data-no-terms` are left alone, and names that only contain a term, such as Millennium Awards Trust, are listed in [glossary.ts](src/lib/glossary.ts).

## Setup

### 1. Configure environment variables
Add the following to `.dev.vars`:

```
EVENTBRITE_PRIVATE_TOKEN=your-token-here
EMDASH_TOKEN=your-emdash-api-token
# EmDash site to read content from (a localhost URL needs no token)
# EMDASH_URL=http://localhost:4321
```

`EMDASH_URL` is required for builds (`astro dev` defaults to the local server). There is a single EmDash instance: CI reads it from the `EMDASH_URL` GitHub repository variable (Settings > Secrets and variables > Actions > Variables), shared by production and every feature/fix preview, so changing instance means changing one variable. Draft content is previewed in EmDash itself.

`astro dev` has no local database: the `development` mode in [cloudflare.config.ts](cloudflare.config.ts) binds the real D1 database and R2 bucket with `dev: { remote: true }`, so the dev server (including the blog, which is rendered on demand) shows live content, and edits made in the dev admin change live data. This needs `pnpm exec cf auth login` once (Wrangler's login isn't shared with `cf`).

Because previews and local dev share the production database, they never run EmDash database migrations: `migrations` in [astro.config.mjs](astro.config.mjs) is `check` in dev, and `EMDASH_MIGRATIONS_MODE` in [cloudflare.config.ts](cloudflare.config.ts) is `check` for preview Workers and `auto` for production. If a branch upgrades EmDash and the database needs a migration, the preview (or dev server) answers 503 "Database migrations are required" until production is deployed with that EmDash version, which applies it.

Create `EMDASH_TOKEN` as an API token with content read access in the EmDash admin, and add it as the `EMDASH_TOKEN` GitHub Actions secret.

### 2. Install dependencies
This project uses [pnpm](https://pnpm.io) (the version is pinned in `package.json`'s `packageManager`; enable it with `corepack enable` or install pnpm directly).

```bash
pnpm install
```

## Development

### Run dev server
```bash
pnpm dev
```

### Build
```bash
pnpm build
```

### Preview
```bash
pnpm preview
```

### Drafts
Only `published` content is read at build time. Drafts are previewed in EmDash itself: the blog, pages, resources and contact pages are rendered on demand, so open a draft with EmDash's preview link (see [Pages](#pages) and [Blog posts](#blog-posts)). Content that is built into the static pages (people and the site-wide status bar, for example) has no preview: it appears after it is published and the site is next deployed.

To see everything in EmDash that is not published yet as if it were, run `pnpm dev:draft`. A branch's preview can do the same: add the branch to the `PREVIEW_DRAFTS` list in [deploy-preview.yml](.github/workflows/deploy-preview.yml) (it is `feature/jan-2027` for now) and push. That preview says it is showing drafts and is not indexed, but it is public on workers.dev, so list a branch only while nothing in EmDash must stay private, and take it off the list before the branch is merged. Only a preview build can show drafts: the production build never does (see [drafts-mode.ts](src/lib/drafts-mode.ts)).

### Pretending it is another date
To see rounds, countdowns and sessions as they will be, start the dev server with a date: `pnpm dev:draft --date=2027-01-11` (or `pnpm dev`). A date on its own means midday; add a time with `--date=2027-01-11T08:30`. To keep it between restarts, put `DEV_DATETIME=2027-01-11` in `.env` (the flag wins). It is read when the server starts, so restart after changing it. A badge on every page says which date is showing, and the clock stands still at it.

A branch's preview gets its date from `PREVIEW_DATE` in [deploy-preview.yml](.github/workflows/deploy-preview.yml) (`feature/jan-2027` is set to 11 January 2027): push to update it, and remove it before the branch is merged. The production build always has the real date. In code, use `currentTime()` from [site-status.ts](src/lib/site-status.ts), not `new Date()`, for anything that depends on the date.

## Redirects

Redirects within the site are managed in the EmDash admin (`/_emdash/admin`, **Redirects**). They are stored in the EmDash database, so they apply to the preview and production sites alike (both use the same D1 database), and they work for any path that has no page. A page and a redirect from the same path are both live, and the redirect wins: delete a redirect when you publish a page at its path. Paths are matched with or without a trailing slash, and patterns such as `/spaces/[...path]` are supported.

Redirects to other sites can't be managed there (EmDash only accepts site-relative destinations), so those stay in [public/_redirects](public/_redirects).

This relies on `notFoundHandling: "none"` in [cloudflare.config.ts](cloudflare.config.ts) and the catch-all route [src/pages/[...path].astro](src/pages/[...path].astro): together they send paths with no page to the Worker, where EmDash applies the redirect or serves the 404 page.

## Pages

Pages are managed in the EmDash admin, in the **Pages** collection, and are served at `/<slug>`. Like the blog they are rendered on demand ([src/pages/[page].astro](src/pages/[page].astro)), so a new, edited or published page shows without a rebuild, and a draft can be previewed with EmDash's preview link (`/<slug>?_preview=<token>`). Pages with their own file in `src/pages` (such as `awards` and `contact`) take priority over a CMS page with the same slug. The menus still read the page list at build time, so a new page added to a menu appears in it after the next deploy.

**Editing on the page**: log in to the admin, then open a page on the site. An **Edit** pill appears; click it to open the page's uncached editing view, where EmDash's toolbar has an **Edit mode** switch. With it on you can edit the title, subtitle and body text in place, and the toolbar shows the draft status and a **Publish** button. This works on pages, resources, email (contact) pages and blog posts: each route spreads `entry.edit.title` and `entry.edit.subtitle` (EmDash's visual-editing attributes) onto the title and subtitle in [Default.astro](src/components/heroes/Default.astro) (pages and resources) or [heroes/Post.astro](src/components/heroes/Post.astro) (posts), and [PortableContent.astro](src/components/emdash/PortableContent.astro) hands the body straight to EmDash's editor. `toolbar: "client"` in [astro.config.mjs](astro.config.mjs) keeps the public HTML identical for everyone so route caching still works.

Resources (`/resources` and `/resources/<slug>`) work the same way ([src/pages/resources](src/pages/resources)); set the **Resources** collection's URL pattern to `/resources/{slug}` so the Preview button links correctly. A resource marked hidden is still served at its link but is not listed or indexed. The upcoming events shown on `/resources` come from Eventbrite at build time ([src/pages/programme-events.json.ts](src/pages/programme-events.json.ts)), so they update on the next deploy.

Email pages (`/contact` and `/contact/<slug>`, the **Emails** collection) work the same way ([src/pages/contact](src/pages/contact)): the title, subtitle and email address are editable on the page, while the pop-up dialog fields are edited in the admin panel. Set the collection's URL pattern to `/contact/{slug}` so the Preview button links correctly. The menu still resolves email links at build time, so a new email page appears in the menu on the next deploy.

`/sitemap-dynamic.xml` ([src/pages/sitemap-dynamic.xml.ts](src/pages/sitemap-dynamic.xml.ts)) lists the pages, resources, contact pages and blog posts for search engines and is linked from `sitemap-index.xml`.

## Blog posts

Blog posts are managed in the EmDash admin (`/_emdash/admin`), in the **Posts** collection.

- **Fields**: title, subtitle (shown under the title and used as the page description), featured image, content, the byline(s) and a **tag** (News, Insights, Stories or How to's; only the first tag is shown). Posts with no byline show no author line.
- **Slug**: the post's URL is `/blog/<slug>`. Posts also appear under `/blog/<year>` by published date.
- **Published date**: posts are listed newest first by their published date. To back-date a post, publish it through the API with a `publishedAt` value (`POST /_emdash/api/content/posts/<id>/publish` with `{ "publishedAt": "<ISO date>" }`); this is how the migrated posts kept their original dates.
- **Images**: upload them to the **Posts** folder in the EmDash media library and give each one alt text.
- **Preview**: use EmDash's editor preview for drafts (`/blog/<slug>?_preview=<token>`). For the preview link to point at the blog, set the **Posts** collection's URL pattern to `/blog/{slug}` in the EmDash admin.
- **When it goes live**: the blog (`/blog`, `/blog/<year>`, `/blog/<slug>`) is rendered on demand from EmDash's database, so a published or edited post shows without a rebuild. Responses are route-cached ([astro.config.mjs](astro.config.mjs) `cache`; [src/lib/route-cache.ts](src/lib/route-cache.ts)); EmDash purges the affected pages when content is saved or published, and entries expire after 10 minutes at most. The rest of the site, and the header, footer and round banner shown on blog pages (read from `/site-shell.json`, written at build time), are static and update on the next deploy. The production deploy workflow rebuilds every 2 hours ([.github/workflows/deploy-production.yml](.github/workflows/deploy-production.yml)), or run it manually from GitHub Actions.

## Wrangler

### Local development with the Worker runtime
```bash
pnpm dev
```
This runs the Astro dev server in Cloudflare's `workerd` runtime, configured by [cloudflare.config.ts](cloudflare.config.ts).

### Deploy production environment
```bash
pnpm deploy:prod
```
This runs `cf deploy`, which builds the site and deploys it. Sign in first with `pnpm exec cf auth login`, or set `CLOUDFLARE_API_TOKEN`.

## Git Workflow

### Branch naming
Create branches from `main` using these prefixes:

- `feature/` - New features (e.g., `feature/user-dashboard`)
- `fix/` - Bug fixes (e.g., `fix/login-error`)
- `chore/` - Maintenance tasks (e.g., `chore/update-dependencies`)

### Creating a new branch
```bash
git checkout main
git pull origin main
git checkout -b feature/your-feature-name
```

### Preview deployments
Pushing to any `feature/*`, `fix/*`, or `chore/*` branch automatically deploys a preview:

```
https://feature-your-feature-name.unltd.workers.dev
```

The preview URL will be commented on your PR automatically.

### Merging to production
1. Open a Pull Request targeting `main`
2. Review changes
3. Merge PR → automatically deploys to `unltd.org.uk`