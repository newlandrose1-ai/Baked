# Vertical-slice audit — 8 Dec 2026

Hamish asked for an audit of every gap and missing system that
directly affects vertical-slice playability, with fixes applied
where possible and values invented where the bible leaves them
open. This is that audit. Scope of the slice (bible §14): the
West + South-Land and all its nodes, the three starting regulars,
and full minigame integration — a playable day.

## What was broken or missing

### 1. No day loop at all (critical)
`todaysOrders()` returned `[]`. There were no orders, no
settlement, no day transition. The Garage's idle line looked up a
"regular in the Suburbs" who does not exist in the bible and
assumed the customer was female.
**Fixed:** the engine now generates one order per starting regular
per day (Wesley/Tony flour, Nigel salt), `settleOrder` is the
single settlement owner, and `endDay` collects supply and wages,
moves regulars, and starts tomorrow. The Garage shows today's
orders with Bake buttons, and the idle line names the real
pending regular and their location.

### 2. Buying salt could never succeed (bug)
The salt cap equalled the starting stock (30 g), so "Buy salt"
always answered "Salt tub is already full" on day 1.
**Fixed:** cap is 200 g (TUNABLE), pack 30 g for $5. Flour buying
did not exist at all — added (1 kg for $4, cap 25 kg). Flour stock
was also invisible: it is now shown in the Garage and the HUD.

### 3. No settlement owner (critical)
Flour Pouring only displayed an "implied" economy; Salt Bagging
settled only its own demo ledger; the Hiring Pile hired nobody.
**Fixed:** `src/game/engine.ts` `settleOrder` applies money,
ingredient, loyalty, AP, services and tells exactly once, with an
idempotency guard. Both minigames call it from order mode
(`?order=<id>`). Hiring goes through `keepResumes` / `hireWorker`.

### 4. Tolerances did not match the bible
Flour presets were ±8% / ±5% / ±2.5%; salt sample orders were
10% / 8% / 15%. The bible locks ±7.5%.
**Fixed:** both aligned to ±7.5%. One salt test asserted the old
band edges and was updated to the new band.

### 5. No scouting, no regular movement, no workers (critical)
The map was a static list; regulars never moved; hired workers
did nothing.
**Fixed:** `TerritoryMap` scouts for 2 AP, shows who is where,
and stations workers at scouted nodes. Regulars move among
scouted locations each night. Stationed workers produce
skill × $6/day against their wage at the day transition.
`endDay` also collects Leopold's $12 daily supply once scouted.

### 6. No save
The store was in-memory only; reloading lost everything.
**Fixed:** localStorage save (`baked-save-v1`), written on every
state change, loaded on startup, cleared by reset. The Menu's
`.baked.json` download/upload is a separate older format and is
still not wired to this store.

### 7. Map count contradicted the bible
WorldMap's header said "13 locations" against the bible's five
West locations.
**Fixed:** the count comes from the same LOCATIONS list the map
renders — five West plus three provisional South-Land nodes.

### 8. Tell effects were words, not mechanics
Wesley/Tony/Nigel's tells existed only in the PDF.
**Fixed (TUNABLE interpretations):** Tell 1 at 1 service, Tell 2
at 3 services (regularisation), Tell 3 gated at loyalty 80 and
day 10. Wesley Tell 1: 30% chance a serve costs 0 AP. Tony: 2 AP
to serve, closeness bonus (+$6 within ±1%, +$4 within ±2%) at
Tell 2, free serving at max loyalty at Tell 3. Nigel: underpays
for undercuts, loyalty-insensitive at Tell 2, reveals a free
location at Tell 3. Wesley Tell 2 doubles loyalty gains.
Wesley Tell 3 (+30% Instinct accuracy) is recorded as unlocked
but has no effect yet — there is no Instinct meter.

### 9. Under-green accept/reject was unresolved
The bible leaves the chance open.
**Fixed (TUNABLE):** 50% accept. Accepted: revenue scaled by
delivered/target, loyalty −5. Rejected: $0, loyalty −10.
Ingredient is consumed either way — the bread was baked.

## Invented values (all TUNABLE, all in config.ts)
Starting money/salt/flour are bible values. Everything else the
bible leaves open was invented here and marked TUNABLE: AP costs
(serve 1, Tony 2, scout 2, max 10), buy prices, order prices
(250 g $10, 500 g $18, 750 g $26, salt bag $12), loyalty deltas,
the 50% under-green chance, tell thresholds, Tony's closeness
tiers, worker output ($6/skill/day), Leopold's $12/day supply,
and the three South-Land node names. Change them in config.ts —
the engine reads them from there.

## Still missing or not yet real
- **A drawn map.** TerritoryMap is an interactive node list, not
  a connected network. Map art/layout is still missing.
- **The garage cat animal.** `/art/cat.webp` still does not
  exist; the tip button will show a broken image.
- **Menu art.** The stub still points at a prototype image.
- **Sprite transparency.** Cat/Gaz pose sheets are JPGs with a
  checkerboard baked in, not PNGs with alpha — unusable in-game
  as-is. Nothing reads them yet.
- **No Instinct meter / heat / Bread Police.** Later systems,
  out of the slice. Wesley Tell 3 has no effect until the
  Instinct meter exists.
- **Sourdough starter, loans, Glass Palace.** Later systems.
- **Sting wiring.** StingOverlay exists but no transition plays
  a sting yet; the bike/power-up stings are candidates.
- **Save format unification.** localStorage v1 is live; the
  Menu's `.baked.json` format is separate and unwired.
- **Tony/Nigel portraits.** Only Wesley has one.
- **No browser check.** The loop builds and its logic is tested
  (41 tests), but the full day has not been played through in a
  browser yet — that is the next verification step.
- **No remote yet.** See the push note in the commit history /
  README — the repo is local until GitHub is connected.
