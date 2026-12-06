# Audit round 4 cleanup and change log

Branch: `audit-round-4`

Backup tag created before changes: `backup/pre-audit-round-4`
No project data, migrations, or Git history were deleted or rewritten.

## Item 1 — Static routing and public files

Changed files:

- `vercel.json` — removed the SPA catch-all, routed known client paths to static prerender files, and passed published game IDs explicitly to their API handlers.
- `scripts/prerender.js` — added route-specific HTML shells for `/welcome`, `/settings`, each supported demo template, and `/editor/:id`; verified the public LLM and web app manifest files are copied.
- `client/src/main.jsx` — hydrates prerendered shells for nested project, settings, and saved-editor routes.
- `client/public/llms.txt` — added static product guidance for LLM crawlers.

Moved files: none.

Verification: `npm run build` passed; `npm test` passed (24 tests). The build emitted separate HTML files for all configured prerender destinations and `404.html`. Vercel's static 404 fallback is used by leaving unmatched paths without a rewrite.
