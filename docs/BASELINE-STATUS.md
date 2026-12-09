# Baked baseline status

Generated 2026-12-09 for staged Prompt Chain Step 3. This report uses the repository's existing npm/Vite/TypeScript tooling and introduces no new engine, framework, or dependency.

## Repository and tooling

- Repository: `/home/ubuntu/Baked`
- Branch: `main`
- Build tool: Vite 8.4.1
- Type checking: TypeScript 5.9.3 via `tsc --noEmit`
- Runtime test runner: Node test runner with `tsx`
- Application: React 19 + React Router 7 + Tailwind CSS 4
- Dev command: `npm run dev` on port 3000

## Commands and results

| Command | Result | Evidence |
|---|---|---|
| `npm run lint` | PASS | TypeScript compilation completed with no errors |
| `npm test` | PASS | 113 tests passed; 0 failed, 0 skipped |
| `npm run build` | PASS | TypeScript check passed; Vite transformed 1,730 modules and emitted production assets |

The current test suite covers game engine transitions, settlement, loyalty/tells, heat, ledger continuity, save/load, map invariants, stings, War Room hotspots, Flour Pouring, Salt Bagging, and hiring flow. The tests are automated; no human browser or device playtest is claimed by this report.

## Baseline findings

- The core loop has executable smoke/regression coverage and the Day 3 → Day 4 transition is covered by deterministic tests.
- The production build is locally runnable through the existing Vite scripts.
- The earlier Deployment 1 claim remains unverified as an historical artifact; this report records only current checkout evidence.
- The referenced Bible PDF remains missing, so this baseline does not certify canon compliance.

## File registration

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `docs/BASELINE-STATUS.md` | Current build/test baseline and evidence | Documentation/process only | 2026-12-09 | COMPLETE WITH CANON LIMIT | lint pass; 113 tests pass; production build pass; no new dependency; no human playtest claim |
