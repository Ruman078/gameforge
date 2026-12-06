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
| `scripts/generate-art.js` | Knip reports no importer or package script reference. Script writes generated art into the product asset directory, so it may still be useful maintenance tooling. | Medium | Preserve with `git mv` under `/archive-candidates/scripts/`; request owner review before deletion. |
| `AppShell` export in `client/src/app/App.jsx` | Knip reports unused as a static export, but prerender entry uses string/dynamic entry references. | High | Keep. |
| `api/index.js`, `api/play.js`, `api/play-game.js`, `api/sitemap.js` | Knip cannot see Vercel file-route/rewrite discovery; routes are wired in `vercel.json`. | High | Keep. |
| `client/src/entry-prerender.jsx` | Knip cannot see the string-based prerender build entry in `scripts/prerender.js`. | High | Keep. |
| Test files and fixtures reported by Knip | Runtime and acceptance scripts are invoked directly by scripts/CI; prompt explicitly requires retaining tests and fixtures. | High | Keep. |
| Unused named exports (`imageAccept`, `typeIcons`, `Section`, `worldPoint`, `quantize`, `SceneArt`, `mediaExtensions`, `matches`, `prefersReducedMotion`, `Footer`, `cameraLimits`, `textureNames`, `templates`, `uid`) | Knip report plus repository-wide static import search; several are internal-only helpers. | Low after confirming no dynamic/string consumer | Remove only the `export` keyword for internal helpers; remove unused `prefersReducedMotion` only after checking local call sites. Retain default `Footer` and all used functions/constants. |
| Unused CSS and art | Not yet proven; coverage and reference scans are still pending. | Medium/high | No deletion unless coverage and template/registry/string-reference checks prove it unused. Preserve audit evidence. |
| `express`, `jszip`, `vite` dependency reports from depcheck/Knip | False positives: workspace dependencies are used by tests and root scripts through npm workspace resolution. | High | Keep; do not duplicate declarations. |

## Verification gates

1. Establish and fix the published-page raw Node response regression and verify route success/404 behavior.
2. Reproduce and fix audio through asset upload, preview, published frame, and standalone export before cleanup commits.
3. Before each cleanup category commit, run build, unit tests, browser/Playwright checks, editor boot, Play, and Export checks. Keep the exact command results and commit hash in `CLEANUP_LOG.md`.
4. Preserve all project docs, progress records, audit files, templates, source assets, deployment files, and tests.
5. Re-run responsive/accessibility/performance audits and compare against the baseline. Report any target that cannot be reached with measured evidence.

