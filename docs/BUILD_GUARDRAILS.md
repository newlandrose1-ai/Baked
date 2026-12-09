# Baked build guardrails

Generated 2026-12-09 during staged Prompt Chain Step 2. The referenced Baked Bible PDF is not present in this checkout, so this file is a working guardrail derived from the live Prompt Chain, README, audits, verification history, and current source. It must not be treated as a replacement for the Bible.

## Non-negotiable operating rules

1. Work only in the active in-house Abacus repository at `/home/ubuntu/Baked`.
2. Inspect real paths, identifiers, APIs, and current behavior before changing code. Never invent filenames or integrations.
3. Keep the application mobile-first and preserve desktop support.
4. Preserve the three product pillars: gradual map/territory expansion, customer and regular relationships, and precision minigames whose ingredient accuracy affects the result.
5. Keep one settlement owner for an order. Current verified owner: `settleOrder` in `src/game/engine.ts`.
6. Preserve the fixed sale-price model and the shared 15% total green band: 7.5% below and 7.5% above target, unless an approved source-of-truth update changes it.
7. Ingredient consumption includes overfill. Rejected deliveries must follow the currently tested engine behavior and must not be silently changed.
8. Do not resolve OPEN decisions by guessing. Record the assumption and defer or request a Director decision.
9. Do not claim human playtesting without a dated, recorded browser or device pass.
10. Every implementation change needs real lint/test/build evidence and a file registration entry.

## Stage boundaries

### Vertical Slice

The starting environment is The West plus provisional South-Land content, the real nodes that exist in the current build, Wesley/Tony/Nigel, and integrated Flour Pouring, Salt Bagging, and Hiring Pile flows. The slice must prove the day loop, order settlement, map/scouting, regular relationships, inventory, workers, ledger, save/load, and mobile-first UI without silently expanding into future launch systems.

### MVP

MVP is gated behind slice review. It includes the approved neighbourhood/node set, the resume-swipe hiring minigame, and at least one approved new regular in each new neighbourhood. Exact map content, regular placement, worker output, and thresholds remain controlled decisions until approved.

### Launch

Launch is the full game scope and must not be reopened automatically. Bread Police/Inspector expansion, loans, sourdough starter, late-game content, final transition stings, public deployment, and release work require explicit scope and evidence.

## Current verified implementation anchors

- Entry and routes: `src/main.tsx`, `src/App.tsx`, `/`, `/garage`, `/map`, and minigame routes.
- State/persistence: `src/game/store.ts` with the `baked-save-v1` local save envelope and `.baked.json` import/export.
- Transitions and settlement: `src/game/engine.ts`.
- Shared rules: `src/game/rules.ts` and tunables in `src/game/config.ts`.
- Tests: `src/game/*.test.ts`, Flour Pouring tests, Salt Bagging tests, and related UI/interaction tests.

## Evidence status

- `npm run lint`: PASS.
- `npm test`: PASS, 113 tests.
- `npm run build`: PASS.
- Human playtest: NOT CLAIMED in this run.
- Bible PDF: MISSING from this checkout; canonical comparison remains incomplete.

## File registration

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `docs/BUILD_GUARDRAILS.md` | Stage guardrails and scope boundaries | Process/documentation only | 2026-12-09 | COMPLETE WITH BIBLE BLOCKER | Repository paths checked; current rules cross-checked; stage boundaries recorded; no missing canon invented |
