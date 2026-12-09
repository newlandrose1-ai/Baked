# Vertical-Slice Audit — 9 Dec 2026

Audited the build at local commit `2191b5d` ("Anime page-transition
stings") against `docs/HANDOVER-VERTICAL-SLICE-v1.0.md`
(Vertical Slice Baseline v1.0). The handover is an audit baseline
only: the existing build + the game bible are the source of truth
(handover §0, §22). Every change below was adopted because the build
did not define the value, contradicted itself, or the change was
clearly better / required for a functional slice. Nothing was
silently replaced or added; every conflict is recorded here and in
`OPEN-QUESTIONS.md`.

**Verification:** `npm test` 109/109 pass, `npm run lint`
(`tsc --noEmit`) is clean, and `npm run build` is clean apart from
the existing >500 KB chunk warning. A live browser pass now covers
launch, onboarding, garage, map, scouting, the location sheet and
the Flour Pouring order handoff. The full day still needs one
continuous browser run from order settlement through day transition.

**How to read the table:** PASS = the build meets the item as
written. ADOPTED = the handover value was adopted in this audit
(code + tests). KEPT = conflict; the build/bible value stays and the
handover value is recorded as the alternative. PARTIAL = met in
substance with a documented gap. NOT BUILT = in the handover's scope
but absent from the build; recorded, not silently marked complete.

---

## §2 — Required vertical-slice systems

| System | Result | Evidence / note |
|---|---|---|
| Day cycle | PASS | `endDay` — AP reset, new orders, day counter |
| AP economy | ADOPTED | 6 AP/day (was 10); see §11 |
| Cash economy | PASS | Money, buys, payouts, fine capped at cash on hand |
| Ingredient inventory | PASS | Flour grams + salt grams, caps enforced |
| Ingredient purchasing | PASS | `buySalt` / `buyFlour`, 0 AP, cash + capacity checks |
| Ingredient consumption | ADOPTED | Rejected deliveries now consume nothing (was: consumed) |
| Product preparation | PARTIAL | Flour pouring + salt bagging minigames; **no product inventory** — the build is bake-to-order, settlement is immediate at the minigame. See conflict C-6. |
| Flour pouring settlement | PASS | Reports to `settleOrder` only |
| Salt bagging settlement | PASS | Discrete whole pieces; reports to `settleOrder` only |
| Customer opportunity selection | PASS | One order per regular per day, generated at day start |
| Customer service | PASS | `settleOrder` via the minigame of the order's kind |
| Order target generation | PASS | Flour weights rotate 250/500/750 g by day; salt always 30 g |
| Delivery accuracy calculation | PASS | `accuracyBand` ±7.5% |
| Sale settlement | PASS | Single owner: `engine.settleOrder` |
| Loyalty system | ADOPTED | Table aligned to handover §12.3; see §12 |
| Regular conversion | KEPT | 3rd service (bible §7), not 50 loyalty; see conflict C-4 |
| Heat accumulation | ADOPTED | New in this audit; see §14 |
| Heat decay | ADOPTED | −1 at day transition; see §14 |
| Basic heat threshold feedback | ADOPTED | Hud shows heat + label; see §14 |
| Basic map node discovery | PASS | 8 nodes, scout to reveal |
| Basic scouting action | PASS | 2 AP, +1 heat, ledger entry |
| Basic Home Base hub | PASS | War-room garage: Oven / Map / Aquarium / Shop / Menu / Collectibles / Desk |
| Basic inventory display | PASS | Hud: day, cash, salt, flour, AP, heat |
| Basic ledger / transaction history | ADOPTED | New in this audit; see §18 |
| Day transition | PASS | `endDay` |
| Save / persistent session | PASS | localStorage `baked-save-v1`, `.baked.json` v2 envelope |

## §4 — Core game state

| Item | Result | Evidence / note |
|---|---|---|
| Current day / AP / max AP / cash / flour / salt | PASS | All on `GameState` |
| Product inventory | PARTIAL | None — bake-to-order model (C-6) |
| Current heat value | ADOPTED | `heat: number`, starts 0 |
| Customer records / loyalty / regular status | PASS | `loyalty`, `services`, `tells` per regular; status bands are display-only via `loyaltyStatus` |
| Discovered map nodes | PASS | `scouted: string[]` |
| Active customer opportunities | PASS | `orders: Order[]`, `bonus` flag added for Wesley Tell 1 |
| Completed transaction history | ADOPTED | `ledger: LedgerEntry[]` |
| Minigame result history | PARTIAL | Outcomes live on the settled `Order` (delivered grams, revenue, outcome) and in ledger entries; no separate minigame-result log |
| Daily event log | PASS | `daySummary: string[]` |
| AP resets each day | PASS | `endDay` sets `ap: MAX_AP` |
| Cash cannot silently go negative | PASS | Inspection fine is `min($10, money)`; buys and hires check cash first |
| Ingredients cannot go negative | PASS | Settlement validates stock before serving; buys enforce caps |
| Product amounts cannot go negative | PARTIAL | No product inventory to go negative (C-6) |
| Loyalty 0–100 | PASS | `clamp(loyalty, 0, LOYALTY_MAX)` |
| Heat cannot fall below 0 | PASS | `Math.max(0, ...)` on every heat change |
| Every cash/ingredient/AP/loyalty/heat-changing action creates a ledger entry | PARTIAL | Every **economic or state-changing action** creates one entry carrying before/after pairs for money, flour, salt, AP, loyalty and heat. AP/loyalty/heat changes are not separate entries — they ride on the action that caused them. Actions with no economic change (`settleShift`, `keepResumes`, `stationWorker`, `setBakeryName`) create no entry; that decision is recorded in the engine comments. |

## §5 — Starting state

| Item | Handover | Build (verified) | Decision |
|---|---|---|---|
| Cash | $50 | $50 | PASS |
| Flour | 12.5 kg | 12.5 kg | PASS |
| Salt | 0 g | **30 g** | **KEPT (C-1)** — bible §5 sets the starting kit at 30 g salt; the handover's 0 g would leave Nigel's day-1 salt order unservable. |
| AP | 6 | **6** | **ADOPTED** — build had 10 (a TUNABLE guess); bible leaves AP open (§14); handover locks 6. |
| Heat | 0 | 0 | PASS (new field) |
| Day | Day 1 | Day 1 | PASS |
| Loyalty | 0 all | 0 all | PASS |
| Regulars | Wesley, Tony, Nigel | Wesley, Tony, Nigel | PASS |
| Gaige | Not present | Not present | PASS |

## §6 — Ingredient economy

| Item | Result | Note |
|---|---|---|
| Unit costs ($0.0025/g flour, $0.15/g salt) | KEPT (C-2) | Build defines **packages**, not unit costs: flour 1 kg / $4 (=$0.004/g), salt 30 g / $5 (=$0.167/g). The build's packages are the verified economy; the handover's unit costs are recorded as the alternative. Ingredient cost shown at settlement uses the build's package rates (`ingredientCost`). |
| Standard recipe 500 g flour + 10 g salt | PARTIAL | Orders are single-ingredient (flour **or** salt), not a combined product (C-6). No 10 g salt order exists — salt orders are always 30 g. |
| Packages ($8/2.5 kg flour, $20/12.5 kg, $5/100 g salt, $15/500 g salt) | KEPT (C-2) | Build: flour 1 kg / $4 cap 25 kg; salt 30 g / $5 cap 200 g. |
| Cannot buy without cash | PASS | Tested (money $3 buys neither) |
| Cannot buy beyond capacity | PASS | Tested (salt at 200 g, flour at 25 kg) |
| Purchase adds exact contents / deducts exact cost / creates ledger entry / costs 0 AP | PASS | Tested; `buySalt`/`buyFlour` append a `buy` ledger entry |

## §7 — Product preparation

| Item | Result | Note |
|---|---|---|
| Flour pouring / salt bagging separate settlement paths | PASS | Both report into `settleOrder` only |
| Salt discrete whole pieces; no fractional additions; no continuous pour | PASS | `FulfillmentManager` / `SaltPiece` — pieces are whole grams; engine does not separately enforce integer grams, because the minigame reports integer weights by construction. Recorded as a note, not a gap. |
| Minigame must NOT mutate cash / loyalty / heat / AP / day / customer records | PASS | Minigames dispatch `settleOrder` only; verified by reading `FlourPouringGame.tsx` and `SaltBaggingGame.tsx` |
| Minigame result fields (§7.3) | PARTIAL | The minigame payload carries the order id and delivered weight; accuracy, band, payout, loyalty change, heat change, AP cost, outcome and rejection reason are computed by the single settlement owner and recorded on the settled order + ledger entry. The fields exist in the settlement, not in the minigame payload — that is the single-owner design, not a gap. |

## §8 — Order targets and sale prices

| Item | Result | Note |
|---|---|---|
| Standard target 500 g flour / 10 g salt / $10 | KEPT (C-3) | Build rotates flour targets 250/500/750 g by day and salt is always 30 g; prices are **weight-based**: 250 g → $10, 500 g → $18, 750 g → $26, salt 30 g → $12. |
| Customer prices Wesley $10 / Tony $12 / Nigel $9 | KEPT (C-3) | Same weight-based economy. Day-1 Wesley (500 g) pays $18, not $10. Recorded as the alternative. |
| Price fixed before settlement; over-delivery doesn't raise price; extra ingredients reduce profit; under-delivery may reduce payout; rejected pays $0 | PASS | All verified in `settleOrder` + tests |

## §9 — Delivery accuracy

| Item | Result | Note |
|---|---|---|
| Green zone ±7.5% (500 g → 462.5–537.5 g) | PASS | `BIBLE_TOLERANCE_FRACTION = 0.075`; tested at 470/530 |
| Salt tolerance whole pieces (10 g example) | PARTIAL | Salt orders are 30 g, band 27.75–32.25 g; the 10 g example does not occur. Salt minigame reports integer grams by construction. |
| Outcome bands: perfect / green-under / green-over / under-green / major-under / rejected | PASS | All six distinguished; tested at 500/470/530/450/425 g |
| Perfect: full price, highest loyalty, standard heat | PASS | +12 loyalty, +2 heat (−1 if first sale of the day) |
| Green-under: full price, moderate loyalty, standard heat | ADOPTED | Loyalty +8 (was +4) |
| Green-over: full price, no loyalty, extra ingredients consumed, standard heat | ADOPTED | Loyalty 0 (was +2) |
| Under-green accepted: reduced payout, loyalty loss, higher heat | ADOPTED | Formula §9.4 adopted; loyalty −5; heat +2 +4 extra |
| Under-green rejected: loyalty loss | PASS | −10, no ingredients consumed (was: consumed) |
| Major under (≤85% of target): auto-reject, no sale, no ingredients, loyalty loss | ADOPTED | New threshold `MAJOR_UNDER_FRACTION = 0.85`, inclusive boundary; tested at exactly 425/500 g |
| Under-green formula `price × (0.50 + 0.50 × accuracy)` | ADOPTED | Was pro-rata `price × accuracy`. Example verified: 450 g on 500 g at $18 → $17 (pro-rata would be $16.20, full price $18). |
| Under-green never pays full price / never more than green-zone | PASS | Formula caps at just under full price; tested |
| Rejected pays $0 / consumes nothing | ADOPTED | Was: rejected deliveries consumed ingredients |

## §10 — Sale settlement

| Item | Result | Note |
|---|---|---|
| Settlement calculates sale price, ingredient cost, cash payout, net cash change, loyalty change, heat change, AP cost | PARTIAL | All are calculated; **profit is not computed as a single number** — the handover's formula includes "AP Cost Value" and "Risk Cost", which the build does not price. Ingredient cost is computed (`ingredientCost`) and shown in the settlement message ("Ingredients $X.XX."). |
| Settlement sequence (§10.2) | PASS | Validate AP → validate ingredients → validate opportunity → band → accept/reject → consume (settled only) → deduct AP → add payout → loyalty → heat → regular status → ledger → UI |
| A sale cannot complete twice / opportunity cannot be served twice | PASS | Order status flips to settled/rejected; re-settle refused; tested |
| AP / ingredients / cash cannot go negative | PASS | Guards + clamps; tested |
| Rejected sale consumes nothing; accepted under-green consumes; overgive consumes all delivered | ADOPTED | Tested at 450 g rejected (flour unchanged) and 850 g overgive (850 g consumed) |

## §11 — Action points

| Item | Result | Note |
|---|---|---|
| Daily AP 6, resets to 6, no carry-over, never below 0 | ADOPTED | Was 10; tested |
| Serve standard customer 1 AP | PASS | Tested |
| Serve Tony with good banter 2 AP | PASS | Tony always costs 2 AP — the banter is the cost; there is no separate banter mechanic (C-7) |
| Scout unknown node 2 AP | PASS | Tested |
| Rest / reduce heat 1 AP | ADOPTED | New `rest` action: 1 AP, −3 heat, floor 0; refused at 0 heat or 0 AP. Garage Rest button added (`data-testid="garage-rest"`). |
| Buy from wholesaler 0 AP | PASS | |
| Resolve hard-rubbish find 1 AP | NOT BUILT | No separate resolve action — the find **is** the scout reward (speaker, +$3/day). Recorded, not implemented (C-8). |
| Cannot serve/scout/rest without enough AP; AP consumption recorded; AP visibly updates | PASS | Guards + ledger entries + Hud |

## §12 — Customers and loyalty

| Item | Result | Note |
|---|---|---|
| Customer records (id, name, type, loyalty, regular status, tells, order target, sale price, service history) | PASS | `REGULARS`, `loyalty`, `services`, `tells`, `orders` |
| Missed-day count | PARTIAL | Not stored as a counter — missed days are recorded as `missed-regular` ledger entries. The count is derivable from the ledger. |
| Active opportunity status | PASS | Order `status: pending/settled/rejected` |
| Loyalty 0–100; status bands Customer 0–49 / Regular 50–79 / Loyal 80–99 / Devoted 100 | ADOPTED | `loyaltyStatus()` added; **display only** — see §12.4 |
| Perfect +12 / green-under +8 / green-over 0 / accepted under-green −5 / rejected under-green −10 | ADOPTED | Under +8 (was +4), over 0 (was +2); the rest were already the handover values |
| Successful banter +3 / failed banter −2 | NOT BUILT | No banter mechanic (C-7) |
| Missed regular day −5 | ADOPTED | New: applied at day transition per pending order; tested |
| Customer becomes a regular at 50 loyalty | KEPT (C-4) | Build/bible: regular on the **3rd service** (bible §7). The 50-loyalty status band is display-only. |

## §13 — Starting regular logic

| Item | Result | Note |
|---|---|---|
| Wesley appears as an opportunity | PASS | |
| Wesley base sale price $10 | KEPT (C-3) | Weight-based: his day-1 500 g order pays $18 |
| Wesley 30% chance of two opportunities in a day for the price of one; second costs no AP; settled independently; loyalty updates separately | ADOPTED | **Reworked (C-5):** the build's 30% proc used to make the serve itself free — that is not two opportunities. Now a proc creates a bonus order (`d{day}-wesley-bonus`, same target/price/location, `bonus: true`) that costs 0 AP to serve and settles independently, once per day at most. Tested with and without the proc. |
| Tony appears as an opportunity | PASS | |
| Tony base sale price $12 | KEPT (C-3) | Weight-based: his day-1 750 g order pays $26 |
| Good banter makes serving Tony cost 2 AP | PASS | Tony always costs 2 AP (C-7) |
| Tony closeness meter awards tiered extra payouts based on accuracy | PASS | Build tiers kept: +$6 within 1%, +$4 within 2% |
| Suggested closeness +$4 perfect / +$2 within 2.5% / +$0 in green / −$2 under-green accepted | KEPT (C-9) | Handover says "suggested, if not already defined" — the build already defines +$6/+4, so those stay. The **−$2 under-green accepted** penalty was adopted (build defined none). Tested: 660 g on 750 g with Tell 2 → $22. |
| Nigel appears as an opportunity | PASS | |
| Nigel base sale price $9 | KEPT (C-3) | Weight-based: his 30 g salt order pays $12 |
| Nigel underpays for undercuts; multiplier 0.8× | ADOPTED | Was pro-rata by weight; now `round(price × 0.8)`. Tested: 28 g on 30 g → $10 (was $11). |
| Nigel tolerates missed days without losing regular status; loyalty not punished excessively for a missed day | ADOPTED | Nigel Tell 2 exempts him from the missed-day **loyalty** loss (heat still builds). Tested. |

## §14 — Heat system

Was entirely absent from the build. Adopted whole from the handover, with one honest caveat (see below).

| Item | Result | Note |
|---|---|---|
| Heat starts 0, never below 0 | ADOPTED | `heat: number` on `GameState`, floor 0 |
| Heat visible / inferable through the Instinct meter | ADOPTED | Hud shows `Heat {n}` with the threshold label once heat ≥ 30 (`data-testid="garage-heat"`). The Hud **is** the Instinct meter in the slice. |
| Heat changes after relevant actions | ADOPTED | Sale +2, accepted under-green +4 extra, missed regular +3, scout +1, first sale of the day −1, rest −3, end-of-day decay −1. All tested. |
| Heat decays at day transition | ADOPTED | −1, floor 0; skipped when an inspection already reset heat to 0 |
| Thresholds 0–29 Safe / 30–59 Inspection possible / 60–89 Inspection likely / 90+ Inspection guaranteed | ADOPTED | `heatLabel()`; tested at 0/29/30/59/60/89/90/120 |
| Inspection event: clear warning/event, defined consequence, testable, reducible | ADOPTED | At day transition when heat ≥ 30: chance = heat/100, guaranteed at 90+. Consequence: fine $10 (`INSPECTION_FINE`, TUNABLE), **capped at cash on hand** so cash never goes negative (no loan system in the slice), heat resets to 0. Ledger `inspection` entry + day-summary line. Tested at 45 heat (fires with rng 0.01, not with 0.99), at 90 heat (fires even with rng 0.99), and with $6 cash (fine $6, money 0). |
| "90+ guaranteed **unless prevented**" | PARTIAL | Guaranteed as implemented; there is **no prevention mechanic** in the slice (no way to stop an inspection once heat is 90+ except resting before the transition). Recorded, not claimed. |
| Wesley Tell 3 (+30% Instinct accuracy) | NOT BUILT | The tell unlocks (loyalty ≥ 80 + day ≥ 10) and the unlock message says plainly its boost has nothing to improve yet — heat only shows on the meter. No detection rolls exist in the slice. |

## §15 — Map and scouting

| Item | Result | Note |
|---|---|---|
| At least one starting neighbourhood | PASS | West (5 bible-locked nodes) + 3 provisional South-Land nodes |
| At least one scouteable node / revealed location | PARTIAL | No node starts revealed; **Home Base is always visible** and the first scout is available Day 1 (2 AP of 6). The handover's "at least one revealed location" is met by Home Base, not by a revealed map node — recorded honestly. |
| At least one meaningful non-customer location | PASS | Leopold's Bakery ($12/day once scouted), Hard Rubbish 01 (speaker +$3/day) |
| Scouting consumes AP / increases heat / permanently reveals / revealed nodes stay visible | ADOPTED | Heat +1 is new; the rest already existed. Tested. |
| West nodes: Leopold's, Hard Rubbish 01, Auto Farm, Landmark, Recruit Location | PASS | All five exist. Leopold's supplies $12/day; Hard Rubbish 01 grants the speaker; Auto Farm is a stub (economy not built — out of scope, §3); Landmark displays neighbourhood progress via the checklist; Recruit Location works (stationing). |
| Scouting cannot repeat on a revealed node; updates map state; creates a ledger/event entry | PASS | Tested; `scout` ledger entry |

## §16 — Home Base

| Item | Result | Note |
|---|---|---|
| Inventory / Oven / Desk / Wholesaler areas | PASS | All four exist as war-room hotspots + panels |
| Inventory displays cash / flour / salt / product / capacity / transaction history | PARTIAL | Cash, flour, salt shown in the Hud; **no product amount** (C-6); capacity is enforced and named in buy-refusal messages but not displayed as a number; transaction history is the Desk ledger (see §18). |
| Oven launches the bread-preparation flow, receives minigame results, passes them to settlement, displays the outcome, prevents invalid preparation | PASS | Oven panel lists orders with Bake-it buttons; minigames settle through `settleOrder`; invalid serves refused (no AP, no stock, already settled) |
| Desk displays profile/core stats, ledger, customer/regular info; resume-swipe only if already implemented | PARTIAL | Desk now shows the **real ledger** (last 8 entries, most recent first, with cash change), a compact profile summary (AP spent, patch claimed, and each starting regular's loyalty, services, status and tells), kept resumes and payroll. Hiring Pile is existing / out of scope / not audited. |
| Wholesaler allows purchase, 0 AP, validates cash + capacity, updates inventory, creates ledger entry | PASS | Tested |

## §17 — Day transition

| Item | Result | Note |
|---|---|---|
| End-of-day heat decay | ADOPTED | −1, floor 0 |
| AP reset to daily maximum | PASS | 6 |
| New customer opportunities generated | PASS | One per regular, fresh day |
| Regular availability updated | PASS | Regulars move among scouted locations; movement is in the day summary |
| Missed-regular penalties applied | ADOPTED | Loyalty −5, heat +3 per pending order; Nigel Tell 2 exempt from loyalty only |
| Pending daily effects processed | PASS | Leopold supply, speaker, worker output |
| Save/persist state | PASS | Store persists to localStorage on every patch |
| Day counter advances / UI refreshes | PASS | |
| Transition cannot occur during an unresolved sale or minigame | PASS-BY-DESIGN | End Day exists only on the Garage screen; minigames are separate routes with no End Day control. **Needs a live-browser check** — route separation is a design fact, not a runtime-tested one. |
| Transition cannot duplicate opportunities / ledger entries | PASS | Fresh orders replace the old set; ledger entries are appended once per event with unique ids (`d{day}-{seq}`) |
| Transition cannot skip heat decay / AP reset | PASS | Both are unconditional in `endDay` (decay skipped only when an inspection already reset heat to 0 — that is the reset, not a skip) |

## §18 — Ledger and auditability

| Item | Result | Note |
|---|---|---|
| Entry fields: id, day, sequence, type, customer id, outcome, note, money/flour/salt/AP/loyalty/heat before + after | PASS | `LedgerEntry` carries all of these; cash/ingredient/AP/loyalty/heat **change** is derivable as after − before and is shown as a delta in the Desk. Not carried: product id (no products, C-6), time-of-day (sequence number is the ordering), result payload reference (the note carries the outcome text). |
| Event types: day-start, day-end, purchase, customer service, sale settlement, rejected sale, scouting, rest, inspection | PASS | `day-start` (seeded), `day-end`, `buy`, `settle`, `rejected`, `scout`, `rest`, `inspection`, `missed-regular`, `shift`, `hire` |
| Accepted under-green sale (own type) | PARTIAL | Recorded as a `settle` entry with `outcome: 'under-accepted'` — same type as other settlements, distinguished by outcome. |
| Regular conversion (own type) | PARTIAL | No separate entry — the conversion (Tell unlock) is named in the settlement message and recorded on the order. |
| Heat / AP / loyalty change (own types) | PARTIAL | Recorded as before/after pairs inside the entry of the action that caused them, not as separate entries. |
| Map discovery (own type) | PASS | Covered by the `scout` entry. |
| Loan event | N/A | No loan system in the slice. |

## §19 — Validation tests (runtime evidence)

All items below were verified by `npm test` (108/108 pass) unless noted.

| § | Result | Note |
|---|---|---|
| 19.1 Starting state | PARTIAL | $50 ✓, 12.5 kg flour ✓, 6 AP ✓, 0 heat ✓, Wesley/Tony/Nigel ✓, Gaige absent ✓ — **0 g salt FAILS by decision (C-1): the build starts with 30 g.** |
| 19.2 Ingredient tests | PASS | Buy salt/flour deduct + add exact amounts; refuse without cash / past cap; amounts never negative |
| 19.3 Minigame tests | PASS | Flour produces a valid delivered weight; salt produces a valid whole-piece result; results pass to `settleOrder`; minigames cannot settle twice or mutate cash/loyalty/heat/AP directly (single settlement owner) |
| 19.4 Accuracy tests | PASS | 500 perfect / 470 green-under / 530 green-over / 450 under-green / 425 major-under; major auto-rejected; rejected consumes nothing; accepted under-green consumes and pays less than full price |
| 19.5 Settlement tests | PASS | Perfect sale: correct cash (+$18), ingredients (500 g), loyalty (+12), heat (+1 net first sale), AP (−1); overgive pays full price, consumes extra, gives no loyalty; rejected pays $0, consumes nothing, applies the loyalty penalty |
| 19.6 AP tests | PASS | Reset to 6; serve 1 AP; Tony 2 AP; scout 2 AP; rest 1 AP; refused without AP; never negative |
| 19.7 Loyalty tests | PARTIAL | +12 / +8 / 0 / −5 / −10 all tested; clamped 0–100 tested. **"Customer becomes regular at 50 loyalty" FAILS by decision (C-4)** — regular on 3rd service; 50 is a display-only status band. |
| 19.8 Heat tests | PASS | Sale +2 (net +1 on the first sale of the day, per the −1 first-sale rule); under-green extra +4; scout +1; rest −3; decay −1; floor 0; inspection consequence defined and tested |
| 19.9 Day-transition tests | PARTIAL | Day/AP/heat/new opportunities/no duplicates/no duplicate ledger entries all tested. **"Unresolved sale blocks transition" and "unresolved minigame blocks transition" are pass-by-design** (route separation) — needs a live-browser check. |
| 19.10 Economy progression | PARTIAL | Earn enough to buy ingredients ✓; reach regular status ✓ (3rd service); experience heat pressure ✓; reduce heat through rest ✓; scout without bankruptcy ✓; fail without an unwinnable state ✓ (fine capped, loyalty clamped, no negative cash). **"Meaningful upgrade decision" is not testable** — there are no upgrades in the slice. |

## §20 — Acceptance criteria

| Criterion | Result |
|---|---|
| Begin Day 1 with the defined starting state | PASS (with the C-1 salt note: 30 g, not 0 g) |
| Purchase required ingredients | PASS |
| Prepare a product through the minigames | PASS |
| Serve at least one customer | PASS |
| Receive cash based on delivery accuracy | PASS |
| Gain or lose loyalty | PASS |
| Generate heat | PASS |
| Spend AP on a non-service action | PASS (scout, rest, shift) |
| Advance to the next day | PASS |
| Repeat the loop across at least 3 in-game days | PASS (3-day loop test: day 4, money $104, ledger 15+ entries) |
| Reach at least one regular conversion | PASS (Wesley, 3rd service, day 3) |
| Experience at least one meaningful heat consequence | PASS (inspection tested; in normal play 30+ heat takes ~6 days of steady selling) |
| See the effect of over-delivery on profit | PASS (850 g on 750 g: full price, 850 g consumed, no loyalty) |
| See the effect of under-delivery on payout and loyalty | PASS (450 g: $17, −5 loyalty; 425 g: $0, −10) |
| See the effect of perfect delivery on loyalty | PASS (+12) |
| Every cash, ingredient, AP, loyalty, and heat change is auditable | PASS (with the §4/§18 partials noted above) |
| No settlement action can be duplicated | PASS |
| No state value can become invalid | PASS |
| The build passes all required runtime tests | PASS (108/108) |

## §21 — Priorities, worked in order

1. **Core state and validation** — AP 6, heat field, ledger field, loyalty table, clamps. Done.
2. **Minigame settlement** — bands, major-under threshold, under-green formula, rejected-no-consumption, single owner confirmed. Done.
3. **Customer loop** — Wesley Tell 1 rework, Nigel 0.8×, Tony −$2, missed-day penalties, status bands. Done.
4. **Day cycle** — AP reset 6, heat decay, inspection, missed penalties, fresh orders. Done.
5. **Map and scouting** — scout +1 heat + ledger entry; no new nodes. Done.
6. **Home Base integration** — Hud heat, Rest button, Desk ledger, NodeSheet status. Done.
7. **Vertical-slice test pass** — 17 new tests; 3-day loop; ledger audit. Done.

---

## Conflicts — decisions taken

**C-1 Starting salt: 30 g (bible §5) vs 0 g (handover §5).**
KEPT the build. The handover's 0 g would leave Nigel's day-1 salt
order unservable with no salt in stock and $50 — actually buyable,
but the bible's starting kit is explicit and the build already
verifies it. Handover value recorded as the alternative.

**C-2 Packages and unit costs (handover §6).**
KEPT the build's packages (flour 1 kg/$4, cap 25 kg; salt 30 g/$5,
cap 200 g). The handover's unit costs ($0.0025/g flour, $0.15/g salt)
and packages ($8/2.5 kg flour, $5/100 g salt) are a different
economy, not a correction — the build's economy is internally
consistent and tested. Ingredient cost at settlement uses the
build's package rates.

**C-3 Order prices (handover §8).**
KEPT the build's weight-based prices (250 g → $10, 500 g → $18,
750 g → $26, salt 30 g → $12). The handover's customer prices
(Wesley $10, Tony $12, Nigel $9) assume a standard 500 g / 10 g
order that the build does not have. Recorded as the alternative.

