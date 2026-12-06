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
- `scripts/phaser-asset.js`, `shared/runtime.js`, `client/src/engine/media.js`, `client/vite.config.js`, `scripts/prerender.js` — resolve and copy the pinned Phaser runtime to a versioned static path during build.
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

## Item 8 — Lighthouse accessibility and loading findings

Changed files:

- `client/src/ui/Footer.jsx`, `client/src/styles/site.css` — changed footer section headings to `h2` and updated their heading style.
- `client/src/ui/TemplateCard.jsx`, `client/src/pages/Library.jsx`, `client/src/styles/site.css` — promote only the first visible template image to eager loading with `fetchpriority="high"`; changed template-card headings to `h2` and kept the card title styling.
- `client/src/editor/Viewport.jsx`, `client/src/editor/editor.css` — keep scene objects as pointer targets without presenting each tiny sprite as a touch button; the Scene hierarchy remains the keyboard-accessible object selector. Move selection outlines and handles into an art wrapper without changing entity hit boxes. Give the mobile asset buttons at least 96px height and 24px gutters so their targets and spacing pass Lighthouse.
- `client/index.html` — advertise the ARD manifest and keep readable critical text styling in the prerender shell.
- `client/public/llms.txt`, `client/public/.well-known/ard.json` — provide public linked page references and an ARD manifest with no claimed agentic resources.
- `scripts/prerender.js` — preload and defer the shared stylesheet with a no-JavaScript fallback, and require the ARD manifest to exist in the built static output.

Moved files: none.

Verification: `npm run build` and `npm test` passed (28 tests). The template Lighthouse run moved from performance/accessibility `98/98` to `98/100`; FCP improved from 904 ms to 603 ms, LCP from 2,432 ms to 2,330 ms, and CLS stayed at 0.0006. The editor route moved from `100/97` to `100/100`; latest FCP/LCP were 604 ms/604 ms (baseline 903 ms/903 ms), and CLS stayed at 0.0124. The earlier editor rerun briefly recorded a 4.1 s LCP; a repeat after the same build measured 604 ms, so the slower sample was not reproducible. `llms-txt`, `ard-schema`, `lcp-discovery-insight`, and `render-blocking-insight` now pass on `/templates`; editor accessibility has no failing audits. Lighthouse reports are retained in ignored `.local/audit/round4-step8-verified/` for review. The editor SEO score remains 69 because editor routes are intentionally marked `noindex`.

## Item 9 — Legal pages and published-game reporting

Changed files:

- `client/src/pages/Legal.jsx`, `client/src/styles/pages.css` — added Terms of Service and Privacy Notice pages with current product behavior and readable policy-page styling.
- `client/src/app/App.jsx`, `client/src/entry-prerender.jsx`, `scripts/prerender.js`, `vercel.json` — added `/terms` and `/privacy` client routes, separate prerendered HTML files, route metadata, and static Vercel rewrites.
- `client/src/ui/Footer.jsx` — linked to both policy pages.
- `server/src/presentation/play.js` — added the public play-page report dialog and a validated, rate-limited report endpoint.
- `server/src/infrastructure/published-games.js` — stores reports with a game UUID/title snapshot.
- `database/migrations/005_reports.sql` — created the reports table and indexes. Migrations `001`–`004` were not edited. Reports have no foreign key to published games, so they remain if the game or account is removed.
- `server/tests/persistence.test.js` — verifies report validation, persistence, sitemap policy URLs, and report retention after unpublishing.
- `DATABASE.md` — documents the report schema and its per-function rate-limit behavior.

Moved files: none.

Verification: `npm run build` emitted separate `terms.html` and `privacy.html`; `npm test` passed (28 tests). An initial test run caught that the dialog edit had omitted the existing shared-Phaser bootstrap from the play page. That bootstrap was restored, and the full suite passed on rerun. The policy pages accurately describe the current implementation, but a dedicated privacy contact address, responsible legal entity, and governing jurisdiction were not supplied; the Privacy Notice says the contact is not configured instead of inventing one. Those details are still needed before treating these pages as jurisdiction-specific final legal terms.

