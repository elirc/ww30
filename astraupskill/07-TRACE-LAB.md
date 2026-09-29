# Trace lab

Trace a key named `q` inserted at now 1000 with TTL 100. `set` computes expiresAt 1100 and stores `{expiresAt:1100,result}`. At 1099, `get` finds the entry, evaluates `1099 >= 1100` as false, and returns the result. At 1100, the expression is true, `store.delete("q")` runs, and `get` returns null. A later read finds no entry and returns null at the initial guard.

| time | lookup | comparison | map effect | return |
|---|---|---|---|---|
| 1099 | present | false | retain | result |
| 1100 | present | true | delete | null |
| 1101 | absent | n/a | unchanged | null |

Use a debugger breakpoint on `this.store.delete`. If it does not trigger at equality, inspect whether the VM received the intended `Date` global; the loader’s `globals` option is part of the fixture contract. If the value returns at equality, the source likely still has `>`.

Then trace a service miss conceptually: null cache result leads to repository execution and `queryResultCache.set`. That outer path is not executed by this class-only harness. Keeping inner and outer traces separate prevents a reviewer from attributing unsupported behavior to the evidence.
