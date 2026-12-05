# GameForge implementation plan

The initial repository inspection found an empty workspace. The deliverable is a local, full-stack JavaScript workspace with a separately deployable frontend, an Express API and PostgreSQL.

1. Establish the contracts for the versioned project document, authenticated API, asset references, runtime messages and export format. Pin compatible packages and add Windows-compatible workspace scripts.
2. Build database migrations, transactional document repositories, binary asset storage, account sessions and ownership checks. Exercise them against an isolated PostgreSQL database.
3. Build the public homepage, real starter previews, authentication, project library, settings and project wizard. Keep unsigned guest work in memory and support promotion into a user-owned project.
4. Implement a shared scene model, command history, interactive viewport, hierarchy, inspector and editable event rules. Serialize revision-checked saves and expose conflicts.
5. Build Phaser rendering, physics, input and event actions on an independent runtime copy. Package the same implementation and assets for static HTML5 hosting.
6. Verify scenes, input, collisions, variable updates, persistence, editable archives, standalone gameplay and account isolation. Record actual test results and any gaps.
7. Add advanced tools only where the runtime, persistence and export paths support them. Document their coverage separately from the core.

The JavaScript domain layer has no browser UI, Express or database dependency. Assets use stable document references. Preview receives a cloned document and resolved asset URLs. Versioned PostgreSQL saves are the persistence boundary.
