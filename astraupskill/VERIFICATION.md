# Verification

## Artifacts in this repository

- Changed source: [src/lib/cache/queryCache.ts](../src/lib/cache/queryCache.ts), line 40.
- Exact original bytes: [snapshots/src-lib-cache-queryCache.ts.before](snapshots/src-lib-cache-queryCache.ts.before).
- Runtime test: [tests/runtime-cache-expiry.test.mjs](../tests/runtime-cache-expiry.test.mjs), via [tests/helpers/load-typescript.mjs](../tests/helpers/load-typescript.mjs).
- Recorded summary: [evidence/results.json](evidence/results.json).

Earlier versions of this page linked a TAP capture (`crud-b06-astra-runtime.log`); that file is not in this
repository's `evidence/` folder.

## Recorded command and result (historical)

```text
node --experimental-vm-modules --test tests/runtime-cache-expiry.test.mjs
```

Recorded: 3 tests passed, 0 failed (hit before expiry, exact-boundary eviction, post-boundary eviction).
Experimental-VM warnings are tooling notes, not failures. Re-run before relying on it.

## Limits

No Next application, query execution service, HTTP, authentication, database, distributed cache, or wall-clock
integration ran. The result proves the in-memory TTL comparison and lazy deletion. It does not prove
authorization isolation, capacity-zero behaviour, or result correctness of `OrderRepository`. A follow-up
service test should verify that an exact-boundary miss runs the repository and records `cacheHit: false`.

## Related findings (not addressed by this patch)

- Missing `x-demo-user` header resolves to `user_admin` (`src/lib/auth/session.ts:22`).
- Index narrowing returns wrong rows for `OR` groups (`src/lib/query/optimizeQuery.ts:21-41`,
  `src/repositories/orderRepository.ts:43-71`).

See [06-SOLUTIONS-AND-REVIEW.md](06-SOLUTIONS-AND-REVIEW.md).
