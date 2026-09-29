# Concepts: half-open TTL intervals

A TTL of 100 milliseconds means an entry created at time 1000 is valid for times 1000 through 1099 in integer-millisecond reasoning. At 1100, its lifetime has ended. This is the half-open interval `[1000, 1100)`. A strict `>` comparison implements `(1100, infinity)` as the expiration region and incorrectly serves the value at 1100. Replacing it with `>=` makes the cache’s code match its temporal contract.

This is a state transition: a valid entry becomes expired, then is removed. Removal is observable because subsequent reads return null and the map no longer retains that key. The [QueryResultCache](../src/lib/cache/queryCache.ts) does not refresh entries on read, so boundary policy is simple and deterministic.

| now relative to expiresAt | expected get |
|---|---|
| lower | cached result |
| equal | null and deletion |
| higher | null and deletion |

The fix says nothing about distributed clocks, stale database data, or concurrent callers. Each process owns an in-memory map and its own `Date.now`. A production distributed cache needs server-defined TTL semantics. Students should also notice that the service still persists a cache-hit execution row; correcting expiry must not bypass that audit-like behavior. Exact boundaries are small code decisions with visible product consequences.
