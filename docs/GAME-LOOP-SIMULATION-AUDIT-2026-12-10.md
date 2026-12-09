# Repeated game-loop simulation audit — 10 December 2026

## Test scope

The engine was exercised with 250 seeded runs: 50 runs each for five policies over ten in-game days.

The policies were:

- **Clean:** scout one new location when possible, serve every affordable order exactly, restock ingredients, and end the day.
- **Service only:** restock and serve every order, but do not scout.
- **Scout heavy:** spend AP scouting before serving, then serve only what remains affordable.
- **Hiring first:** run the available hiring shift before the normal service plan, then serve orders.
- **Random:** choose among legal service, scout, rest, and end-day actions with a seeded random policy. Ingredient stock was replenished when affordable.

After every action, the harness checked AP bounds, non-negative heat and inventory, unique scouting, ledger sequence continuity, ledger before/after continuity, and equality between the state and the ledger tail.

A separate sample of 700 generated resumes measured worker daily net output using the current formula: `skill × $6 − wage`.

## The engine stayed internally consistent

No invariant failures occurred in any of the 250 game runs. No policy produced duplicate scouting, negative AP, negative heat, broken ledger chains, or a mismatch between the live state and the final ledger entry.

The fresh pending orders visible at the end of every run are expected. `endDay()` creates a new set of orders for the next day, so pending orders at the simulation endpoint are not the same as missed orders during the previous day.

## Recurring issue: ingredient restocking is not self-evident

A naïve clean policy that served orders without buying stock failed on Day 2 in all 50 runs. The first day consumes the starting 30 g of salt, so Nigel’s next order cannot be served until the player buys another salt pack.

The same simulation succeeded when it restocked before service. This makes the problem a discoverability bottleneck rather than an engine defect. The player needs to understand that the starting kit is finite and that the Market must be revisited between bake days.

Recommended follow-up:

- Show a low-stock warning on the Garage order strip before the player opens a minigame.
- Put the required ingredient amount and current stock in the order preflight.
- After a successful sale, show the next required restock when the remaining stock cannot cover the next order.

This does not require automatic purchasing or an economy change.

## Recurring issue: scouting can consume the entire productive day

The scout-heavy policy missed 350 orders across 50 runs. Every run missed orders on most days because it spent AP on scouting before service. The policy reached all eight locations, but only averaged 23 successful services over ten days instead of the 30 available in the clean service route.

This confirms that the AP trade-off is real and severe. Scouting is not merely competing with one order. Several scouts in one day can leave no capacity for Tony and may leave other regulars unserved as well.

The clean policy reached all eight locations and all 30 services because it scouted once per day and served afterward. The rules can support steady progression, but the UI needs to communicate that one scout per day is the safe expansion rhythm.

Recommended follow-up:

- Add a post-scout message such as `2 AP remain — serve orders before scouting again`.
- Keep the order warning visible when scouting leaves pending orders.
- Do not increase AP or reduce scout cost based on this result.

## Recurring issue: random play misses orders without breaking state

The random policy missed 346 orders across 50 runs and completed an average of 25.4 services over ten days. Its average final money was $597, compared with $672 for the clean policy. The state remained valid, so this is a prioritisation problem rather than a rules failure.

The result matches the earlier UI audit. A player can make legal actions, spend AP, and still lose several service opportunities without seeing a strong enough warning before End Day.

Recommended follow-up:

- Show the number of pending orders and the exact loyalty and heat cost in the End Day area.
- Make the next best service action prominent after scouting.
- Keep the penalties unchanged until the warning flow has been tested.

## Recurring issue: inspection pressure is high by Day 10

The clean policy triggered 48 inspections across 50 runs. Service-only play triggered 35 inspections. Scout-heavy play triggered an inspection in all 50 runs.

This is consistent with the configured heat system. Sales and scouting raise heat, while the normal day transition removes only 1 heat. Once heat reaches 30, repeated day transitions create repeated inspection chances. The inspection resets heat and charges the $10 fine, so the loop continues rather than becoming a permanent failure state.

The system is functioning as designed, but inspection is common enough to become a routine Day 10 event. This may be intentional pressure. It should be reviewed after the warning and rest affordances are improved.

Recommended follow-up:

- Add the current inspection risk band to the heat meter or End Day area.
- Make Rest’s value clearer when heat is near the inspection threshold.
- Defer any threshold or decay rebalance until player-facing heat messaging is tested.

## Recurring issue: worker wages are usually higher than worker output

In the 700-resume sample, 675 resumes produced negative daily net output under the current formula. That is a 96.4% negative-output rate. Only 21 samples were positive.

The current formula is `skill × $6 − wage`. A skill-3 worker produces $18 before wages, while many normal generated wages are far above that. Hiring is therefore usually a cash sink, and profitable workers are rare discoveries rather than a dependable progression step.

This is the strongest recurring economy issue found in the simulations. It does not break state invariants, but it makes the hiring loop unreliable and can punish a player who follows the intended hire-then-station sequence.

Recommended follow-up:

- Run a separate worker-economy decision before changing implementation.
- Decide whether workers should produce money, ingredients, or another progression resource.
- If money remains the output, set a fair resume near break-even and make good resumes clearly profitable.
- Add distribution tests so future changes cannot silently return the system to a mostly negative outcome.

## Stable positive results

The clean policy completed all 30 expected services over ten days, reached all eight locations, had no missed orders, and produced no invariant failures. Service-only play also completed all 30 services with no missed orders, but it reached fewer locations and earned less money.

This confirms that the early loop is capable of steady progression when the player follows a clear priority order: restock, scout at most once, serve the available orders, then end the day.

## Priority order from the simulations

1. Fix the onboarding handoff and add a pending-order End Day warning.
2. Make ingredient restocking visible before a minigame starts.
3. Explain the safe scout-then-serve AP rhythm.
4. Add heat risk feedback before changing inspection numbers.
5. Make a separate written decision about worker economics.

No production code was changed from this simulation pass. The simulation harness was temporary and is not part of the repository.
