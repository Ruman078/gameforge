# GameForge HTTP API

Use `/api/v1` as the versioned prefix. The editor can use the equivalent `/api` route through the same-origin Vite proxy. JSON responses contain the fields described below. Error responses use `{ "error": { "code": "...", "message": "..." } }`. The API sends private responses with cache control disabled.

## Accounts

| Method and path | Input | Result |
| --- | --- | --- |
| POST /auth/register | username, email, password | 201 with user and accessToken |
| POST /auth/login | email, password | 200 with user and accessToken |
| POST /auth/google | credential (Google Identity Services ID token) | 200 with user and accessToken; creates a user or links a verified matching email |
| GET /auth/password-reset/status | — | `{ enabled }`; enabled only when the email provider is configured |
| POST /auth/password-reset | email | 202 with a generic message that does not disclose whether an account exists |
| POST /auth/password-reset/confirm | token, password, confirmPassword | 200 after consuming a valid, single-use reset token |
| POST /auth/refresh | Current refresh cookie and intent header | New accessToken, user and rotated refresh cookie |
| POST /auth/logout | Current refresh cookie and intent header | 204, clears cookie and revokes session |
| GET /auth/me | Bearer token | user |
| PATCH /auth/password | currentPassword when set, newPassword | user and replacement session credentials; Google-only accounts may add a password |
| DELETE /auth/account | confirm set to DELETE, and password when set | 204, account and associated data deleted |
| GET /auth/preferences | Bearer token | preferences object |
| PATCH /auth/preferences | preferences object | Merged preferences |
| GET /health | None | status and database after a database query |

All project endpoints require `Authorization: Bearer <accessToken>`. Access tokens expire after 15 minutes. The server checks their session IDs on each protected request. Refresh credentials expire after seven days, use a keyed digest in PostgreSQL and rotate on each refresh. Browsers receive them as HttpOnly, SameSite=Strict cookies. Production cookies require HTTPS. Include credentials in browser requests and send `X-GameForge-Request: 1` on refresh and logout. The server enforces its configured Origin allowlist for browser mutations. Failed authentication uses HTTP 401. A resource outside the user's account returns HTTP 404.

Username length is 2–48 characters. Passwords require eight characters and support up to 72 UTF-8 bytes. Registration and login share per-address throttling. Password changes close other sessions.

Google sign-in requires the same Web client ID in server `GOOGLE_CLIENT_ID` and browser `VITE_GOOGLE_CLIENT_ID`. The browser sends the Google credential to `/auth/google`; the server verifies its signature, audience, issuer, expiry and verified-email claim before issuing GameForge's normal access token and refresh cookie. A matching verified email links to an existing password account. A Google-only account has `hasPassword: false` and can add a password later. When Google credentials are not configured, the endpoint responds with `503 GOOGLE_SIGN_IN_DISABLED`.

Password recovery requires `RESEND_API_KEY` and a verified `RESEND_FROM` sender. Request links are random and stored only as HMAC-SHA-256 digests in PostgreSQL; they expire after 20 minutes and are removed when consumed. A password reset revokes all existing refresh sessions. When Resend is not configured, the sign-in page hides the recovery link and the status endpoint returns `{ enabled: false }`.

## Projects

A full project response is `{id, revision, updatedAt, createdAt, document}`. Each successful document edit yields a new revision. The service checks the supplied revision within a transaction.

| Method and path | Input | Result |
| --- | --- | --- |
| GET /projects | Optional limit (1–200), offset | projects array with ID, name, gameType, description, template or thumbnail when set, `isPublished`, revision, timestamps |
| POST /projects | document | 201 project |
| GET /projects/:id | None | Project |
| PUT /projects/:id | document, revision | Saved project |
| GET or PUT /projects/:id/state | Same as project read or save | Project |
| PATCH /projects/:id | name, revision | Renamed project |
| POST /projects/:id/duplicate | Optional name | 201 copied project with remapped entity IDs and asset bytes |
| DELETE /projects/:id | None | 204 |
| POST /projects/import | Multipart document and asset files | 201 imported project |
| GET /projects/:id/publish | None | Owner's current publication status and public page metadata |
| PUT /projects/:id/publish | `text/html` standalone GameForge export (up to 4 MiB) | Publishes or replaces the public game snapshot |
| DELETE /projects/:id/publish | None | Removes the public page and game; project remains private in the Library |

