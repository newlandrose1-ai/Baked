# World-map node status: Northsbury draft

Updated 2026-12-12. The Baked Bible PDF referenced by the repository is still absent; this status note is not a substitute for canon.

## Current implementation and planned map scope

The current registry has 13 nodes: five in The West, three provisional nodes in South-Land, and five in Northsbury. The implemented pre-unlock checklist target covers the eight West + South-Land nodes.

| Scope | Current implementation | Planned scope |
|---|---:|---:|
| The West | 5 | 5 |
| South-Land | 3 | 4 (one user-directed bakery) |
| Northsbury | 5 | 5 |
| Total registered nodes | 13 | 14 |
| West + South-Land checklist nodes before Northsbury unlock | 8 | 9 |

The planned South-Land bakery offers an optional daily sale for each unlocked regional bakery. The sale costs 0 AP and consumes ingredients. It sits outside regular-customer opportunities and regular conversion. Four unlocked bakeries would allow up to four such sales in one day.

This behavior is not implemented. West and Northsbury bakery nodes currently pay daily cash after scouting. South-Land has no bakery node in the current registry. Its bakery name, placement, sale price, ingredient quantities, and other economy or outcome values remain open. See `docs/OPEN_DECISIONS.md` DEC-104.

These target counts describe planned scope only. This pass did not change `src/game/config.ts`, the implemented checklist target, or save data.

## User-directed Northsbury roles

The user specified exactly one bakery, one hard-rubbish site, one Landmark, one passive-resource node, and one deployable-recruit node. The map registry now has exactly five Northsbury nodes for those roles:

| Role | Draft node | Implemented behavior |
|---|---|---|
| Bakery | Northsbury Bakery | Existing scouted-bakery daily supply flow, provisionally set to the existing $12/day rate. |
| Hard rubbish | Northsbury Hard Rubbish | Reuses the rummage interaction and awards the previously documented “more accurate scale” find. Its gameplay effect is not implemented. |
| Landmark | Northsbury Landmark | Uses the shared Landmark Board/checklist display. |
| Passive resource | Northsbury Resource Site | Scouted-node daily cash, provisionally set to $3/day by reusing the existing speaker bonus amount. |
| Deployable recruit | Northsbury Recruit Site | Reuses the hiring-shift action and permits owned workers to be stationed there after scouting. The existing shift limit remains global. |

Node names and map coordinates are first-draft presentation choices. The $12 bakery rate and $3 passive-resource rate are provisional reuse of existing economy values, not approved canon. The more accurate scale is recorded as a possible rubbish find in the existing visual audit, but its mechanical benefit remains unresolved. No Northsbury regulars or Eastern Fields content were added.

## Map visibility and unlock

Northsbury appears as a locked neighborhood control on the drawn map. The control, its node pins, map actions, accessible register section, scouting action, and worker-stationing action become available only when the existing checklist reaches 100%.

The implemented pre-unlock target remains eight West + South-Land nodes. It excludes Northsbury to prevent a circular gate. Current criteria are 40 cumulative AP, all eight current locations scouted, three distinct staffed locations, and three distinct locations resolved today. The planned bakery raises the intended scouted-node target to nine. That checklist change remains pending implementation. Northsbury then uses existing engine actions. No other progression thresholds changed.

Hard-rubbish finds now persist as a collection. Saves that only have the legacy `speakerFound` boolean migrate to the new collection on local save load or imported-save load; the legacy field remains synchronized for existing speaker payouts.

On narrow screens, individual pin-name and daily-income callouts are hidden to avoid collisions in the whole-map overview. Pins retain their 44px targets and descriptive accessible labels, including role and income where applicable; the location register remains the visible names-and-actions fallback. Desktop callouts are unchanged.

## Still open

DEC-105 remains open for exact Northsbury content, regular placement, and user-unspecified values. Names, positions, the passive-resource rate, and the scale effect remain provisional or unresolved.

South-Land now has one user-directed bakery role in planned scope. Its name, placement, and sale/economy details remain open. The three existing draft nodes remain provisional, and current implementation still has three South-Land nodes. Eastern Fields remain out of scope.

## Verification

