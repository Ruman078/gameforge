# GameForge Cleanup Log

## Safety snapshot

- Branch: `cleanup/overhaul`; starting-main backup: `backup/pre-overhaul` at `ba1aa5381649a25f449f246e8590bbe3387a1aac`.
- `main` remains at its original 33 commits. No database, uploaded asset, or production user data was changed. No history was rewritten and no commit was made to `main`.
- Starting tracked inventory: 190 files / 10,300,658 bytes. Final tracked inventory including this log: 193 files / 10,333,131 bytes (+32,473 bytes overall); the additions are the cleanup plan, cleanup log and architecture map. The art generator was moved with `git mv`, so its history is retained.
- Direct client dependencies: 27 → 26. Lockfile package entries: 350 → 347. No dependency was added.
- Initial build timing retained in the session notes: Vite about 10.8 seconds. The final Vite build in this run took 7.48 seconds (full `npm run build` also prerendered all routes). The initial timing has no preserved raw timing artifact, so treat the build-time comparison as approximate.
- Credential pattern scan matched only placeholder values in `.env.example` and example text in `prompt.md`; no committed service credential or private key was found. The tracked environment example remains. The user's Resend credential is not recorded in this log.

## Categorized changes

| Change | Evidence / reason | Result and commit |
| --- | --- | --- |
| Restore public play-page and game responses; enable audio in published iframe | The Vercel raw Node response had been written using Express-only response methods, producing the reported 500. Web Audio playback also needed an autoplay-capable iframe. Native Node response tests and uploaded-WAV browser coverage were added. | Fixed `/play/:id`, `/play/:id/game`, and sitemap native response handling; published iframe now permits autoplay. `7366c04` |
| Remove unused dependency | Knip and repository reference scan found no runtime use of `framer-motion`. | Removed dependency and lock entries; 27→26 direct dependencies and 350→347 lock packages. `1cc9e41` |
| Unused maintenance script | Knip found no package script or importer for `scripts/generate-art.js`, but it can generate product art and might still be useful. | Moved with `git mv` to `archive-candidates/scripts/generate-art.js` for owner review; not deleted. `a778168` |
| Unused exports | Knip plus static and string/dynamic route/import checks identified internal-only export surfaces. | Removed unused export declarations/helpers. Kept `AppShell`, `collisionRects`, API entry files, prerender entry and test files where static discovery produced false positives. `683fda3` |
| Dead template helper and lint-level unused arg | Local reference checks showed the template `move` helper was unused. | Removed the helper and renamed the Express error callback's unused argument. `512c42a` |
| Project route loading and data | Lighthouse identified delayed content while session restoration and project listing completed. | Render route shell and loading state immediately, prefetch projects during session restore, and pass the result into the library. Shortened the empty-library initial content to avoid a late LCP text block. `f21365a`, `92d0b29`, `5d2366f`, plus final route-shell polish below. |
| Static private route shells | Direct navigation needed route-specific HTML while retaining clean client hydration. | Added generated `/projects`, `/projects/new`, `/editor/demo/:template` documents, route-specific metadata, `noindex` for private paths and Vercel rewrites. `27d6a8c` |
| Editor load and focus | Settings code need not load until requested; wizard focus was lost when its route remounted. | Defer settings dialogs, restore focus through persistent app shell route state, and show the mobile editor notice in the lightweight editor loading shell. `385b353`, `319cb15`, `16a0156`. |
| Mobile account header | Visual review of the 375px Library screenshot found the secondary “Workspace” tag squeezed into brand/account controls despite no horizontal page overflow. | Hide that redundant tag below 570px; account controls and brand remain visible. `70b23f9`. Screenshot visually rechecked. |
| Architecture and audit record | Product structure and risk decisions need to remain reviewable. | Added this log, cleanup plan, and architecture map; no CSS, art, template, test, or user-data files were deleted. |

## Final route polish commits

The follow-up LCP check showed the mobile editor's notice text became its largest-contentful element only after the editor loaded. The notice is now included in the loading shell. The empty Library's initial view keeps its heading and actions but defers its lengthy explanatory paragraph until it is relevant to a search result. These are presentation/loading changes; game engine behavior is unchanged. Commit: `16a0156`.

The existing hero editor capture was checked as part of this round: the WebM is 7.209 seconds / 291,940 bytes, the MP4 is 7.208 seconds / 152,654 bytes, and the WebP poster is 68,908 bytes (all below the 600 kB cap). The 960×540 MP4 decoded and advanced in Chromium. The capture script exercises dragging the Wayfarer, creating an overlap event, pressing Play and moving through gameplay. The eager poster is LCP-prioritized; footage mounts after the page load and visibility gate, waits 1.8 seconds, then uses `requestIdleCallback`. `preload="none"` and `prefers-reduced-motion` poster-only behavior remain in place.

## Verification

Latest code build: `npm run build` passed after `70b23f9`; Vite reported 7.48 seconds and emitted per-route static documents. The build still warns about the 2,293.69 kB Scripts chunk, which is only imported after opening Scripts.

Latest checks run on the final code:

