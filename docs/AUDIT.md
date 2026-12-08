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

---

## Fourth audit — repo audit + vertical-slice strength check — 8 Dec 2026 (evening)

Hamish asked for a full repo audit: everything in it must earn its
place (no fluff files), the vertical slice must be strong, then push
and an easy step-by-step guide to try the game.

### Fluff removed (verified unused by reference search, not by hunch)

| Removed | Why it was fluff |
| --- | --- |
| `src/game/settlement.ts` | Dead file: a doc comment plus one interface (`UnifiedSettlement`) that nothing imported. The real settlement owner is `engine.settleOrder`; the comment's content already lives in `docs/ARCHITECTURE.md` ("Settlement"). Two doc references to it were fixed. |
| `src/minigames/flour-pouring/index.css` | Unimported standalone stylesheet. Every rule already lived in `src/index.css` (`.workbench-surface`, `.ticket-paper`, `.font-mono`); its `.font-display` class is generated by Tailwind v4 from the `--font-display` entry in `src/index.css`'s `@theme` — confirmed in the built CSS. Its `h1, h2` base rule is unneeded: every heading in the app sets its own font class. |
| `src/minigames/salt-bagging/index.css` | Unimported standalone stylesheet. All 14 of its selectors and both of its `@keyframes` (`piece-settle`, `hand-tremor`) already live in `src/index.css`. |
| `src/assets/menu-ui.png.asset.json` + `src/assets/README.md` | Dead stub: the JSON pointed at a prototype image as "menu art". The Menu was rebuilt around the garage door 8 Dec 2026 and no longer imports it — nothing in `src/` referenced `menu-ui` at all, and the README's claim that Menu.tsx imports it was stale. The whole `src/assets/` directory is gone. |
| `public/assets/aistudio/` — all 5 PNGs (~14 MB) | Unreferenced, unidentified AI Studio prototype images. Nothing in `src/` used them (one comment in `hiring-pile.css` only). Recoverable: the two source zips they came from still exist in `~/workspace/user/files/` (`Flour_Pouring_0_sxcq.zip`, `Salt_Bagging_1_6uka.zip`). Deleting them also shrinks the playtest zip from ~19 MB to ~4 MB. If Hamish later identifies one as menu art or a character sheet, it comes back from the zips. |
| `docs/incoming/start-up-vfx/Start_up_VFX.tsx` | Byte-identical duplicate (same md5) of `docs/incoming/screens/Start_up_VFX.tsx.orig`. The `.orig` is kept; the duplicate copy and its now-empty directory are gone. |
| `MENU_ITEMS` + `MenuItem` (in `src/lib/menu-config.ts`) | Dead exports. The Menu imports only the save format (`DEFAULT_SETTINGS`, `parseSaveFile`, types) from this module; nothing read the placeholder plate boxes. The module's header now says so. |
| `playtest/` — committed? No: gitignored. | The playtest zip is a build artifact, not source. It is now in `.gitignore` (and noted in README.md) so it can never be committed by accident. The 18 MB zip is not in the repo. |

No secrets were found in the repo (grep for API keys, tokens,
passwords — clean; no `.env` files). `.gitignore` covers
`node_modules/`, `dist/`, `build/`, `coverage/`, logs and `.env*`.

### Kept that looks like fluff — and why it stays