- `npm test`: PASS — 153 tests, 153 passed, 0 failed.
- `npm run lint`: PASS (`tsc --noEmit`).
- `npm run build`: PASS (Vite production build).
- `npm run check:assets`: PASS — all 21 referenced media files exist.
- `git diff --check`: PASS.
- Chromium mobile smoke at 375×812: PASS for the locked Landmark Board gate and the unlocked map; after the narrow-screen caption adjustment, the unlocked overview has no overlapping pin-name or daily-income callouts. Neighborhood controls and the location register remain available.
- Isolated disposable-save interaction smoke: PASS for the five roles, scale-find disclaimer, draft daily income and day-transition lines, recruit-shift availability, and worker stationing. The smoke save was not the user’s real save.

No human playtest, merge, or deployment is claimed.

## File registration

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `src/game/config.ts` | Neighborhood registry, node roles, draft rewards and coordinates | Map, rewards, checklist scope | 2026-12-12 | IMPLEMENTED; provisional values recorded | Automated suite passed; exact five-role assertions pass |
| `src/game/engine.ts` | Checklist-scoped unlock, area gating and generic scouted-node daily cash | Scouting, stationing, checklist, day transition | 2026-12-12 | IMPLEMENTED | Automated suite passed; unlock, gating, and payout assertions pass |
| `src/game/store.ts` | Persistent find collection and legacy speaker migration | Save validation/load/import | 2026-12-12 | IMPLEMENTED | Automated suite passed; legacy migration assertions pass |
| `src/components/map/DrawnMap.tsx` | Northsbury map control, pin gating, reward labels | Drawn map | 2026-12-12 | IMPLEMENTED; responsive labels verified | Locked/unlocked 375×812 smoke passed; accessible pin labels retained |
| `src/components/map/TerritoryMap.tsx` | Unlocked neighborhood sections and deep-link gating | Accessible map register | 2026-12-12 | IMPLEMENTED | Automated suite and mobile map smoke passed |
| `src/components/map/NodeSheet.tsx` | Generic rummage, bakery/resource income, recruit and worker actions | Node interaction | 2026-12-12 | IMPLEMENTED | Automated suite and disposable-save interaction smoke passed |
| `src/components/map/RubbishRummage.tsx` | Speaker/scale-specific authored rummage outcomes | Hard-rubbish interaction | 2026-12-12 | IMPLEMENTED | Automated suite passed; scale-find smoke passed |
| `src/components/map/ChecklistPanel.tsx` | Shared Landmark Board display across both neighborhoods | Checklist UX | 2026-12-12 | IMPLEMENTED | Automated suite and locked/unlocked map smoke passed |
| `src/components/GaragePanels.tsx` | Multi-find collectibles shelf | Garage collectibles | 2026-12-12 | IMPLEMENTED | TypeScript, production build, and asset checks passed |
| `src/components/WarRoomGarage.tsx` | Multi-find collectible caption | Garage navigation | 2026-12-12 | IMPLEMENTED | TypeScript, production build, and asset checks passed |
| `src/screens/GarageScreen.tsx` | Pass find collection into collectibles panel | Garage state wiring | 2026-12-12 | IMPLEMENTED | TypeScript and production build passed |
| `src/game/engine.test.ts` | Registry, unlock, checklist scope, payout, and save migration tests | Engine tests | 2026-12-12 | IMPLEMENTED | Included in 153 passing tests |
| `src/game/locationCategories.test.ts` | Node count and category-role assertions | Config tests | 2026-12-12 | IMPLEMENTED | Included in 153 passing tests |
| `src/game/rubbishRummage.test.ts` | Scale-find coverage | UI-model tests | 2026-12-12 | IMPLEMENTED | Included in 153 passing tests |
| `src/game/warRoom.test.ts` | Map framing invariants for all registered nodes | Responsive map geometry | 2026-12-12 | IMPLEMENTED | Included in 153 passing tests |
| `docs/OPEN_DECISIONS.md` | Record user-directed scope and open decisions | Scope/decision tracking | 2026-12-12 | UPDATED; DEC-104 OPEN, DEC-105 OPEN | Separates planned bakery rules and provisional values from implemented behavior |
| `docs/MAP-NODE-STATUS.md` | Current implementation status and planned map scope | Documentation/process | 2026-12-12 | UPDATED | Distinguishes current 13/8 counts from planned 14/9 counts |
| `docs/OPEN-QUESTIONS.md` | Track unresolved South-Land details and map-count baseline | Documentation/process | 2026-12-12 | UPDATED | Records the directed bakery role, open values, and current/planned counts |
