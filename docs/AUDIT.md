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

## Second audit — 8 Dec 2026 (map redesign pass)

Hamish asked for a second pass: audit the slice again and make the
map feel reactive — nodes that feel like destinations, on a
mobile-first turf board — with the game leaning into its own vibe
(crime-drama gravity on a wholesome bread business; play the bit
straight, but let the design have personality). The first audit's
fixes were re-checked by reading the code and still hold: the day
loop runs, settlement is single-owner, tolerances are ±7.5%, the
save persists, scouting/hiring/workers work, and the 41 tests pass.

### New gaps found, ordered by how much they hurt playability

1. **The map is a flat list, not turf.** Every node looks the
   same: name, one-line note, a Scout button. No identity, no
   sense of place, no reason to care about one node over another.
   Scouting feels like ticking a checkbox. **Fixing now:** turf
   board redesign — per-node glyph, accent colour, flavour line
   and "what it does", claimed-stamp + pin on scout, bottom-sheet
   detail view, live regular/worker/order chips on each node.
2. **Four of the five West nodes do nothing.** Only Leopold's
   has a real effect ($12/day). Hard Rubbish, Auto Farm,
   Landmark and Recruit Location are names and notes, and there
   is no checklist system at all despite bible §8. **Fixing
   now:** the neighbourhood checklist is a real system (AP
   spent, locations scouted, locations stationed, locations
   resolved daily) with a visible Landmark Board and a TUNABLE
   threshold toward the next neighbourhood — shown, never
   unlocked. Hard Rubbish 01's speaker is a real one-time find
   (+$3/day, TUNABLE). Auto Farm's trading-card economy stays
   out of scope (premium currency is a later system).
3. **Tony Tell 1 was never implemented.** Bible §7: when Tony
   becomes a regular he reveals three random map locations once
   per run. The engine had his Tell 2 and Tell 3 but not this.
   **Fixing now:** on Tony's third service (regularisation),
   up to three unscouted locations are revealed free.
4. **The Menu is a dead end.** "New Bake → Start" only sets
   local state and a status line — it never enters the game.
   The only way in is the dev nav bar. **Fixing now:** Start
   saves the bakery name into the store and navigates to the
   Garage.
5. **Regular movement is invisible.** `endDay` moves regulars
   but the day summary never says where they went; you only
   find out by opening the map. **Fixing now:** the day
   summary names where each regular ended up.
6. **Map feedback is thin.** One flash line of text for every
   action; nothing arrives, nothing is claimed, nothing
   changes visibly. **Fixing now:** claimed stamps, pin drop,
   arrival chips, sheet state changes in place.
7. **Mobile: the map is not thumb-first.** Buttons are
   browser-default size (under 44 px), stationing is a fiddly
   two-step toggle, and everything sits at the top of a long
   list. **Fixing now:** full-width node cards, ≥44 px targets,
   bottom sheet with safe-area insets, actions at thumb reach.
8. **Garage order locations are plain text.** The idle line
   says "find them on the map" but you cannot tap through.
   **Fixing now:** each order's location links to the map with
   that node's sheet open (`/map?node=<id>`).
9. **The HUD scrolls away.** Cash and AP disappear as soon as
   you scroll the Garage. **Fixing now:** the HUD is sticky.
10. **Launch sequence replays on every launch, even with a
    save.** Returning-player friction. **Not changed** — this
    is open decision #19 in OPEN-QUESTIONS.md and needs
    Hamish's call, not a guess.
11. **The Menu's `.baked.json` save is still not wired to the
    live store.** Two save systems; the Menu's is stale.
    **Not fixed** — needs decision #10.

### Still missing or not yet real (after this pass)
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
- **Map is a board, not geography.** After the redesign the nodes
  have identity and the board reacts, but there is still no drawn
  connected network and no map art.
- **Pushed to GitHub 8 Dec 2026** (`newlandrose1-ai/Baked`):
  88 of 89 text files; the CI workflow file and the 41 binary
  files (art, video, bible PDF) are not up via the connector —
  see docs/VERIFICATION.md.

## Third audit — 8 Dec 2026 (drawn-map pass)

Hamish supplied the drawn map art and asked for another
vertical-slice strengthening pass: the map as a real drawn
surface, the three regulars' tells verified complete, and a
garage-door transition on the Menu — then commit, so the game
is playable.

### 1. The map is now drawn (was the biggest missing piece)
**Fixed:** `public/art/map.webp` (1280×853, supplied this pass)
is the map surface (`DrawnMap.tsx`). Pins sit on the art at %
coordinates stored in config (`LocationDef.map`, TUNABLE),
red string runs from Home Base (the bakery, bottom-centre) to
each claimed node, regulars show on their pins (Wesley's
portrait; initial discs for Tony/Nigel), stationed workers show
as a count badge, and tapping a pin opens the existing NodeSheet
bottom sheet. On phones the surface is 620 px wide inside a
horizontally pannable clipped container (the page never scrolls
sideways); at ≥640 px it fits the container. The card list stays
below as the accessible fallback — every pin action is also on
its card. Unscouted nodes are dimmed "?" pins with no label.
Original art preserved at `docs/incoming/art/world-map-supplied.webp`.

