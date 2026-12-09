# Vertical Slice core-loop status

Generated 2026-12-09 for staged Prompt Chain Step 4. This is a verification pass over the existing implementation; it does not add launch systems or resolve open canon decisions.

## Verified flow

The current state model and engine cover the intended slice loop:

1. Start a day with money, flour, salt, AP, heat, orders, regulars, map state, workers, and ledger state.
2. Review customer/regular orders in the Garage.
3. Buy ingredients through the existing action path.
4. Fulfil flour and salt orders through order-mode minigames.
5. Settle each order through the single owner `settleOrder` in `src/game/engine.ts`.
6. Apply money, ingredients, AP, loyalty, heat, tells, and ledger updates together.
7. Scout, rest, hire, or station within the existing AP and map rules.
8. End the day and apply territory/worker income, missed-order effects, inspection rules already in the slice, heat decay, movement, fresh orders, resume refresh, AP reset, and ledger continuity.
9. Persist and restore state through the existing save normalization paths.

## Scope exclusions preserved

No Bread Police expansion, loan system, sourdough starter, Glass Palace, later neighbourhood, or unapproved recruitment/economy rule was added. The current heat/inspection implementation is documented as slice behavior; it is not used to invent a future Instinct detection system.

## Automated evidence

- `npm run lint`: PASS.
- `npm test`: PASS, 113 tests.
- Core engine tests cover settlement, duplicate-settlement refusal, ingredient/AP effects, regular loyalty/tells, scouting, workers/hiring, heat/inspection, missed orders, save/load, ledger continuity, and Day 3 → Day 4 transition.
- `npm run build`: PASS.
- Human browser/device playtest: NOT CLAIMED in this run; the staged gate explicitly leaves that outstanding.

## File registration

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `docs/VERTICAL-SLICE-CORE-LOOP-STATUS.md` | Evidence report for the current core day loop and state model | Documentation/process only | 2026-12-09 | AUTOMATED VERIFICATION COMPLETE | source paths inspected; 113 tests pass; lint pass; build pass; launch-only scope excluded |
