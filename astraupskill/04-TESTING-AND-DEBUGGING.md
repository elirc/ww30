# Testing and debugging

Run `node --experimental-vm-modules --test tests/runtime-cache-expiry.test.mjs`. The test imports the actual cache class via [load-typescript.mjs](../tests/helpers/load-typescript.mjs). A VM-local `FixedDate` supplies `Date.now`; this avoids sleeping and makes the boundary reproducible. The captured output is [41ea8dcef618-runtime-cache-expiry.tap.txt](evidence/crud-b06-astra-runtime.log).

When debugging a failing boundary test, print `entry.expiresAt` and the injected `now`. If now is 1099, a hit is correct; if 1100, the entry must be deleted. A common mistake is to assert only the returned value. The exact-expiry case rewinds the injected clock to insertion time and still receives null. This distinguishes deletion from repeatedly suppressing a retained expired entry.

The test’s type stubs are explicit because TypeScript imports `CompiledQueryPlan` and `OrderRecord` as runtime-looking names after stripping. They are contracts, not a replacement cache. The harness does not execute query compilation, order filtering, or service execution. A live integration check should verify that an exact-boundary miss runs the repository and creates a cache-miss execution row.

Do not make the test depend on wall-clock delays. Sleep-based expiry checks can pass or fail based on scheduler timing and conceal the one-millisecond error this patch fixes.
