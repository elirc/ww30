# Query cache expiry course

This course follows result state through QueryForge Workbench (`package.json` name
`queryforge-workbench`; Next.js 15, Zod 3, React Query, an in-memory mock database). A structured query
definition (an AST of groups and rules over an `orders` dataset) is validated, hashed, compiled to a
SQL-like string for telemetry, and executed against 180 seeded orders
(`src/lib/db/mockData.ts:97`). Results are cached in-process by
[src/lib/cache/queryCache.ts](../src/lib/cache/queryCache.ts).

## The change

`QueryResultCache.set` stores `expiresAt = Date.now() + ttlMs` (line 58). The old `get` treated an entry
as expired only when `Date.now() > entry.expiresAt`, so at exact equality it returned the entry for one
more millisecond. Line 40 now uses `>=`, matching the half-open validity interval `[created, expiresAt)`.
The exact before-state is
[snapshots/src-lib-cache-queryCache.ts.before](snapshots/src-lib-cache-queryCache.ts.before); it differs
only on that line (compare with `diff --strip-trailing-cr`).

## The runtime check

[tests/runtime-cache-expiry.test.mjs](../tests/runtime-cache-expiry.test.mjs) loads the real class
through [tests/helpers/load-typescript.mjs](../tests/helpers/load-typescript.mjs), injects a `FixedDate`
whose `now()` returns a controllable number (lines 7-10), and checks reads before, at, and after the
boundary (three tests, lines 14-24). It is an in-memory TTL test, not a query-execution or database test.

## Course map

| File | What it teaches |
|---|---|
| [01-CODEBASE-MAP.md](01-CODEBASE-MAP.md) | The execution path with line numbers, and where the cache sits |
| [02-CONCEPTS.md](02-CONCEPTS.md) | Half-open intervals, lazy deletion, cache keys, eviction |
| [03-WORKED-CHANGE.md](03-WORKED-CHANGE.md) | The one-character diff and its reasoning |
| [04-TESTING-AND-DEBUGGING.md](04-TESTING-AND-DEBUGGING.md) | Both harnesses, the clock injection, gaps |
| [05-PRACTICE.md](05-PRACTICE.md) | Exercises with Goal and Check |
| [06-SOLUTIONS-AND-REVIEW.md](06-SOLUTIONS-AND-REVIEW.md) | Answers and senior-review findings |
| [07-TRACE-LAB.md](07-TRACE-LAB.md) | Trace tables for the cache and the execution path |
| [VERIFICATION.md](VERIFICATION.md) | What the recorded evidence covers |

## Two findings outside the cache that matter more

1. **Missing header means admin.** `requireSession` uses `request.headers.get("x-demo-user") ?? "user_admin"`
   (`src/lib/auth/session.ts:22`). A request with no identity header is treated as the `ADMIN` demo user.
2. **The index shortcut can return wrong rows for OR queries.** `analyzeQueryDefinition` flattens every rule
   in the tree regardless of group operator (`src/lib/query/optimizeQuery.ts:21-41`), and
   `OrderRepository.getIndexedCandidates` narrows the candidate set to the first index-friendly `equals` rule
   (`src/repositories/orderRepository.ts:43-71`). For a root `OR` of `status = X` and `customerRegion = Y`,
   orders matching only the region rule are never considered. The cache then stores that wrong result.

Details and exercises are in [06-SOLUTIONS-AND-REVIEW.md](06-SOLUTIONS-AND-REVIEW.md).