- **`src/components/StingOverlay.tsx`** — unwired, but it is the
  staged player for the pending sting decision (OPEN-QUESTIONS
  #15: which sting plays on which transition). 70 lines, documented
  in its own header as deliberately unwired. Deleting it would
  mean re-writing it when the sting list lands.
- **Sprite sheets, stings, `cat-character.webp`, garage variants,
  Wesley full-body render** — supplied art awaiting a decision
  (canonical sheet, transparency, sting list, Cat vs cat). All
  catalogued in `docs/art/ART.md`; none of it is wired as
  something it is not.
- **Everything in `docs/incoming/`** — provenance originals, kept
  untouched so any merged file can be diffed back.
- **`netlify.toml`, `.npmrc`, `.github/workflows/ci.yml`** — small,
  real config (deploy target, deterministic lockfile, CI). The
  workflow still cannot travel via the connector (GitHub 403) —
  it needs the web UI or a regular git push, as before.
- **`docs/incoming/hiring-pile-v2/hiring-pile_2_ivep.zip`** (25.8 MB)
  — the v2 source of truth, preserved untouched.

### Vertical slice — re-verified in code and tests

The whole loop was re-read end to end (engine, store, config,
App, Garage, Map, NodeSheet, all three minigame order modes) and
the tests re-run. It holds:

- **Day loop:** orders generate (one per regular), flour/salt
  minigames settle through `engine.settleOrder` (single owner,
  idempotency guard, tested), scouting costs 2 AP, hiring shift
  → Desk → hire → station → produce at `endDay`, `endDay`
  resets AP, moves regulars, tops the hiring folder and starts
  a fresh day. localStorage save/load (`baked-save-v1`) persists
  on every change.
- **Regulars and tells:** all three starting regulars, their
  orders, loyalty and tells — same honest status as the third
  audit (Wesley Tell 3 unlocked-but-no-effect, Wesley Tell 2
  partial, Nigel Tell 3 adapted). Nothing new faked.
- **Map:** all 8 nodes reachable, Recruit Location hiring entry,
  Landmark checklist with gating, Hard Rubbish speaker find.
- **Save:** localStorage v1 live; the Menu's `.baked.json`
  remains unwired (decision #10, unchanged).

### Small fixes made in this pass (not redesigns)

- **WorldMap header was silently unstyled.** Its `text-paper`
  class had no `--color-paper` in the theme and its `plate`
  class was defined nowhere, so the title and the "District
  register" pill rendered as unstyled text. Fixed: `--color-paper`
  added to `@theme` in `src/index.css` and a `.plate` rule added.
  Both classes are confirmed present in the built CSS.
- **Garage Desk copy was wrong.** The empty state said "run the
  Hiring Pile from the minigames" — there is no minigames menu;
  the shift button is on the Desk itself, right below the text.
  Now reads "run a hiring shift below".
- **Stale docs fixed:** README's structure list (removed files),
  its test comment (was "Salt Bagging tests only"), ARCHITECTURE
  and OPEN-QUESTIONS references to the deleted `settlement.ts`,
  and OPEN-QUESTIONS #7 (the `MENU_ITEMS` export is gone, not
  merely unread).

### Still not done

- No browser play-through exists for any of this — same BLOCKED
  status as before (no browser here can reach the dev server;
  tunnels blocked). The slice is verified by code, tests, lint
  and build only. The `.font-display` / `.plate` / `.text-paper`
  fixes above are confirmed in the built CSS, but no one has
  watched them render.
- Wesley Tell 3 / Nigel Tell 3, Instinct/heat, loans, sourdough,
  Glass Palace, Auto Farm economy, sting wiring, Tony/Nigel
  portraits, sprite transparency, Gav vs Gaz — all still open,
  as before. None of them blocks the slice. (Save-format
  unification and launch replay for returning players were
  resolved in the slice-tightening pass below.)

## Fifth audit — slice tightening — 8 Dec 2026 (evening)

Small safe fixes only; no new systems. 70/70 tests pass (61
before + 9 new), lint and build pass.

- **Save unification (OPEN-QUESTIONS #10) — RESOLVED.** The
  `.baked.json` file is now a version-2 envelope around the live
  store: `{app:'baked', version:2, name, createdAt,
  data:{game, settings}}`, where `game` is the exact GameState
  shape localStorage holds. "Save current" in the Menu's Load
  dialog downloads the live bakery (always available now, not
  only after a New Bake); "Open file…" imports one back in,
  including its sound settings, and the Menu's "save found" line
  refreshes after an import. localStorage stays the live save.
  Version-1 settings-only files are refused as an older version.
- **Corrupt-save safety.** `isValidGameState` (store.ts) strictly
  checks the stored shape — every field present and the right
  type, with element checks on the arrays the screens lean on.
  A localStorage save that fails it is cleared and the game
  resets cleanly to a fresh day 1 instead of crashing or loading
  half-broken. A `.baked.json` import that fails it is refused
  and the live state is left untouched. A file with
  wrong-shaped sound settings still loads, with default
  settings. Tested: round-trips, v1/wrong-app/corrupt/damaged
  refusals, bad-import-leaves-state-alone.
- **Launch skip for returning players (OPEN-QUESTIONS #19) —
  RESOLVED.** `hasProgress(game)` (store.ts) is true once
  anything has actually happened — day > 1, AP spent, money or
  stock moved, anything scouted, served or hired. App.tsx runs
  the launch sequence only when the save has no progress, so a
  player with a bakery going lands straight on the Menu; a
  fresh player still sees the intro, and every step stays
  tap-to-skip. The Menu's "save found" line now uses the same
  shared check instead of its own inline version.
- **Honest stubs.** The in-game tell displays were checked:
  Garage and Map show only "tells N/3" counts, and the unlock
  flashes name the tell without describing an effect — except
  Wesley Tell 3, whose unlock implied a new power. It now says
  plainly in the unlock message that the Third Eye is open but
  there is no Instinct meter in the game yet, so the tell waits
  for now. No Instinct, heat, Bread Police or Auto Farm system
  was built; no stings were wired (the sting list still needs
  Hamish's call, OPEN-QUESTIONS #15). Nigel Tell 3's unlock
  message already describes exactly what happens (a free
  reveal), and Wesley Tell 2's unlock promises nothing, so
  neither needed a wording change.

### Still not done

- No browser play-through exists for any of this — same BLOCKED
  status as before (no browser here can reach the dev server;
  tunnels blocked). The slice is verified by code, tests, lint
  and build only.
- Wesley Tell 3 / Nigel Tell 3 (as systems, not wording),
  Instinct/heat, loans, sourdough, Glass Palace, Auto Farm
  economy, sting wiring, Tony/Nigel portraits, sprite
  transparency, Gav vs Gaz — all still open. None of them
  blocks the slice.

## Garage hub — segmented Home Base — 8 Dec 2026 (evening)

Hamish approved building the hub now, using the existing garage
art as reference — the new images he mentioned never arrived
(verified: no new image files; see docs/GARAGE-HUB-REPORT.md,
the inspection report this pass implements). The Garage is now
one code-drawn room (`src/components/GarageRoom.tsx`): back wall
at the top, floor toward the viewer, slightly angled top-down
read, six fixed zone footprints as % rects in config.ts
(`GARAGE_ZONE_RECTS`, same pattern as the map pin positions).

### What each zone does

- **World Map / Dispatch** (back wall, centre-right): corkboard
  with red string and pins. Tap → `/map`. Live caption: pending
  order count. Keeps the `garage-map` testid.
- **Aquarium Wall / Glass Palace** (back wall, left): empty,
  cloth-covered tanks, dimmed, "Shelved" tag. NOT a button —
  `aria-disabled`, no tap handler, no fish drawn. The bible
  shelves the Glass Palace; nothing is invented about it.
- **Hard Rubbish Display** (left floor): shelves, empty until a
  find is displayed. The speaker glyph appears only when
  `speakerFound` is true. Tap → panel listing the speaker (when
  found) and stating plainly that no other finds exist yet.
- **The Desk** (right floor): tap scrolls to the existing Desk
  section below and highlights it briefly. A "Ledger — not yet"
  line marks the missing bible §9 half. Hiring itself is
  unchanged (engine gate, `/minigames/hiring`).
- **Wholesaler** (front, left): ingredient shelves + price board
  read from config (salt $5, flour $4 — not hardcoded). Tap →
  panel with live stock and the existing `buySalt`/`buyFlour`
  engine calls (0 AP). This is the bible §9 Home Base tab,
  finally given a place. No cosmetic shop.
- **Oven / Workbench** (front, right): oven with a warm door,
  bench, loaf. Tap → panel listing today's pending orders, each
  with its existing "Bake it" navigation to the correct
  minigame in order mode. No baking in the panel itself.

### What changed around the room

- **Backdrop decision:** the room stands alone. The old
  eye-level photo backdrop (`garage-interior.webp`) clashed with
  a top-down SVG room, so it is gone from the Garage — the file
  stays in the repo and is still used by the door transition.
  The Garage root is now flat `#0d0704`.
- **Old Actions grid removed:** "Head to the Map" and the two
  buy buttons lived there; their functions moved into the room
  (Dispatch zone, Wholesaler panel). Their testids moved with
  them: `garage-map` is the Dispatch zone button,
  `garage-buy-salt` / `garage-buy-flour` are the Wholesaler
  panel's buttons (present in the DOM only while the panel is
  open). End Day moved after the orders section — it ends the
  day loop, not a zone.
- **Day-loop strip kept below the room:** Gaz card with idle
  line, Stock & cash (`garage-inventory`), Today's orders,
  End Day, the Desk. Orders are the loop, not a zone, and are
  not hidden behind a tap. Cat-tip button unchanged.
- **Map return path:** `/map` now links "← Back to the Garage"
  as well as "← Back to the Menu" — the garage→map→garage round
  trip no longer detours through the Menu.
- **Onboarding re-pointed, not rewritten:** the draft steps'
  targets are now the Wholesaler zone ('inventory') and the
  Dispatch zone ('map'); the copy is untouched.
- **No new game state.** No display-selection state, no shape
  change — `isValidGameState` untouched, older saves still load.
- **Zero new raster files.** The scene is inline SVG + CSS; the
  two unused garage renders (oven, lounge) were look references
  only.

### Still not done

- No browser play-through of the room — same BLOCKED status as
  before. Tap targets at 360 px (back-wall zones are 48 px tall
  at 360 px wide, above the 44 px minimum, by calculation only),
  the panel return path, and the desktop layout have never been
  watched on a real phone.
- Not locked in this pass (per the brief): room dimensions,
  display-slot count, fish capacity, decoration limits,
  aquarium progression, any new economy rules.
- The ledger half of the Desk, the flour-bricking minigame
  (gated behind the unbuilt shelving upgrade), and the Glass
  Palace itself remain unbuilt — all recorded, none faked.

---

## Garage tabs — first pass of the UX optimisation, 8 Dec 2026 (evening)

Spec: `docs/AUDIT-UX-2026-12-08.md` (the whole-slice UX audit).
The garage was the worst offender (~2.6–3.1 viewports, ~574 words,
cash/orders triplicated, End Day ~1,400 px down, the "Last night"
summary above the button just tapped). This pass rebuilds the
garage as a tabbed single viewport; the other screens (Map, Flour,
Salt, Hiring) follow screen by screen.

### What changed

- **Tabs under the sticky Hud: Room | Today | Desk** (local
  `useState`, NOT GameState — the save shape is untouched). One
  tab at a time, each estimated to fit one phone viewport
  (~360 px wide, ~700 px usable) with no scrolling.
  - *Room:* the code-drawn room (same six zone rects and
    interactions) + Gaz's line as a caption under it. The old
    "Gaz's Garage" header was deleted — it duplicated the Hud
    (Day + bakery name) and cost ~100 px on every tab.
  - *Today:* compact order rows (name · weight · price · Bake
    it; location link + loyalty/tells on the second line) +
    "Last night" as a collapsible section directly above End
    Day (collapsed by default) + End Day at the bottom.
  - *Desk:* the whole Desk (resumes, payroll, hiring-shift
    launcher), no scroll to reach it. The Desk zone now switches
    to this tab (was: scrolled the page ~1,000 px).
- **"Stock & cash" deleted.** Its numbers already existed in the
  Hud and the Wholesaler panel; it was pure duplication. The
  `garage-inventory` anchor — and `garage-salt` / `garage-flour` /
  `garage-money` — moved to the Hud's stock display.
- **Dead padding deleted.** `pb-28` / `pb-64` are gone with the
  scroll. Onboarding's "Skip Intro" is now 44 px (was ~36 px,
  the game's only tap-target violation).
- **Onboarding forces the Room tab** while active (both targets
  are zone buttons there); the scroll-into-view is gone with the
  scroll. Zone taps are ignored while the walkthrough is active
  (previously a tap could silently do nothing or leave the garage
  mid-step). Copy untouched.
- **Room finish:** anime-isometric — cel shading (light top edge
  + dark bottom edge per piece), drop shadows under the
  furniture, lamp glow, oven-door glow, thicker outlines. Same
  rects, same labels/captions, same interactions, zero new raster
  files. Zone chips now carry a border so they read as buttons.
- **Soft pixel background** (`.pixel-bg` in `src/index.css`):
  a faint 14 px checker over a warm lamp glow, CSS only. This is
  the start of the shared page-background language; it rolls out
  screen by screen.
- **Visual consistency, started here:** one button language
  (`btn-primary` / `btn-ghost`) throughout the garage; one sheet
  pattern (`GarageZoneSheet`); type scale Fraunces (display) +
  Plus Jakarta Sans (body) + JetBrains Mono (numbers only) — the
  Hud's numbers are now mono. "Baked" is the name everywhere in
  the garage; no "Bread Dealer" / "Prototype" anywhere.
- **Desktop:** the Room tab stays a readable column (max-w-lg)
  instead of scaling the room to the full 4xl shell.

### Verification

- `npm run lint` (`tsc --noEmit`) — **passes**.
- `npm test` — **70 / 70 tests pass** (unchanged, no tests
  weakened or deleted).
- `npm run build` — **passes** (~480 KB JS, ~92 KB CSS).
- Built-output check: no root-absolute asset reference
  (`"/art/`, `"/video/`, `"/assets/`, `href="/`, `src="/`)
  anywhere in `dist/` — the base-path work survives this pass.
- Per-tab height estimates at 360 px (code estimates, see
  `docs/VERIFICATION.md`): Room ~530 px, Today ~640 px
  collapsed (~690 px with "Last night" open), Desk ~430 px empty
  / ~580 px with 3 resumes. All fit ~700 px; the worst case
  (Today, summary open + flash showing) is ~730 px and is
  recorded as a residual risk.
- Still NOT browser-verified: no browser here can reach a
  server (BLOCKED as before). The no-scroll claim, the tab
  heights, and the panel return paths have never been watched on
  a real phone.

## Aquarium Wall — Fishtank integration (8 Dec 2026, evening)

Hamish directed the Fishtank repo (newlandrose1-ai/Fishtank) into
Baked as the fishing minigame, an optional feature. Inspection
first: it is NOT a fishing game. It is "Garage Aquarium Wall", an
interactive aquarium-display widget — eight glass tanks in a
12×12 square stack on a garage backdrop, Canvas2D water physics
(ripples, bubbles, light rays, caustics), tap/drag to splash, tap
a tank to inspect it and change its decor (free upgrades Lv 0–3
per theme), light mode, aeration, flow, substrate and water
level. No fishing, no catching, no feeding, no shop, no costs.
Fish are host-injected via a `fish` prop; the app ships with
`fish={[]}` and defines no species anywhere — the tanks start
empty, water + decor only, and nothing about fish is invented.

**Integrated:** the widget lives in `src/minigames/aquarium-wall/`
(8 files, ~94 KB, originals preserved in
`docs/incoming/fishtank/`), routed at `/minigames/aquarium`
(`AquariumScreen.tsx`), and the Garage Aquarium Wall zone is a
real button now ("8 tanks · tap to visit"). It is optional by
construction: no AP, no money, no stock, no engine calls, no
GameState fields — its tank layout persists in its own
localStorage key (`baked-aquarium-tanks-v1`), validated like the
source app's, so older saves are unaffected.

**Left out:** the two binary backdrop JPGs (Baked already holds
the same pictures as WebP and passes them through `asset()`);
the host shell (header, export-zip, Widget API drawer);
`@google/genai`, `express`, `dotenv`, `motion` — package.json
scaffold deps, unused by any of the source's code (verified by
grep), so Baked does not install them; the widget works fully
offline on static Pages. Adaptations: default backdrop via
`asset()` (the source's root-absolute `/assets/aistudio/…jpg`
would 404 on Pages); modal controls raised to the 44 px tap
target (the source's were ~26–33 px).

**Bible tension, recorded honestly:** the bible shelves the Glass
Palace. Hamish directed the aquarium wall in as an optional
feature anyway — recorded in docs/OPEN-QUESTIONS.md as his
decision overriding the shelved status for this feature only.
The bible itself was not rewritten.

## Visual-consistency + UI-win sweep — 8 Dec 2026 (evening)

A real visual tour of the live Pages site on a phone (540×1170,
tabs build) found the game speaking four visual languages, with
Flour Pouring the odd one out. The sweep (this pass) unified them
around the best screen — Salt Bagging's warm-brown family — and
fixed the tour's concrete findings. No bible mechanics, engine,
settlement, save shape, launch sequence or Menu door behaviour
changed; no new systems, no invented content.

**Typography — one scale, enforced.** Fraunces for display,
Plus Jakarta Sans for body/UI, JetBrains Mono for numbers only,
on every screen. The typewriter faces are gone: Special Elite /
IBM Plex Mono/Sans removed from `index.html` and repointed in
`hiring-pile.css` (Hiring keeps its paper/wood charm — tagline,
pay box, star pips — on the three faces). Monospace UI text
removed from Flour (band-track labels, "CUSTOMER ORDER") and the
Salt Bench Ledger (stock keys like `coarse_sea_salt 30u` are now
human labels, e.g. "Coarse sea salt · 30 units"), the Garage
("Gaz · 1/2", order status, "hide/show"), and Salt's LCD/zip-seal
labels. Numbers stay mono everywhere (Hud, prices, weights,
loyalty) — that is what the face is for.

**Flour Pouring reskin + fit.** The dark-slate lab look is now
the warm-brown family (`bakery-worktop` background, warm panels,
serif headings, gold accents, the shared button language).
"Bread Dealer" and "Flour Pouring Prototype" are gone from the
screen (the codename stays in docs/repo names only). The screen
fits one phone viewport: the vessel canvas is 240 px on phones
(380 px on desktop), the order ticket lives behind one ⓘ button
(a `GarageZoneSheet` with "← Back to pouring") instead of a
second viewport below the fold, and the pour button is above the
fold, never clipped mid-pour.

**Pour-rate ramp — investigated, and it was touch handling, not
the ramp.** The tour's 4 s hold gave 10.5 g once and ~85 g another
time, overshooting to 620.6 g. The engine rate is linear 42 g/s
with no modifiers — verified in `FlourPouringEngine.tick` — so
the variance was lost contact: the pour button had no
`touch-action: none` and `onPointerLeave` stopped the pour the
moment a finger slid off. Fixed in `usePourInput`: pointer
capture on down (pour runs until lift/cancel, wherever the finger
wanders), `onPointerLeave` removed, `touch-none` on the button.
The ±7.5% band is untouched — a feel fix, not a bible change.

**Flour modifiers removed from the order path.** Shaky Hands /
Cheap Scale were a prototype harness that changed a real order's
difficulty — a back door in the day loop. In order mode the pour
is always clean (no modifiers, true scale readout); the toggles
stay on practice presets only, which are the demo harness.

**Flour result screen rebuilt.** The debug tables, band flags
(`inBand=true`), accuracy metric, perfect-hit hook row and the
raw JSON dump ("Returned Result Object") are gone. One outcome
card: delivered vs target, band outcome (Perfect / In band /
Undercut / Overfilled / Underfilled), flour used, wasted
overfill, fixed price, and the engine's real settlement message
(money, loyalty, tells) in order mode. A settled order is one
"Back to Garage" button; practice (or a failed settlement, where
the order is still pending) keeps a re-pour.

**Title screen.** The BAKED masthead was clipped to "AK" at phone
width: the painted word spans x 410–1569 of the 1920-wide
`garage-title.webp` (measured), and `object-cover` needs a
viewport wider than ~1.14:1 to show it whole. New `.menu-door-img`
rule in `src/index.css`: `object-fit: contain` below a 6/5 aspect
ratio (the full word fits at 360 px), `cover` above it (full-bleed
door on landscape/desktop). Black letterbox bars blend into the
menu's black background.

**Map.** The two back links ran together on one line; they are now
two distinct `btn-ghost` pill buttons. The Map also gets the
sticky Hud and the shared `.pixel-bg`.

**Empty space, filled with layout, not invented content.** The
Garage Room scene grew 40 px of floor (viewBox 400×340,
aspect 20/17; the Wholesaler and Oven groups moved down with it),
and the Room/Desk tabs now fill the viewport (flex column, Gaz's
line and the hiring button pinned at the bottom). The Hiring
folder and card stage are bigger (folder 340×272, stage up to
58svh). No fake ledger, no fake finds, no invented copy.

**One header, one sheet, one button language, everywhere.**
Every game screen now gets the sticky Hud (Garage, Map, Flour,
Salt, Hiring, Aquarium) and a clear way back to the Garage:
Flour and Salt have a "← Garage" button in the header, Hiring
has one on the folder screen and mid-shift (leaving abandons the
shift — AP stays spent, partial keeps are never settled, per the
engine's abandoned-shift rule; the shift timer cleans up on
unmount), the Map's back links are pills, the Aquarium already
had its back button. Salt's missing pre-submit exit is fixed by
the header button, and its feedback strip now shows the detail
as well as the title — which is also where the two-tap rule
("tap a piece to weigh it, then tap it again — or Bag — to add
it") finally appears on the main screen. Salt's header no longer
shows the demo-ledger revenue in order mode (fake numbers); the
revenue lives in the Bench drawer ledger.

**Salt is the reference screen.** It keeps its look — only the
ledger labels, the pre-submit exit, the feedback strip and the
typography stragglers changed.

**Glass Palace label verified:** no "Shelved" remains in the
Room code or anywhere player-facing; the zone caption is "8 tanks
· tap to visit" and the route is live. (One stale comment in
`config.ts` calling the zone a placeholder was corrected.)

**Verification:** `npm run lint` passes, `npm test` 70/70
(unchanged, no tests weakened or deleted), `npm run build`
passes (JS ~529 kB, CSS ~103 kB; the >500 kB single-chunk warning
is pre-existing). Built `dist/` has no root-absolute asset refs
and no player-facing "Bread Dealer" / "Prototype" / "Returned
Result Object" (the one "Prototype" hit in the built JS is
`Object.getPrototypeOf` — framework internals; the two source
hits are comments). Still NOT browser-verified: the no-scroll
claim per screen, the masthead fix, the Flour reskin and the
pour-input fix have not been watched on a real phone — see
docs/VERIFICATION.md.

## War-room garage — tabs replaced by the tabletop menu (8 Dec 2026, evening)

**Hamish's direction:** the garage is changed again, drastically
— the tabbed garage and the code-drawn SVG room are replaced by
a new menu UI that resembles a Warhammer 40k campaign in
progress. He supplied the image
(`docs/incoming/art/war-room-garage.jpg`): a garage interior
with a tabletop war-game diorama — brick oven, radio-mast hill,
glass fish tank, market stalls, couch corner, papers and dice,
toy soldiers, a tank, dice, a tape measure. That image IS the
new garage menu surface.

**What changed:** `src/components/WarRoomGarage.tsx` renders
the art (`public/art/garage-war-room.webp`, ffmpeg WebP q82,
235 KB, 1344×756) with seven hotspots at fixed % rects in
`WAR_ROOM_HOTSPOTS` (config.ts, TUNABLE): oven → Oven panel,
radio hill → `/map`, glass tank → `/minigames/aquarium`, market
stalls → Wholesaler panel, roller door → `/` (Main Menu),
couch corner → Hard Rubbish panel (collectibles), papers +
dice → Desk sheet. The day-loop essentials stay reachable
without tabs: today's orders are a compact strip below the
table (one line per order, the name is the map link, Bake it
goes to the minigame), End Day is pinned at the bottom, the
Desk is a bottom sheet with the same content as the old Desk
tab. Onboarding re-points to the hotspots ('inventory' →
shop, 'map' → map) with updated step-1 copy; the cat tip
button moved to the end of Gaz's line row (its bubble opens
upward over the table) instead of floating over End Day.

**Interaction (designed, not yet phone-tested):** hover
highlights + label chip; press-and-hold (~250 ms) highlights
+ a ~12 ms `navigator.vibrate` pulse (off under
prefers-reduced-motion); a plain tap navigates — a hold is
never required. Keyboard: focus shows the label, Enter/Space
activates. Hit areas are the whole % rect (≥44 px at 360 px,
no overlaps — enforced by the new `src/game/warRoom.test.ts`,
5 tests). The haptic is gated on reduced-motion only: the
Menu's SFX setting lives only in Menu state and is not
reachable from the garage without new state plumbing.

**Cleanup (repo-audit principle):** the SVG room
(`GarageRoom.tsx`, ~370 lines) and the tab UI are deleted, not
left unused. The `garage-tab-*` and `garage-zone-*` testids go
with them; the surviving manual-check anchors keep their names
(`garage-map` on the map hotspot, `garage-orders` on the
strip, `garage-end-day`, `garage-desk` on the Desk sheet,
`garage-cat`, `garage-flash`, `day-summary`). No test
referenced the tabs, so no test was removed — coverage went UP:
5 new hotspot-geometry tests. The orders strip drops the
visible per-order location line the old Today tab had (the
location lives one tap away in the Oven panel, and the order's
name is itself the map link) — a deliberate compression for
the one-viewport budget.

**Verification:** `npm run lint` passes, `npm test` 75/75 (70
+ 5 new war-room tests, none weakened or deleted), `npm run
build` passes (JS ~529 kB, CSS ~103 kB; the >500 kB
single-chunk warning is pre-existing). Built `dist/` has no
root-absolute asset refs; `garage-war-room.webp` is in the
bundle. Still NOT browser-verified: hotspot positions on the
image, the hold-vs-tap feel, haptics, and the one-viewport
claim have not been watched on a real phone — see
docs/VERIFICATION.md.

## Hero zoom + fast pour (8 Dec 2026, evening — Hamish's feel pass)

**The garage was a tiny postcard.** The war-room table rendered
at full width (360×202 px on a phone), so the table — the whole
menu — was a small picture in the middle of the screen, and the
map opened just as far back. **Fixed:** the garage surface now
renders at least 600 px wide inside a horizontally pannable
window (300 px tall on phones), so the table is ~1.7× bigger and
the window opens on the middle of it; drag sideways to look
around (the desk and the door are one drag away). Hovering the
tabletop zooms slightly into it (1.12×, a lean over the
battlefield) — the zoom is a CSS scale on the surface element
that carries BOTH the image and the hotspots, so the markers
never drift off their table features; it leans toward the thing
being pointed at. The map gets the same treatment: its surface
renders at least 900 px wide and opens centred on Home Base.
The window heights and the zoom scale are TUNABLE in config.ts.
Dragging across a hotspot never navigates (a pointer that moves
~10 px is a pan, and the browser's scroll takeover fires
pointercancel). No engine/save/route changes; the launch
sequence is unchanged.

**The flour pour was way too slow.** The engine poured a linear
42 g/s — a 500 g order took ~12 s of holding, a waiting game.
Hamish: "quick, gone too fast, gotta slow down". **Fixed:** the
pour starts at 60 g/s and DOUBLES every 800 ms of continuous
hold, capped at 600 g/s (all three TUNABLE in config.ts as
POUR_START_RATE_G_PER_S / POUR_RAMP_DOUBLING_MS /
POUR_MAX_RATE_G_PER_S). A full hold on a 500 g order blows past
the band top in ~2.5 s; a ~100 ms tap pours only ~6 g, so
precision is feathering (short bursts), not waiting — releasing
resets the ramp. The ticket teaches it ("Feather it: the pour
runs away fast"). The canvas stream and the pour hiss follow the
live rate (clamped, so a 10× rate does not flood the canvas or
saturate the sound). The bible ±7.5% band, order prices and
settlement are untouched — only the speed changed. Salt Bagging
was checked at the same time: its pacing is discrete pieces
with 150 ms transitions and a 60 ms click-suppression after a
drag — no equivalent slowness, so Salt was left alone.

**Verification:** `npm run lint` passes, `npm test` 86/86 (75 +
4 new war-room/map framing tests + 7 new pour tests, none
weakened or deleted; the test script now also runs the flour
minigame tests), `npm run build` passes (the >500 kB
single-chunk warning is pre-existing). Built `dist/` has no
root-absolute asset refs. Still NOT browser-verified: the zoom
feel under a real finger, hotspot positions in the new framing,
the pan-vs-tap feel, the map's new default framing, and the
pour speed feel have not been watched on a real phone — see
docs/VERIFICATION.md.
