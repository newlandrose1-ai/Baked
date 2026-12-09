# Day 4 gameplay and ledger implementation plan

## Day 4 goal

Day 4 should prove that the existing core loop remains playable after the three-day audit. It should add clarity and coverage around the existing systems rather than introduce a new neighbourhood, product, customer, minigame, or campaign rule.

The current engine already advances from Day 3 to Day 4. It generates fresh orders, resets AP, moves regulars among scouted locations, processes daily income and workers, adds resumes, applies missed-order effects, checks for inspection, and appends ledger entries. Day 4 implementation therefore has two parts:

1. Make the fourth-day state and decisions visible and testable.
2. Extend the ledger without breaking the current before/after chain or customer-scoped loyalty semantics.

The game bible, the existing build, and the vertical-slice handover remain the source of truth. Any value that is not defined there stays tunable or is recorded in `docs/OPEN-QUESTIONS.md`.

## Scope boundaries

Day 4 will use the existing three regulars, existing West and provisional South-Land nodes, existing flour and salt orders, existing hiring flow, and existing heat rules. No new regular, map area, product recipe, banter system, loan system, inspection chase, premium currency, or late-game contract will be added.

Day 4 will not silently resolve these open decisions:

- the final AP economy beyond the current six-AP baseline;
- the final product and recipe model, since the slice remains bake-to-order;
- Wesley Tell 3's Instinct accuracy effect, since there is no detection roll to modify;
- the bible's unresolved product-supply meaning for stationed workers;
- the exact role of future neighbourhoods or South-Land.

## Existing Day 4 rules to preserve

The Day 4 morning must apply the same transition order used by `endDay`:

1. collect Leopold's supply and the Hard Rubbish speaker bonus when discovered;
2. apply worker output and wages for stationed workers;
3. apply a missed-regular entry for each pending order;
4. run the inspection roll at heat 30+, with a guaranteed inspection at 90+;
5. apply the one-point end-of-day heat decay unless inspection reset heat to zero;
6. move regulars among scouted locations;
7. generate one fresh order per starting regular;
8. add the daily resume batch and reset the shift allowance;
9. reset AP to six and advance the day counter.

Sales retain their existing effects: a completed sale adds two heat, an accepted under-green sale adds four extra heat, and the first completed sale of the day applies the one-point first-sale reduction. Scouting adds one heat. Rest costs one AP and reduces heat by three, floored at zero. A missed regular adds three heat and normally removes five loyalty. Nigel's Tell 2 exemption affects missed-order loyalty only; it does not remove the heat increase.

## Implementation sequence

### 1. Add a permanent Day 4 integration fixture

Add a deterministic fixture in `src/game/engine.test.ts` that starts from a controlled Day 3 state and advances through the Day 4 boundary. The fixture should include at least one of each relevant transition path:

- one settled order before the boundary;
- one pending order so the missed-regular path runs;
- one scouted income source;
- one stationed worker when the worker system is included in the fixture;
- heat below the inspection threshold in one case;
- heat at or above the threshold in a separate deterministic inspection case.

Use an injected RNG sequence. Do not rely on `Math.random` for assertions about movement, inspection, Wesley's bonus order, or resume counts.

The fixture should assert the resulting Day 4 state, including day, orders, AP, money, ingredients, heat, regular locations, resume pile, shift count, loyalty, and ledger length. It should also assert that all Day 4 orders have the new day number and unique IDs.

### 2. Make Day 4 decisions visible in the Garage and Desk

The Garage HUD already exposes day, cash, ingredients, AP, and heat. Extend the existing day summary presentation only where the current summary is insufficient to explain Day 4:

- show the Day 4 opening summary after the transition;
- show daily income sources and worker wages separately when the engine exposes them;
- show whether heat decayed normally or was reset by inspection;
- keep the existing order list and AP costs unchanged;
- keep the Desk ledger readable on a phone and preserve the current newest-first presentation.

Do not create a second source of truth in the UI. All labels must be derived from `GameState`, `daySummary`, `orders`, and `ledger`.

### 3. Add additive ledger metadata

Extend `LedgerEntry` with optional fields that identify the affected object without changing the existing fields or meaning:

```ts
orderId?: string;
locationId?: string;
workerId?: number;
source?: 'player' | 'customer' | 'daily-income' | 'worker' | 'system';
phase?: 'action' | 'day-transition';
```

Use fields only when they are meaningful. Existing entries remain valid without them, and save loading must continue to accept older `baked-save-v1` data.

Recommended assignments:

- `settle` and `rejected`: `orderId`, `customerId`, `source: 'customer'`, `phase: 'action'`;
- `buy`, `scout`, `rest`, `shift`, and `hire`: `source: 'player'`, `phase: 'action'`, plus `locationId` or `workerId` where applicable;
- missed regulars: `orderId`, `customerId`, `source: 'customer'`, `phase: 'day-transition'`;
- inspection and day-end: `source: 'system'`, `phase: 'day-transition'`.

