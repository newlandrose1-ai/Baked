# Inventory — where every supplied piece went

Assembled 8 Dec 2026 from the uploads in `~/workspace/user/files/`.
Originals are preserved untouched in `docs/incoming/` so anything here
can be diffed back. "Verbatim" means copied without changing logic;
"adapted" means the change is described in the file header.

## The bible

| Supplied | In this repo | Notes |
| --- | --- | --- |
| `Gaz_and_Cat_Presents__Baked.pdf` | `docs/bible/Gaz_and_Cat_Presents__Baked.pdf` | Updated Game Bible, source of truth. Design more mature than verified implementation (§13). |

## Screens — the Abacus / Lovable pieces

| Supplied | In this repo | Notes |
| --- | --- | --- |
| `GarageScreen.tsx.txt` | `src/screens/GarageScreen.tsx` | **Verbatim.** React Router (`react-router-dom`), imports `../components/Hud.tsx`, `../game/config.ts`, `../game/engine.ts`, `../game/onboarding.ts`, `../game/store.ts`. All four of those modules were missing — stubs created, see below. References art `/art/gaz.webp`, `/art/cat.webp`, `/art/garage-interior.webp` — not supplied. |
| `Menu.tsx` | `src/screens/Menu.tsx` | **Rebuilt 8 Dec 2026 (drawn-map pass).** Was a TanStack Router file route for `/`; route wrapper + head meta removed, component exported as `MenuScreen`. The supplied version was a bakery-table picture with invisible plate buttons (placeholder positions) and a stub image. Now the closed-garage title scene: the door with BAKED painted on it (`garage-title.webp`) fills the screen and is the way in — tapping it plays the door-open transition into the Garage. Save format (`.baked.json`), settings, flour-burst/dust effects kept. No longer imports the menu-art stub. |
| `World_Map.tsx` | `src/screens/WorldMap.tsx` | **Adapted.** Was also a TanStack Router file route for `/` — the same `/` Menu claimed. Now lives at `/map`. Imports `@/components/map/TerritoryMap` and `@/lib/map/portraits` — both stubs. Header says "District register · 13 locations" — conflicts with the bible's five West locations; see OPEN-QUESTIONS. |
| `Start_up_VFX.tsx` | `docs/incoming/start-up-vfx/Start_up_VFX.tsx` (original only) | **Not routed.** A Lovable blank-page placeholder (`data-lovable-blank-page-placeholder="REMOVE_THIS"`, cdn.gpteng.co image) with a comment "Replace this placeholder. See ./README.md for routing conventions." No VFX in it. Parked as reference; do not treat as a screen. |

## Minigames

### Flour Pouring — `Flour_Pouring_0_sxcq.zip` (11 MB, 38 files)

A complete standalone AI Studio Vite app. Copied verbatim into
`src/minigames/flour-pouring/`, except `App.tsx` → `FlourPouringGame.tsx`
(function renamed only) and `index.html` → `docs/incoming/flour-pouring/`
(the 124 KB file is mostly inline styles for the standalone page).

- Logic: `minigame/{FlourPouringEngine, rules, types, presets, usePourInput}.ts`
- UI: `components/{ScaleVesselCanvas, ResultPanel}.tsx`, `audio/soundEngine.ts`
- Rules as supplied: `evaluatePour()` / `calculateImpliedEconomy()` are
  pure — they never mutate money/trust/AP/inventory. Presets are
  ±8% / ±5% / ±2.5% (250 g / 500 g / 750 g). **That is not the bible's
  ±7.5% green band** — see OPEN-QUESTIONS.
- No tests in the zip. Its CHANGELOG says "Verified in-browser via
  structural and static checks only. Builds and tests were not run."

### Salt Bagging — `Salt_Bagging_1_6uka.zip` (12 MB, 55 files)

A complete standalone AI Studio Vite app. Copied verbatim into
`src/minigames/salt-bagging/`, except `App.tsx` → `SaltBaggingGame.tsx`.

- Logic: `saltBagging/{SaltBaggingController, FulfillmentManager, CustomerOrder, Modifiers, SaltPiece, trayPhysics}.ts`
- UI: `components/{BenchDrawer, PhysicalSaltTray, SaltPieceIcon, ToleranceGauge}.tsx`,
  `hooks/useBaggingHaptics.ts`, `utils/tactileSound.ts`
- `FulfillmentManager` **does** settle: one settlement per order,
  inventory deducted, fixed-price revenue added, receipt returned,
  trust explicitly deferred. This is the closest thing to the bible's
  "single settlement owner" — but it only covers Salt Bagging.
