# Worked change

The original [snapshot](snapshots/src-lib-cache-queryCache.ts.before) used:

```ts
if (Date.now() > entry.expiresAt) {
  this.store.delete(cacheKey);
  return null;
}
```

At equality, execution continued to `return entry.result`. The current [queryCache.ts](../src/lib/cache/queryCache.ts) uses `>=`, so equality enters the deletion branch. The change is deliberately local: `set` still calculates `expiresAt`, eviction still removes one oldest key when capacity is reached, and result shapes remain unchanged.

In [runtime-cache-expiry.test.mjs](../tests/runtime-cache-expiry.test.mjs), a `FixedDate` class controls the VM clock. The first test stores at 1000 with TTL 100 and reads at 1099. The second stores at the same start and reads at 1100, expecting null. The third reads at 1101 and expects null. These calls execute the real class, while the loader supplies only type exports.

A reviewer should ask whether “exact expiry” is a product requirement or an implementation convention. Here `expiresAt` is explicitly derived by addition, so a half-open interval is the least surprising contract. The patch does not add background cleanup; expired entries are removed lazily on read. That distinction belongs in operational documentation.
