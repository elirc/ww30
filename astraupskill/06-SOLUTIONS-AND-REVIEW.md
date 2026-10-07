# Solutions and review

## Solutions

**1.** 5059 hit; 5060 `null` and deleted; 5061 `null` (no entry).

**2.** After expiry and rewind, `get` finds no entry at line 36 and returns `null`; a retained-but-suppressed
entry would have reappeared once the clock went back.

**3.** Miss -> `orderRepository.execute` (109) -> finalize `SUCCEEDED`, `cacheHit: false` (111-118) -> store
(129-137) -> return. The lab does not prove this; it needs a service test.

**4.** First `set`: `size (0) >= 0` is true, but `keys().next().value` is `undefined`, so nothing is deleted and
the entry is inserted (size 1). Second `set`: the first key is evicted, the new one inserted (size 1). Zero
does not mean "disabled". Decide whether to reject it in the constructor.

**5.** Yes, a hit. If visibility differed per user, the key would need the user id (or a visibility scope) in
addition to role.

**6.** `collectRules` (optimizeQuery.ts:21-31) ignores the `OR`; the leading index-friendly rule is
`status equals shipped` (line 41); `getIndexedCandidates` returns only `statusIndex.get("shipped")`
(orderRepository.ts:54-57); `matchesGroup` then evaluates the `OR` on that subset. EMEA orders with any other
status are never candidates, so they are missing from the result and from `totalCount`. The bug is silent and
the wrong result is cached for 60 s.

**7.** `user_admin`, role `ADMIN`. The execution succeeds (200). Any client that omits the header is admin.

**8.** It succeeds. `update` checks permission and ownership but never looks at `existing.status`.

## Review rubric for the TTL patch

One point each: recognizes exact equality; preserves lazy deletion; uses a deterministic clock; avoids
distributed claims; checks the snapshot to confirm nothing else changed. A weak review tests only "after"
expiry and misses the regression; another changes the TTL arithmetic instead of the comparison.

## Senior-review findings

1. **Default identity is admin** — `src/lib/auth/session.ts:22`. The build journal's own Slice 2 focus
   ("verify `requireSession()` rejects unknown users instead of defaulting silently") is not met for the
   missing-header case. Unknown ids are rejected (lines 25-27); absent ones are not.
2. **Index narrowing ignores group operators** — `src/lib/query/optimizeQuery.ts:21-41` +
   `src/repositories/orderRepository.ts:43-71`. Wrong results for `OR` groups and for `equals` rules nested
   under an `OR`. Fix: only use a rule for narrowing if every ancestor group is `AND`.
3. **`in` is "index friendly" but never used** — `optimizeQuery.ts:35` counts `in`, but
   `getIndexedCandidates` only handles `equals` (line 51). If the first friendly rule is an `in`, the code falls
   back to a full scan even when a later `equals` rule could narrow.
4. **32-bit hash as the sole cache identity** — `serializeQuery.ts:47-58`, `queryExecutionService.ts:78`.
   Collisions would serve another query's rows. Store the canonical string or compare it on hit.
5. **Cache returns shared mutable objects** — `queryCache.ts:45`; records are the dataset's own objects.
6. **FIFO eviction labelled as cache** — `queryCache.ts:49-55`; hot entries are evicted by insertion age.
7. **Archived configs are editable** — `queryConfigService.ts:53-78` has no status check.
8. **Executing a query bumps `updatedAt`** — `queryConfigRepository.ts:127-128` sets `updatedAt` to
   `lastExecutedAt`, so "last modified" sorting reflects runs, not edits.
9. **`RUNNING` row before cache lookup** — `queryExecutionService.ts:80-89`. Harmless in-process, but a
   crash between create and finalize would leave `RUNNING` rows; there is no reaper.
10. **Test blind spots** — no tests for result correctness, the cache path in the service, or the missing
    header case.
