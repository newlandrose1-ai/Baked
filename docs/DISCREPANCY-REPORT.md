# Baked reconnaissance discrepancy report

Generated 2026-12-09 for staged Prompt Chain Step 1. This report records observable discrepancies; it does not resolve open canon decisions.

## High-priority discrepancies

| Finding | Evidence | Risk / action |
|---|---|---|
| Referenced Bible is not present in this checkout | `README.md`, `src/game/config.ts`, and `docs/INVENTORY.md` reference `docs/bible/Gaz_and_Cat_Presents__Baked.pdf`; `find docs -type f` found no `docs/bible/` file | Canon comparison is necessarily partial. Mark Bible filenames/content UNKNOWN until the PDF is supplied or restored. Do not invent canon. |
| Deployment 1 is unverified | `docs/OPEN-QUESTIONS.md` and `docs/VERIFICATION.md` explicitly state the earlier report was not independently rechecked | Current checkout has passing automated evidence, but no proof that the earlier Deployment 1 artifact exists. Keep DEC-111 OPEN. |
| Documentation test counts are stale | `README.md` says 109 tests; older sections of `docs/VERIFICATION.md` say 41, 55, or 61; `docs/AUDIT-VERTICAL-SLICE-2026-12-09.md` says 108; current `npm test` run reports 113 passing tests | Update verification docs from the current command output before calling the stage complete. |
| Workbook and repository had diverged before this run | The live workbook initially had all 32 prompt steps READY and only a template run-log row; the repository already contained vertical-slice implementation and audits | The workbook is a control plan, not a historical record. This run adds live-link setup and a repo snapshot; prompt steps remain gated until evidence and review are recorded. |
| Open decisions remain material to later stages | Live `Decisions and blockers` has DEC-101 through DEC-112 OPEN, including starting money, under-band behavior, map content, loans, and launch scope | Do not proceed through gated implementation stages by guessing. |

## Observed repository shape

- One React/Vite application; no backend, API keys, or account integration.
- Real entry points: `src/main.tsx`, `src/App.tsx`; route surfaces include `/`, `/garage`, `/map`, and minigame routes.
- Core game state and transition ownership: `src/game/store.ts` and `src/game/engine.ts`.
- Current minigame areas: Flour Pouring, Salt Bagging, Hiring Pile, and Aquarium Wall.
- Supplied/incoming references are preserved under `docs/incoming/`; runtime assets are under `public/`.
- `tools/sync_game_dev_workbook.py` is the new automation entry point for recording repository evidence in the workbook.

## Evidence captured for Step 1

- `npm run lint`: PASS.
- `npm test`: PASS, 113 tests.
- `npm run build`: PASS; Vite reports the current production bundle sizes but no failing build.
- Git branch: `main`; pushed HEAD at the time of setup: `db55644`.
- No human playtest is claimed by this report.

## Gate

Step 1 is reconnaissance-complete, but its prompt explicitly requires Director confirmation of `FILE_MAP.md` before build work begins. Step 2 must remain gated until that confirmation is given.
