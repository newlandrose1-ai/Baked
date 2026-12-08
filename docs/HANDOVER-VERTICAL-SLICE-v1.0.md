==========================================================================
BAKED — VERTICAL SLICE DEVELOPMENT HANDOVER
Foundational Logic, Systems, and Audit Checklist
Version: Vertical Slice Baseline v1.0
Audience: Development agent / implementation team
Purpose: Audit and integrate the existing build against a clear,
          testable vertical-slice logic baseline.
==========================================================================

--------------------------------------------------------------------------
0. SOURCE-OF-TRUTH RULE
--------------------------------------------------------------------------

The existing Baked game build, design plans, and prior development chats
remain the SINGLE SOURCE OF TRUTH.

This document is an AUDITING BASELINE, not a replacement design bible.

The development agent must:

1. Preserve existing intended systems, content, flow, naming, and
   design decisions unless they directly conflict with verified logic.

2. Use this document to identify missing backend logic, broken settlement
   flow, undefined economy values, and untested integration points.

3. Adopt a value, formula, or process from this document only when:
   - The existing build does not define it.
   - The existing build contradicts itself.
   - The proposed logic is clearly, inherently better.
   - The change is required for a functional vertical slice.

4. Do not add new features, characters, map areas, products, minigames,
   narrative content, or systems beyond the vertical-slice scope.

5. Do not treat proposals, static inspection, or prior builder reports
   as runtime verification.

Every completed item requires:

    - Build success.
    - Automated or manual test evidence.
    - Runtime verification.
    - A clear pass/fail result against the relevant checklist item.

--------------------------------------------------------------------------
1. VERTICAL-SLICE DEFINITION
--------------------------------------------------------------------------

The vertical slice is the smallest complete, playable, testable version
of Baked’s core loop.

It must allow a player to:

1. Start a day with limited cash, ingredients, and AP.
2. See customer opportunities.
3. Purchase ingredients.
4. Prepare bread through the relevant minigames.
5. Serve a customer.
6. Receive money based on delivery accuracy.
7. Gain or lose loyalty.
8. Generate heat.
9. Spend remaining AP.
10. Advance to the next day.
11. Repeat the loop across multiple days.
12. Reach a meaningful early-game decision point.

The vertical slice does NOT require:

    - Full campaign completion.
    - All neighbourhoods.
    - All regulars.
    - All tells.
    - Staff recruitment.
    - Full worker economy.
    - Full luxury garage shop.
    - Full loan system.
    - Full inspector chase sequence.
    - Premium currency systems.
    - Late-game contracts.
    - Full territory-control economy.

Those systems may be represented minimally, stubbed, or excluded if they
are not required for a complete core loop.

--------------------------------------------------------------------------
2. REQUIRED VERTICAL-SLICE SYSTEMS
--------------------------------------------------------------------------

The following systems must exist in a functional, integrated form:

    [ ] Day cycle
    [ ] AP economy
    [ ] Cash economy
    [ ] Ingredient inventory
    [ ] Ingredient purchasing
    [ ] Ingredient consumption
    [ ] Product preparation
    [ ] Flour pouring minigame settlement
    [ ] Salt bagging minigame settlement
    [ ] Customer opportunity selection
    [ ] Customer service
    [ ] Order target generation
    [ ] Delivery accuracy calculation
    [ ] Sale settlement
    [ ] Loyalty system
    [ ] Regular conversion
    [ ] Heat accumulation
    [ ] Heat decay
    [ ] Basic heat threshold feedback
    [ ] Basic map node discovery
    [ ] Basic scouting action
    [ ] Basic Home Base hub
    [ ] Basic inventory display
    [ ] Basic ledger / transaction history
    [ ] Day transition
    [ ] Save or persistent session state, if already part of the build

--------------------------------------------------------------------------
3. EXPLICITLY OUT OF VERTICAL-SLICE SCOPE
--------------------------------------------------------------------------