## Item 10 — Lint, formatting, CI, and deployment-file archive

Changed files:

- `package.json`, `package-lock.json` — added ESLint, Prettier, config globals and lint/format commands; set the supported Node floor to 22.13 for ESLint 10.
- `eslint.config.js`, `.prettierrc.json` — added repository lint and formatting configuration.
- `.github/workflows/ci.yml` — added CI with a PostgreSQL service, clean npm install, lint, format check, test suite, and Vite build plus prerender.
- `client/src/app/App.jsx`, `client/src/editor/Editor.jsx`, `client/src/editor/Viewport.jsx`, `client/src/engine/script-host.js`, `client/src/lib/api.js`, `client/src/pages/Home.jsx`, `server/src/domain/assets.js`, `tests/acceptance.js` — resolved the lint findings: documented intentional optional failures, removed redundant state assignments, retained filename control-byte filtering, and preserved caught error causes.
- `vercel.json` — Prettier formatting only.
- `CLEANUP_LOG.md` — recorded this item.

Moved files:

- `render.yaml` → `archive/render.yaml`; retained the deployment configuration in the archive and left the Render deployment flow unchanged.

Verification: `npm ci`, `npm run lint`, `npm run format:check`, `npm test` (28/28), and `npm run build` including prerender all passed. The first local `npm ci` attempt hit an esbuild file lock from the prior generated audit preview; after stopping that preview, the clean install succeeded. npm reported four dependency advisories (two moderate, two high); the audit workflow does not automatically apply potentially breaking dependency upgrades. The build still warns that `Scripts` is a 2.29 MB minified chunk; it is a separate lazy editor chunk, and optimizing it is outside this tooling item.

## Item 11 — Editor timing, browser acceptance, and Speed Insights

Changed files:

- `client/src/editor/Editor.jsx` — mark `editor-ready` on the first animation frame after the editor root is rendered.
- `tests/acceptance.js` — sign up and sign in with a test account, capture public/editor-demo routes at 375px and 1440px, verify the hero advances, measure `/projects` and editor readiness under 4× CPU / 150 ms / 1.6 Mbps throttling, and exercise audio, publish/play, persistence, and standalone export.
- `.github/workflows/ci.yml` — install Chromium and run the Playwright acceptance scenario in CI.
- `client/package.json`, `package-lock.json`, `client/src/app/App.jsx` — add and render Vercel Speed Insights; `client/src/pages/Legal.jsx` discloses its performance measurements in the Privacy Notice.
- `client/src/pages/Home.jsx`, `client/src/ui/HeroLiveCanvas.jsx`, `client/src/styles/site.css` — advance to the next real starter when its complete video or live preview finishes, with a short opacity transition; reduced-motion users keep manual selection.
- `server/src/presentation/play.js`, `client/public/play-page.js`, `server/tests/play-routes.test.js` — move play-page behavior into a same-origin external script allowed by Helmet’s `/play` CSP; defer loading the published-game iframe until the shared Phaser handshake listener is ready, and retain reporting for legacy games.
- `tests/vercel-routing.test.js` — guard the known play/sitemap rewrites and the unmatched-path 404 behavior.
- `CLEANUP_LOG.md` — record this item.

Moved files: none.

Verification: lint and format checks passed; `npm test` passed (30/30); the production build and prerender passed; the full browser acceptance flow passed, including an uploaded WAV played in editor preview, published play, and standalone export. Under 4× CPU, 150 ms latency, 1.6 Mbps down, and 750 Kbps up, `/projects` reached its primary create-project control in 2,073 ms and the editor’s first rendered frame was marked at 1,985 ms. The keyboard-only walkthrough passed for landing/navigation, project wizard, Library, editor menus, preview dialog, and sign-in; all inspected icon-only buttons had accessible names. Screenshots are in ignored `.local/audit/round4-step11/` (five routes at both viewport widths), and the timing JSON is `.local/audit/editor-ready-performance.json`. Speed Insights also needs to be enabled in the Vercel project dashboard; it cannot collect production data until the branch is deployed and that switch is enabled. The production URL queried during this item still returns Vercel `FUNCTION_INVOCATION_FAILED` on play and sitemap requests, while `/api/health` responds; this branch has not been deployed, so its publish-path fix is not yet verified against Vercel.

