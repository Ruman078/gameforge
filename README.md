# GameForge

Imagine. Build. Play.

GameForge is a browser-based 2D game studio. Design a scene in React, set object properties in the inspector, add no-code gameplay rules, test with Phaser, and export a playable HTML5 game or ZIP. Signed-in creators can publish a standalone game snapshot from a saved project and unpublish it later. Account projects and uploaded binaries live in PostgreSQL. Guest editing uses browser memory.

## Open the studio

The default development URL is [localhost:5173](http://localhost:5173/). Choose **Explore the editor** to edit Mosslight Hollow immediately. Choose **Start creating** to register, create a project and save changes to your library. A guest can also download an editable project or a playable game.

## Install on Windows

1. Install Node.js 22.12 or newer with npm. Install PostgreSQL 16 or newer with the PostgreSQL service, command-line tools and an administrative account. The current development workspace also supports its already-configured local PostgreSQL 17 cluster.
2. Open PowerShell in the repository. Run `npm run setup`. This installs both workspaces and creates an ignored `.env` with random signing keys if the file does not already exist.
3. In **SQL Shell (psql)** as a database administrator, create a dedicated application role and databases. Set a strong password at the interactive prompt.

   ```sql
   CREATE ROLE gameforge LOGIN;
   \password gameforge
   CREATE DATABASE gameforge OWNER gameforge;
   CREATE DATABASE gameforge_test OWNER gameforge;
   ```

4. In `.env`, set `DATABASE_URL` and `TEST_DATABASE_URL` to the corresponding PostgreSQL connection strings. URL-encode special characters in passwords. `.env.example` documents the other settings. Keep secrets out of variables beginning with `VITE_`.
5. Run the migrations and start the application.

   ```powershell
   npm run db:migrate
   npm run dev
   ```

The frontend listens on port 5173 and proxies `/api` to the API on the configured port (5000 by default). Use `npm run dev:client` or `npm run dev:server` to start one workspace. A connection failure at startup identifies the unavailable PostgreSQL service. The database and its data directory should outlive the application process.

## Create a demo account

Choose a private `DEMO_PASSWORD` of at least 12 characters and a `DEMO_EMAIL` in your development environment. Run `npm run db:seed` to create the account and an editable Mosslight Hollow project. Existing accounts are preserved. The public demo also works without an account.

## Enable Google sign-in

Google sign-in uses Google Identity Services and a server-verified ID token. Configure the OAuth branding/consent screen, then create an OAuth client in Google Auth Platform as a **Web application**. Under **Authorized JavaScript origins**, add both `http://localhost` and `http://localhost:5173` for local development, plus the exact HTTPS origin you use in production. This callback-based setup does not need an authorized redirect URI.

Copy the Web client ID (it ends in `.apps.googleusercontent.com`) into both `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID` in the root `.env`. The browser value is a public client identifier; do not put a client secret in the frontend. Restart `npm run dev` after changing `.env`. For production, provide `VITE_GOOGLE_CLIENT_ID` before building the frontend and `GOOGLE_CLIENT_ID` to the running API. If the OAuth app is in External testing mode, add the Google accounts you'll test with to its test-user list. The server checks the token audience, signature, issuer and verified email before creating or linking an account. Email/password sign-in works without Google credentials.

See [Google's Web client ID setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) and [backend ID token verification guide](https://developers.google.com/identity/sign-in/web/backend-auth). Production hosts with a restrictive Content Security Policy must allow Google's Identity Services script and frame origins as described in [Google's integration guide](https://developers.google.com/identity/gsi/web/guides/integrate).

## Enable password recovery

Password recovery sends a Resend email containing a one-time link that expires after 20 minutes. Set `RESEND_API_KEY` and `RESEND_FROM` in the server environment, and verify the sender domain with Resend. `RESEND_FROM` can use a value such as `GameForge <no-reply@your-verified-domain.com>`. Until both values are configured, the sign-in page does not show the forgot-password link. See [Resend's email API](https://resend.com/docs/api-reference/emails/send-email) for sender and API key setup.

## Build and verify

```powershell
npm run build
npx playwright install chromium
npm test
npm run test:e2e
node tests/editor-browser.js
node tests/versions-browser.js
node tests/runtime-browser.js
node tests/tilemap-browser.js
node tests/creative-browser.js
```

The production client is written to `client/dist`. The browser checks require the dedicated PostgreSQL test database and Chromium; they exercise the editor, runtime, advanced tools and standalone export. See [testing](TESTING.md) for the recorded results and verification limits.

## Deploy

Serve `client/dist` with an HTTPS static server, return `404.html` for unknown frontend paths, and reverse-proxy `/api` to the Node application. Set `NODE_ENV=production`, the exact HTTPS `CLIENT_ORIGIN` and `SITE_URL`, database connection, and distinct random signing secrets on the server and Vercel. `SITE_URL` is read during the Vite build and prerender step for canonical and social metadata. Run migrations before starting `npm start --workspace @gameforge/server`. Prefer serving the frontend and API under the same site for the refresh cookie. Configure verified TLS for managed PostgreSQL using `DATABASE_SSL=true` and the provider’s trusted CA chain. Uploaded projects and binaries require database backups.

The authentication client retries a failed authenticated request once after refresh. Refresh attempts are serialized across same-origin tabs with the Web Locks API, with a local-storage lease and BroadcastChannel fallback; access tokens are not persisted to storage. API rate limits currently use `express-rate-limit`'s in-memory store. On serverless deployments, each warm function instance has its own counters, so these are best-effort burst guards rather than global quotas; use a shared store if strict cross-instance limits are required.

For Neon deployments, set the application's `DATABASE_URL` to the pooled connection string whose hostname contains `-pooler`; this is intended for web and serverless request traffic. Set `MIGRATION_DATABASE_URL` to the direct, unpooled connection string for `npm run db:migrate`. Each warm function process reuses one `pg.Pool`, capped at two connections by default (`DATABASE_POOL_MAX`, maximum five).

Large direct uploads and project imports are capped at a 4 MiB request body to stay below Vercel's serverless body limit. The editor rejects individual assets above 3.9 MiB before upload and estimates the full project-import body, including multipart overhead. Larger files need to be reduced or split until a direct-to-object-storage upload service is configured.

An exported **HTML5 game** needs only a static HTTP(S) server. Extract its ZIP and serve the directory containing `index.html`. An **editable project** uses a separate `.gameforge` archive format and can be imported from the project library.

## Project guides

- [Architecture, runtime and security boundaries](ARCHITECTURE.md)
- [Database tables, constraints and migrations](DATABASE.md)
- [REST API and authentication contracts](API.md)
- [University demonstration walkthrough](docs/DEMONSTRATION.md)
- [Implementation plan](IMPLEMENTATION_PLAN.md), [delivery status and limitations](PROGRESS.md), [change history](CHANGELOG.md)