Do not implement or expand the following for the vertical slice unless
they already exist and can be safely retained:

    [ ] Full staff recruitment and management
    [ ] Worker deployment economy
    [ ] Full territory yield economy
    [ ] Full neighbourhood unlock progression
    [ ] Full premium trading-card economy
    [ ] Full luxury garage shop
    [ ] Full contract system
    [ ] Full late-game products
    [ ] Full inspector movement and chase system
    [ ] Full loan repayment system
    [ ] Full sourdough starter system
    [ ] Full Glass Palace / aquarium system
    [ ] Full cosmetic collection system
    [ ] Full character-switch UI
    [ ] Full narrative campaign
    [ ] All regular tells beyond the three starting regulars

If an existing system is already implemented, do not remove it solely
because it is outside this scope. Flag it as:

    STATUS: Existing / outside vertical-slice scope / not audited

--------------------------------------------------------------------------
4. CORE GAME STATE
--------------------------------------------------------------------------

The game must maintain a single authoritative runtime state containing,
at minimum:

    [ ] Current day
    [ ] Current AP
    [ ] Maximum daily AP
    [ ] Cash
    [ ] Flour inventory in grams
    [ ] Salt inventory in grams
    [ ] Product inventory
    [ ] Current heat value
    [ ] Customer records
    [ ] Customer loyalty values
    [ ] Customer regular status
    [ ] Discovered map nodes
    [ ] Active customer opportunities
    [ ] Completed transaction history
    [ ] Minigame result history
    [ ] Daily event log

Required state rules:

    [ ] AP resets at the start of each day.
    [ ] Cash cannot silently become negative without a defined rule.
    [ ] Ingredient amounts cannot become negative.
    [ ] Product amounts cannot become negative.
    [ ] Loyalty cannot fall below 0.
    [ ] Loyalty cannot exceed its defined maximum.
    [ ] Heat cannot fall below 0.
    [ ] Every cash-changing action must create a ledger entry.
    [ ] Every ingredient-changing action must create a ledger entry.
    [ ] Every AP-changing action must create a ledger entry.
    [ ] Every loyalty-changing action must create a ledger entry.
    [ ] Every heat-changing action must create a ledger entry.

--------------------------------------------------------------------------
5. STARTING STATE
--------------------------------------------------------------------------

The vertical slice should use the following starting state unless the
existing build already has a locked, verified alternative:

    [ ] Starting cash: $50
    [ ] Starting flour: 12.5 kg
    [ ] Starting salt: 0 g
    [ ] Starting AP: 6
    [ ] Starting heat: 0
    [ ] Starting day: Day 1
    [ ] Starting loyalty: 0 for all customers
    [ ] Starting regulars: Wesley, Tony, Nigel
    [ ] Gaige: Not present in active roster

Audit requirement:

    [ ] Confirm whether the existing build uses a different starting value.
    [ ] If it does, record the existing value as source of truth.
    [ ] If no value exists, adopt the value above.

--------------------------------------------------------------------------
6. INGREDIENT ECONOMY
--------------------------------------------------------------------------

6.1 Ingredient unit costs

Use the following values only if the existing build does not already
define verified values:

    [ ] Flour cost: $0.0025 per gram
    [ ] Salt cost: $0.15 per gram

Equivalent package values:

    [ ] Flour: $2.50 per kg
    [ ] Flour: $25 per 10 kg
    [ ] Salt: $15 per 100 g

6.2 Standard product recipe

The standard early-game product is:

    [ ] 500 g flour
    [ ] 10 g salt

Standard ingredient cost:

    [ ] Flour: 500 g x $0.0025 = $1.25
    [ ] Salt: 10 g x $0.15 = $1.50
    [ ] Total: $2.75

6.3 Ingredient purchasing

If purchasing is implemented in the vertical slice, use or validate
these package options:

    Small flour bag
        [ ] Cost: $8
        [ ] Contents: 2.5 kg

    Standard flour bag
        [ ] Cost: $20
        [ ] Contents: 12.5 kg

    Salt pouch
        [ ] Cost: $5
        [ ] Contents: 100 g

    Salt tub
        [ ] Cost: $15
        [ ] Contents: 500 g

