# Garage hub redesign — inspection report

> **SUPERSEDED 8 Dec 2026 (evening):** the hub this report
> describes — the code-drawn SVG room, then the Room | Today |
> Desk tabs — was replaced by the war-room table
> (`src/components/WarRoomGarage.tsx`, art
> `public/art/garage-war-room.webp`). The report below is kept
> as history; the current design is in `docs/ARCHITECTURE.md`
> ("War-room garage") and `docs/AUDIT.md`. The engine calls and
> the surviving `data-testid` anchors it lists (`garage`,
> `garage-map`, `garage-end-day`, `garage-orders`,
> `garage-desk`, `garage-cat`, `day-summary`, `garage-flash`)
> are still the manual-check anchors; `garage-tab-*` and
> `garage-zone-*` are gone with the tabs and the room.

**Scope:** read-only inspection, 8 Dec 2026. No build files changed, nothing committed. Verified against local HEAD `55869b5` (HashRouter, base-path independence). Tests re-run this pass: **70/70 pass, 0 fail**.

## 0. The missing reference images — a gap, stated first

No new garage images arrived. Checked `~/workspace/user/files/` and the wider workspace: the only images are the already-catalogued batches and unrelated feed/onboarding screenshots. **The "attached garage images" do not exist as files; the usable visual references are the five existing garage views in `public/art/`** — and all five are **eye-level landscape renders (1376×768)**, none is bird's-eye or isometric:

- `garage-interior.webp` (179 KB) — open garage viewed from **outside** through the door; wired as the GarageScreen backdrop.
- `garage-interior-lounge.webp` (185 KB) — interior from inside, motorbike/couch/workbench; **unused by any src/ file**.
- `garage-interior-oven.webp` (158 KB) — oven angle, double oven/bread racks/flour sacks; **unused by any src/ file**.
- `garage-hero.webp` (108 KB) — closed door, no title; used by `LaunchSequence`.
- `garage-title.webp` (116 KB) — closed door with BAKED; used by Menu + door transition.
- `garage-interior-2.webp` (138 KB) — second oven-angle render; used only as the Hiring Pile desk-scene backdrop (`hiring-pile.css`).

Consequence: **the requested bird's-eye/isometric view cannot be recomposed from supplied art.** It has to be code-drawn (inline SVG/CSS) or new art has to be supplied. The two unused views (lounge, oven) are still useful as *references* for what each zone should contain and for palette/materials — they just can't be the scene itself.

Related budget fact: **no "2 MB asset budget" exists anywhere in the repo** (grep of docs + src found nothing; the only "budget" hit is an unrelated particle-budget control in the flour prototype). The budget is new with this task, and the project is already over it if it means total shipped assets: `public/` is 3.9 MB, `public/art/` 3.5 MB, built `dist/` 4.4 MB. Unused art shipping in dist includes the sprite sheets (~1.1 MB), stings (~332 KB) and the two unused garage views (~340 KB). The redesign must therefore add **zero new raster files**; trimming the unused art is a separate decision for Hamish, not this pass.

## 1. What exists and can be reused, zone by zone

Current Home Base is `src/screens/GarageScreen.tsx` — a vertical stack, not a room: sticky `Hud` (day/cash/salt/flour/AP/bakery name + Menu link), Gaz card (avatar crop from `gaz.webp` + idle line naming the first pending order), Stock & cash, action buttons, Today's orders, The Desk, fixed cat-tip button (drawn SVG glyph — `/art/cat.webp` still doesn't exist; bible §12 says no pet cat, open question #14). Mobile is a single column (`max-w-md`); desktop widens to `max-w-4xl` two-column. Established conventions to reuse: 44 px minimum tap targets, safe-area insets, `overflow-x: clip`, theme classes `.neon-card` / `.btn-primary` / `.btn-ghost`, palette (`#2a1a0e` browns, `#e8c27a` amber, `#ff9aa6` neon pink, `#bfe8b8` cash green), and `asset()` (`src/lib/asset.ts`) for every public-asset path — never a literal `/art/…`.