**C-4 Regular conversion (handover §12.4 vs bible §7).**
KEPT the bible: a customer becomes a regular on the **3rd
service**. The handover's "regular at 50 loyalty" conflicts with
the bible, so it is not adopted as a rule — the 50–79 band is
implemented as a display-only status (`loyaltyStatus`: Customer /
Regular / Loyal / Devoted) so the handover's scale is still visible.

**C-5 Wesley Tell 1 (handover §13.1).**
REWORKED. The build's 30% proc made the serve itself free, which is
not "two service opportunities in a day for the price of one". The
handover locks the real behaviour: a proc now creates a bonus Wesley
order for the same day (same target/price/location, `bonus: true`),
costing 0 AP to serve, settled independently, at most once a day.
The serve that procs still costs its 1 AP.

**C-6 Product inventory (handover §4/§16.2).**
MODEL DIFFERENCE, kept. The build is **bake-to-order**: the
minigame result settles immediately into cash/loyalty/heat; there is
no product stock, no combined 500 g flour + 10 g salt recipe, and no
product-inventory display. Adding a product inventory would be a new
system, not an audit fix. Documented here, not implemented.

**C-7 Banter (handover §11.2/§12.3).**
NOT BUILT. There is no banter mechanic; Tony's 2 AP cost **is** the
banter representation in the build. The +3/−2 banter loyalty values
are therefore not implemented.

