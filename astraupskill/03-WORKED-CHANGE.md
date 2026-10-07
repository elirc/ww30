# Worked change

## Diff

```diff
-    if (Date.now() > entry.expiresAt) {
+    if (Date.now() >= entry.expiresAt) {
       this.store.delete(cacheKey);
       return null;
     }
```

`src/lib/cache/queryCache.ts:40`; the before-state is
[snapshots/src-lib-cache-queryCache.ts.before](snapshots/src-lib-cache-queryCache.ts.before). Nothing else
changed: `set` still computes `expiresAt` the same way, eviction still removes one oldest key at capacity,
and the result type is unchanged.

## Why the comparison, not the TTL arithmetic

One could instead write `expiresAt = Date.now() + ttlMs - 1` and keep `>`. That changes what `expiresAt`
means (it would no longer be "the first instant of staleness") and touches a second line. Fixing the
comparison keeps `expiresAt` meaningful and the change minimal.

## How the test isolates the clock

`tests/runtime-cache-expiry.test.mjs`:

- line 9 defines `FixedDate extends Date` with a static `now()` returning a module variable;
- line 10 loads the class with `globals: { Date: FixedDate }`, so `Date.now()` inside the VM context is the
  fake clock, and stubs the type-only import `@/types/queryBuilder`;
- line 11 creates a cache with TTL 100 and capacity 10.

All three tests share that one cache instance, but use different keys (`q`, `exact`, `later`), so they do not
interfere.

## Review questions the change raises

- Is "exact expiry" a product requirement or a convention? Here `expiresAt` is derived by addition, so the
  half-open interval is the least surprising contract.
- Is there a background sweep? No; expired entries stay in memory until read, and count toward capacity
  until then.
- Does any caller rely on the old behaviour? The only caller is `executeInternal` (line 89), which treats
  `null` as a miss.

## Exercise

**Goal:** Predict the pre-fix test result.
**Check:** Against the snapshot, which of the three tests fails? Expected: only the exact-boundary test
(lines 18-20), because at `now = 1100` the old `>` returns the result instead of `null`.