### 2. The three regulars' tells — audited against bible §7
Every tell now has a test proving it works, or is honestly
recorded as unlocked-but-no-effect. Seven new engine tests
cover the tells that worked but were untested.

| Regular | Tell | Bible §7 | Status |
| --- | --- | --- | --- |
| Wesley | 1 | 30% chance of two service opportunities in a day for the price of one | **Works** (TUNABLE interpretation: on a proc the serve costs 0 AP). Tested. |
| Wesley | 2 | Early loyalty max, increasing bonus spending and extra-sale chance | **Works, partial.** Loyalty gains are doubled, so he maxes early — the core of the tell. Tested. Bonus spending and extra-sale chance are NOT implemented: there is no extra-sale system in the slice. |
| Wesley | 3 | Instinct-meter accuracy +30% | **Unlocked, no effect.** There is no Instinct meter yet (later system, bible §10). Recorded, not faked. |
| Tony | 1 | Reveals three random map locations once per run on becoming a regular | **Works.** Tested (reveals exactly 3, once — a 4th service reveals nothing more). |
| Tony | 2 | Closeness meter: tiered extra payouts by delivered vs ask | **Works.** +$6 within ±1%, +$4 within ±2% (TUNABLE tiers). Tested both tiers. |
| Tony | 3 | Serving costs no AP at max loyalty | **Works.** Tested. |
| Nigel | 1 | Underpays for undercuts | **Works.** In-band undercut revenue is scaled by delivered/target. Tested. |
| Nigel | 2 | Loyalty-insensitive; missing a day or two does not anger him | **Works.** His loyalty never drops. (There is no loyalty decay for missed days anywhere in the engine, so the "missing a day" half has nothing to be insensitive to — the effect is implicit.) Tested. |
| Nigel | 3 | Experience at fancier bakeries reveals early scouting points in the next neighbourhood | **Works, adapted.** No next neighbourhood exists yet, so the TUNABLE adaptation reveals one unscouted location free in the current patch. Tested. The true next-neighbourhood version is pending Northsbury. |

### 3. Garage-door transition on the Menu (new requirement)
**Fixed:** the launch sequence used to auto-play the door lift
and land in the Garage; the Menu was a picture of a bakery table
with invisible plate buttons. The flow is now the bible §11
opening, with the door as the player's own move:
video → garage ext → garage ext logo → **Menu (the closed-garage
title scene)** → tap the door → door lifts → Garage interior.
The lift was extracted from `LaunchSequence.tsx` into the
reusable `GarageDoorTransition.tsx` (no duplicated animation
code). It is skippable (tap/click/Enter/Space/Escape), respects
prefers-reduced-motion (skips straight through), and is a real
button, so it works by touch, click and keyboard. New Bake now
resets the live store to a fresh day 1 before naming the bakery
(it used to keep whatever progress was saved); Start plays the
door transition too. The Menu's New Bake / Load / Settings are
real visible buttons now — the placeholder plate positions are
gone. See docs/ARCHITECTURE.md ("Opening flow").

### 4. Vertical-slice sweep — small gaps fixed
- **Dev nav removed.** The Menu → Garage → Map flow is the
  real entry point now, so the dev-only nav bar is gone. The
  HUD (Garage) and the Map header both link back to the Menu.
  Minigame practice mode (no order) is only reachable by URL
  now — the game flow uses order mode everywhere.
