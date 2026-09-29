# Verification

The changed baseline is [src/lib/cache/queryCache.ts](../src/lib/cache/queryCache.ts), with exact original bytes preserved at [src-lib-cache-queryCache.ts.before](snapshots/src-lib-cache-queryCache.ts.before). Runtime coverage is [runtime-cache-expiry.test.mjs](../tests/runtime-cache-expiry.test.mjs), using [load-typescript.mjs](../tests/helpers/load-typescript.mjs). Captured TAP is [41ea8dcef618-runtime-cache-expiry.tap.txt](evidence/crud-b06-astra-runtime.log).

Executed command:

```text
node --experimental-vm-modules --test tests/runtime-cache-expiry.test.mjs
```

Result: 3 tests passed, 0 failed. The cases cover a hit before expiry, exact-boundary eviction, and post-boundary eviction. The test uses a deterministic Date class and executes the production cache class; only type-only exports are stubbed.

Limits: no full Next application, query execution service, HTTP, authentication, database, distributed cache, or wall-clock integration ran. The result proves the in-memory TTL comparison and lazy deletion contract. It does not prove authorization isolation for future row-level visibility or capacity-zero behavior. A follow-up live test should verify exact-boundary misses produce a fresh query execution and a cache-miss telemetry record.

Reviewers should compare the exact operator in the staged source with the snapshot and inspect that no eviction or capacity code changed. The numeric results record states executedTests 3; Node experimental VM warnings are tooling notes, not failed checks. The test avoids sleeping, making equality reproducible for future maintainers.

## Astra execution evidence

The captured focused production-source suite executed 3 tests: all passed, zero failed and zero skipped. Read the [captured output](evidence/crud-b06-astra-runtime.log) and [exact command and limits](evidence/results.json). Earlier check records remain preserved in the workspace.