6.4 Purchasing rules

    [ ] Player cannot buy if cash is insufficient.
    [ ] Player cannot buy if inventory capacity is insufficient.
    [ ] Purchase must add exact package contents to inventory.
    [ ] Purchase must deduct exact package cost from cash.
    [ ] Purchase must create a ledger entry.
    [ ] Purchasing must not consume AP.

--------------------------------------------------------------------------
7. PRODUCT PREPARATION
--------------------------------------------------------------------------

7.1 Required minigames

The vertical slice requires separate settlement paths for:

    [ ] Flour pouring
    [ ] Salt bagging

Salt uses discrete whole pieces.

    [ ] Salt cannot use fractional additions.
    [ ] Salt cannot be poured continuously.
    [ ] Salt consumption must be based on final whole-piece count.

7.2 Minigame responsibilities

Each minigame must report a result payload.

The minigame must NOT directly:

    [ ] Add cash.
    [ ] Remove cash.
    [ ] Consume ingredients.
    [ ] Change loyalty.
    [ ] Change heat.
    [ ] Change AP.
    [ ] Advance the day.
    [ ] Create a customer record.

A single settlement owner must handle those changes.

7.3 Required minigame result fields

    [ ] Customer ID
    [ ] Product ID
    [ ] Requested flour amount
    [ ] Delivered flour amount
    [ ] Requested salt amount
    [ ] Delivered salt amount
    [ ] Accuracy
    [ ] Outcome band
    [ ] Ingredient cost
    [ ] Sale price
    [ ] Payout
    [ ] Loyalty change
    [ ] Heat change
    [ ] AP cost
    [ ] Settlement valid flag
    [ ] Rejection reason, if applicable

--------------------------------------------------------------------------
8. ORDER TARGETS AND SALE PRICES
--------------------------------------------------------------------------

8.1 Standard order

Unless the existing build defines a verified alternative:

    [ ] Standard target flour: 500 g
    [ ] Standard target salt: 10 g
    [ ] Standard sale price: $10

8.2 Customer-specific sale prices

For the vertical slice, use or validate:

    [ ] Wesley standard sale price: $10
    [ ] Tony standard sale price: $12
    [ ] Nigel standard sale price: $9

8.3 Price rule

    [ ] The agreed sale price is fixed before settlement.
    [ ] Over-delivery does not increase the sale price.
    [ ] Extra ingredients reduce profit.
    [ ] Under-delivery may reduce payout.
    [ ] Rejected delivery pays $0.

--------------------------------------------------------------------------
9. DELIVERY ACCURACY
--------------------------------------------------------------------------

9.1 Green zone

The green zone is:

    Requested weight +/- 7.5%

For a 500 g flour order:

    [ ] Lower boundary: 462.5 g
    [ ] Target: 500 g
    [ ] Upper boundary: 537.5 g

For a 10 g salt order:

    [ ] Lower boundary: 9.25 g
    [ ] Target: 10 g
    [ ] Upper boundary: 10.75 g

Because salt uses whole pieces, implement salt tolerance using whole
pieces:

    [ ] 10 g is exact.
    [ ] 9 g or 11 g may be treated as inside a practical tolerance band.
    [ ] The exact salt tolerance must be consistent across all orders.

9.2 Required outcome bands

The settlement system must distinguish:

    [ ] Perfect delivery
    [ ] Green-zone under-delivery
    [ ] Green-zone over-delivery
    [ ] Under-green delivery
    [ ] Major under-delivery
    [ ] Rejected delivery

9.3 Outcome rules

    Perfect delivery
        [ ] Full sale price.
        [ ] Highest loyalty gain.
        [ ] Standard heat increase.

    Green-zone under-delivery
        [ ] Full sale price.
        [ ] Moderate loyalty gain.
        [ ] Standard heat increase.

    Green-zone over-delivery
        [ ] Full sale price.
        [ ] No loyalty gain.
        [ ] Extra ingredients consumed.
        [ ] Standard heat increase.

    Under-green delivery
        [ ] Reduced payout if accepted.
        [ ] Loyalty loss if accepted.
        [ ] Higher heat increase if accepted.
        [ ] Rejection and loyalty loss if not accepted.

    Major under-delivery
        [ ] Automatic rejection.
        [ ] No sale.
        [ ] No ingredients consumed.
        [ ] Loyalty loss.

