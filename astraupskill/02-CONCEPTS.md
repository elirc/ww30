# Concepts: half-open TTL intervals

## The interval

A TTL of 100 ms for an entry created at time 1000 means the entry is valid for `[1000, 1100)`. At 1100 its
lifetime has ended. A strict `>` comparison makes the expired region `(1100, ∞)` and serves the value at
exactly 1100. `>=` makes the code match the contract that `set` implies when it computes
`expiresAt = now + ttl` (`queryCache.ts:58`).

| `now` relative to `expiresAt` | Expected `get` |
|---|---|
| lower | cached result |
| equal | `null`, entry deleted |
| higher | `null` (entry deleted if still present) |

## Lazy deletion is a state transition

`get` both decides and acts: a stale entry is deleted at line 41. The lab's exact-boundary test proves the
deletion by rewinding the clock to 1000 and reading again — the entry does not reappear
(`runtime-cache-expiry.test.mjs:19`).

## What the key contains

`` `${role}:${queryHash}` `` (`queryExecutionService.ts:78`). Consequences:

- Users with the same role share entries. Today every role sees the same orders, so this is correct; the
  comment at lines 76-77 warns that row-level visibility would require more.
- The hash is 32 bits (`serializeQuery.ts:49-57`). Two different definitions can collide; the cache has no
  check that the stored entry belongs to the requested definition, so a collision would serve the wrong
  rows for up to 60 seconds.
- Pagination is part of the canonical form (`serializeQuery.ts:40-43`), so each page is cached separately.

## Capacity and eviction

`maxEntries` is 50. When full, `set` evicts the oldest **inserted** key (line 50), even if it is the most
frequently read, and even when the key being set already exists (in which case one unrelated entry is
evicted unnecessarily). `maxEntries = 0` does not disable the cache: an empty map has no oldest key, so
`set` still inserts.

## Shared references

`get` returns the stored object itself, and the stored `records` are the same objects held in
`db.orders` (`orderRepository.ts:96` slices the array but not the records). Any caller that mutates a
returned record mutates the cache and the dataset.

## What the fix does not touch

Distributed clocks, multiple processes (each Next.js server instance would have its own map), invalidation
when data changes (the mock dataset never changes), and the order of `createRunning` before `get`.

## Exercise

**Goal:** Apply the interval.
**Check:** With TTL 60,000 ms and insertion at `now = 5_000`, state the first `now` value at which `get`
returns `null` (65,000) and the last at which it returns the result (64,999).