**C-8 Hard-rubbish resolve action (handover §11.2).**
NOT BUILT. There is no separate 1 AP "resolve find" action — the
find (the speaker, +$3/day) **is** the scout reward for Hard
Rubbish 01. Adding a resolve step would be a new action.

**C-9 Tony closeness tiers (handover §13.2).**
KEPT the build's tiers (+$6 within 1%, +$4 within 2%) — the
handover's +$4/+2 are marked "suggested, if not already defined",
and they already are. The handover's **−$2 under-green accepted**
penalty was adopted (the build defined none).

---

## What changed in this audit (code)

- `src/game/config.ts` — `MAX_AP` 10 → 6; loyalty table
  (undercut 4 → 8, in-band 8 → 0, overfilled 2 → 0); new
  constants: `MAJOR_UNDER_FRACTION` 0.85, `NIGEL_UNDERCUT_MULTIPLIER`
  0.8, `TONY_UNDER_ACCEPTED_PENALTY` 2, `MISSED_DAY_LOYALTY` −5,
  `REST_AP_COST` 1, and the heat constants (`HEAT_PER_SALE` 2,
  `HEAT_UNDER_ACCEPTED_EXTRA` 4, `HEAT_PER_SCOUT` 1,
  `HEAT_FIRST_SALE` −1, `HEAT_REST` −3, `HEAT_END_DAY_DECAY` −1,
  `HEAT_MISSED_REGULAR` 3, thresholds 30/90, `INSPECTION_FINE` 10).