9.4 Under-green payout formula

If accepted:

    Payout = Sale Price x (0.50 + 0.50 x Accuracy)

Where:

    Accuracy = Delivered Weight / Requested Weight

Example:

    Requested: 500 g
    Delivered: 450 g
    Accuracy: 0.90
    Sale price: $10

    Payout = $9.50

Audit requirement:

    [ ] Under-green delivery must never pay full price.
    [ ] Under-green delivery must never pay more than green-zone delivery.
    [ ] Rejected delivery must pay $0.
    [ ] Rejected delivery must not consume ingredients.

--------------------------------------------------------------------------
10. SALE SETTLEMENT
--------------------------------------------------------------------------

10.1 Settlement formula

    Profit = Sale Price
           - Ingredient Cost Used
           - AP Cost Value
           - Risk Cost

The vertical slice must at minimum calculate:

    [ ] Sale price.
    [ ] Ingredient cost consumed.
    [ ] Cash payout.
    [ ] Net cash change.
    [ ] Loyalty change.
    [ ] Heat change.
    [ ] AP cost.

10.2 Settlement sequence

The settlement owner must process actions in this order:

    [ ] Validate AP.
    [ ] Validate ingredient availability.
    [ ] Validate customer opportunity.
    [ ] Determine outcome band.
    [ ] Determine acceptance or rejection.
    [ ] Consume delivered ingredients.
    [ ] Deduct AP.
    [ ] Add payout to cash.
    [ ] Apply loyalty change.
    [ ] Apply heat change.
    [ ] Update customer regular status.
    [ ] Write transaction ledger entry.
    [ ] Update UI state.

10.3 Settlement safeguards

    [ ] A sale cannot complete twice.
    [ ] A customer opportunity cannot be served twice.
    [ ] AP cannot go negative.
    [ ] Ingredients cannot go negative.
    [ ] Cash cannot go negative without a defined loan or failure rule.
    [ ] A rejected sale must not consume ingredients.
    [ ] An accepted under-green sale must consume ingredients.
    [ ] An overgive sale must consume all delivered ingredients.

--------------------------------------------------------------------------
11. ACTION POINTS
--------------------------------------------------------------------------

11.1 Daily AP

    [ ] Daily AP: 6.
    [ ] AP resets to 6 at the start of each day.
    [ ] AP does not carry over between days.
    [ ] AP cannot go below 0.

11.2 Required AP costs

Use or validate these values:

    [ ] Serve standard customer: 1 AP
    [ ] Serve Tony with good banter: 2 AP
    [ ] Scout unknown node: 2 AP
    [ ] Rest / reduce heat: 1 AP
    [ ] Buy from wholesaler: 0 AP
    [ ] Resolve hard-rubbish find: 1 AP

11.2 AP validation

    [ ] Player cannot serve without enough AP.
    [ ] Player cannot scout without enough AP.
    [ ] Player cannot rest without enough AP.
    [ ] AP consumption must be recorded.
    [ ] AP must visibly update in UI after every action.

--------------------------------------------------------------------------
12. CUSTOMERS AND LOYALTY
--------------------------------------------------------------------------

12.1 Required customer records

Each customer must store:

    [ ] Customer ID
    [ ] Customer name
    [ ] Customer type
    [ ] Loyalty value
    [ ] Regular status
    [ ] Available tells
    [ ] Current order target
    [ ] Current sale price
    [ ] Service history
    [ ] Missed-day count
    [ ] Active opportunity status

12.2 Loyalty scale

    [ ] Loyalty minimum: 0
    [ ] Loyalty maximum: 100
    [ ] Customer status: 0-49
    [ ] Regular status: 50-79
    [ ] Loyal status: 80-99
    [ ] Devoted status: 100

12.3 Loyalty changes

