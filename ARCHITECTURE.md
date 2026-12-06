# Architecture

GameForge connects an authoring application, a portable game model, a Phaser runtime, and a PostgreSQL API. The model contains ordinary serializable data. Both the editor and the export read that data.

```mermaid
flowchart LR
    UI["React editor"] --> Store["Zustand document and history"]
    Store --> API["Express use cases"]
    API --> DB[("PostgreSQL")]
    Store --> Preview["Phaser preview"]
    Store --> Archive["JSZip exporter"]
    Archive --> Game["Standalone Phaser game"]
    Preview --> Host["Opaque iframe and script worker"]
    Game --> Host
```

## Components

| Responsibility | Implementation |
| --- | --- |
| Presentation | React Router pages, project wizard, dashboard and editor panels under `client/src` |
| Application operations | Project API client, command store, persistence coordinator, import/export coordinators and backend use cases |
| Domain | Project/scene/object factories and template definitions under `shared`, server document and upload validators |
| Infrastructure | PostgreSQL repositories, bcrypt/JWT session service, authenticated binary transport, Phaser adapter and ZIP packaging |

## Source map and routing

| Path | Contents |
| --- | --- |
| `client/src/app` | Browser router, auth guard, route shell and project/editor route loaders |
| `client/src/pages` | Landing, template library, dashboard, sign-in, recovery, guide and settings pages |
| `client/src/editor` | Editor panels, commands, document store, autosave and editor styles |
| `client/src/engine` | Preview lifecycle, Phaser bridge, event execution, physics adapters, script sandbox and exporters |
| `client/src/ui` | Shared navigation, controls, template cards and landing sections |
| `client/src/lib` | HTTP client, catalog, theme, motion and browser utilities |
| `client/src/styles` | Design tokens and shared/page styles |
| `shared` | Browser/server project factories, templates, events, motion and engine-independent helpers |
| `server/src/presentation` | Express routers and HTTP response formatting |
| `server/src/application` | Auth, project, asset, publish and persistence use cases |
| `server/src/domain` | Validated project and account rules |
| `server/src/infrastructure` | PostgreSQL repositories, sessions, email delivery and database setup |
| `api` | Vercel Node function entry points for the API, public game page, game HTML and sitemap |
| `scripts` | Setup, development, build/prerender and test orchestration |

The browser routes are declared in `client/src/app/App.jsx`. `/` and `/welcome` render the landing page; `/templates` renders the starter library; `/guide` and `/about` share the guide page; `/signin`, `/signup`, `/forgot-password` and `/reset-password` render the auth/recovery pages. `/projects` and `/projects/new` require a restored session. `/settings` and `/editor/:id` are owner-authenticated. `/editor/demo/:template` opens a guest editor without saving a server project. The page routes are lazy-loaded; the editor's Scripts and Preview modules are further lazy-loaded when their tab or Play mode is opened. The project-library route renders its shell while session restoration runs and overlaps the project-list request with that restoration so the first meaningful content is not held behind a loading waterfall.

The Express app in `server/src/app.js` mounts `/api` and `/api/v1` routers, public `/play` routes and `/sitemap.xml`. The auth router handles register/login, Google token exchange, refresh/logout, password recovery, account and preferences. The project router handles project CRUD/import, snapshots, publishing, assets and nested scene/object reads and edits. Vercel maps `/api/*`, `/play/:id`, `/play/:id/game` and `/sitemap.xml` to Node functions in `api/`; the public game page and exported game HTML use native Node response APIs there. Static public pages are generated separately and rewired by `vercel.json`.

## State and engine boundary

The shared project document is the portable boundary between the UI, server, preview and export. It contains JSON data and references to binary assets, never live Phaser objects, DOM nodes or editor React state. `client/src/editor/store.js` owns document edits and bounded undo/redo history through Zustand. Selection, active scene, tools, viewport transform and panel layout remain editor state. `client/src/editor/persistence.js` serializes writes and checks the server revision; runtime state is a clone and is discarded when Play stops.

The engine adapter in `client/src/engine` maps document objects and events to Phaser. Preview is imported when Play starts, not with the public pages or editor route shell. The Scripts panel (and its Monaco dependency) is imported only when the Scripts tab opens. Phaser's current package bundle includes its Matter implementation, so Arcade and Matter code are both present in the deferred Phaser chunk once Play starts; the build does not yet split the selected physics implementation into separate chunks. Export packages the standalone runtime and referenced binaries into one HTML document. The editable `.gameforge` archive is a separate project/document format.

## Build and prerender pipeline

`npm run build` invokes the client Vite production build and then `scripts/prerender.js`. Vite emits the browser entry plus asynchronous route, editor, script and preview chunks. The prerender entry in `client/src/entry-prerender.jsx` renders the public landing, templates, guide, about and auth pages into their own HTML files; prerendering adds route-specific title, description, canonical, Open Graph and Twitter metadata. `vercel.json` serves those generated files directly, rewrites public game and API paths to functions, and sends remaining app routes to `index.html` for React Router hydration. `scripts/prerender.js` also emits the sitemap and route metadata used by the public pages.