| Zone | What already exists and is reusable |
|---|---|
| **World Map / Dispatch** | Fully working. Route `/map` (`WorldMapScreen` → `TerritoryMap` + `DrawnMap` on `map.webp` 1280×853, pins at `%` coords in `config.ts`, red string, `NodeSheet` bottom sheet with Scout/Station/Bake actions, `ChecklistPanel` Landmark Board). Reached from the Garage by the "Head to the Map" button and from order cards via `/map?node=<id>`. State: `scouted`, `regularLocations`, `workers`, `checklistProgress` (all in `store.ts`/`engine.ts`). |
| **Aquarium Wall** | **Nothing.** No state, no route, no fish art, no system. Bible §10: "Glass Palace: shelved as a possible aquarium/fish expansion." The only tanks in the project are incidental background detail in `garage-interior.webp` (glass tanks on a blue tarp) and a catalogued-but-unwired v2 image — background clutter, not a system. |
| **Hard Rubbish Display** | Partial. The only find that exists is the speaker: `speakerFound` boolean in `GameState`, +$3/day collected in `endDay`, shown as one line in the cash box. Hard Rubbish 01's node art (`art/locations/hard-rubbish.webp`, 391 KB) is wired to its node sheet. No collection state, no display-selection state, no other finds. |
| **Desk** | Working, as a section inside GarageScreen (`data-testid="garage-desk"`): kept resumes, Hire buttons (`engine.hireWorker`), payroll list, hiring-shift launcher gated by `engine.canStartShift` (2 AP, 1/day). The resume-swipe minigame lives at `/minigames/hiring` (`HiringPileGame`, `onShiftEnd` → `engine.settleShift` → Desk). State: `keptResumes`, `workers`, `resumePile`, `shiftsToday`, `nextResumeId`. Missing: the bible §9 Desk's ledger/profile-stats panel — no such UI exists anywhere. |
| **Ingredients / Wholesaler** | Function exists, identity doesn't. The word "Wholesaler" appears **nowhere** in `src/` or `docs/` — buying is two inline buttons in GarageScreen calling `engine.buySalt` / `engine.buyFlour` (0 AP; salt 30 g/$5, cap 200 g; flour 1 kg/$4, cap 25 kg; all TUNABLE in `config.ts`). Stock display (salt/flour/cash/AP) is the existing "Stock & cash" section. Bible §9: Wholesaler is a Home Base tab, not a map node. No catalog, no tab, no route. |
| **Oven / Workbench** | Partial. No Oven screen or route — the word "Oven" appears in no screen/component/game file, only in an art filename. Baking is reached from order cards ("Bake it" → `/minigames/flour?order=<id>` or `/minigames/salt?order=<id>`) and from map node sheets ("Bake the order here"). Both minigames exist and settle through `engine.settleOrder`. Missing: any Oven hub that lists today's pending orders and offers the right minigame per order. Also missing (bible §9, gated behind the unbuilt shelving upgrade): the flour-bricking minigame. |

Reusable patterns beyond the zones: the `NodeSheet` bottom sheet (the established mobile full-screen-panel pattern — tap a destination, sheet opens, obvious return), the minigames' existing "Back to Garage" return labels (flour, salt, hiring all have them in order mode), the `Gaz` avatar crop (`SheetCrop` in GarageScreen), `NodeGlyph` inline-SVG node icons (the precedent for code-drawn zone icons), and `GarageDoorTransition`/`LaunchSequence` (untouchable — see §4).

## 2. What is missing — per zone

