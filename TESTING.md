# Testing

This document records the commands executed against the current codebase and their observed results. Integration and browser tests run against a dedicated local PostgreSQL 17 test database (`TEST_DATABASE_URL`) and the production Vite client bundle (`client/dist`), except `runtime-browser.js` which mounts an isolated Vite dev server.

## Automated checks

| Command | Scope | Observed result |
| --- | --- | --- |
| `npm run build` | Production Vite build (`client/dist`) | Passed (0 errors; 2589 modules transformed) |
| `npm run db:migrate` | Schema migrations (`001_foundation.sql`, `002_google_identity.sql`) against configured Neon `DATABASE_URL` | Passed (`PostgreSQL schema is up to date`) |
| `npm test` | `server/tests/persistence.test.js`, `tests/editor-store.test.js`, `tests/scripting.test.js`, `tests/tilemap.test.js` | Passed: 17 tests, 0 failures |
| `npm run test:e2e` | `tests/acceptance.js` full authoring, preview, PostgreSQL reload, playable ZIP export, static server playtest | Passed (0 page errors) |
| `node tests/tilemap-browser.js` | Tilemap creation, stroke painting, undo/redo, layers, PostgreSQL reload, Arcade & Matter tile collision, HTML5 export | Passed (0 page errors) |
| `node tests/runtime-browser.js` | Platformer, arcade, runner, top-down, Matter physics, animations, isolated scripts, WAV playback, standalone ZIP | Passed (0 page errors) |
| `node tests/versions-browser.js` | Guided editor tour dismissal, version snapshot create, restore, automatic before-restore backup, delete, reload | Passed (0 page errors) |

## Additional browser verification

An additional Playwright verification run exercised:
- Adding a HUD health bar from `Add object -> UI / HUD element -> Health bar`, rendering inside the viewport and inside `Preview` (`[role="progressbar"]`), and visually inspecting `.local/verify-preview-hud.png`.
- Opening the built-in Pixel Art Editor (`Draw sprite`), painting pixels, uploading the generated `sprite.png` to PostgreSQL BYTEA, and verifying it in Assets.
- Switching editor preferences between Light (`verify-editor-light.png`) and High Contrast (`verify-editor-contrast.png`) themes with 0 page errors.

## Scope & conditions

- `server/tests/persistence.test.js` exercises Google ID token linking using an injected test `verifyIdToken` verifier against the database schema rather than contacting Google's live OAuth endpoint.
- Production Render + Vercel live verification is pending deployment completion.
