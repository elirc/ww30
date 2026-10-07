# Request Lifecycle

Request: Create a saved query as an analyst
1. `src/app/api/query-configs/route.ts` — `POST()` resolves the session with `requireSession(request)` and parses the body with `createQueryConfigSchema.parse()`.
2. `src/lib/auth/session.ts` — `requireSession()` validates the `x-demo-user` header against the known demo users.
3. `src/lib/validation/querySchemas.ts` — `createQueryConfigSchema` ensures the request has `name`, `visibility`, and a structurally valid `definition`.
4. `src/services/queryConfigService.ts` — `create()` checks `queries:create`, calls `assertSafeQueryDefinition()`, hashes the query with `createQueryHash()`, and assigns ownership from `session.user`.
5. `src/lib/query/validateQuery.ts` — `assertSafeQueryDefinition()` rejects unsupported fields, operators, sort columns, and oversized pages.
6. `src/repositories/queryConfigRepository.ts` — `create()` persists the saved query in the mock database with `status = "DRAFT"`.
7. Returns `201` with `{ queryConfig }`.

Request: Execute an ad-hoc query from the workbench
1. `src/app/api/query-executions/route.ts` — `POST()` resolves the session and parses the body with `executeAdHocQuerySchema.parse()`.
2. `src/lib/auth/session.ts` — `requireSession()` attaches the caller identity.
3. `src/lib/validation/querySchemas.ts` — `executeAdHocQuerySchema` ensures the payload shape is valid before service code runs.
4. `src/services/queryExecutionService.ts` — `executeAdHoc()` forwards to `executeInternal()`.
5. `src/lib/auth/permissions.ts` — `assertPermission(session, "queries:execute")` rejects viewers before any query compilation or scanning.
6. `src/lib/query/validateQuery.ts` — `assertSafeQueryDefinition()` enforces field/operator/page-size safety.
7. `src/lib/query/compileQuery.ts` — `compileQueryPlan()` produces the parameterized SQL-like string recorded in history.
8. `src/lib/cache/queryCache.ts` — `queryResultCache.get(cacheKey)` attempts a short-lived result lookup.
9. `src/repositories/queryExecutionRepository.ts` — `createRunning()` inserts a `RUNNING` execution audit row.
10. `src/repositories/orderRepository.ts` — `execute()` applies indexed candidate narrowing, AST evaluation, sorting, and pagination.
11. `src/repositories/queryExecutionRepository.ts` — `finalize()` records `SUCCEEDED`, row count, scan count, duration, and cache status.
12. Returns `200` with `{ result }`.

Request: Reject a viewer trying to execute a query
1. `src/app/api/query-executions/route.ts` — `POST()` accepts the request and resolves the session.
2. `src/services/queryExecutionService.ts` — `executeAdHoc()` calls `executeInternal()`.
3. `src/lib/auth/permissions.ts` — `assertPermission(session, "queries:execute")` throws `AuthorizationError` for role `VIEWER`.
4. `src/lib/http/responses.ts` — `jsonError()` converts that domain error into the HTTP payload.
5. Returns `403` with `{ error: { code: "FORBIDDEN", ... } }`.

Request: Reject an invalid archived-to-active status transition
1. `src/app/api/query-configs/[queryConfigId]/status/route.ts` — `PATCH()` resolves the session and parses the body with `transitionQueryStatusSchema`.
2. `src/services/queryConfigService.ts` — `transitionStatus()` checks permission, loads the config, and compares the requested status against `allowedStatusTransitions`.
3. `src/lib/http/errors.ts` — `ValidationBoundaryError` is raised when `ARCHIVED` is asked to move to `ACTIVE`.
4. `src/lib/http/responses.ts` — `jsonError()` serializes the rejection.
5. Returns `400` with `{ error: { code: "VALIDATION_FAILED", ... } }`.

## Corrections

- **Ad-hoc execution, steps 8-9 are in the opposite order.** `createRunning()` runs at
  `src/services/queryExecutionService.ts:80-88`, **before** `queryResultCache.get()` at line 89. On a hit
  (lines 91-106) the repository step is skipped and `finalize()` records `cacheHit: true`.
- **Session resolution does not always need the header.** `requireSession()` falls back to `"user_admin"` when
  `x-demo-user` is absent (`src/lib/auth/session.ts:22`). Only an unknown id is rejected (lines 25-27).
- **Indexed narrowing (step 10)** uses the first index-friendly `equals` rule anywhere in the tree, which is
  only safe when the rule sits under `AND` groups all the way to the root (`src/repositories/orderRepository.ts:43-71`,
  `src/lib/query/optimizeQuery.ts:21-41`). See `astraupskill/06-SOLUTIONS-AND-REVIEW.md`.

## Line references

| Step | Location |
|---|---|
| Semantic validation | `src/lib/query/validateQuery.ts:65-93` |
| Canonical hash | `src/lib/query/serializeQuery.ts:32-58` |
| Cache key | `src/services/queryExecutionService.ts:78` |
| Saved execution + archived guard | `src/services/queryExecutionService.ts:46-64` |
| Status transition map | `src/services/queryConfigService.ts:19-23` |
| Owner/admin mutation check | `src/services/queryConfigService.ts:66-68`, `84-86` |

**Exercise — Goal:** predict an anonymous call. **Check:** `POST /api/query-executions` with a valid body and no
headers should be predicted to return 200 with an execution row whose `actorId` is `user_admin`.
