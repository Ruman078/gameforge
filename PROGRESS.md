# Delivery status

GameForge can author multi-scene 2D games, persist account projects and binary assets in PostgreSQL, preview them with Phaser, and export standalone HTML5 games or portable `.gameforge` archives. This file reflects the verified state of the repository.

## Working in this tree

- **Accounts & security**: Registration, email/password login, Google Identity verification (`002_google_identity.sql`), rotating HttpOnly refresh cookies, CSRF/Origin checks, password change, account deletion, and owner-scoped PostgreSQL isolation.
- **Project dashboard & templates**: Search, sort (`recent`, `created`, `name`), grid/list views, project wizard with resolution presets, project duplication/rename/delete/import, and four playable starter projects (`platformer`, `arcade`, `runner`, `top-down`) plus `empty`.
- **Scene editor**: Resizable/collapsible panels, focus mode, mobile drawers, dark/light/high-contrast themes with configurable accent color saved to PostgreSQL, hierarchy tree with search/parenting/lock/visibility/reorder/context menu, interactive viewport with move/rotate/scale/box-select/snap/grid/collider bounds/asset drag-and-drop.
- **Object types & inspector**: Sprite (with flip X/Y, animation assignment), Rectangle, Circle, Text (font, alignment, `{Variable}` binding, camera-fixed), Particle emitter (7 presets, live properties), Trigger zone, Audio source (autoplay, loop, volume, mute), Empty container, and UI/HUD elements (Text, Button, Image, Rectangle, Health bar, Progress bar with camera anchoring and pause/playing visibility).
- **Creative tools**:
  - **Assets**: Image/audio upload (PostgreSQL BYTEA), asset search, type/source filters, asset rename, in-use-protected deletion, and built-in **Pixel Art Editor** (`16×16`, `32×32`, `64×64`, pencil, eraser, fill, eyedropper, undo/redo, PNG download, direct project asset upload).
  - **Tilemap editor**: Tileset slicing, pencil/eraser/fill/rectangle/picker tools, multi-layer visibility/collision/reordering, solid tile flags, stroke undo/redo, Arcade tile layer & Matter merged static rectangle collision.
  - **Visual events & variables**: Project-global and scene-scoped variables, 11 triggers (including `destroy` and `collisionExit`), conditions with `NOT` negation and `all`/`any` matching, actions for physics, spawning, prefabs, audio, camera shake/fade/follow, particles, animations, and scene transitions.
  - **Animation editor**: Multi-frame clips and sprite-sheet grid slicing (`frameWidth`, `frameHeight`, `margin`, `spacing`), live preview stage, FPS/loop controls, frame reordering, and Phaser runtime integration.
  - **Prefabs**: Capture from selection/group, instantiate, apply overrides, revert, unpack, duplicate, delete, and spawn via visual events.
  - **Custom scripting**: Lazy-loaded Monaco Editor with debounced commits, isolated sandboxed iframe + Web Worker execution with command validation and execution watchdog.
  - **Console & debugger**: Leveled, searchable, deduplicated editor console; live preview debug overlay with FPS, collider outlines, variables, and entity telemetry; mute/pause/restart/fullscreen controls.
- **Persistence & exports**: Revisioned optimistic-concurrency autosave, offline retry, named version snapshots with backup-on-restore, portable `.gameforge` archive export/import with ID remapping, and standalone HTML5 ZIP export.
- **Deployment configs**: `render.yaml` (backend Web Service with `trust proxy` and `npm run db:migrate`) and `vercel.json` (Vite static build + `/api/:path*` proxy rewrite + SPA fallback) prepared; Neon PostgreSQL migrations verified.

## Checked in this session

- `npm run build` passed.
- `npm run db:migrate` passed against the configured Neon PostgreSQL database.
- `npm test` passed: 17 tests, 0 failures.
- `npm run test:e2e` passed the complete authoring, keyboard gameplay, PostgreSQL restore, and independent static HTML5 export scenario.
- `node tests/tilemap-browser.js`, `node tests/runtime-browser.js`, and `node tests/versions-browser.js` all passed with 0 page errors.

## Not in the product

- Public game sharing/publishing pages (optional section 44 of specification).
