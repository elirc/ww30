# Query cache expiry course

This course follows result state through [queryExecutionService.ts](../src/services/queryExecutionService.ts) and [queryCache.ts](../src/lib/cache/queryCache.ts). A query result is stored with `expiresAt = Date.now() + ttlMs`. The old `get` method considered an entry expired only when the current time was greater than that boundary. At exact equality it returned stale data for one boundary instant. The bounded fix changes the comparison to `>=`, matching the normal half-open validity interval `[created, expiresAt)`.

The runtime check [runtime-cache-expiry.test.mjs](../tests/runtime-cache-expiry.test.mjs) loads actual TypeScript through [load-typescript.mjs](../tests/helpers/load-typescript.mjs), injects a deterministic Date clock, and checks before, exact, and after expiry. It passes three cases. The test is a cache state regression, not a full query execution or database test.

The cache is part of CRUD-like operational state: `set` creates a temporary record, `get` reads it, and expiry deletes it. Exact boundary behavior matters because cached query results feed execution history and user-visible rows. This course maps that path, works the one-character fix, and limits claims to in-memory TTL semantics.
