# Change history

## Round 3

- Added a recorded 7.21-second muted editor and play loop to the landing hero with a WebP poster, valid VP9 WebM and H.264 MP4 assets, post-LCP loading, and a reduced-motion poster-only fallback.
- Preserved the static hero image as the LCP candidate and used a canvas to display video frames without introducing a later video LCP candidate.
- Verified both video files decode, checked that reduced-motion mode requests no video, and compared mobile Lighthouse: LCP 1,881 ms before / 1,883 ms after, performance 100 both, CLS 0 both.
- Added Resend-backed password reset request and confirmation endpoints with HMAC-digested, 20-minute, single-use PostgreSQL tokens, session revocation, validated reset pages, and no-index static recovery routes. Recovery stays hidden until the server has provider credentials and a sender configured.
- Added owner-controlled publishing of the actual single-file HTML5 export, public `/play/:id` pages with per-game OG/Twitter metadata, a sandboxed game iframe, share/open/unpublish controls, Library badges and sitemap entries sourced from PostgreSQL. No views or featured games are fabricated.
- Completed Round 2 visual verification at 375/768/1280/1440/1920px, including targeted checks for the selected Wayfarer, synchronized event score, full bento rows, workflow Step 01, documentation interactions, About copy and footer. Saved before/after and focused section screenshots under `.local/audit/step6-after`; no further product-code fix was required.
- Improved keyboard access across the mobile navigation, project menus and editor menus: Escape now closes and restores focus, menu focus enters the first item and supports arrow/Home/End navigation, modal autofocus and route-based focus return are deterministic, and invalid sign-in submits focus the first invalid field. Added `npm run test:keyboard` for keyboard-only flows and icon-button name checks.

## 0.3.0

- Fixed a React crash in `Viewport.jsx` during tilemap painting when scene objects were present (`drag?.props?.[source.id]`).
- Wired the UI & HUD editor (`Hud.jsx`, `hud.js`) end-to-end across `AddObject`, `Viewport`, `Inspector`, `Hierarchy`, `runtime.js`, `Preview`, and HTML5 exports (`export.js`).
- Added Empty object, Trigger zone, and Audio source object types with full Inspector & runtime support, plus `flipY`, text font/alignment, sprite animation/script/physics/prefab fields, and lock enforcement in `Inspector.jsx`.
- Upgraded `Events.jsx` & `events.js` with scene-scoped variables, condition `NOT` negation, `destroy` and `collisionExit` triggers, `playSound` volume/loop, improved `spawn` origin/offset controls, and human-readable rule summaries.
- Upgraded `Animations.jsx` & `runtime.js` with a live frame preview stage, frame reordering, and sprite sheet grid slicing (`frameWidth`, `frameHeight`, `margin`, `spacing`).
- Added built-in `PixelEditor.jsx` (`16×16`/`32×32`/`64×64`), asset deletion (`DELETE /assets/:id` with in-use protection), asset type filters, and `Lantern Vale` template in `catalog.js` plus resolution presets in `Wizard.jsx`.
- Upgraded `Editor.jsx` with `Edit -> Preferences` (Light/Dark/High-Contrast themes & accent color), console search/level filter/copy/deduplication, `Play current scene`, and `View`/`File` menu actions; fixed Light & High-Contrast CSS tokens in `editor.css`.
- Prepared production deployment configurations (`render.yaml`, `vercel.json`, `app.set('trust proxy', 1)`), verified Neon PostgreSQL migrations, and created `TESTING.md`.

## 0.2.1

- Hardened Arcade input normalization and overlap detection for keyboard, jump and collectible rules in preview and exported games.
- Expanded acceptance diagnostics for repeatable browser verification.

## 0.2.0

- Added a scene tilemap editor with pencil, eraser, fill, and rectangle tools, solid tiles, and the same map in preview and HTML5 export.

## 0.1.0

- Introduced a JavaScript monorepo with React, Vite, Express and PostgreSQL.
- Added registration, rotating refresh sessions, account preferences, project ownership checks, revisioned saves, BYTEA assets and project duplication.
- Added a desktop-style visual scene editor, hierarchy, transform inspector, command history, asset library and visual events.
- Added Phaser preview, two physics configurations, editable starter projects, animation authoring and isolated JavaScript behaviors.
- Added portable project archives, independently playable HTML5 export, migration and demonstration scripts, and automated database and browser checks.

See [progress](PROGRESS.md) for feature coverage and [testing](TESTING.md) for the executed checks.