- Sample orders use 10% / 8% / 15% tolerance. **Not the bible's ±7.5%.**
- Tests: 6 files using `node:test` + `node:assert` (not Vitest).
  Run with `npm test`. The zips shipped no test runner at all.
- Includes a stray `.aistudio/artifacts/brain/.../.tempmediaStorage/`
  image — not copied; it is build-tool debris, not a game asset.

### Hiring Pile — `Hiring_Pile_Build_Kit.md` (59 KB)

A Google AI Studio **build kit**, not a built game. It contains a prompt,
starter files, and a working single-file `reference.html`.

- Extracted verbatim into `src/minigames/hiring-pile/`:
  `types.ts`, `resumes.ts`, `audio.ts`, `effects.ts`, `swipe.ts`,
  `useShift.ts`, `ResumeCard.tsx`, `hiring-pile.css`.
- `reference.html` → `docs/incoming/hiring-pile/reference.html`
  (reference only — do not ship it as the game).
- **New in this repo:** `HiringPileGame.tsx` — the missing App the kit
  tells the builder to write (start → 10 s play → report), wired
  exactly as the kit instructs, with `onShiftEnd(report)` handing
  the kept pool to the parent. Layout classes it needs that were only
  in `reference.html` were appended to `hiring-pile.css` and marked.
- Pricing is deliberately loose (8% gems, 8% duds, 18% wildcards);
  that is the kit's design, not a bug.

## Hiring Pile v2 — 8 Dec 2026 (evening)

Hamish supplied a new AI Studio export,
`docs/incoming/hiring-pile-v2/hiring-pile_2_ivep.zip` (25.8 MB).
Original preserved untouched; the v2 source was merged into
`src/minigames/hiring-pile/`, not kept as a second app.

**What v2 changed vs v1 in the repo** (file-by-file diff):

- `types.ts`: `Resume` gains `summary` (one-sentence bio) and
  optional `sealed` (rare high-skill dossier in a pull-string
  cover); `ShiftReport` gains `day` and `remaining`. Game
  adaptation: `remainingPile?: Resume[]` added, so the engine can
  persist the unreviewed remainder.
- `resumes.ts`: `SUMMARIES_BY_SKILL` (5 deadpan bios per skill
  level); sealed dossiers (skill 5 sealed 85%, skill 4 35%);
  `efficiencyRatio`, `isTopTenEfficiency` (ratio ≥ 0.085),
  `isExpensiveResume` (rate ≥ $130). Pricing/skill rolls
  unchanged. Game adaptation: `createResumeFactory(startId?)` so
  the engine can mint ids from the store counter.
- `audio.ts`: intensity-scaled `toss(intensity)` / `keep(intensity)`,
  new `holyChoir`, `katanaSlice`, `sleeveSlide`, `unseal`; master
  gain 0.9 → 0.92.
- `effects.ts`: multi-stage crumple (facet shading, paper specks),
  new `playKatanaSlice` and `playClearFolderSlide`, `playStamp`
  takes `{ expensive, intensity }`, anime symbols.
- `swipe.ts`: `data-no-swipe="true"` guard so the sealed-cover
  pull-string does not trigger a swipe.
- `useShift.ts`: 20-second shifts (was 10 s); finite
  day-accumulating pile (day 1 starts with 7; each day adds 3–5;
  unreviewed resumes stay; 1 shift per day via `playedToday`).
  Game adaptation: `initialPile?: Resume[]` option (the engine
  owns the pile) and the report now carries `remainingPile`.
  The hook's `advanceDay` is never called in-game.
