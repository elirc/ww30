# Solutions and review

Exercise one follows `[5000,5060)`: 5059 hits, 5060 expires, and 5061 remains absent. Exercise two checks lazy eviction by rewinding the clock after expiry; the deleted value cannot reappear. Exercise three traces the service miss path but requires a service-level test for execution records. Exercise four identifies a separate capacity policy; do not conflate maxEntries with TTL. Exercise five recognizes that role-aware keys must be assessed against the actual visibility model.

Review [queryCache.ts](../src/lib/cache/queryCache.ts) with five points: one for recognizing exact equality, one for preserving lazy deletion, one for deterministic clock tests, one for avoiding unsupported distributed claims, and one for checking the original [snapshot](snapshots/src-lib-cache-queryCache.ts.before). A weak review tests only “after” expiry and misses the regression. Another changes TTL calculation rather than the faulty comparison, expanding scope.

The passing TAP evidence has three actual class tests. It does not prove Next route behavior, authorization, or order results. A sound review states that limitation while accepting a focused fix. Also inspect the service’s cache-hit finalization separately if telemetry is part of the release criteria.