- `npm test`: 24 passed, 0 failed.
- `node tests/runtime-browser.js`: platformer, arcade, runner, top-down, Matter, standalone export, and WAV playback passed.
- `node .local/audit/verify-step1-prerender.mjs`: each generated route served its own HTML, metadata/canonical checks passed, and hydration emitted zero warnings.
- `node .local/audit/verify-step6-round2.mjs`: all checks passed after final UI changes at 375, 768, 1280 and 1920 widths, including focal UI, Play, standalone export, keyboard focus and reduced motion. It captured final 375 and 1440 screenshots under `.local/audit/step6-after/`; the mobile Library image was visually inspected after `70b23f9`.
- `npm run test:e2e`: full authoring, PostgreSQL test-database persistence, audio upload/playback, publishing, public play, unpublish and standalone export passed after `70b23f9`.
- `npm run test:keyboard`: keyboard-only landing, wizard, Library, modal, editor, preview and sign-in walkthrough passed after `70b23f9`; focus rings, traps/restoration and icon labels passed.
- Password recovery uses Resend and a hashed expiring single-use reset token; email delivery, failure propagation, expiry and replay rejection have unit coverage. The published-game flow was exercised through publish, public open/play and unpublish.
- Chrome CSS rule coverage across seven initial route states is preserved in `.local/audit/css-coverage.json`. It found no unused rule in the sampled states. This is not proof for unvisited tabs, editor dialogs, themes or breakpoints, so no CSS was removed.
- Lighthouse mobile route measurements are retained in `.local/audit/overhaul-before/` and `.local/audit/overhaul-final-head/`. LCP/TBT are milliseconds; route JS totals are raw/transferred kB (the transferred value includes browser compression). Test routes use the audit server and mocked authenticated session.

## Mobile Lighthouse before / after

| Route | Perf before → after | LCP ms before → after | TBT ms before → after | JS raw / transferred kB before → after |
| --- | ---: | ---: | ---: | ---: |
| `/` | 98 → 100 | 2,330 → 1,730 | 12 → 20 | 494 / 143 → 501 / 144 |
| `/projects` | 89 → 100 | 3,719 → 904 | 0 → 0 | 479 / 146 → 487 / 147 |
| `/guide` | 100 → 100 | 906 → 905 | 0 → 83 | 449 / 135 → 456 / 136 |
| `/about` | 100 → 100 | 1,880 → 1,881 | 0 → 0 | 449 / 135 → 456 / 136 |
| `/templates` | 98 → 98 | 2,406 → 2,430 | 0 → 0 | 412 / 126 → 418 / 127 |
| `/editor/demo/platformer` | 86 → 100 | 4,133 → 904 | 90 → 45 | 649 / 188 → 640 / 187 |

Largest downloaded JS chunks by route (raw / transferred kB, before → after):

| Route | Largest chunks before | Largest chunks after |
| --- | --- | --- |
| `/` | React 358/111; Home 83/15; entry 43/11 | React 358/111; Home 83/15; entry 50/12 |
| `/projects` | React 358/111; entry 43/11; Dashboard 33/7 | React 358/111; entry 50/12; Dashboard 35/7 |
| `/guide` | React 358/111; Guide 45/9; entry 43/11 | React 358/111; entry 50/12; Guide 45/9 |
| `/about` | React 358/111; Guide 45/9; entry 43/11 | React 358/111; entry 50/12; Guide 45/9 |
| `/templates` | React 358/111; entry 43/11; TemplateCard 6/2 | React 358/111; entry 50/12; TemplateCard 6/2 |
| `/editor/demo/platformer` | React 358/111; Editor 193/41; entry 43/11 | React 358/111; Editor 178/39; entry 50/12 |

The `/projects` and demo editor Lighthouse SEO score is 69 after their intended private-route `noindex` metadata; public SEO pages retain 100. Templates Lighthouse accessibility remains 98 and editor 97; the keyboard walkthrough covers focus and accessible labels but cannot make those automated category scores perfect. Lighthouse TBT is noisy across runs; the final `/guide` reading was 83ms, with a performance score of 100. The acceptance run used the dedicated `TEST_DATABASE_URL` PostgreSQL database ending in `_test`; a separate staging deployment/database smoke check was not performed.

Largest shared route chunk remained React vendor at 357.94 kB raw / 110.46 kB gzip. The editor chunk fell from 193.27 / 41.16 kB to 178.30 / 38.96 kB. The biggest deferred chunks in the final build are Scripts at 2,293.69 kB raw / 592.44 kB gzip, Phaser at 1,196.12 kB raw (loaded in Play), and export at 164.06 / 52.44 kB. Scripts and Phaser are absent from initial public route downloads. Route-level bundle sizes were measured from Lighthouse network requests and Vite's production chunk report; no separate visualizer dependency was added. Phaser still packages both physics implementations together; splitting physics by selected engine remains future work.

## Kept and archived items

- Archived for owner review: `archive-candidates/scripts/generate-art.js`.
- Kept all template data/art, docs, changelog/progress records, audit data, tests/fixtures, environment examples, license and deployment files.
- Kept Vercel API files and string-discovered build/prerender entries, plus the test suite despite static-analysis false positives.
- `express`, `jszip`, and `vite` remain: depcheck's missing/unlisted findings are workspace/test/script resolution false positives, not unused runtime dependencies.
- No unused CSS or product art was proven safe to delete, so none was removed.

## Remaining weaker points and scope limits

- GameForge's public landing and editor still have less visual depth and bespoke product footage than nilo.io; this cleanup focused on measured route performance, function, and accessibility rather than a redesign.
- The Scripts and Phaser payloads remain large, though both are deferred until the relevant editor feature is opened.
- The mobile editor Lighthouse accessibility score is 97 and templates is 98; remaining automated scoring opportunities were not changed without a specific verified defect.
- The art-generation script awaits owner approval before permanent deletion. No production deployment was performed; these commits are for branch review.
