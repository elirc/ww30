# Codebase map

## Layers

| Layer | Files |
|---|---|
| Pages and components | `src/app/queries/page.tsx`, `src/components/query-builder/*.tsx` |
| Client identity | `src/components/auth/DemoSessionProvider.tsx` — stores the chosen user in `localStorage` (lines 27, 36) and sets `x-demo-user` on every request (line 44) |
| Routes | `src/app/api/query-configs/**`, `src/app/api/query-executions/route.ts`, `src/app/api/datasets/orders/schema/route.ts`, `src/app/api/auth/session/route.ts` |
| Auth | `src/lib/auth/session.ts` (`requireSession`), `src/lib/auth/permissions.ts` (`rolePermissions`, `assertPermission`) |
| Validation | `src/lib/validation/querySchemas.ts` (Zod shape), `src/lib/query/validateQuery.ts` (semantic rules) |
| Query engine | `serializeQuery.ts` (canonical JSON + hash), `compileQuery.ts`, `optimizeQuery.ts`, `queryMatcher.ts`, `catalog.ts` under `src/lib/query/` |
| Services | `src/services/queryConfigService.ts`, `queryExecutionService.ts`, `datasetService.ts` |
| Repositories | `src/repositories/orderRepository.ts`, `queryConfigRepository.ts`, `queryExecutionRepository.ts` over `src/lib/db/mockDb.ts` |
| Cache | `src/lib/cache/queryCache.ts` — one module-level `QueryResultCache` (line 64) with TTL 60 s and 50 entries (line 31) |

`prisma/schema.prisma` describes an intended PostgreSQL model; no code imports `@prisma/client`.

## Walkthrough: `executeInternal` (`src/services/queryExecutionService.ts:66-150`)

1. Line 71 `assertPermission(session, "queries:execute")` — `ADMIN` and `ANALYST` only
   (`permissions.ts:14-34`).
2. Line 72 `assertSafeQueryDefinition` (`validateQuery.ts:65-93`): dataset must be `orders`, page ≥ 1,
   page size ≤ 100, at most three sorts on sortable fields, every group non-empty, every rule on a
   queryable field with an allowed operator and value arity.
3. Line 74 `createQueryHash` — a 32-bit djb2-style hash of the canonical JSON
   (`serializeQuery.ts:32-58`). The canonical form includes pagination, so page 2 has its own key.
4. Line 75 `compileQueryPlan` — the SQL-like string stored in history.
5. Line 78 cache key = `` `${role}:${queryHash}` ``.
6. Lines 80-88 `createRunning` — a `RUNNING` execution row is written **before** the cache lookup.
7. Line 89 `queryResultCache.get(cacheKey)`.
   - Hit (91-106): finalize as `SUCCEEDED` with `cacheHit: true` and return the cached object spread with the
     new execution record.
   - Miss (108-138): `orderRepository.execute`, finalize with `cacheHit: false`, store the result, return it.
   - Error (139-149): finalize as `FAILED` with the error message, rethrow.

`executeSaved` (lines 46-64) loads the config through `findAccessibleById`, rejects `ARCHIVED`, calls
`executeInternal`, then `touchLastExecutedAt`. `executeAdHoc` (38-44) goes straight to `executeInternal`.

## The cache itself (`src/lib/cache/queryCache.ts`)

- `get` (33-46): missing -> `null`; expired (`now >= expiresAt`, line 40) -> delete and `null`; otherwise
  return the stored object **by reference**.
- `set` (48-61): if the map is at capacity, delete the first key in insertion order (FIFO, not LRU); then
  store `{ expiresAt: now + ttl, result }`.
- No background sweep; expired entries are removed only when read.

## Exercise

**Goal:** Place the cache in the flow.
**Check:** State the line numbers of the execution-row write and the cache read, and say which comes first
(80 before 89). Then explain why a cache hit still produces a history row.