Use or validate these values:

    [ ] Perfect delivery: +12
    [ ] Green-zone under-delivery: +8
    [ ] Green-zone over-delivery: 0
    [ ] Accepted under-green delivery: -5
    [ ] Rejected under-green delivery: -10
    [ ] Successful banter: +3
    [ ] Failed banter: -2
    [ ] Missed regular day: -5

12.4 Regular conversion

    [ ] Customer becomes a regular at 50 loyalty.
    [ ] Regular conversion must occur after settlement.
    [ ] Regular conversion must be visible in UI or feedback.
    [ ] Regular conversion must unlock the appropriate regular behaviour.

--------------------------------------------------------------------------
13. STARTING REGULAR LOGIC
--------------------------------------------------------------------------

13.1 Wesley - The Third Eye

Required vertical-slice behaviour:

    [ ] Wesley can appear as a service opportunity.
    [ ] Wesley has a base sale price of $10.
    [ ] Wesley has a 30% chance of offering two service opportunities
        in one day for the price of one.
    [ ] The second opportunity must not cost additional AP.
    [ ] The second opportunity must be settled independently.
    [ ] Wesley’s loyalty must update separately for each completed sale.

Do not implement Wesley’s full late-game tells unless they already exist
and are safely integrated.

13.2 Tony - The Tapemeasure

Required vertical-slice behaviour:

    [ ] Tony can appear as a service opportunity.
    [ ] Tony has a base sale price of $12.
    [ ] Good banter makes serving Tony cost 2 AP.
    [ ] Tony’s closeness meter can award tiered extra payouts.
    [ ] Tony’s closeness bonus must be based on delivery accuracy.

Suggested closeness payouts, if not already defined:

    [ ] Perfect delivery: +$4
    [ ] Within 2.5% of target: +$2
    [ ] Within green zone: +$0
    [ ] Under green and accepted: -$2

Do not implement Tony’s full late-game tells unless they already exist
and are safely integrated.

13.3 Nigel - Plays the Game

Required vertical-slice behaviour:

    [ ] Nigel can appear as a service opportunity.
    [ ] Nigel has a base sale price of $9.
    [ ] Nigel underpays for undercuts.
    [ ] Nigel’s underpayment multiplier is 0.8x.
    [ ] Nigel tolerates missed days without losing regular status.
    [ ] Nigel’s loyalty must not be punished excessively for a missed day.

Do not implement Nigel’s full late-game tells unless they already exist
and are safely integrated.

--------------------------------------------------------------------------
14. HEAT SYSTEM
--------------------------------------------------------------------------

14.1 Heat state

    [ ] Heat starts at 0.
    [ ] Heat cannot fall below 0.
    [ ] Heat must be visible or inferable through the Instinct meter.
    [ ] Heat must change after relevant actions.
    [ ] Heat must decay at day transition.

14.2 Heat changes

Use or validate these values:

    [ ] Each completed sale: +2 heat
    [ ] Accepted under-green sale: +4 extra heat
    [ ] Missed regular: +3 heat
    [ ] Scouting: +1 heat
    [ ] Serving first customer of day: -1 heat
    [ ] Rest action: -3 heat
    [ ] End-of-day decay: -1 heat

14.3 Heat thresholds

Use or validate these thresholds:

    [ ] 0-29 heat: Safe.
    [ ] 30-59 heat: Inspection possible.
    [ ] 60-89 heat: Inspection likely.
    [ ] 90+ heat: Inspection guaranteed unless prevented.

For the vertical slice, the inspector does not need a full chase system.

Minimum acceptable implementation:

    [ ] Heat threshold produces a clear warning or inspection event.
    [ ] Inspection event has a defined consequence.
    [ ] Consequence is testable.
    [ ] Player can reduce heat through a defined action.

--------------------------------------------------------------------------
15. MAP AND SCOUTING
--------------------------------------------------------------------------

15.1 Required map behaviour

The vertical slice requires:

    [ ] At least one starting neighbourhood.
    [ ] At least one scouteable node.
    [ ] At least one revealed location.
    [ ] At least one meaningful non-customer location.
    [ ] Scouting consumes AP.
    [ ] Scouting increases heat.
    [ ] Scouting permanently reveals the node for the run.
    [ ] Revealed nodes remain visible.

