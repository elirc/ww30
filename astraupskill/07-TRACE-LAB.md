# Trace lab

## Table A — the cache (TTL 100, key `q` inserted at 1000)

`set` stores `{ expiresAt: 1100, result }`.

| Time | Lookup | `now >= expiresAt` | Map effect | Return |
|---|---|---|---|---|
| 1099 | present | false | retain | result |
| 1100 | present | true | delete | null |
| 1101 | absent | n/a | unchanged | null |

Set a breakpoint on `this.store.delete` (line 41). If it does not fire at equality, the VM did not receive the
intended `Date` global, or the source still has `>`.

## Table B — `executeInternal` for one definition, run twice within 60 s by analysts

| Step | Run 1 | Run 2 |
|---|---|---|
| permission (71) | pass | pass |
| semantic validation (72) | pass | pass |
| hash + compile (74-75) | `qry_…` | same hash |
| `createRunning` (80) | row A `RUNNING` | row B `RUNNING` |
| cache `get` (89) | miss | hit |
| repository (109) | runs | skipped |
| finalize | A `SUCCEEDED`, `cacheHit: false` | B `SUCCEEDED`, `cacheHit: true` |
| cache `set` (129) | stored | not called |

Table B is derived from the code; the lab does not execute the service.

## Table C — the OR/index bug (derived from code)

| Definition | Leading indexed rule | Candidate set | Correct? |
|---|---|---|---|
| `AND[status = S, region = R]` | `status = S` | orders with status S | yes — every match must have status S |
| `OR[status = S, region = R]` | `status = S` | orders with status S | **no** — region-R orders with other statuses are dropped |
| `AND[priority = P, OR[status = S, region = R]]` | `status = S` (priority is not indexed) | orders with status S | **no** |
| `AND[totalCents > N]` | none | all 180 orders | yes |

## Exercise

**Goal:** Trace a wrong `rowsScanned`.
**Check:** For the second row of Table C, state what `rowsScanned` reports (the size of the status-S bucket,
`orderRepository.ts:56`) and why that number looks like a successful optimization in the execution history.