Publishing exports a standalone HTML game in the browser, then stores that exact snapshot and its metadata in PostgreSQL. A stable public UUID is assigned per project. The public `/play/:id` page has title, creator, canonical, Open Graph and Twitter metadata; `/play/:id/game` serves the standalone export in a sandboxed iframe with restrictive CSP and no network access. The sitemap includes published UUIDs from PostgreSQL and drops them after unpublishing. No play counts or featured games are generated.

| Method and path | Input | Result |
| --- | --- | --- |
| GET /public/games/:id | Public UUID | Public game metadata; no authentication |
| GET /play/:id | Public UUID | HTML play page with OG/Twitter metadata |
| GET /play/:id/game | Public UUID | Standalone game HTML, sandbox policy, no store caching |
| GET /sitemap.xml | None | Public routes plus currently published games |

The project document contains a dimensions pair, a startupSceneId, scene and object definitions, events, variables, scripts, animations and an asset manifest. Asset references must identify files in the same project. An empty document needs a name, width, height, startupSceneId and at least one scene with an ID, name and objects array. Optional collections default to empty. Built-in artwork uses texture keys and requires no upload.

## Files and portable projects

### Entity operations

All scene and object requests are nested under `/projects/:id/scenes`. A scene ID is scoped to its project. Reads return the selected entity or collection and the current revision. Mutations take the current revision in the JSON body, use the same atomic save implementation as PUT /state and return the updated project envelope.

| Method and suffix | Additional request body fields |
| --- | --- |
| GET / | Read scenes |
| POST / | scene with at least a name |
| GET /:sceneId | Read one scene |
| PATCH /:sceneId | changes with editable settings |
| DELETE /:sceneId | Remove a scene, retaining at least one |
| POST /:sceneId/duplicate | Copy the scene with new identifiers |
| GET /:sceneId/objects | Read objects |
| POST /:sceneId/objects | object with name, type and component fields |
| PATCH /:sceneId/objects/:objectId | changes |
| DELETE /:sceneId/objects/:objectId | Remove the object and unparent its children |
| POST /:sceneId/objects/batch | updates array of objects containing id and changes |

### Asset operations

| Method and path | Input | Result |
| --- | --- | --- |
| GET /projects/:id/assets | None | assets metadata list |
| POST /projects/:id/assets | Multipart field file | 201 with asset metadata |
| GET /projects/:id/assets/:assetId/file | Bearer token | Binary image or audio and verified Content-Type |
| DELETE /projects/:id/assets/:assetId | None | 204 or 409 ASSET_IN_USE |

An upload returns `{asset:{id,name,mime,size,width,height,hash,createdAt}}`. The default file limit is 10 MiB and the project quota is 256 MiB, up to 2000 files. PNG, JPEG, WebP, MP3, WAV and Ogg are identified using file signatures. Authenticated clients fetch binary assets as blobs. PNG and WebP sprite sheets use the ordinary image upload route.

Editable archive import sends a multipart request with the formatVersion 1 JSON in `document` and repeated `files` parts. Each filename is its original asset ID. The asset manifest supplies the display name. The server validates each binary, cross-checks the manifest, generates new IDs, disables imported scripts and commits the document and its files in one transaction. Requests require Content-Length and support at most 256 files, 6 MiB of JSON and 64 MiB total.

## Versions

| Method and path | Input | Result |
| --- | --- | --- |
| GET /projects/:id/versions | None | versions list |
| POST /projects/:id/versions | name | 201 version metadata |
| POST /projects/:id/versions/:versionId/restore | Current revision | Restored project at a new revision |
| DELETE /projects/:id/versions/:versionId | None | 204 |

A restore snapshots the outgoing state first. Version retention is capped at the 30 most recent records.

## Failure handling

| Status | Client action |
| --- | --- |
| 400 | Correct invalid document data, identifiers or request fields |
| 401 | Refresh once or sign in again |
| 403 | Check client origin and cookie request intent |
| 404 | Return to the project list |
| 409 | Preserve pending edits and handle the newer revision or referenced asset |
| 411 / 413 / 415 | Check request length, upload size and supported format |
| 429 | Retry after the rate-limit window |
| 500 | Preserve unsaved work and inspect the server log |