- `ResumeCard.tsx`: star pips instead of flour sacks (`Sack =
  StarPip` kept for compatibility); sealed cover with pull-string
  (pointer drag, keyboard, haptic); skill-based card defects;
  `CrudePhoto` sketched portrait for 5-star resumes (generic,
  seeded by resume id — not a real person's portrait); summary line.
- `App.tsx` → adapted into `HiringPileGame.tsx`: full desk-world
  scene (folder start with peek sheets, combo counter, desk
  recoil, A4 prop, katana/choir/stamp effects, sound toggle).
  The "+1d" test button and the report "Next Day" button were
  REMOVED — advancing days inside the minigame would bypass the
  engine's `endDay`. Both are "Back to Garage" now.
- `hiring-pile.css` ← v2's `hiring-pile.css` (card/effects) plus
  the desk-scene rules from v2's `index.css`, minus v2's globals
  (`body` rule, button/`:focus-visible` resets — the unified app
  owns those in `src/index.css`) and minus v2's standalone
  scaffolding (`index.html`, `main.tsx`, `vite.config.ts`,
  `package.json`, `@google/genai` / `express` / `dotenv` —
  not reintroduced). The room backdrop URL was re-pointed to
  `/art/garage-interior-2.webp`. The old v1 layout classes
  (`.game` / `.screen` / `.primary` …) are gone with the old wrapper.
- Fonts: v2's typewriter faces (Special Elite, IBM Plex Mono/Sans)
  are now loaded in `index.html` — the build kit's documented
  `<head>` step, which v1 never did.

**Shift economy (engine, not UI):** `config.ts` TUNABLEs
`SHIFT_AP_COST = 2`, `SHIFTS_PER_DAY = 1`,
`SHIFT_DURATION_MS = 20_000`, `PILE_START = 7`,
`PILE_DAILY_MIN = 3`, `PILE_DAILY_MAX = 5`. `engine.canStartShift`
/ `startShift` / `settleShift`; `endDay` resets the allowance and
tops the pile up. Store holds `shiftsToday`, `resumePile`,
`nextResumeId`. Recruit Location's sheet offers the shift when
scouted (same gate). See docs/AUDIT.md (v2 section) and
docs/OPEN-QUESTIONS.md (Recruit Location resolved).

**Art in the zip:** catalogued in `docs/art/ART.md` ("Hiring Pile
v2 art"). Wired in: Hard Rubbish image as the node's sheet image,
Garage Interior 2 as the desk scene's room backdrop, Wesley sheet
(DEFAULT portrait crop) as the map pin portrait. The rest is
catalogued only; two files were md5 duplicates and skipped.

## Shared scaffolding — the two zips were identical

Both zips shipped the same `package.json` (name `react-example`,
React 19, Vite 8, Tailwind 4, `@google/genai`, `express`, `dotenv`,
`motion`), the same `vite.config.ts`, `tsconfig.json`, `.gitignore`,
`.npmrc`, `netlify.toml`, `.github/workflows/ci.yml` and README.
There was never a reason for two apps — they were merged into one
here. Dropped as unused (nothing in either `src/` imports them):
`@google/genai`, `express`, `dotenv`, `motion`. Kept: React, Vite,
Tailwind, lucide-react. Added: `react-router-dom` (GarageScreen's
router), `tsx` (to run the Salt tests).

## Shared art — deduplicated, then removed (8 Dec 2026 repo audit)

Both zips shipped the same AI Studio images under
`public/assets/aistudio/`. Three files are byte-identical across the
zips; together there are 5 unique PNGs (~14 MB), now in
`public/assets/aistudio/` once. **Nothing in either `src/` references
them** — they are unused by the prototypes as supplied. Do not assume
any of them is menu art, a character sheet, or a garage background
until Hamish says so.

**Removed 8 Dec 2026 (fourth audit):** all 5 PNGs were deleted —
unreferenced, unidentified, and ~14 MB of the repo and of every
playtest zip. They are recoverable from the two source zips, which
still exist in `~/workspace/user/files/` (`Flour_Pouring_0_sxcq.zip`,
`Salt_Bagging_1_6uka.zip`). If Hamish later identifies one as menu
art or a character sheet, it comes back from there.

## Missing — not in the uploads

These are referenced by supplied code but were not supplied. Stubs
exist in this repo and are labelled STUB in their file headers.
Do not ship a stub as if it were the real system.

| Missing module | Referenced by | Stub in this repo |
| --- | --- | --- |
| `src/game/config.ts` | GarageScreen | Yes — bible starting kit + placeholders |
| `src/game/engine.ts` (`buySalt`, `todaysOrders`) | GarageScreen | **Rebuilt 8 Dec 2026 (audit)** — now the single settlement owner (`settleOrder`) plus the day loop (`endDay`), scouting, hiring and stationing. See docs/AUDIT.md. |
| `src/game/store.ts` (`store`, `useStore`) | GarageScreen | **Rebuilt 8 Dec 2026 (audit)** — orders, loyalty, tells, scouted locations, workers, kept resumes, day summary, localStorage save (`baked-save-v1`). |
| `src/game/onboarding.ts` | GarageScreen | Yes — 2-step draft, not the real copy |
| `src/components/Hud.tsx` | GarageScreen | Yes — minimal day/cash/salt/AP bar |
| `src/lib/menu-config.ts` | Menu.tsx | Yes — save format real, plate boxes placeholder |
| `src/lib/map/portraits.ts` | World_Map.tsx | Yes — empty record |
| `src/components/map/TerritoryMap.tsx` | World_Map.tsx | Yes — lists bible's five West locations |
| Menu art (`menu-ui.png`) | Menu.tsx | Stub JSON pointing at a prototype image — **deleted 8 Dec 2026 (repo audit)**: the Menu was rebuilt around the garage door and nothing referenced the stub. The menu art itself was never supplied. |
| Character sheets (`gaz.webp`, `cat.webp`) | GarageScreen | **Partly supplied 8 Dec 2026** — see `docs/art/ART.md`. Gaz sheet supplied (`Gaz.png`, 1536×1024) and wired in with a measured crop. The garage cat animal sheet (`cat.webp`) is still missing; `Cat_lock.jpg` is Cat the character, not the animal. |
| Garage interior (`garage-interior.webp`) | GarageScreen | **Supplied 8 Dec 2026** — `Garage_Ext.jpg`, wired in as `public/art/garage-interior.webp`. Four more garage views also supplied; see `docs/art/ART.md`. |
| Global CSS for `btn-primary`, `neon-card`, `fade-in`, `bg-background`, etc. | GarageScreen, Menu | Minimal placeholders in `src/index.css` |
| `Start_up_VFX` real implementation | — | None — placeholder only, see above |
| Any save/persistence system | Menu (`.baked.json` in/out) | File download/upload only, as supplied |

## Second art batch — 8 Dec 2026, 18:20

See `docs/art/ART.md` for the full catalogue. In short: a 6 s
Grey.Filter intro video (640×360 VP9, no audio — but it names "The
New Baseline Velocity", not Baked, so it is stored, not wired in);
a 4-panel Gaz motorbike-start sting; three Cat pose sheets
(6/10/12 poses) and three Gaz pose sheets (8/9/16 poses), all
1024×1024 JPGs with a checkerboard baked in rather than real
transparency; and a bearded man with glasses and a green duffel bag — identified
by Hamish as Wesley, one of the starting regulars, now
`characters/wesley.webp` and wired into the Map portraits
(`src/lib/map/portraits.ts`).
A skippable `src/components/StingOverlay.tsx` player was added but
is not wired into navigation yet.

## Drawn map art — 8 Dec 2026, 19:13

Hamish supplied the hand-drawn map (parchment town, river,
bakery with a bread icon bottom-centre, red pins and string).
Stored as `public/art/map.webp` (1280×853 WebP, 334 KB);
original preserved at `docs/incoming/art/world-map-supplied.webp`.
Wired in as the map surface (`src/components/map/DrawnMap.tsx`):
pins at % coordinates in `src/game/config.ts`, red string from
Home Base to claimed nodes. This is the first supplied art to
land in-game as a drawn surface rather than a backdrop.

## Removed in the 8 Dec 2026 repo audit (fourth audit)

Every removal was verified unused by searching for references
(imports, routes, config, docs) — not by hunch. See docs/AUDIT.md
for the full table.

- `src/game/settlement.ts` — dead file: a comment plus one
  interface (`UnifiedSettlement`) nothing imported. The settlement
  owner is `engine.settleOrder`.
- `src/minigames/flour-pouring/index.css` and
  `src/minigames/salt-bagging/index.css` — unimported standalone
  stylesheets; every rule already lived in `src/index.css`
  (`.font-display` comes from Tailwind's `@theme` entry — confirmed
  in the built CSS).
- `src/assets/` (whole directory) — the `menu-ui.png.asset.json`
  stub and its README; the Menu no longer imports the stub.
- `public/assets/aistudio/` (all 5 PNGs, ~14 MB) — unreferenced,
  unidentified prototype images; recoverable from the two source
  zips in `~/workspace/user/files/`.
- `docs/incoming/start-up-vfx/Start_up_VFX.tsx` — byte-identical
  duplicate of `docs/incoming/screens/Start_up_VFX.tsx.orig`
  (same md5); the `.orig` is kept.
- `MENU_ITEMS` + `MenuItem` in `src/lib/menu-config.ts` — dead
  exports; the Menu imports only the save format from that module.

Kept that looks like fluff: `src/components/StingOverlay.tsx`
(staged player for the pending sting decision, OPEN-QUESTIONS
#15); all sprite sheets, stings and un-wired art (decisions
pending — see docs/art/ART.md); everything in `docs/incoming/`
(provenance); `netlify.toml`, `.npmrc`, `.github/workflows/ci.yml`
(real config). `playtest/` is a local build artifact and is now
gitignored — never committed.

## Deliberately not copied

- `node_modules/`, `dist/`, lockfiles — none were in the zips.
- `.env.example` with `GEMINI_API_KEY` — the game needs no API key;
  a clean `.env.example` is not included. If a key is ever needed,
  add it then, don't resurrect the AI Studio one.
- Salt zip's `.aistudio/` debris (see above).
- The AI Studio README banners / app links — replaced by this repo's README.