15.2 Required starting nodes

The West should include or stub:

    [ ] Leopold’s Bakery
    [ ] Hard Rubbish 01
    [ ] Auto Farm
    [ ] Landmark Location
    [ ] Recruit Location

Minimum vertical-slice implementation:

    [ ] Leopold’s Bakery may provide a basic supply transaction.
    [ ] Hard Rubbish 01 may provide a basic discovery or upgrade.
    [ ] Auto Farm may be stubbed or minimally functional.
    [ ] Landmark Location may display basic neighbourhood progress.
    [ ] Recruit Location may be stubbed.

15.3 Scouting rules

    [ ] Scouting costs 2 AP.
    [ ] Scouting adds +1 heat.
    [ ] Scouting cannot be repeated on an already-revealed node.
    [ ] Scouting must update map state.
    [ ] Scouting must create a ledger or event entry.

--------------------------------------------------------------------------
16. HOME BASE
--------------------------------------------------------------------------

16.1 Required Home Base areas

The vertical slice must include or stub:

    [ ] Inventory.
    [ ] Oven.
    [ ] Desk.
    [ ] Wholesaler.

16.2 Inventory requirements

Inventory must display:

    [ ] Cash.
    [ ] Flour amount.
    [ ] Salt amount.
    [ ] Product amount.
    [ ] Inventory capacity, if implemented.
    [ ] Transaction history or recent activity.

16.3 Oven requirements

The Oven must:

    [ ] Launch or connect to the bread-preparation flow.
    [ ] Receive minigame results.
    [ ] Pass results to the settlement owner.
    [ ] Display preparation outcome.
    [ ] Prevent invalid preparation.

16.4 Desk requirements

The Desk must:

    [ ] Display player profile or core stats.
    [ ] Display ledger or transaction history.
    [ ] Display customer or regular information.
    [ ] Support resume-swipe only if already implemented.

16.5 Wholesaler requirements

The Wholesaler must:

    [ ] Allow ingredient purchase.
    [ ] Cost 0 AP.
    [ ] Validate cash.
    [ ] Validate inventory capacity.
    [ ] Update inventory.
    [ ] Create ledger entry.

--------------------------------------------------------------------------
17. DAY TRANSITION
--------------------------------------------------------------------------

17.1 Required transition sequence

At day transition, the game must:

    [ ] Apply end-of-day heat decay.
    [ ] Reset AP to daily maximum.
    [ ] Generate new customer opportunities.
    [ ] Update regular availability.
    [ ] Apply missed-regular penalties, if applicable.
    [ ] Process any pending daily effects.
    [ ] Save or persist state, if persistence is part of the build.
    [ ] Advance the day counter.
    [ ] Refresh UI.

17.2 Transition safeguards

    [ ] Day transition cannot occur during an unresolved sale.
    [ ] Day transition cannot occur during an unresolved minigame.
    [ ] Day transition cannot duplicate customer opportunities.
    [ ] Day transition cannot duplicate ledger entries.
    [ ] Day transition cannot skip heat decay.
    [ ] Day transition cannot skip AP reset.

--------------------------------------------------------------------------
18. LEDGER AND AUDITABILITY
--------------------------------------------------------------------------

18.1 Required ledger fields

Every economic or state-changing event should create a ledger entry
containing:

    [ ] Event ID
    [ ] Day
    [ ] Time or sequence number
    [ ] Event type
    [ ] Customer ID, if applicable
    [ ] Product ID, if applicable
    [ ] Cash before
    [ ] Cash after
    [ ] Cash change
    [ ] Flour before
    [ ] Flour after
    [ ] Flour change
    [ ] Salt before
    [ ] Salt after
    [ ] Salt change
    [ ] AP before
    [ ] AP after
    [ ] AP change
    [ ] Loyalty before
    [ ] Loyalty after
    [ ] Loyalty change
    [ ] Heat before
    [ ] Heat after
    [ ] Heat change
    [ ] Outcome
    [ ] Result payload reference