- **Map / Dispatch:** only a return path. `/map` links back to the **Menu** ("← Back to the Menu"); it does not render the `Hud` and has no "back to the garage" route. The garage→map→garage round trip currently goes via the Menu. The zone needs a garage return added.
- **Aquarium Wall:** everything. No state fields, no route, no panel, no art, no rules — and the bible shelves it, so the only honest treatment is a visibly inactive placeholder. Nothing may be invented: no species, acquisition, care, costs, effects, or capacity.
- **Hard Rubbish Display:** a display-collection system. No state for owned finds or selected display items (only the speaker boolean), no display slots, no shelving-upgrade state (bible §9: two pieces combine into shelving → inventory capacity + flour-bricking minigame — recorded, unbuilt), no scale or walkie-talkies (bible-recorded finds, unbuilt). The zone can show the speaker when found plus empty shelves; it must not imply other finds exist.
- **Desk:** the ledger/profile-stats panel (bible §9). The resume/hiring half is real; the ledger half is not.
- **Ingredients / Wholesaler:** a Wholesaler identity — a tab/panel reusing the existing `buySalt`/`buyFlour` engine calls and the stock display. No new buying logic is needed or wanted. No cosmetic shop exists and none should be added (per the brief).
- **Oven / Workbench:** an Oven hub panel — today's pending orders with one-tap entry to the correct minigame in order mode, reusing the existing navigation and settlement (no second settlement path). No new minigame in this pass.
- **Reference images:** the attached garage images (see §0). Also still open from before: Tony/Nigel portraits, the garage-cat decision (#14), canonical Cat/Gaz sprite sheets (JPG checkerboard, no real transparency — `cat-character.webp`, Cat's full-body art, exists but is wired nowhere; it has a hot-pink background, so it can't be dropped into a scene without background removal or a framed-poster treatment).

## 3. Proposed segmented-garage structure

**One room, six fixed footprints.** Build the room as a single code-drawn scene (inline SVG + CSS, zero new raster files) in a new component (e.g. `src/components/GarageRoom.tsx`) that replaces the current photo-backdrop + vertical stack as the GarageScreen's top section, while the existing day-loop sections below it stay wired exactly as they are. Define the six zone rects as `%` coordinates in a config (same pattern as `LocationDef.map` pin positions) so footprints stay fixed while each zone's own screen evolves independently.

Suggested arrangement (back wall at the top of the scene, floor toward the viewer — a slightly angled top-down read, not a literal isometric projection, so it stays legible at 360 px):

- **Back wall, left — Aquarium Wall (placeholder):** a wall of empty/covered tanks, dimmed, labelled "Glass Palace — not yet" with a "shelved" tag. Non-interactive (`aria-disabled`, no tap handler, no fake button). Do not draw fish.
- **Back wall, centre-right — World Map / Dispatch:** a corkboard echoing the map's visual language (red string, pins — reuse `NodeGlyph` motifs). Tap → `/map`. Live badge: count of pending orders.
- **Left floor — Hard Rubbish Display:** shelves. Shows the speaker (small SVG speaker glyph) only when `speakerFound` is true, otherwise visibly empty shelves with a "Finds go here" label. Tap → a small panel listing the speaker (when found) and stating plainly that no other finds exist yet. No invented items, no slot count locked in.
- **Right floor — Desk:** desk with papers + resume folder. Tap → the existing Desk section (scroll to it / expand it in place) with its Hire buttons and the hiring-shift launcher; the shift itself still goes to `/minigames/hiring`. A "Ledger — not yet" line marks the missing half.
- **Front, left — Ingredients / Wholesaler:** shelves with salt tub + flour sacks and a price board (30 g salt $5 · 1 kg flour $4, from config, not hardcoded). Tap → a Wholesaler panel reusing `buySalt`/`buyFlour` and the stock display. This is the bible §9 Home Base tab, finally given a place.
- **Front, right — Oven / Workbench:** oven + workbench with flour sacks (visual echo of `garage-interior-oven.webp`). Tap → an Oven panel listing today's pending orders, each with its existing "Bake it" navigation to the correct minigame in order mode. No baking happens in the panel itself.

**Below the room** (unchanged behaviour, just re-homed): the Gaz card with the idle line, Today's orders list, and End Day stay as the day-loop strip — orders are the loop, not a zone, and shouldn't be hidden behind a tap. The cat-tip button stays fixed bottom-right as now.

**Mobile / desktop:** the room is one fixed-aspect scene (`aspect-ratio` ~4:3 on phones, wider on desktop) with each zone a real `<button>` of ≥44 px (zones are large floor/wall areas, so this is easy; add visible labels + a small caption under each zone so no destination needs exploration). On phones, tapping a zone opens a full-screen panel in the `NodeSheet` pattern with a clear "← Back to the garage" that returns to `/garage` (same pattern as the minigames' "Back to Garage"). On desktop the same panels can dock beside the room; the room itself just scales. Keep the sticky `Hud` on top and the existing `max-w-md` → `lg:max-w-4xl` shell.

**What not to lock in this pass** (per the brief): room dimensions, display-slot count, fish capacity, decoration limits, aquarium progression, any new economy. The zone-rect config + per-zone panels are the structure; the numbers stay TUNABLE or absent.

## 4. Risks to existing behaviour that must be preserved

1. **The Garage is the hub — every day-loop action lives in `GarageScreen.tsx`.** Orders, Desk/hiring, buying, End Day, day summary, speaker income line. A rewrite must keep the same engine calls (`todaysOrders`, `buySalt`, `buyFlour`, `endDay`, `hireWorker`, `canStartShift`) and the same `data-testid` anchors (`garage`, `gaz-card`, `garage-inventory`, `garage-map`, `garage-buy-salt`, `garage-buy-flour`, `garage-end-day`, `garage-orders`, `garage-desk`, `garage-cat`, `day-summary`, `garage-flash`) — no component tests cover the Garage, so these testids are the manual-check anchors.
2. **Onboarding is wired to the current layout.** `src/game/onboarding.ts` is a 2-step draft whose targets are `inventory` and `map` element refs in GarageScreen. If those sections move into zones, the steps must be re-pointed (Inventory → Wholesaler zone, Map → Dispatch zone) or the walkthrough will scroll to nothing. The copy is a draft stub anyway — re-point, don't rewrite.
3. **Save-shape validation.** `isValidGameState` in `store.ts` is a strict shape check and `parseStoredSave` merges over `initialGameState`. Any new state (e.g. display-selection) must be added to `GameState`, `initialGameState`, `freshState`, and the validator together, or older saves will be treated as corrupt and reset to day 1. The `.baked.json` v2 envelope wraps the same shape, so it follows automatically if the shape change is done in one place.
4. **Do not touch the entry flow.** `LaunchSequence` (video → garage ext → logo → Menu), the Menu door (`garage-title.webp` + `GarageDoorTransition` → `/garage`), and the `hasProgress` launch-skip in `App.tsx` are all verified behaviour. The redesign starts at `/garage`, after the door.
5. **Buying is 0 AP and engine-owned.** A Wholesaler panel must call the existing engine functions, not re-implement buying; the caps/prices live in `config.ts` as TUNABLEs.
6. **No fake interactions.** The two placeholder zones (Aquarium, and the empty Hard Rubbish shelves / missing ledger) must read as inactive. The map zone and Oven zone must not invent destinations — they navigate to routes that exist (`/map`, `/minigames/flour?order=`, `/minigames/salt?order=`).
7. **Asset budget.** Adding any new raster art would push the already-over-budget 4.4 MB `dist/` further over. SVG/CSS only for the scene; keep the existing `garage-interior.webp` backdrop question open — the photo is an eye-level exterior shot and will clash with a top-down SVG room, so the implementation should decide whether the room stands alone or the photo is dropped from the Garage (it is still used by the launch/door context elsewhere).
8. **Verification bar for the implementation pass:** `npm run lint`, `npm test` (70/70 today), `npm run build` — plus a real browser check of the room at 360 px (tap targets, panel return path) and on desktop, which has never happened for any Garage change yet.
