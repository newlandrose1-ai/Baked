# Game-loop audit — 10 December 2026

## Finding

The core loop is economically viable and the daily AP budget creates meaningful choices. Progression is not yet steady for a first-time player because three high-impact decisions are under-explained: ending a day with pending orders, hiring and stationing workers, and spending AP on scouting instead of service. The first-day onboarding also skips its own first-order step when the player opens the map.

No economy values were changed during this audit. The issues below are separated into confirmed flow defects, high-risk presentation gaps, and intentional pressure that should remain.

## Trace of the intended first day

A fresh bake starts with $50, 12.5 kg of flour, 30 g of salt, and 6 AP. Day 1 creates three orders:

- Wesley: 500 g flour for $18 and 1 AP.
- Tony: 750 g flour for $26 and 2 AP.
- Nigel: 30 g salt for $12 and 1 AP.

Serving all three uses 4 AP. A clean deterministic run ends with $106, 2 AP, and 5 heat before the day transition. Ending the day resets AP to 6 and reduces heat to 4 after the normal decay. This is a healthy first-day earnings loop.

The cleanest first-day plan is therefore:

1. Open the market and confirm the starting stock.
2. Scout one location for 2 AP.
3. Serve the three regulars for 4 AP.
4. End the day with no pending orders.

This plan leaves no AP for rest or a hiring shift. That trade-off is intentional and understandable once the costs are visible.

## Confirmed flow defects

### The map CTA skips the first-order onboarding step

`ONBOARDING_STEPS` defines three steps: market, map, and first order. The map action in `GarageScreen.tsx` calls `skipOnboarding()`, which marks the walkthrough complete. The player is sent to the map but is never shown the step that explains how to return to the Oven and bake the first order.

This is a confirmed sequencing defect because the third step exists in code but is unreachable through the normal first-session path. It raises the chance that a new player scouts the map and then does not know what to do next.

Recommended fix: make the map CTA advance to the Oven step rather than finish onboarding. On return to the Garage, focus the Oven hotspot and keep the first-order copy visible until the player opens or completes one order.

### End Day has no pending-order warning

`endDay()` applies `-5 loyalty` and `+3 heat` for every pending order. The Garage always renders the End Day button, but the button does not state how many orders are pending or what the consequence will be.

A first-time player can press End Day because the screen appears complete, then lose up to 15 loyalty and gain 9 heat in one action. That is a flow failure rather than useful pressure. The engine result explains the penalty after the irreversible action, which is too late.

Recommended fix: add a compact warning beside the button when orders remain pending. Include the count, loyalty penalty, and heat penalty. Keep End Day available so the player can intentionally accept the loss, but make the consequence explicit before the tap.

### Worker progression has three separate gates with weak feedback

The player must run a hiring shift, keep a resume, pay the first wage, and then station the worker at a scouted location. Output is only paid at day transition. The engine messages explain each individual step, but the Garage and Map do not present the whole chain as one visible status.

The current sequence is easy to misread:

- A shift costs 2 AP and uses the only shift for the day.
- Hiring can cost $15–$200 immediately.
- An unstationed worker produces nothing.
- A stationed worker only produces at End Day.
- A worker can have negative daily output because wages are independent of skill output.

Recommended fix: add a worker status line showing `Shift available → Resume kept → Hire → Station → Paid at End Day`. Show the expected daily output and wage when a resume is selected. Do not change the worker formula in this pass.

## High-risk pacing gaps

### Hiring competes with the entire productive first-day plan

A shift costs 2 AP. On a full-order day, running it means sacrificing scouting or service. That is a valid choice, but the game does not currently state that the hiring folder is a daily opportunity rather than a required first-day objective.

A player who hires first can spend 2 AP on the shift, spend money on a worker, and still have no scouted location at which to station them. The worker then produces nothing until the player scouts and stations them on a later day.

Recommended fix: label the Desk as an optional long-term investment and show the AP cost before opening the shift. Add a short post-hire message that says the next useful step is scouting a location and stationing the worker.

### Tony is the main AP pacing gate

Tony costs 2 AP while Wesley and Nigel cost 1 AP each. Serving every regular therefore costs 4 AP, leaving exactly 2 AP for one scout or one hiring shift. This makes Tony’s order determine whether the player can expand the map or recruit on a given day.

This pressure is mechanically clear in the order strip because AP is shown on each order. It becomes less clear when the player enters the minigame from another route, such as a map node sheet.

