# Auth And Permissions

Auth flow:

- Session resolution happens in `src/lib/auth/session.ts` via `requireSession(request)`. The function reads the `x-demo-user` header, matches it against `getMockDatabase().sessions`, and throws `AuthenticationError` if the header is unknown.
- The client-side identity source lives in `src/components/auth/DemoSessionProvider.tsx`. Its `apiFetch()` method attaches the selected demo user to every request, and `src/hooks/useDemoSession.ts` calls `/api/auth/session` to hydrate the active session into React.
- Session inspection for the UI happens in `src/app/api/auth/session/route.ts`, which calls `requireSession()` before returning the current and available demo users.

Role-based permissions:

- Permission policy is centralized in `src/lib/auth/permissions.ts`. The `rolePermissions` map declares what `ADMIN`, `ANALYST`, and `VIEWER` can do, and `assertPermission(session, permission)` is the single reusable gate used by services and some routes.
- Query config reads and writes are permission-checked in `src/services/queryConfigService.ts`. `listForSession()` and `getById()` require `queries:read`, `create()` requires `queries:create`, `update()` requires `queries:update`, and `transitionStatus()` requires `queries:transition-status`.
- Query execution is gated in `src/services/queryExecutionService.ts`. `executeAdHoc()` and `executeSaved()` both pass through `executeInternal()`, which calls `assertPermission(session, "queries:execute")` before validation or repository work starts.
- Dataset schema visibility is enforced in `src/app/api/datasets/orders/schema/route.ts`, which calls `assertPermission(session, "dataset-schema:read")` before returning `DatasetService.getOrdersSchema()`.

Ownership and data isolation:

- Saved-query ownership and visibility are enforced in `src/repositories/queryConfigRepository.ts`. The private helper `canReadConfig()` allows access only if the caller is an admin, the owner, or the config is `TEAM`/`PUBLIC`.
- Mutations are stricter than reads. `src/services/queryConfigService.ts` checks `existing.ownerId !== session.user.id` and allows bypass only for admins before `update()` or `transitionStatus()` continues.
- Execution history is also scoped. `src/repositories/queryExecutionRepository.ts` returns all rows only for admins; other roles see only records where `execution.actorId === session.user.id`.

Rejection points:

- Unknown user headers are rejected in `src/lib/auth/session.ts` by `requireSession()` (lines 25-27). A
  **missing** header is not rejected: line 22 defaults to `"user_admin"`, so an anonymous request runs with
  the `ADMIN` role and sees every config and every execution row.
- Role violations are rejected in `src/lib/auth/permissions.ts` by `assertPermission()`, which throws `AuthorizationError`.
- Cross-owner saved-query access is rejected in `src/repositories/queryConfigRepository.ts` by `findAccessibleById()` throwing `NotFoundError`. This is deliberate: it prevents callers from learning whether another user's private config exists.

Multi-tenancy note:

- Multi-tenancy is not implemented because the requirements did not require organization boundaries and the current product is realistic with per-user ownership only.
- To add tenant isolation later, the first changes would be:
  - Add `tenantId` to `User`, `QueryConfig`, and `QueryExecution` in `prisma/schema.prisma`.
  - Extend `DemoSession` in `src/types/auth.ts` to carry tenant context.
  - Replace `canReadConfig()` in `src/repositories/queryConfigRepository.ts` with a tenant-aware filter that always scopes reads by `tenantId` before applying `visibility`.
  - Scope `listExecutions()` in `src/repositories/queryExecutionRepository.ts` by `tenantId` as well as actor/role.
  - Add tenant (or user scope) to the result-cache key in `src/services/queryExecutionService.ts:78`, which is
    currently `role:queryHash`.

## Role matrix (`src/lib/auth/permissions.ts:14-34`)

| Permission | ADMIN | ANALYST | VIEWER |
|---|---|---|---|
| queries:read, executions:read, dataset-schema:read | yes | yes | yes |
| queries:create, queries:update, queries:transition-status | yes | yes | no |
| queries:execute | yes | yes | no |

ANALYST and ADMIN have identical permission lists; the difference is entirely in ownership checks
(`queryConfigService.ts:66, 84`) and read scoping (`queryConfigRepository.ts:18-20`,
`queryExecutionRepository.ts:20-24`), where `ADMIN` bypasses owner and visibility filters.

## Review notes

- `TEAM` and `PUBLIC` are treated identically by `canReadConfig()` (`queryConfigRepository.ts:26`); there is no
  team concept in the data.
- A `VIEWER` can read `TEAM`/`PUBLIC` configs but cannot execute them (`queryExecutionService.ts:47`).
- Ownership on update and transition is checked after `findAccessibleById`, so a non-owner gets 404 for a
  private config and 403 for a shared one — the 403 is fine because the config is already visible.

**Exercise — Goal:** confirm the default identity. **Check:** read `session.ts:21-31` and state what
`requireSession` returns for a request with no headers (the `user_admin` session from the seed).
