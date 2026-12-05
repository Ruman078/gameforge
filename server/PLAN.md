# Persistence and API implementation plan

1. Run a local PostgreSQL cluster and create separate application and test databases. Require environment-supplied credentials and TLS in production deployments.
2. Introduce transaction-scoped migrations. Store identity, sessions, project ownership, ordered scenes, objects, rules, binary assets, preferences and named revisions in relational tables. Preserve extension fields in JSONB.
3. Validate portable scene documents before persistence. Save through a single transactional aggregate with an expected revision, project-scoped identifiers and ownership checks.
4. Hash passwords with bcrypt, rotate refresh credentials, expire access tokens, reject cross-origin mutations, and scope every private endpoint to the current account.
5. Validate image and audio signatures and enforce upload bounds before inserting bytes. Return asset metadata independently of binary downloads.
6. Exercise authentication, ownership, revision conflicts, rollback, object round trips, retained snapshots, duplicate remapping and BYTEA delivery against a dedicated PostgreSQL test database.
