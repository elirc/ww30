# Codebase map

The saved-query execution route calls [queryExecutionService.ts](../src/services/queryExecutionService.ts). `executeSaved` checks permission, loads the accessible config, rejects ARCHIVED status, and enters `executeInternal`. That function validates the definition, hashes it, compiles it, creates a RUNNING execution record, builds a role-aware cache key, and calls `queryResultCache.get`.

The cache implementation lives in [queryCache.ts](../src/lib/cache/queryCache.ts). `set` records a result and future expiry; `get` returns null and deletes the entry when now reaches expiry. The result type comes from [queryBuilder.ts](../src/types/queryBuilder.ts). The actual regression [runtime-cache-expiry.test.mjs](../tests/runtime-cache-expiry.test.mjs) stubs only those type-only exports and supplies a deterministic Date class.

Trace: service validation -> hash/key -> cache lookup -> cache hit finalization or order repository -> cache set. The fix is isolated to the lookup boundary. On a hit before expiry, the same object returns. At equality, the entry is deleted and the caller must treat it as a miss. The test does not run [orderRepository.ts](../src/repositories/orderRepository.ts), authentication, or HTTP parsing. It proves the cache’s actual state machine and its exact boundary.
