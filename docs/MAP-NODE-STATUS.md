# Vertical Slice map and node status

Generated 2026-12-09 for staged Prompt Chain Step 5. This is a verification report only; no map content was invented or changed.

## Verified locked West nodes

The current source defines the five expected West nodes:

- Leopold's Bakery: 2 AP scout/reveal, daily supply path.
- Hard Rubbish 01: speaker find and daily bonus path.
- Auto Farm: rare-resource/trading-card path.
- Landmark Location: checklist/standing display.
- Recruit Location: recruitment/hiring path.

The map UI uses the same `LOCATIONS` and live `GameState` as the engine. Scouting is performed through the existing action path and the node sheet; claimed state, regulars, workers, pending orders, and AP are displayed from live state rather than a second UI model.

## Conflict requiring review

`src/game/config.ts` also contains three nodes labelled **PROVISIONAL South-Land**: South Markets, The Old Mill, and Riverside Stalls. The same file and `docs/OPEN-QUESTIONS.md` say South-Land's node set and its relationship to The West are unresolved. Step 5 explicitly says not to invent South-Land nodes or resolve that relationship. The missing Bible PDF prevents reconciliation.

**Disposition:** West-node implementation is verified; South-Land expansion is held at `NEEDS_REVIEW`. No South-Land node was added, renamed, or treated as locked canon in this run.

## Automated evidence

- Existing map invariant tests pass, including unique location IDs, valid map positions, and regular home-location references.
- `npm run lint`: PASS.
- `npm test`: PASS, 113 tests.
- `npm run build`: PASS.
- Human browser/device map pass: NOT CLAIMED.

## File registration

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `docs/MAP-NODE-STATUS.md` | Evidence report for West and provisional South-Land nodes | Documentation/process only | 2026-12-09 | NEEDS_REVIEW | config inspected; map component inspected; map tests pass; no South-Land canon invented |
