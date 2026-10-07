# Testing and debugging

## Harnesses

| Harness | Files | Command |
|---|---|---|
| Vitest | `tests/auth/queryExecutionAuthorization.test.ts`, `tests/services/queryConfigIsolation.test.ts`, `tests/services/queryConfigStatusTransition.test.ts`, `tests/validation/querySchemas.test.ts` | `npm test` -> `vitest run` (config `vitest.config.ts`) |
| `node:test` VM lab | `tests/runtime-cache-expiry.test.mjs` | `node --experimental-vm-modules --test tests/runtime-cache-expiry.test.mjs` |

The lab avoids sleeping: a sleep-based expiry test can pass or fail depending on scheduler timing and would
hide a one-millisecond boundary error.

## Debugging a boundary failure

Print `entry.expiresAt` and the injected `now`. At 1099 a hit is correct; at 1100 the entry must be deleted.
Asserting only the return value is not enough — the exact-boundary test rewinds the clock to 1000 and reads
again to prove the entry was deleted, not merely withheld. If `store.delete` never fires at equality,
check that the VM received the `FixedDate` global (the `globals` option at line 10).

The type stubs at line 10 exist because TypeScript's `import { CompiledQueryPlan, OrderRecord }` remains a
runtime import after type stripping. They are contracts, not a replacement cache.

## What the Vitest suite covers

- `queryExecutionAuthorization.test.ts:11` — a `VIEWER` cannot execute an ad-hoc query.
- `queryConfigIsolation.test.ts:8` — one analyst cannot read another's private config.
- `queryConfigStatusTransition.test.ts:8` — `ARCHIVED -> ACTIVE` is rejected.
- `querySchemas.test.ts:6` — a malformed payload fails Zod.

## Gaps

- No test calls `requireSession` without the header (which yields `user_admin`, `session.ts:22`).
- No test checks `OrderRepository.execute` results against a brute-force filter; the OR/index bug in
  [06-SOLUTIONS-AND-REVIEW.md](06-SOLUTIONS-AND-REVIEW.md) would be caught by one.
- No service-level test covers a cache hit (`cacheHit: true` row) or an exact-boundary miss.
- No test updates an `ARCHIVED` config (allowed today, `queryConfigService.ts:53-78`).

## A service-level follow-up

Construct `QueryExecutionService` with default repositories after `resetDefaultMockDatabase()`
(`src/lib/db/mockDb.ts`), execute the same ad-hoc definition twice as an analyst, and **Check:** the first
execution row has `cacheHit: false`, the second `cacheHit: true`, and both have status `SUCCEEDED`. Note the
module-level `queryResultCache` is shared across tests in the same process, so use a definition no other
test uses.