- `src/game/rules.ts` — `loyaltyStatus()` and `heatLabel()` helpers.
- `src/game/store.ts` — `Order.bonus?`; `LedgerEntry` /
  `LedgerEventType`; `heat` + `ledger` on `GameState`; Day 1 seeded
  with a `day-start` entry; old saves normalise missing heat/ledger.
- `src/game/engine.ts` — `ledgerEntry()` helper; `rest()` action;
  `settleOrder` reworked (major-under auto-reject, under-green
  formula, rejected consumes nothing, Nigel 0.8×, Tony −$2,
  Wesley Tell 1 bonus order, heat deltas, ingredient cost in the
  message, `settle`/`rejected` ledger entries); `buySalt`/`buyFlour`
  /`scoutLocation`/`startShift`/`hireWorker` append ledger entries;
  `endDay` reworked (missed-regular penalties, inspection roll,
  heat decay, `missed-regular`/`inspection`/`day-end` entries).
- `src/components/Hud.tsx` — heat + threshold label
  (`data-testid="garage-heat"`); the Hud is the Instinct meter.
- `src/screens/GarageScreen.tsx` — Rest button
  (`data-testid="garage-rest"`, disabled at 0 AP or 0 heat).
- `src/components/GaragePanels.tsx` — Desk shows the real ledger
  (last 8 entries, most recent first, cash delta), replacing
  "Ledger — not yet".