18.2 Required event types

    [ ] Day start
    [ ] Day end
    [ ] Ingredient purchase
    [ ] Product preparation
    [ ] Customer service
    [ ] Sale settlement
    [ ] Rejected sale
    [ ] Accepted under-green sale
    [ ] Regular conversion
    [ ] Scouting
    [ ] Rest
    [ ] Heat change
    [ ] AP change
    [ ] Loyalty change
    [ ] Map discovery
    [ ] Loan event, if implemented
    [ ] Inspection event, if implemented

--------------------------------------------------------------------------
19. VALIDATION TESTS
--------------------------------------------------------------------------

The development agent must verify the following scenarios at runtime.

19.1 Starting-state tests

    [ ] Game starts with $50 cash.
    [ ] Game starts with 12.5 kg flour.
    [ ] Game starts with 0 g salt.
    [ ] Game starts with 6 AP.
    [ ] Game starts with 0 heat.
    [ ] Wesley, Tony, and Nigel are available or can become available.
    [ ] Gaige is not active.

19.2 Ingredient tests

    [ ] Buying salt deducts the correct cash amount.
    [ ] Buying salt adds the correct salt amount.
    [ ] Buying flour deducts the correct cash amount.
    [ ] Buying flour adds the correct flour amount.
    [ ] Player cannot buy without enough cash.
    [ ] Player cannot buy beyond inventory capacity.
    [ ] Ingredient amounts never become negative.

19.3 Minigame tests

    [ ] Flour pouring produces a valid delivered-weight result.
    [ ] Salt bagging produces a valid whole-piece result.
    [ ] Minigame result passes to settlement owner.
    [ ] Minigame cannot settle twice.
    [ ] Minigame cannot mutate cash directly.
    [ ] Minigame cannot mutate loyalty directly.
    [ ] Minigame cannot mutate heat directly.
    [ ] Minigame cannot mutate AP directly.

19.4 Accuracy tests

For a 500 g flour order:

    [ ] 500 g is Perfect.
    [ ] 470 g is Green-zone under-delivery.
    [ ] 530 g is Green-zone over-delivery.
    [ ] 450 g is Under-green.
    [ ] 425 g or below is Major under-delivery.
    [ ] Major under-delivery is rejected.
    [ ] Rejected delivery consumes no ingredients.
    [ ] Accepted under-green delivery consumes ingredients.
    [ ] Accepted under-green delivery pays less than full price.

19.5 Settlement tests

    [ ] Perfect sale adds correct cash.
    [ ] Perfect sale consumes correct ingredients.
    [ ] Perfect sale adds correct loyalty.
    [ ] Perfect sale adds correct heat.
    [ ] Perfect sale deducts correct AP.
    [ ] Overgive sale pays full price.
    [ ] Overgive sale consumes extra ingredients.
    [ ] Overgive sale gives no loyalty gain.
    [ ] Rejected sale pays $0.
    [ ] Rejected sale does not consume ingredients.
    [ ] Rejected sale applies loyalty penalty.

19.6 AP tests

    [ ] AP resets to 6 at day start.
    [ ] Standard service costs 1 AP.
    [ ] Tony banter service costs 2 AP.
    [ ] Scouting costs 2 AP.
    [ ] Rest costs 1 AP.
    [ ] Player cannot act without enough AP.
    [ ] AP never becomes negative.

19.7 Loyalty tests

    [ ] Perfect delivery increases loyalty by 12.
    [ ] Green-zone under-delivery increases loyalty by 8.
    [ ] Green-zone over-delivery does not increase loyalty.
    [ ] Accepted under-green delivery reduces loyalty by 5.
    [ ] Rejected under-green delivery reduces loyalty by 10.
    [ ] Loyalty cannot fall below 0.
    [ ] Loyalty cannot exceed 100.
    [ ] Customer becomes regular at 50 loyalty.

19.8 Heat tests

    [ ] Each sale adds 2 heat.
    [ ] Accepted under-green sale adds extra heat.
    [ ] Scouting adds 1 heat.
    [ ] Rest reduces heat by 3.
    [ ] End-of-day decay reduces heat by 1.
    [ ] Heat cannot fall below 0.
    [ ] Heat threshold produces a defined consequence.

