# Progression balance iteration — 10 December 2026

## Result

The worker economy no longer has the original 96.4% loss problem, and it no longer has a runaway cheap-gem problem. The progression loop now has a controlled worker path, a clean no-worker path, and a visible warning before players accept pending-order penalties.

The implementation keeps the existing AP, heat, loyalty, ledger, settlement, save shape, routes, and day-loop rules intact.

## Changes made

Worker production now uses a configurable fair-rate curve:

`round((30 + skill × 30) × multiplier / 5) × 5`

The current multiplier is `1.0`. A worker's actual daily net is bounded between `-$30` and `+$30`. This keeps a cheap high-skill resume valuable without allowing it to dominate the bakery economy. It also prevents an expensive dud from destroying a day.

The first wage is settled once at the next day boundary. Hiring no longer deducts the same wage immediately and again at End Day. The hire gate now reserves the combined next wages of all workers, so multiple hires cannot bypass the cash requirement.

The onboarding map CTA now advances to the first-order step instead of completing the walkthrough. The End Day bar now states the exact loyalty and heat penalty for pending orders before the player commits.

## Simulation results

The final batch used six policies with 50 seeded runs each over ten in-game days. The harness checked AP, inventory, heat, scouting uniqueness, ledger continuity, and state-to-ledger equality after every action.

- Clean expansion path: 50/50 runs completed all 30 services, scouted all 8 locations, and missed 0 orders. Mean final money was $672.
- Service-only path: 50/50 runs completed all 30 services and missed 0 orders. Mean final money was $540.
- Worker path: 50/50 runs missed exactly one order during the initial scout-plus-hiring day, then completed 29 services. Mean final money was $807. The worker path therefore gained about $135 over the clean path across ten days, while paying the AP opportunity cost of the first hiring day.
- Scout-heavy path: all 50 runs missed orders because scouting consumed the service budget. This remains an intentional trade-off and is now easier to understand through the End Day warning.
- Random path: 346 missed orders across 50 runs. This is a prioritisation failure, not a state or ledger failure.

No invariant failure occurred in the 300 simulated runs. The production suite now has 119 passing tests.

## Balance interpretation

The worker route is an advantage, but it is not dominant. Its ten-day result is higher than service-only play and moderately higher than the clean expansion path. Its first day sacrifices one order and creates more heat pressure, so it is a strategic investment rather than a mandatory opening.

A cheap skill-5 resume can still be the best card in a hiring pile, but the net cap limits its daily advantage to $30. A fair resume is near break-even. An expensive dud can cost at most $30 per day. This gives the resume minigame meaningful judgement without requiring the player to find a rare card to remain viable.

Inspection remains common by Day 10 in expansion-heavy runs. That is pressure rather than a broken state because Rest, the day transition, and inspection reset provide recovery routes. The next balance decision should be based on human play rather than further coefficient changes.

## Automated assessment limit

The simulations establish that the loop is stable, bounded, and strategically legible under the modeled policies. They cannot prove that the game is fun for a first-time human player. Physical-device feel, onboarding comprehension, and the emotional value of the hiring and baking interactions still require human testing.

The repository is clean after the final validation. `npm test`, `npm run lint`, `npm run build`, `npm run check:assets`, and `git diff --check` all pass.
