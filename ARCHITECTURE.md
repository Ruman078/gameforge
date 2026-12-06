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

The editor flushes the latest saved project, uses the existing single-file HTML5 exporter, and sends that binary HTML as `text/html` to the owner-protected publish endpoint. PostgreSQL stores a capped standalone snapshot and the project title, creator name, template and a whitelisted cover thumbnail. `/play/:id` emits the per-game HTML document and SEO metadata; the raw game is served from a separate `/play/:id/game` endpoint inside an iframe without `allow-same-origin`. A restrictive CSP allows the exported inline bundle and its Blob modules while blocking external network requests. Unpublishing deletes the public snapshot. Project-list badges and the sitemap query live PostgreSQL publication rows; no fabricated counts or sample listings are used.

## Preview, export and script execution

1. Preview clones the project, resolves media URLs and creates one Phaser game. A scene registers its physics contacts, keyboard listeners and event interpreter on entry.
2. The selected physics system owns collision detection, integration and gravity. A scene transition creates the target scene while keeping project variables.
3. The optional scripting adapter sends a small state snapshot to a worker inside an opaque-origin sandboxed iframe. The worker receives script source, object data, keys and variables. It returns a bounded list of validated game commands. Hung scripts time out and the host is removed. Custom scripts must be attached and enabled. Imported script archives require explicit reenabling.
4. Stopping a preview destroys the game and its active script host. The React editor retains the authored coordinates, variables and objects.
5. The HTML5 exporter packages Phaser, the same runtime, event interpreter, script host, scene data and referenced media. The generated game has no dependency on the project API. The editable project exporter packages a versioned manifest and all project binaries instead.

## Operations and limits

PostgreSQL owns all persistent account, asset and project state. API routes apply bearer verification, ownership checks, bounded input and parameterized queries. Refresh operations require the same-site HttpOnly cookie and a request-intent header. Production deployments need a trusted HTTPS reverse proxy and a least-privilege application role. Project archive imports preflight directory entries and cap both declared and actual decompressed data. See the progress and testing documents for verified behavior and outstanding scope.