19.9 Day-transition tests

    [ ] Day counter increments correctly.
    [ ] AP resets correctly.
    [ ] Heat decays correctly.
    [ ] New opportunities generate correctly.
    [ ] No duplicate opportunities appear.
    [ ] No duplicate ledger entries appear.
    [ ] Unresolved sale blocks transition.
    [ ] Unresolved minigame blocks transition.

19.10 Economy progression tests

    [ ] Player can earn enough cash to buy ingredients.
    [ ] Player can earn enough cash to make a meaningful upgrade decision.
    [ ] Player can reach regular status through repeated good service.
    [ ] Player can experience heat pressure through repeated sales.
    [ ] Player can reduce heat through rest.
    [ ] Player can scout without being forced into bankruptcy.
    [ ] Player can fail or struggle without an immediate unwinnable state,
        unless failure is explicitly intended.

--------------------------------------------------------------------------
20. ACCEPTANCE CRITERIA
--------------------------------------------------------------------------

The vertical slice is considered functionally complete only when all
of the following are true:

    [ ] A player can begin Day 1 with the defined starting state.
    [ ] A player can purchase required ingredients.
    [ ] A player can prepare a product through the minigames.
    [ ] A player can serve at least one customer.
    [ ] A player can receive cash based on delivery accuracy.
    [ ] A player can gain or lose loyalty.
    [ ] A player can generate heat.
    [ ] A player can spend AP on a non-service action.
    [ ] A player can advance to the next day.
    [ ] A player can repeat the loop across at least 3 in-game days.
    [ ] A player can reach at least one regular conversion.
    [ ] A player can experience at least one meaningful heat consequence.
    [ ] A player can see the effect of over-delivery on profit.
    [ ] A player can see the effect of under-delivery on payout and loyalty.
    [ ] A player can see the effect of perfect delivery on loyalty.
    [ ] Every cash, ingredient, AP, loyalty, and heat change is auditable.
    [ ] No settlement action can be duplicated.
    [ ] No state value can become invalid.
    [ ] The build passes all required runtime tests.

--------------------------------------------------------------------------
21. HANDOVER PRIORITY
--------------------------------------------------------------------------

The development agent should work in this order:

    Priority 1: Core state and validation
        - Cash.
        - Ingredients.
        - AP.
        - Heat.
        - Loyalty.
        - Ledger.

    Priority 2: Minigame settlement
        - Flour pouring.
        - Salt bagging.
        - Accuracy.
        - Ingredient consumption.
        - Sale payout.

    Priority 3: Customer loop
        - Opportunities.
        - Service.
        - Loyalty.
        - Regular conversion.
        - Starting regular behaviours.

    Priority 4: Day cycle
        - AP reset.
        - Heat decay.
        - Opportunity generation.
        - Day advancement.

    Priority 5: Map and scouting
        - Node discovery.
        - Scouting cost.
        - Heat cost.
        - Basic location reveal.

    Priority 6: Home Base integration
        - Inventory.
        - Oven.
        - Desk.
        - Wholesaler.

    Priority 7: Vertical-slice test pass
        - Full loop.
        - Multi-day run.
        - Edge cases.
        - Ledger audit.
        - Runtime verification.

--------------------------------------------------------------------------
22. FINAL AUDIT RULE
--------------------------------------------------------------------------

The existing game remains the source of truth.

This document defines the minimum logic required for a functional,
auditable vertical slice.

If the existing build and this document conflict:

    1. Preserve the existing build unless the conflict breaks core logic.
    2. Document the conflict.
    3. Propose the smallest correction.
    4. Implement only after the correction is justified.
    5. Verify the correction at runtime.
    6. Record the final implemented value as the new verified baseline.

Do not silently replace existing systems.

Do not silently add systems.

Do not mark unfinished systems complete.

Do not treat design intent as runtime truth.

==========================================================================
END OF VERTICAL SLICE DEVELOPMENT HANDOVER
==========================================================================