- `src/components/map/NodeSheet.tsx` — loyalty status label
  ("loyalty {n} · {status} · tells {n}/3").
- `src/game/engine.test.ts` — 17 new tests; existing AP/loyalty/
  money assertions updated to the new rules.

## Out of scope — existing, not audited

Per handover §3, these exist in the build and were **not** removed
and **not** audited:

- **STATUS: Existing / outside vertical-slice scope / not audited** —
  Hiring Pile (shift economy, resumes, workers) — touched only to
  add ledger entries to `startShift`/`hireWorker`, which are
  bookkeeping, not a redesign.
- **STATUS: Existing / outside vertical-slice scope / not audited** —
  Aquarium / Glass Palace (optional side feature; Hamish's decision
  overriding the bible's shelved Glass Palace for this feature only).
- **STATUS: Existing / outside vertical-slice scope / not audited** —
  Anime page-transition stings.
- **STATUS: Existing / outside vertical-slice scope / not audited** —
  Auto Farm economy, sourdough, loans, full inspector chase, full
  Glass Palace, premium trading cards — not built, not started.

## What remains

- **Live-browser check (needs the parent agent / Hamish):** the
  war-room garage with the Rest button and heat in the Hud; the Desk
  ledger rendering; the loyalty status on the map sheet; and the
  §17.2/§19.9 pass-by-design claim that End Day cannot happen during
  an unresolved sale/minigame (route separation). None of these were
  verified in a browser in this audit — tests + build are the
  evidence so far.
- **Playtest note:** reaching 30+ heat in normal play takes ~6 days
  of steady selling (net ~+5 heat/day with 3 sales). If Hamish wants
  heat pressure felt sooner, the numbers are all TUNABLE in
  `config.ts` — say so before changing them.
- **No new binary art was needed.** Nothing to flag on that front.
- The `>500 KB` chunk warning on build is pre-existing (recorded
  8 Dec 2026 as a lazy-route-split follow-up); this audit did not
  change bundle size materially (528.72 KB, was ~530 KB).
