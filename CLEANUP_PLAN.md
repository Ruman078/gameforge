# GameForge Cleanup Plan

## Safety and baseline

- Work branch: `cleanup/overhaul`; backup tag `backup/pre-overhaul` points to the starting main commit `ba1aa5381649a25f449f246e8590bbe3387a1aac`.
- Main history baseline: 33 commits. No database, uploaded asset, or production user data changes are planned.
- Starting tracked inventory: 190 files, 10,300,658 bytes, 27 direct dependencies, 350 lockfile packages. Starting build, unit, browser runtime, acceptance, route audit, and six-route Lighthouse results are recorded in `.local/audit/overhaul-before/` (ignored local audit output is preserved).
- Changes will be committed by category on this branch. No history rewrite, force push, or merge to main.

## Candidates and evidence

| Candidate | Evidence | Risk | Planned action |
| --- | --- | --- | --- |
| `framer-motion` client dependency | Knip reports unused; repository-wide import/reference search found no runtime use. | Low | Remove dependency and lockfile entry in its own commit, then run build, unit, and browser checks. |
| `scripts/generate-art.js` | Knip reports no importer or package script reference. Script writes generated art into the product asset directory, so it may still be useful maintenance tooling. | Medium | Preserved with `git mv` under `/archive-candidates/scripts/`; owner review before deletion. |
| `AppShell` export in `client/src/app/App.jsx` | Knip reports unused as a static export, but prerender entry uses string/dynamic entry references. | High | Keep. |
| `api/index.js`, `api/play.js`, `api/play-game.js`, `api/sitemap.js` | Knip cannot see Vercel file-route/rewrite discovery; routes are wired in `vercel.json`. | High | Keep. |
| `client/src/entry-prerender.jsx` | Knip cannot see the string-based prerender build entry in `scripts/prerender.js`. | High | Keep. |
| Test files and fixtures reported by Knip | Runtime and acceptance scripts are invoked directly by scripts/CI; prompt explicitly requires retaining tests and fixtures. | High | Keep. |
| Unused named exports (`imageAccept`, `typeIcons`, `Section`, `worldPoint`, `quantize`, `SceneArt`, `mediaExtensions`, `matches`, `prefersReducedMotion`, `Footer`, `cameraLimits`, `textureNames`, `templates`, `uid`) | Knip report plus repository-wide static import search; several are internal-only helpers. | Low after confirming no dynamic/string consumer | Removed only unused export surface/call-site code in the cleanup commit; default `Footer` and used functions/constants remain. `AppShell` and `collisionRects` were rechecked after edits and retained as static-analysis false positives. |
| Unused CSS and art | Chrome DevTools Protocol rule-usage coverage across seven route states is stored at `.local/audit/css-coverage.json`; repository references, catalogs, dynamic states, themes and template assets were also checked. | Medium/high | No CSS or art files deleted. One-state coverage cannot prove a rule or asset dead across editor panels, themes, breakpoints and template/runtime states. |
| `express`, `jszip`, `vite` dependency reports from depcheck/Knip | False positives: workspace dependencies are used by tests and root scripts through npm workspace resolution. | High | Keep; do not duplicate declarations. |

## Verification gates

1. Establish and fix the published-page raw Node response regression and verify route success/404 behavior.
2. Reproduce and fix audio through asset upload, preview, published frame, and standalone export before cleanup commits.
3. Cleanup category commits and hashes are recorded in `CLEANUP_LOG.md`. Build, unit, browser/Playwright, editor boot, Play and Export checks were rerun after the functional/code cleanup; the final docs commit receives the same verification gate.
4. Preserve all project docs, progress records, audit files, templates, source assets, deployment files, and tests.
5. Responsive, keyboard, prerender, runtime and six-route mobile Lighthouse audits were rerun and compared against the baseline. The measured after-results and remaining limits are in `CLEANUP_LOG.md`.