Recommended fix: repeat the AP cost in the pre-minigame action sheet. Keep the 2 AP cost unchanged.

### Scouting is valuable but its reward arrives one day later

Scouting costs 2 AP and adds 1 heat. Leopold’s Bakery only pays $12 at the next day transition. The speaker only pays $3 after discovery. A player who scouts instead of serving gives up immediate income to unlock delayed income.

That is a reasonable choice, but it needs a visible payoff preview. Without one, the player can read scouting as a checklist task rather than an investment.

Recommended fix: show the next-day benefit on the location action, such as `Scout: 2 AP, +1 heat, unlocks $12 each morning` for Leopold’s Bakery. Use the same pattern for the speaker reward.

### Missed orders can create a pressure spiral

Each missed order loses 5 loyalty and adds 3 heat. Heat also rises from sales and scouting. At 30 heat, inspection becomes possible. A player who misses several orders can therefore lose loyalty, raise inspection risk, and spend future AP recovering instead of progressing.

The penalties are appropriate for deliberate neglect, but the game currently gives no pre-action prioritisation cue. The order strip shows price and AP, while the End Day area does not identify which customers will be missed.

Recommended fix: display a pending-order count and name the affected regulars in the End Day warning. Add a clear `Serve first` affordance to the highest-risk or highest-cost pending order rather than changing penalty values.

## Progression assessment

Tell 1 unlocks after one service and Tell 2 after three services. A player who serves all three regulars on Day 1 reaches Tell 1 for everyone and can reach Tell 2 for each regular after three successful service days. This is a steady early progression path.

Tell 3 requires Day 10 and 80 loyalty. That is beyond the current three-to-four-day vertical slice. It should remain deferred progression, not be treated as a broken unlock. The current UI should avoid making the player think the slice is expected to reach it quickly.

The checklist is also a long-horizon system. It asks for 40 cumulative AP, eight scouted locations, three stationed locations, and three distinct resolved locations. With 6 AP per day, 40 AP alone takes at least seven days of activity. The Northsbury result is not implemented in this slice, so checklist completion currently reports direction without opening the next neighbourhood. That is acceptable for the slice if the UI labels it as a preview or deferred gate.

Worker progression is the least reliable part of the current long-term path. A worker with skill 3 produces $18 per day, while normal generated wages are often much higher. Only unusually cheap high-skill resumes are profitable. This creates a gambling system rather than a dependable progression ladder.

Recommended future decision: either make worker output a resource that directly advances the bakery or tune the wage/output relationship so a fair resume is close to break-even and a good resume is clearly positive. This requires a written economy decision and regression tests, so it is deferred from the presentation-focused pass.

## What should remain unchanged

The following rules create useful choices and do not need a balance change from this audit:

- 6 AP per day.
- 2 AP for scouting.
- 1 AP for Wesley and Nigel service.
- 2 AP for Tony service.
- 2 AP for a hiring shift.
- 1 AP for rest and 3 heat removed.
- Missed-order loyalty and heat penalties.
- Day 10 and 80-loyalty gating for Tell 3.
- The delayed daily rewards from scouted nodes.

The clean first-day route proves that the economy can support all three regulars and one meaningful expansion action. The priority is making that route legible, not making it cheaper.

## Recommended implementation order

### Pass 1: remove accidental failure

1. Repair the onboarding handoff so the first-order step is reachable.
2. Add a pending-order warning to End Day.
3. Add a `last step` or `next step` worker status line after hiring and stationing.

### Pass 2: expose the existing choices

1. Show AP cost and delayed reward before scouting.
2. Repeat the AP cost in the order preflight sheet.
3. Show the hiring shift cost and its one-per-day limit before entry.
4. Surface the next required worker action after each worker state change.

### Pass 3: validate progression presentation

1. Add a short day-summary line showing the next-day income unlocked by workers and nodes.
2. Label Northsbury as deferred in the checklist until the later neighbourhood exists.
3. Add tests for the onboarding route, pending-order warning state, and worker status copy.

### Pass 4: make a separate economy decision

Run a dedicated worker-economy review using generated resume distributions. Do not mix that balance work into the UI-flow patch.

## Validation performed

The deterministic trace covered a fresh Day 1, all three successful services, a day transition, repeated scouting, and a first hiring shift. It confirmed that the clean day ends with 2 AP and that the first hiring shift consumes 2 AP while leaving the starting money unchanged until a resume is hired.

The audit did not include physical-device testing or human first-time-player testing. Those remain open validation tasks after the flow changes are implemented.
