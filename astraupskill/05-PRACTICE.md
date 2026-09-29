# Practice

Exercise one: with TTL 60 and insertion time 5000, predict reads at 5059, 5060, and 5061. Answers: hit, null with deletion, null. Explain the half-open interval rather than memorizing the operator.

Exercise two: add a test that reads an expired key twice. After expiry, rewind the injected clock before the second read. Returning null now proves the value was removed rather than merely withheld while the clock was beyond expiry.

Exercise three: inspect [queryExecutionService.ts](../src/services/queryExecutionService.ts). What happens after an exact-boundary miss? The service proceeds to `orderRepository.execute`, finalizes a cache-miss execution, and stores fresh data. Do not claim the cache test proves this; write a second service harness if that behavior needs evidence.

Exercise four: set `maxEntries` to zero and reason about `QueryResultCache.set`. The current implementation can still insert because there is no oldest key to delete. Decide whether zero should be rejected, treated as disabled, or supported with immediate eviction. Document the choice before changing it; it is a separate boundary from TTL.

Exercise five: compare role-aware cache keys with user-aware keys. The inspected service includes role in the key; this lab does not certify row-level authorization. If row-level visibility is introduced, user or tenant identity may need inclusion. This course’s fix does not solve that future authorization problem.