- **Garage cat no longer a broken image.** `/art/cat.webp`
  still does not exist; the tip button showed a broken image.
  It is now a simple drawn cat silhouette (a UI glyph, not art)
  until the art decision lands (OPEN-QUESTIONS #14). The tip
  behaviour is unchanged.
- **Dust motes respect reduced motion** (CSS).

### Still missing or not yet real (after this pass)
- **No browser check.** The drawn map, bottom sheet, door
  transition and Menu flow are tested in code only (55 tests);
  none of it has been watched in a browser or on a real phone —
  pin positions against the art, the pan container at 360 px,
  and the door lift all need eyes on them.
- **Auto Farm's trading-card economy.** Later system, untouched.
- **Recruit Location's exact interaction.** Still open in the
  bible.
- **Instinct meter / heat / Bread Police.** Later systems;
  Wesley Tell 3 waits on them.
- **Sourdough starter, loans, Glass Palace.** Later systems.
- **Sting wiring.** StingOverlay exists but no transition plays
  a sting yet.
- **Save format unification.** localStorage v1 is live; the
  Menu's `.baked.json` is still unwired (decision #10).
- **Tony/Nigel portraits, menu art (now the garage exterior),
  sprite transparency, garage cat animal.** Art items, as
  before. The drawn map is the first supplied art to actually
  land in-game.
- **Launch replay for returning players.** The sequence still
  plays on every launch (decision #19). The Menu is now the
  landing place, so a returning player at least lands on the
  title scene rather than straight in the Garage.

---

## Hiring Pile v2 merge + mobile-first audit — 8 Dec 2026 (evening)

Hamish supplied a new Hiring Pile build (`hiring-pile_2_ivep.zip`)
and asked for two things: mobile-first UI/UX across the whole game,
and the resume game properly added into the game logic.

### What v2 actually changed (diffed file-by-file, not assumed)

The v2 source was adopted where it genuinely improves the game:
20-second shifts (was 10 s), a finite day-accumulating pile (7 on
day 1, +3–5 each morning, unreviewed sheets stay), one shift a day,
sealed dossiers, skill-based card defects, star pips, summary bios,
combo/katana/choir/A4-sleeve effects, and the full desk-world scene
(folder start, desk recoil, room backdrop). Pricing and skill rolls
are unchanged. The "+1d" test button and the report "Next Day"
button were removed, not adapted — advancing days inside the
minigame would bypass the engine's day transition. Three small
game adaptations were made and are marked in the files: the report
carries `remainingPile`, the resume factory takes a starting id,
and the hook takes an `initialPile` from the store.

### The shift is now a real part of the day loop

Before this pass a hiring shift was free, unlimited, and reachable
only from a Desk link. Now the engine owns a shift economy
(TUNABLE in `config.ts`): `SHIFT_AP_COST = 2`,
`SHIFTS_PER_DAY = 1`, `SHIFT_DURATION_MS = 20_000`,
`PILE_START = 7`, `PILE_DAILY_MIN = 3`, `PILE_DAILY_MAX = 5`.
`canStartShift` / `startShift` refuse a shift the player cannot
afford, has already used, or has no folder for; `settleShift`
dedupes kept resumes by id and writes the unreviewed remainder
back into the folder; `endDay` resets the allowance and tops the
pile up with ids minted from the store counter, so new resumes can
never collide with ids already in the pile or on the Desk. The
Desk button, the Recruit Location sheet and the minigame wrapper
all ask the engine — the wrapper charges the shift when the folder
opens, so there is no free back-door by URL either. A shift
abandoned mid-sort is still spent (the folder only opens once a
day); the unreviewed sheets stay in the pile. Recruit Location's
open "exact interaction" is now the hiring shift (see
docs/OPEN-QUESTIONS.md). Six new engine tests cover the economy
and the full loop (shift → kept pool → hire → station at the
Recruit Location → produce at `endDay`); 61/61 tests pass.

### Mobile-first audit (360 px) — what was actually broken

Screen by screen, against the real layouts (not a checklist):

- **Flour Pouring — broken, fixed.** The header (brand + three
  preset tabs + Reset, all `whitespace-nowrap`) overflowed at
  360 px and the page scrolled sideways. It now wraps, pads px-3
  on phones, and the preset tabs are 44 px targets. Modifier and
  mute buttons were ~28 px tall; now 44 px. Main padding px-6 →
  px-3 on phones.
- **Salt Bagging — one button.** The "Empty" reset was 40 px
  (36 px at sm). Now 44 px. The rest was already mobile-first.
- **Garage — three small targets.** The Desk "Hire" button was
  40 px (now 44 px); the cat-tip close X was ~16 px (now a 44 px
  hit area, absolute top-right of the bubble); the order location
  link was inline text (now a 44 px inline-flex target).
- **Hud — wrong safe-area.** The top sticky bar used the *bottom*
  inset, leaving it under the notch on phones with a cutout. Now
  uses `env(safe-area-inset-top)`.
- **Menu dialogs — shared buttons.** `.btn-primary` / `.btn-ghost`
  had no min-height (~36 px), so every dialog button was under
  44 px. Both classes now carry `min-height: 44px` in
  `src/index.css`, which fixes every screen at once. The New Bake
  name input is now 44 px tall.
- **Global guard.** `html, body { overflow-x: clip }` in
  `src/index.css` — no page may scroll sideways on a phone. `clip`
  (not `hidden`) so the sticky Hud keeps working.
- **Already fine, left alone:** Menu (52 px buttons, safe-area,
  dialog `min(90%, 420px)`), Map (pannable drawn map in a clipped
  container, 44 px pins, bottom sheet with safe-area), NodeSheet
  (44–52 px actions), Hiring Pile v2 scene (44 px icon pills,
  64 px toss/keep buttons, 48 px report button, safe-area
  padding, `100dvh`), Flour ResultPanel (44 px buttons).
  Reduced-motion handling was checked, not changed: the v2 scene
  disables its transitions under `prefers-reduced-motion`, the
  effects helpers no-op, and the existing `src/index.css` reduced
  -motion block still covers the door/stamp/sheet animations.

### Still not done

- No browser play-through exists for any of this (see
  docs/VERIFICATION.md) — the shift flow, the desk scene and the
  mobile fixes are verified by code, tests, lint and build only.
- The shift numbers are TUNABLE guesses, not bible values.
- Wesley Tell 3 / Nigel Tell 3, Instinct/heat, loans, sourdough
  and Glass Palace remain later systems, as before.
