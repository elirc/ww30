# Load-Bearing Files

## src/services/queryExecutionService.ts
- What it does: Owns the full query execution workflow, including permission checks, semantic validation, compilation, caching, repository scans, and execution history persistence.
- What calls it: `src/app/api/query-executions/route.ts` calls `executeAdHoc()` and `listExecutions()`. `src/app/api/query-configs/[queryConfigId]/execute/route.ts` calls `executeSaved()`.
- What it calls: `src/lib/auth/permissions.ts`, `src/lib/query/validateQuery.ts`, `src/lib/query/compileQuery.ts`, `src/lib/cache/queryCache.ts`, `src/repositories/orderRepository.ts`, `src/repositories/queryExecutionRepository.ts`, and `src/services/queryConfigService.ts`.
- What would break or become insecure if this file were wrong: Viewers could execute queries, cached results could leak or become invisible to telemetry, and failed scans could disappear from audit history.
- What a junior engineer would likely miswrite here: They would often cache after execution but forget to persist the cache-hit execution row.

## src/services/queryConfigService.ts
- What it does: Owns saved-query creation, update policy, owner/admin mutation rules, and lifecycle transitions.
- What calls it: `src/app/api/query-configs/route.ts`, `src/app/api/query-configs/[queryConfigId]/route.ts`, and `src/app/api/query-configs/[queryConfigId]/status/route.ts`.
- What it calls: `src/lib/auth/permissions.ts`, `src/lib/query/validateQuery.ts`, `src/lib/query/serializeQuery.ts`, and `src/repositories/queryConfigRepository.ts`.
- What would break or become insecure if this file were wrong: Analysts could update one another's saved queries or archived queries could silently re-enter circulation.
- What a junior engineer would likely miswrite here: They would patch raw status fields directly instead of enforcing `allowedStatusTransitions`.

## src/repositories/queryConfigRepository.ts
- What it does: Reads and writes saved query configs while enforcing owner/visibility scoping.
- What calls it: `src/services/queryConfigService.ts` and `src/services/queryExecutionService.ts`.
- What it calls: `src/lib/db/mockDb.ts`.
- What would break or become insecure if this file were wrong: Private query configs could leak across users, which is the closest analogue to a future cross-tenant leak.
- What a junior engineer would likely miswrite here: They would write a simple `findById(id)` and forget that read-scope belongs in the repository contract.

## src/repositories/orderRepository.ts
- What it does: Executes the actual dataset filter, sort, and paginate steps against the orders dataset.
- What calls it: `src/services/queryExecutionService.ts`.
- What it calls: `src/lib/query/optimizeQuery.ts`, `src/lib/query/queryMatcher.ts`, and `src/lib/db/mockDb.ts`.
- What would break or become insecure if this file were wrong: Returned results would drift from compiled plans, scan counts would lie, and performance work would be based on bad measurements.
- What a junior engineer would likely miswrite here: They would paginate before filtering or would ignore indexed narrowing entirely.

## src/lib/validation/querySchemas.ts
- What it does: Defines the recursive Zod schemas for filter groups and route payloads.
- What calls it: The API route handlers under `src/app/api`.
- What it calls: `zod`.
- What would break or become insecure if this file were wrong: Malformed requests could bypass the first validation boundary and explode later in services.
- What a junior engineer would likely miswrite here: Recursive schemas are often flattened incorrectly, which silently removes nested group support.

## src/lib/query/validateQuery.ts
- What it does: Enforces semantic query safety after the Zod layer.
- What calls it: `src/services/queryConfigService.ts` and `src/services/queryExecutionService.ts`.
- What it calls: `src/lib/query/catalog.ts` and `src/lib/http/errors.ts`.
- What would break or become insecure if this file were wrong: Unsupported fields/operators or oversized pages could reach execution.
- What a junior engineer would likely miswrite here: They would assume allowed field names from the UI are automatically safe on the server.

## src/lib/auth/session.ts
- What it does: Resolves the active server session from the request header.
- What calls it: All route handlers in `src/app/api/**/route.ts`.
- What it calls: `src/lib/db/mockDb.ts` and `src/lib/http/errors.ts`.
- What would break or become insecure if this file were wrong: Every API boundary would be trusting unverified caller identity.
- What a junior engineer would likely miswrite here: They would treat any supplied user id as authenticated.

## src/hooks/useQueryWorkbench.ts
- What it does: Coordinates client data loading, request mutations, result state, and draft state.
- What calls it: `src/components/query-builder/QueryWorkbench.tsx`.
- What it calls: `src/hooks/useDemoSession.ts`, React Query, and `src/lib/query/treeEditor.ts`.
- What would break or become insecure if this file were wrong: The UI would drift out of sync with server state, or worse, components would start duplicating network logic inconsistently.
- What a junior engineer would likely miswrite here: They would let presentation components own mutation details and invalidate the wrong query keys.

## src/lib/query/optimizeQuery.ts
- What it does: Collects rules, picks a leading index-friendly rule, clamps page size to 1-100, estimates cost (lines 38-52).
- What calls it: `src/repositories/orderRepository.ts` (lines 44 and 74).
- What it calls: `src/lib/query/catalog.ts`.
- What would break if it were wrong: It already is load-bearing for correctness — because `collectRules()` ignores group operators, the leading rule can come from inside an `OR`, and the repository then drops valid rows.
- What a junior engineer would likely miswrite here: Treating "this rule appears in the query" as "every result must satisfy this rule".

## src/lib/cache/queryCache.ts
- What it does: In-process TTL cache for query results (TTL 60 s, 50 entries, FIFO eviction).
- What calls it: `src/services/queryExecutionService.ts` lines 89 and 129.
- What would break if it were wrong: Stale or wrong results served; an off-by-one at the expiry boundary (fixed at line 40).
- What a junior engineer would likely miswrite here: `>` instead of `>=` at the boundary, or a key that omits an authorization dimension.

**Exercise — Goal:** rank the risks. **Check:** order `session.ts:22`, `optimizeQuery.ts:21-41` and
`queryCache.ts:40` by user impact and justify the order in one sentence each.