The editor maintains the active scene, selection, view transform, tool, layout and history separately from the project. A change to authored data creates a bounded history entry. Pan, zoom and play state belong to the session. The pointer-to-world conversion uses the viewport camera transform. Objects have center-based positions and rotation in degrees.

## Project format

Version 1 contains the project resolution, physics engine, startup scene ID, global variables, ordered scenes, asset metadata, animations, scripts and prefab definitions. Each scene has its own objects, events, background, gravity, optional variables, camera settings and optional tilemap. The tilemap stores tile size, tileset reference, ordered layer rows and solid tile indexes. It is saved with the scene. A paint stroke is one editor command. Preview and export read the same data: Arcade Physics collides with tile layers, while Matter Physics uses merged static rectangles. Scene objects carry their render type, transform, visual properties, tags, texture/asset reference and physics configuration; HUD elements and particle emitters are scene objects with additional component data. A physics body can be a string such as `static` or a configuration object such as `{"type":"dynamic","worldBounds":true}`. Prefabs are reusable object definitions; instances keep placement and per-instance overrides in scene data. Camera and particle actions use the same visual-event interpreter in preview and standalone export.

```json
{
  "id": "pickup-rule",
  "name": "Collect coin",
  "enabled": true,
  "trigger": {"type": "overlap", "a": "player", "b": "coin"},
  "conditions": [],
  "actions": [
    {"type": "addVariable", "variable": "Score", "value": 1},
    {"type": "destroy", "target": "$other"}
  ]
}
```

The event interpreter matches identifiers or tags. It preserves the ordered participants of a collision, so `$other` identifies the actual coin in that pair. A text object containing `Score {Score}` reads the variable. Runtime state is disposable and never written back into the document automatically.

## Authentication and saves

```mermaid
sequenceDiagram
    participant E as Editor
    participant A as API
    participant D as PostgreSQL
    participant G as Google Identity Services
    E->>A: Register or password sign in
    A->>D: Verify credentials and store refresh session hash
    A-->>E: Access JWT and HttpOnly refresh cookie
    E->>G: Request Google credential
    G-->>E: Signed ID token
    E->>A: POST /auth/google with ID token
    A->>G: Verify signature, audience, issuer and claims
    A->>D: Create/link Google identity and store refresh session hash
    A-->>E: Access JWT and HttpOnly refresh cookie
    E->>A: Save document with revision and bearer token
    A->>D: Check ownership and lock the project
    alt Revision matches
        A->>D: Replace ordered scene data and increment revision
        A-->>E: Committed revision
    else Revision changed
        A-->>E: Conflict response
    end
```

Google Identity Services runs in the browser only to render Google's official button and obtain its ID token. The server verifies that token using `GOOGLE_CLIENT_ID`; both the server and Vite client must use the same public Web client ID. The API never trusts a client-supplied email. It only links an existing email after Google's verified-email claim passes validation. The ID token is exchanged for GameForge's existing short-lived access JWT and rotating HttpOnly refresh cookie.

The editor debounces edits and serializes saves. An edit arriving during a request is sent against the next revision. A stale revision stops autosave and preserves the local document for export. Authenticated assets are read through ownership-checked endpoints and displayed using session-scoped object URLs.

## Public game publishing

The editor flushes the latest saved project, uses the existing single-file HTML5 exporter, and sends that binary HTML as `text/html` to the owner-protected publish endpoint. PostgreSQL stores a capped standalone snapshot and the project title, creator name, template and a whitelisted cover thumbnail. `/play/:id` emits the per-game HTML document and SEO metadata; the raw game is served from a separate `/play/:id/game` endpoint inside an iframe without `allow-same-origin`, with autoplay explicitly allowed for game audio. Public play handlers use native Node response methods so they work both under Express and as Vercel Node functions. A restrictive CSP allows the exported inline bundle and its Blob modules while blocking external network requests. Unpublishing deletes the public snapshot. Project-list badges and the sitemap query live PostgreSQL publication rows; no fabricated counts or sample listings are used.

## Preview, export and script execution

1. Preview clones the project, resolves media URLs and creates one Phaser game. A scene registers its physics contacts, keyboard listeners and event interpreter on entry.
2. The selected physics system owns collision detection, integration and gravity. A scene transition creates the target scene while keeping project variables.
3. The optional scripting adapter sends a small state snapshot to a worker inside an opaque-origin sandboxed iframe. The worker receives script source, object data, keys and variables. It returns a bounded list of validated game commands. Hung scripts time out and the host is removed. Custom scripts must be attached and enabled. Imported script archives require explicit reenabling.
4. Stopping a preview destroys the game and its active script host. The React editor retains the authored coordinates, variables and objects.
5. The HTML5 exporter packages Phaser, the same runtime, event interpreter, script host, scene data and referenced media. The generated game has no dependency on the project API. The editable project exporter packages a versioned manifest and all project binaries instead.

## Operations and limits

PostgreSQL owns all persistent account, asset and project state. API routes apply bearer verification, ownership checks, bounded input and parameterized queries. Refresh operations require the same-site HttpOnly cookie and a request-intent header. Production deployments need a trusted HTTPS reverse proxy and a least-privilege application role. Project archive imports preflight directory entries and cap both declared and actual decompressed data. See the progress and testing documents for verified behavior and outstanding scope.