## Item 12 — Final inventory and remaining verification

No additional project code or data was removed in this item. This list is the complete path inventory changed between `backup/pre-audit-round-4` and the current branch; it includes the archive destination of the only moved file.

Changed files:

- Configuration and documentation: `.env.example`, `.github/workflows/ci.yml`, `.prettierrc.json`, `CLEANUP_LOG.md`, `DATABASE.md`, `README.md`, `eslint.config.js`, `package.json`, `package-lock.json`, `vercel.json`.
- API and static deployment files: `api/index.js`, `api/play-game.js`, `api/play.js`, `client/index.html`, `client/public/.well-known/ard.json`, `client/public/llms.txt`, `client/public/play-page.js`, `client/vite.config.js`, `scripts/phaser-asset.js`, `scripts/prerender.js`, `scripts/site-url.js`, `shared/runtime.js`.
- Client application: `client/src/app/App.jsx`, `client/src/editor/Editor.jsx`, `client/src/editor/Viewport.jsx`, `client/src/editor/editor.css`, `client/src/engine/export.js`, `client/src/engine/media.js`, `client/src/engine/script-host.js`, `client/src/entry-prerender.jsx`, `client/src/lib/api.js`, `client/src/lib/uploads.js`, `client/src/main.jsx`, `client/src/pages/Home.jsx`, `client/src/pages/Legal.jsx`, `client/src/pages/Library.jsx`, `client/src/styles/pages.css`, `client/src/styles/site.css`, `client/src/ui/Footer.jsx`, `client/src/ui/HeroLiveCanvas.jsx`, `client/src/ui/TemplateCard.jsx`.
- Database and server: `database/migrations/005_reports.sql`, `server/src/app.js`, `server/src/config.js`, `server/src/domain/assets.js`, `server/src/infrastructure/database.js`, `server/src/infrastructure/migrate.js`, `server/src/infrastructure/published-context.js`, `server/src/infrastructure/published-games.js`, `server/src/presentation/play.js`, `server/src/presentation/projects.js`.
- Tests: `server/tests/database-pool.test.js`, `server/tests/persistence.test.js`, `server/tests/play-routes.test.js`, `tests/acceptance.js`, `tests/uploads.test.js`, `tests/vercel-routing.test.js`.

Moved file:

- `render.yaml` → `archive/render.yaml` (retained in the repository; no project data, migrations `001`–`004`, or history was deleted or rewritten).

Final status:

- Completed locally: items 1–11 are committed individually on `audit-round-4`; this item records the final manifest. The backup tag is `backup/pre-audit-round-4`.
- Still failing on the current deployed site: Vercel responds with `FUNCTION_INVOCATION_FAILED` for `/play/:id`, `/play/:id/game`, direct play handlers, and sitemap requests. `/api/health` returns 200. The branch passed local unit and full browser tests, but it has not been deployed, and the deployed function logs were not available here; production publish behavior therefore remains unverified and must be checked after deployment.
- Not activated externally: the Speed Insights component is in the app, but Vercel Speed Insights must be enabled in the project dashboard. That dashboard setting was not changed.
- Upload storage: direct-to-object-storage was not configured because no storage provider/credentials were available. The requested alternative is implemented: oversized requests are rejected with clear size-limit guidance.

Verification for this final log-only item: `npm run lint`, `npm run format:check`, `npm test`, and `npm run build` including prerender all passed immediately before committing the item. The latest browser acceptance and keyboard walkthrough passed in item 11.
