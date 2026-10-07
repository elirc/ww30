# Practice

## Exercise 1 — interval
**Goal:** Apply `[created, expiresAt)`.
TTL 60, insertion at 5000. Predict reads at 5059, 5060, 5061.
**Check:** Your answers match what `queryCache.ts:40` computes for each `now`.

## Exercise 2 — prove deletion
**Goal:** Distinguish deletion from suppression.
Write a test that reads an expired key, rewinds the injected clock, and reads again.
**Check:** The second read returns `null`, which can only happen if line 41 removed the key.

## Exercise 3 — the miss path
**Goal:** Trace beyond the cache.
After an exact-boundary miss, what does `executeInternal` do?
**Check:** You name the lines for repository execution (109), finalize with `cacheHit: false` (111-118) and
`queryResultCache.set` (129-137).

## Exercise 4 — capacity zero
**Goal:** Reason about a second boundary.
Construct `new QueryResultCache(100, 0)` and call `set` twice with different keys.
**Check:** You state the map size after each call (1, then 1) and explain why the first `set` inserts.

## Exercise 5 — shared cache key
**Goal:** Evaluate the key.
Two analysts run the same definition 10 seconds apart.
**Check:** You state whether the second gets a cache hit (yes — same role, same hash) and what would have to
change in `queryExecutionService.ts:78` if analysts could see different orders.

## Exercise 6 — the index shortcut
**Goal:** Find a correctness bug.
Root group `OR` with children `status equals "shipped"` and `customerRegion equals "EMEA"` (both values exist
in the seed, `src/lib/db/mockData.ts:90-92`).
**Check:** Using `optimizeQuery.ts:39-41` and `orderRepository.ts:51-57`, say which candidate set is filtered
and whether an EMEA order with a different status can appear in the result.

## Exercise 7 — missing identity
**Goal:** Test the trust boundary.
Send `POST /api/query-executions` with a valid body and no `x-demo-user` header.
**Check:** You state the resolved user and role (`session.ts:22`, seed `mockData.ts:57-60`) and the expected
HTTP status.

## Exercise 8 — archived edits
**Goal:** Find a lifecycle gap.
An analyst owns an `ARCHIVED` config and sends `PATCH /api/query-configs/<id>` with a new definition.
**Check:** You state whether it succeeds, citing `queryConfigService.ts:53-78`.
