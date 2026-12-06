# Audit round 4 cleanup and change log

Branch: `audit-round-4`

Backup tag created before changes: `backup/pre-audit-round-4`
No project data, migrations, or Git history were deleted or rewritten.

## Item 1 — Static routing and public files

Changed files:

- `vercel.json` — removed the SPA catch-all and routed known client paths to static prerender files; the publish route target was consolidated in item 5.
- `scripts/prerender.js` — added route-specific HTML shells for `/welcome`, `/settings`, each supported demo template, and `/editor/:id`; verified the public LLM and web app manifest files are copied.
- `client/src/main.jsx` — hydrates prerendered shells for nested project, settings, and saved-editor routes.
- `client/public/llms.txt` — added static product guidance for LLM crawlers.

Moved files: none.

Verification: `npm run build` passed; `npm test` passed (24 tests). The build emitted separate HTML files for all configured prerender destinations and `404.html`. Vercel's static 404 fallback is used by leaving unmatched paths without a rewrite.

## Item 2 — Build-time site origin

Changed files:

- `client/index.html` — replaced the production domain in canonical, Open Graph, Twitter, and JSON-LD metadata with a build placeholder.
- `client/vite.config.js`, `scripts/prerender.js`, `scripts/site-url.js` — resolve the metadata origin from `SITE_URL`, then Vercel-provided production/preview host variables, and finally localhost for local development.
- `.env.example`, `README.md` — document the public build-time `SITE_URL` setting.

Moved files: none.

Verification: `npm run build` and `npm test` passed (24 tests); a post-build check confirmed no unresolved placeholder or prior production domain remains in the built landing HTML.

## Item 3 — Security response headers

Changed files:

- `vercel.json` — added app-shell CSP, HSTS, nosniff, referrer, and permissions headers. Added one-year immutable caching for hashed `/assets/*` files. The global header rule excludes `/play` so the game endpoint keeps its existing CSP.

Moved files: none.

Verification: Vercel config assertions, `npm run build`, and `npm test` passed (24 tests). Header delivery on the live Vercel deployment is not verified until this branch is deployed.

## Item 4 — Refresh races and rate limits

Changed files:

- `client/src/lib/api.js` — retries an authenticated request once, reuses an in-flight refresh per tab, serializes refreshes across tabs with Web Locks or a local-storage lease, and shares refreshed in-memory session state over BroadcastChannel. Access tokens are not stored in local storage.
- `server/src/app.js`, `README.md` — document that the default express-rate-limit MemoryStore is per serverless function instance and therefore only provides best-effort burst protection.

Moved files: none.

Verification: `npm run build` and `npm test` passed (24 tests).

## Item 5 — Shared database pool and Neon URLs

Changed files:

- `server/src/infrastructure/database.js`, `server/src/infrastructure/published-context.js`, `api/index.js` — reuse a module-level pool with a default maximum of two connections per warm function process.
- `server/src/config.js`, `server/src/infrastructure/migrate.js`, `.env.example`, `README.md` — allow a separate direct connection URL for migrations and document using Neon’s `-pooler` URL for app traffic.
- `vercel.json` — route published games and sitemap through the already working API function instead of separate failing function bundles; this also keeps those reads on the shared API pool.
- `api/play.js`, `api/play-game.js` — retain and harden the direct handlers’ ID extraction as a fallback.
- `server/tests/database-pool.test.js` — verify pool reuse and its connection cap.

Moved files: none.

Verification: `npm run build` and `npm test` passed. The live published URL still requires deployment to confirm the Vercel invocation failure is resolved; the code now routes it through `/api/index.js`, whose `/api/health` handler is currently returning 200.

## Item 6 — Smaller published games

Changed files:

- `client/src/engine/export.js`, `client/src/editor/Editor.jsx` — publication creates a compact format without embedding Phaser; downloadable HTML exports still embed Phaser and remain self-contained.
- `scripts/phaser-asset.js`, `shared/runtime.js`, `client/vite.config.js`, `scripts/prerender.js` — copy the pinned Phaser runtime to a versioned static path during build.
- `server/src/infrastructure/published-games.js`, `server/src/presentation/play.js` — detect the compact format from stored HTML and transfer the cached runtime into the sandboxed frame. Older stored games retain their original inline runtime path.
- `vercel.json` — cache the versioned runtime asset for one year.
- `server/tests/persistence.test.js`, `server/tests/play-routes.test.js` — cover compact and legacy publication metadata and the unchanged `/play` CSP.

Moved files: none. Existing migrations and published data were not changed.

Verification: `npm run build` and `npm test` passed (26 tests). The shared runtime is 1,196,122 bytes in the build; new published HTML no longer carries that code and still has the 4 MiB serverless limit as a fallback. Browser playback of the new transfer path remains a deployment/Playwright verification item.

## Item 7 — Upload request limits

Changed files:

- `client/src/lib/uploads.js`, `client/src/lib/api.js`, `client/src/editor/Editor.jsx` — preflight single-asset and project-import request sizes and show a Vercel-specific message before sending oversized requests.
- `server/src/presentation/projects.js`, `server/src/app.js` — reject oversized multipart/JSON bodies at 4 MiB, cap files below the multipart request ceiling, and return actionable 413 messages.
- `tests/uploads.test.js`, `README.md` — cover the local size estimates and document that direct-to-object-storage is not configured yet.

Moved files: none.

Verification: `npm run build` and `npm test` passed. Large files are explicitly rejected until an object-storage upload path is configured.
