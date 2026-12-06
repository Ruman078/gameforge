# GameForge PostgreSQL storage

PostgreSQL stores account credentials, authenticated sessions, editor preferences, playable project state and uploaded files. The application uses the `pg` connection pool. The schema is defined in `database/migrations/001_foundation.sql`. The migration runner acquires a transaction-scoped advisory lock and records each applied migration in `schema_migrations`. Run `npm run db:migrate` before starting the API.

## Records and relationships

| Table | Identity and relationships | Stored data |
| --- | --- | --- |
| users | UUID primary key, unique normalized email | Display name, optional bcrypt hash, optional Google subject and creation time |
| refresh_sessions | UUID, belongs to one user | Keyed refresh-token digest and expiration |
| user_preferences | One row per user | Editor preferences as JSONB |
| projects | UUID, belongs to one user | Current revision, startup scene, timestamps and project metadata |
| scenes | Composite project and scene ID | Scene order, name, camera, gravity, background and extensions |
| game_objects | Composite project, scene and object ID | Draw order, parent and component JSONB |
| events | Composite project, scene and position | Ordered trigger, conditions, actions and execution options |
| assets | UUID, belongs to one project | Name, MIME, length, dimensions, SHA-256 and original BYTEA contents |
| project_versions | UUID, belongs to one project | Named revision, full JSONB snapshot and creation time |
| published_games | Stable public UUID, unique project, belongs to the same user | Public title/creator metadata, whitelisted thumbnail, standalone HTML snapshot, byte count, SHA-256 and publication timestamp |
| reports | UUID primary key; game UUID and title stored as an immutable snapshot | User-submitted reason and details for a published game; no reporter account or network address is stored |

Project metadata contains project settings, variables, animations, scripts and the asset manifest. The scene settings omit object and event arrays. Child rows provide these arrays when the repository reconstructs a document. A composite deferred foreign key ties each project's startup scene to its own scenes. Another composite deferred foreign key constrains every parent object to the same project and scene. The domain validator rejects parent cycles, missing scripts and duplicate entity identifiers.

The project owner is checked inside database transactions. API updates acquire a project row lock, compare the client's revision, check asset references, replace ordered scene records and increment the revision. Everything commits together. Independent readers use a repeatable-read snapshot. A stale writer receives HTTP 409. The editor's object identifiers survive round trips.

Uploading immutable binary content does not increment a project revision. The next document save attaches its metadata and references. Downloads join to the project's owner. Asset removal checks the current scene, metadata, events and historical snapshots for references. Project deletion cascades to all child records and binary files. Account deletion cascades to that user's projects, preferences and sessions.

Migration `002_google_identity.sql` permits passwordless Google accounts, stores a unique Google subject, and enforces that each account has either a password hash or a Google identity. Run `npm run db:migrate` before starting the updated API. Existing password accounts retain their password and can be linked after a verified Google sign-in with the same email.

Migration `004_published_games.sql` stores the actual standalone HTML snapshot in PostgreSQL with a 4 MiB size constraint. Deleting the owning project or account cascades to its publication. The game is served only through the public sandboxed play route; the library project remains owner-scoped.

Migration `005_reports.sql` adds public game reports. Reports keep a snapshot of the game UUID and title rather than a foreign key, so unpublishing or deleting the game does not remove submitted safety reports. The public endpoint accepts a reason category and 10–1,500 characters of detail, does not require a sign-in, and does not store a reporter account or IP address. Its in-memory rate limit is best-effort per warm function instance on serverless deployments.

## Provisioning

Install PostgreSQL 16 or newer and create separate application and integration test databases. From an administrative `psql` session, these commands create a dedicated application role. Supply a generated local password when prompted.

```sql
CREATE ROLE gameforge LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
\password gameforge
CREATE DATABASE gameforge OWNER gameforge;
CREATE DATABASE gameforge_test OWNER gameforge;
```

Set `DATABASE_URL` and `TEST_DATABASE_URL` in the workspace root `.env`. Use a database name ending in `_test` for integration tests. Use SCRAM authentication for TCP clients. For a production deployment, run migrations through a schema-owner role, grant the API role CONNECT, schema USAGE and SELECT/INSERT/UPDATE/DELETE on application tables, require TLS, and configure backups and a restore exercise.

On the delivered Windows workstation, the native PostgreSQL 17.12 cluster uses port 55432 and listens on the IPv4 loopback interface. The project .env contains the application connection details. The cluster can be restarted with PowerShell after a machine restart.

```powershell
$pgHome = Join-Path $env:LOCALAPPDATA 'GameForgeTools'
$pgCtl = Join-Path $pgHome 'pg17\package\native\bin\pg_ctl.exe'
$pgData = Join-Path $pgHome 'data17'
& $pgCtl -D $pgData status
& $pgCtl -D $pgData -l (Join-Path $pgHome 'postgresql.log') -o '-h 127.0.0.1 -p 55432' -w start
```

Use the start command when status reports a stopped server. The service does not require an administrator login or a system-wide Windows service.

## Demonstration queries

```sql
SELECT id, metadata->>'name' AS project_name, revision, updated_at
FROM projects ORDER BY updated_at DESC;

SELECT s.settings->>'name' AS scene, count(o.id) AS object_count
FROM scenes s LEFT JOIN game_objects o
  ON o.project_id = s.project_id AND o.scene_id = s.id
GROUP BY s.project_id, s.id, s.settings ORDER BY scene;

SELECT name, mime_type, width, height, octet_length(file_data) AS stored_bytes
FROM assets ORDER BY created_at DESC;
```
