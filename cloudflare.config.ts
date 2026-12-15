import { bindings, defineConfig, exports, triggers } from "cf/config";

// Replaces wrangler.jsonc and wrangler.astro.jsonc. Pick a mode with --mode:
//   development  `astro dev` (the default there): the real D1 database and R2
//                bucket, so local dev shows live content. Edits made in the dev
//                admin change live data.
//   prod         `cf deploy --mode prod`: the production Worker on unltd.org.uk.
//   preview      `cf deploy --mode preview` with WORKER_NAME set: one Worker per
//                branch on <name>.unltd.org.uk (see .github/workflows/deploy-preview.yml).
// "production" is avoided as a mode name because Vite selects it implicitly.

// The adapter needs 2026-08-04 or later
const compatibilityDate = "2026-08-04";

// There is ONE EmDash instance: every Worker (production, previews and local
// dev) binds the same database and bucket, so previews show live content.
// Binding names must match d1()/r2() in astro.config.mjs.
const database = { name: "unltd-emdash", id: "0661c645-a053-4037-9da3-7ec44a17b46d" };
const mediaBucket = { name: "unltd-emdash-media" };

// Serve the files that must reach the Worker instead of a static file: "/_emdash/*"
// (admin, API, media files), "/_image" (EmDash media transforms) and
// "/.well-known/*" (EmDash's OAuth discovery documents for MCP sign-in). "none"
// sends any other path with no static file to the Worker too, so EmDash can
// apply the redirects managed in its admin and render the 404 page itself.
const assets = {
	notFoundHandling: "none",
	runWorkerFirst: ["/_emdash/*", "/_image", "/.well-known/*"],
} as const;

const common = {
	compatibilityDate,
	// Required by EmDash CMS (node:events, node:module, node:async_hooks, ...)
	compatibilityFlags: ["nodejs_compat"],
	entrypoint: "./src/worker.ts",
	assets,
	observability: { enabled: true, headSamplingRate: 1 },
	workersDev: true,
} as const;

// Co-editing: each entry's room is an EmDashRoom Durable Object (class exported
// from src/worker.ts). It is bound in development and production only: previews
// share the database, and without the binding they fall back to single-editor
// mode, so two Workers never run competing rooms for one entry.
const coEditing = (worker: string) => ({
	exports: { EmDashRoom: exports.durableObject({ storage: "sqlite" }) },
	rooms: bindings.durableObject({ worker, exportName: "EmDashRoom" }),
});

export default defineConfig((ctx) => {
	switch (ctx.mode) {
		case "prod": {
			const name = "unltd-production";
			const { exports: roomExports, rooms } = coEditing(name);
			return {
				worker: {
					...common,
					name,
					domains: ["unltd.org.uk"],
					// Runs the scheduled() handler in src/worker.ts every minute, which
					// publishes scheduled content and runs EmDash's maintenance. Only
					// production has it: preview Workers share this database, so a schedule
					// on each would just repeat the same work.
					triggers: [triggers.scheduled({ schedule: "* * * * *" })],
					exports: roomExports,
					env: {
						DEV: bindings.text("false"),
						EMDASH_MIGRATIONS_MODE: bindings.text("auto"),
						DB: bindings.d1(database),
						MEDIA: bindings.r2(mediaBucket),
						// Pinned to the existing "unltd-production-session" namespace: leaving
						// it for auto-provisioning fails on repeat deploys ("a namespace with
						// this title already exists").
						SESSION: bindings.kv({ id: "059745ad29db4bb88e2e3d2daf83a752" }),
						IMAGES: bindings.images({}),
						// EmDash's sandboxed (registry) plugins; needs a Workers paid plan
						LOADER: bindings.workerLoader(),
						// Cloudflare Email Service, used by EmDash to send email
						EMAIL: bindings.sendEmail({}),
						EMDASH_ROOMS: rooms,
					},
				},
			};
		}

		case "development": {
			const name = "unltd";
			const { exports: roomExports, rooms } = coEditing(name);
			return {
				worker: {
					...common,
					name,
					exports: roomExports,
					env: {
						DEV: bindings.text("true"),
						// Local dev shares the production database, so it only checks that it
						// is migrated and never runs migrations.
						EMDASH_MIGRATIONS_MODE: bindings.text("check"),
						DB: bindings.d1({ ...database, dev: { remote: true } }),
						MEDIA: bindings.r2({ ...mediaBucket, dev: { remote: true } }),
						LOADER: bindings.workerLoader(),
						EMDASH_ROOMS: rooms,
					},
				},
			};
		}

		// "preview", and any other mode, such as the "production" that a plain
		// `astro build` selects
		default: {
			const name = process.env.WORKER_NAME || "unltd";
			return {
				worker: {
					...common,
					name,
					// Only a deploy with WORKER_NAME set gets its own domain
					domains: process.env.WORKER_NAME ? [`${name}.unltd.org.uk`] : [],
					env: {
						DEV: bindings.text("true"),
						EMDASH_MIGRATIONS_MODE: bindings.text("check"),
						DB: bindings.d1(database),
						MEDIA: bindings.r2(mediaBucket),
						// Shared by every preview Worker: sessions aren't sensitive enough to
						// need per-branch isolation, and auto-provisioning one per branch fails
						// on repeat deploys.
						SESSION: bindings.kv({ id: "de01c0c8d4a945c68572f2e3bb2a68c5" }),
						IMAGES: bindings.images({}),
						LOADER: bindings.workerLoader(),
						EMAIL: bindings.sendEmail({}),
					},
				},
			};
		}
	}
});