Do not add separate entries for UI-only changes, set-bakery-name, or resume sorting when no economic or state value changes. Keep the existing decision that loyalty is `0 → 0` on entries without a customer.

### 4. Centralise ledger construction before adding more event boundaries

Create a small internal helper or transition builder so Day 4 entries are generated from the actual local before-state and after-state rather than hand-written snapshots. This is especially important in `endDay`, where several effects are currently accumulated in local variables before the final patch.

The helper must:

- assign one unique ID and sequence number;
- capture money, flour, salt, AP, loyalty, and heat before and after the event;
- clamp heat and loyalty in the resulting state, not only in display text;
- preserve customer-scoped loyalty;
- append entries in execution order;
- support a transition-local state so consecutive morning and inspection entries chain correctly.

This refactor must not change the current outcome of the three-day audit. First refactor with the existing event boundaries. Add new daily-income boundaries only after the chain tests pass.

### 5. Decide the minimum daily-income ledger boundary

The first Day 4 implementation should keep `day-end` as the compatibility boundary for the existing daily transition. Then test whether the Desk needs individual daily-income entries for player comprehension.

If separate entries are needed, add them as a deliberately documented extension:

- one entry for Leopold's supply;
- one entry for the speaker bonus;
- one entry per worker for output and wage net effect, or one grouped worker-income entry if the UI does not need per-worker auditability;
- one `day-end` entry for AP reset, heat decay, and the day close.

Do not create empty entries for sources that did not activate. Do not double-count money already recorded by the current day-end entry. The implementation must choose either the existing grouped model or the new granular model for a given transition, never both.

## Ledger invariants for Day 4

The automated audit must enforce these invariants over the complete Day 1–4 ledger:

- IDs and sequence numbers are unique and strictly increasing.
- For money, flour, salt, AP, and heat, each entry's before-value equals the previous entry's after-value.
- Heat never falls below zero.
- Loyalty stays between zero and 100 for every customer.
- Loyalty continuity is checked by `customerId`, not globally. Entries without a customer must remain `0 → 0`.
- A settled or rejected order has at most one settlement entry.
- Every order ID in a customer settlement entry exists in the corresponding day's order history.
- The final GameState values equal the final ledger after-values for global fields.
- The final GameState loyalty values equal the last after-value for each customer.
- Day 4 orders are fresh and no Day 3 pending order is carried into the new order set.
- The ledger survives save/load normalization without losing the new optional metadata.

## Test matrix

### Engine tests

Add focused tests for:

1. Day 3 → Day 4 with all three regulars served.
2. Day 3 → Day 4 with one, two, and three pending regular orders.
3. Day 4 with Leopold's supply and speaker income.
4. Day 4 with a stationed worker, including wage netting and the zero-output unstationed case.
5. Heat below 30: no inspection and one-point decay.
6. Heat 30–89: inspection follows the injected roll.
7. Heat 90+: inspection is guaranteed.
8. Inspection fine is capped at cash on hand and heat resets to zero.
9. Rest before the transition prevents or reduces an otherwise triggered inspection according to the current heat value.
10. Day 4 order IDs, locations, target weights, and AP reset.
11. The complete Day 1–4 ledger chain, including customer-scoped loyalty.
12. Save/load round-trip with optional ledger metadata and an older entry without that metadata.

### UI and runtime checks

Run the Garage flow in a browser and verify:

- Day 4 opens with fresh orders and six AP;
- the previous day's summary is readable;
- the Desk shows the new metadata without breaking narrow-screen layout;
- a Day 4 sale updates the order, inventory, cash, loyalty, AP, heat, and ledger together;
- ending Day 4 once produces one transition and cannot duplicate it through a repeated click;
- an inspection branch displays its fine and heat reset;
- refreshing after the transition restores the same Day 4 state.

## Completion gates

Day 4 is complete only when all of the following are true:

- `npm run lint` passes.
- `npm test` passes, including the complete Day 1–4 ledger audit.
- `npm run build` passes, apart from the already documented Vite chunk-size warning if it remains.
- The deterministic test covers both inspection and no-inspection branches.
- A live browser pass verifies the Day 4 Garage, Desk, one sale, and one transition.
- `docs/VERIFICATION.md` records the commands, counts, runtime path, and pass/fail result.
- Any newly chosen ledger boundary or tunable value is recorded in `docs/OPEN-QUESTIONS.md` or the relevant audit document before implementation is described as complete.

## Suggested commit sequence

1. `Add deterministic Day 4 transition fixture`
2. `Refactor day-transition ledger construction`
3. `Add additive ledger metadata and save normalization`
4. `Expose Day 4 transition details in Garage and Desk`
5. `Record Day 4 automated and browser verification`

Keep each commit buildable. Do not claim a GitHub push unless the push command succeeds; the current local branch has previously been rejected by GitHub with HTTP 403.
