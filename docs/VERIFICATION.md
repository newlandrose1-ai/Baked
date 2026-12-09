# Verification

How to tell what is real in this repo, and what is not.

## What was checked while assembling (8 Dec 2026)

- Every supplied file was read or listed: the bible PDF, all four
  screen files, the Hiring Pile build kit (including extracting its
  8 starter files and reference.html and checking their sizes
  against the kit text), and both zips (file lists, package.json,
  vite config, tsconfig, rules, sample orders, test imports).
- The two zips' `package.json` / configs were confirmed identical;
  the 3 shared AI Studio PNGs were confirmed byte-identical by md5.
- Salt Bagging's tests were confirmed to use `node:test` /
  `node:assert` (not Vitest) — the zips shipped no test runner.
- Flour Pouring and Salt Bagging's `src/` were confirmed to import
  nothing from `@google/genai`, `express`, `dotenv` or `motion`.
- The Hiring Pile starter files were extracted by script and their
  contents spot-checked against the kit.

## What was NOT verified before this repo

Per the bible (§13) and the zips' own CHANGELOGs: the supplied
prototypes were "verified in-browser via structural and static checks
only. Builds and tests were not run." The salt prototype's build and
tests were not run, and a submission/recovery concern remains
documented in the bible (§6). Do not describe any of this as
playable or tested until the steps below pass from this repo.

## How to verify from here

```sh
npm install
npm run lint     # tsc --noEmit — must pass with no errors
npm test         # 61 tests: engine + Salt Bagging (node:test via tsx)
npm run build    # tsc --noEmit && vite build
npm run dev      # open each route in src/App.tsx and check it renders
```

Record the result (pass/fail, and the first failing error) in this
file or in the commit message — don't just say "it works".

## Verified from this repo — 8 Dec 2026

- `npm install` — 49 packages, no errors.
- `npm run lint` (`tsc --noEmit`) — **passes**. Two fixes were needed
  to get there, both recorded here because they change what the
  supplied code assumed:
  - The AI Studio `tsconfig.json` shipped without `"strict"`. With
    TS 5.9, that breaks narrowing of the Salt Bagging result unions
    (`ok: true` / `ok: false`), so `SaltBaggingGame.tsx` failed its
    own `npm run lint`. This repo enables `"strict": true`.
  - `tsconfig.json` only excluded `dist`, so `tsc` also typechecked
    the reference files in `docs/incoming/` (including the TanStack
    placeholder). `docs/` is now excluded.
  - One real type bug in this repo's own stub: `ActionResult` in
    `src/game/store.ts` allowed `reason: string | undefined`,
    which GarageScreen's flash state rejects. It is now a
    discriminated union (`ok: true` / `ok: false` with a required
    `reason` on failure).
- `npm test` — **41 / 41 tests pass** (node:test via tsx): 27 Salt
  Bagging plus 14 new engine tests (`src/game/engine.test.ts`)
  covering settlement, tells, scouting, day transition and hiring.
  Flour Pouring and Hiring Pile still have no tests of their own.
- `npm run build` — **passes** (`vite build`, 1712 modules, ~408 KB JS).
  One Vite warning fixed along the way: `__dirname` in vite.config.ts
  replaced with `import.meta.dirname`.
- `npm run dev` — **opened in a live browser on 9 Dec 2026.** The
  pass covered the launch sequence, title screen, garage onboarding,
  map, scouting, the location sheet and the Flour Pouring order
  handoff. Vite's forwarded-host validation was fixed in
  `vite.config.ts` so the sandbox preview could load.

## Vertical-slice audit — verified 8 Dec 2026

See `docs/AUDIT.md` for the full list. Verified in this pass:

- The day loop is real in code: orders generate, `settleOrder`
  applies money/inventory/loyalty/AP/tells exactly once (and
  refuses a second settlement of the same order — tested), scouting
  costs AP, `endDay` collects supply and worker output and starts
  a fresh day, and the store persists to localStorage.
- Flour and salt tolerances are aligned to the bible ±7.5%.
  One salt test asserted the old band edges and was updated.
- The minigames settle through the engine in order mode
  (`?order=<id>`); practice mode (no order) still works standalone.
- The full day is not yet browser-verified end to end. The live pass
  reached the first order minigame and confirmed the route handoff;
  automated tests cover settlement and the multi-day loop.

## Art — verified 8 Dec 2026

- All 8 uploaded images were checked for format and size (see
  `docs/art/ART.md`): 5 garage views at 1376×768 except the title
  shot at 5096×2704, Gaz sheet at 1536×1024, Cat and the sting at
  864×1152.
- Gaz's Default portrait rect was measured, not guessed, and the
  resulting 300×300 crop was checked visually — it is the Default
  face, not cut off.
- Converted to WebP (Gaz at quality 90, the rest at 82; title shot
  downscaled to 1920 px wide). Originals preserved in
  `docs/incoming/art/`.
- `Cat_lock.jpg` was deliberately NOT wired to `/art/cat.webp`:
  it is Cat the character, not the garage cat animal the screen
  expects. That mismatch is recorded, not hidden.

## Second batch — stings, sprites, intro video (8 Dec 2026, 18:20)

- All 8 images checked for format/size: sprite sheets all
  1024×1024; bike sting and unidentified man 864×1152.
- Intro video checked with ffprobe and 4 extracted frames
  (0 s, 2 s, 4 s, 5.9 s): 6.0 s, 640×360, VP9, no audio stream.
  It is a single "GREY.FILTER PRESENTS THE NEW BASELINE VELOCITY"
  title card — no Baked content. Not wired in; see OPEN-QUESTIONS #16.
- Sprite grids counted from the images themselves (Cat 6/10/12
  poses, Gaz 8/9/16 poses) and recorded in docs/art/ART.md.
- Confirmed the sheets have a checkerboard baked into the JPG,
  not an alpha channel — they cannot be used in-game as-is.
- `StingOverlay.tsx` is new code in this repo; it typechecks and
  builds, but has not been run in a browser and is not wired into
  any navigation yet.
- `IntroVideo.tsx` (added 8 Dec 2026) is wired into App.tsx and
  builds, but the intro-then-menu flow has not been checked in a
  browser yet — autoplay/skip behaviour needs a real run.
- `LaunchSequence.tsx` (added 8 Dec 2026) is wired into App.tsx
  (video → ext → logo → door-lift VFX → interior → Garage with
  onboarding) and builds, but the full sequence has not been
  watched through in a browser yet — timings, the door-lift
  animation and the landing on `/garage` all need a real run.

## GitHub push — 8 Dec 2026

- The repo is pushed to `newlandrose1-ai/Baked` (public) as 10
  batches, local commit `2fad5af` plus this file. 88 of the 89
  tracked text files are up; the push was verified file-by-file
  against the remote tree (README, engine, GarageScreen all
  confirmed present).
- NOT pushed: `.github/workflows/ci.yml`. The GitHub App connector
  returns 403 "Resource not accessible by integration" when
  creating a tree that contains a workflow file — GitHub does not
  let an app create `.github/workflows/*` through the API. Add it
  from the GitHub website or with a regular `git push` (it exists
  locally). Do not assume CI runs until it is there.
- NOT pushed: the 41 binary files (WebP art, intro video, bible
  PDF, incoming originals, ~26 MB). The connector only carries
  text. A clone of the GitHub repo will be missing all art until
  those go up another way (regular `git push` with a token).

## Map redesign — verified 8 Dec 2026

See `docs/AUDIT.md` ("Second audit"). Verified in this pass:

- `npm run lint` (`tsc --noEmit`) — **passes**.
- `npm test` — **48 / 48 tests pass** (node:test via tsx): 27 Salt
  Bagging plus 21 engine tests (`src/game/engine.test.ts`) — the
  original 14 plus 7 new ones covering the speaker find, the
  speaker's $3/day, AP-spent tracking, Tony Tell 1's three-location
  reveal (including that a fourth service reveals nothing more),
  checklist derivation, the endDay movement lines, and
  `setBakeryName`.
- `npm run build` — **passes** (`vite build`, 1715 modules,
  ~424 KB JS, ~63 KB CSS).
- New engine behaviour is covered by tests, not just eyeballed:
  scouting Hard Rubbish sets `speakerFound` and the message names
  the find; `endDay` pays the speaker bonus and names where each
  regular ended up; `checklistProgress` derives all four checklist
  rows from live state (no duplicated tracking).
- Still NOT browser-verified: the turf board, the bottom sheet,
  the claimed-stamp animation, the Landmark Board, the Garage
  order-location links and the Menu Start flow have not been
  watched in a browser. The logic is tested; the screens are not
  yet watched. Mobile layout (360 px, touch targets, safe areas)
  is by construction (44 px+ targets, bottom sheet, safe-area
  insets) — not yet checked on a real phone.

## Drawn-map pass — verified 8 Dec 2026

- `npm run lint` (`tsc --noEmit`) — **passes**.
- `npm test` — **55 / 55 tests pass** (node:test via tsx): 27 Salt
  Bagging plus 28 engine tests. Seven new engine tests cover the
  tells that worked but were untested: Wesley Tell 1 (free serve
  on the 30% proc), Wesley Tell 2 (loyalty gains doubled), Tony
  Tell 2 (both closeness tiers, +$6/+$4), Tony Tell 3 (0 AP at
  max loyalty), Nigel Tell 2 (loyalty never drops on a rejected
  under-green), Nigel Tell 3 (free location revealed on unlock),
  plus a map-pin sanity test (all 8 locations have % coordinates
  in range, ids unique, every regular's home location exists).
- `npm run build` — **passes** (`vite build`, ~430 KB JS).
- The drawn map art was checked: `public/art/map.webp` is
  1280×853 WebP, 334 KB; the original is preserved at
  `docs/incoming/art/world-map-supplied.webp`. Pin coordinates
  were placed by eye against the art (bakery bottom-centre,
  river top-left to bottom-right); the coordinate test above
  checks range and uniqueness only, not that a pin lands on
  the right building — that needs eyes on the art.
- The door transition was extracted, not duplicated:
  `GarageDoorTransition.tsx` holds the lift; `LaunchSequence.tsx`
  no longer contains its own copy. The Menu's door is a real
  `<button>`; the transition is skippable and reduced-motion
  safe by construction (see the component).
- Still NOT browser-verified: the drawn map, pin positions,
  pan container at 360 px, bottom sheet, door lift and the new
  Menu flow have not been watched in a browser or on a real
  phone. The logic is tested; the screens are not yet watched.

## Garage-door transition, second pass — 8 Dec 2026 (Muse, by hand)

- The lift now eases like a roller door (`cubic-bezier(.5,0,.85,.36)`),
  a shadow strip rides the door's bottom edge, and the interior
  brightens as the door rises (`door-light`). A short frame shudder
  at the start and a synthesised Web Audio rumble (clunk, slat
  scrape, seat thud — no audio files) play while it lifts; the
  rumble is silent when the player has sound effects off
  (`muted` prop from Menu settings) and under reduced motion.
- The Menu door now shows a pulsing TAP TO OPEN hint above the
  menu bar, so the door reads as the way in on first sight.
- `npm run lint`, `npm test` (55/55) and `npm run build` all pass
  with these changes.
- Browser check ATTEMPTED 8 Dec 2026 and BLOCKED, not failed: the
  dev server runs on this VM at 127.0.0.1:3000 and no browser here
  can reach it — the device browser and the cloud browser both
  refuse localhost outright, and three tunnel services
  (localhost.run, localtunnel, Cloudflare quick tunnels) are
  blocked or unresponsive in this environment. No screenshots of
  the Menu, the lift, the Garage or the map exist. The transition
  is verified by code + tests only. To watch it, open the game in
  a browser on the machine running the dev server, or serve the
  build from a reachable host.

## Hiring Pile v2 merge + mobile-first audit — verified 8 Dec 2026 (evening)

- `npm run lint` (`tsc --noEmit`) — **passes**.
- `npm test` — **61 / 61 tests pass** (node:test via tsx): 27 Salt
  Bagging plus 34 engine tests. Six new engine tests cover the
  shift economy and the full hiring loop: day-1 folder seeds 7
  resumes with unique ids; a shift costs 2 AP and runs once a day;
  a shift is refused when AP is short or the folder is empty;
  `settleShift` keeps resumes on the Desk and the remainder in the
  folder, deduped across repeat settlements; `endDay` resets the
  allowance and tops the folder up by 3–5 with fresh ids (bounded
  and collision-checked); end-to-end shift → kept pool → hire →
  station at the Recruit Location → produce at `endDay`.
- `npm run build` — **passes** (`vite build`, ~461 KB JS, ~92 KB
  CSS — up from ~432 KB, the desk scene and new effects).
- The v2 zip was diffed file-by-file against the repo before
  merging (see docs/INVENTORY.md); the three game adaptations
  (`remainingPile`, factory start id, hook `initialPile`) are
  marked in the files. The "+1d" / "Next Day" day-advance controls
  were removed, not adapted.
- Art from the zip was deduplicated by md5 first (one exact
  duplicate skipped, one byte-identical file inside the zip
  skipped). The Wesley DEFAULT crop was checked visually (full
  cap, full face, no header text, no neighbouring figure) before
  wiring it as the map pin portrait. The Hard Rubbish image and
  the garage-interior-2 backdrop are the renders v2's own scene
  and the location were built against.
- Mobile audit was done screen by screen against the real layouts
  at 360 px (see docs/AUDIT.md): Flour Pouring's header overflow,
  Salt's 40 px button, the Garage's three small targets, the Hud's
  wrong safe-area inset, and the shared dialog buttons were fixed;
  Menu, Map, NodeSheet, ResultPanel and the v2 desk scene were
  already at 44 px+ with safe-area insets and were left alone.
- Still NOT browser-verified: the desk scene, the shift flow, the
  Recruit Location sheet button, the Hard Rubbish sheet image, the
  Wesley pin crop at 32 px, and every mobile fix above have not
  been watched in a browser or on a real phone. The logic is
  tested; the screens are not yet watched. The browser check
  remains BLOCKED as before (no browser here can reach the dev
  server at 127.0.0.1:3000; tunnels blocked) — not failed, and
  not re-attempted for this pass.

## Known unverified items (do not claim otherwise)

- The full day has not been played through in a browser — the
  loop's logic is tested (61 tests), the screens are not watched.
- "Deployment 1" from the previous handover — not rechecked.
- Hiring Pile's new desk-scene wrapper — adapted from the v2 AI
  Studio build in this repo; not yet run in a browser.
- The remaining stub modules (menu-config plate boxes, portraits
  for Tony/Nigel) — they typecheck by design; they are not the real
  systems. `src/game/*`, Hud and TerritoryMap are no longer stubs.
- Menu art and the garage cat animal — files do not exist; the
  Menu now uses the garage-door art instead of the stub image,
  and the garage cat is a drawn silhouette glyph (not a broken
  image) until the animal art is supplied. Gaz's sheet and the
  garage interior ARE now in the repo (see below).
- The map now has drawn art (`public/art/map.webp`, 1280×853,
  supplied 8 Dec 2026) with pins and red-string connections —
  but pin positions were placed by eye against the art and have
  not been checked visually; a pin landing on the wrong building
  would only show up in a browser.

## Repo audit + vertical-slice strength check — verified 8 Dec 2026 (evening)

- `npm run lint` (`tsc --noEmit`) — **passes** (after the deletions
  and edits in this pass).
- `npm test` — **61 / 61 tests pass** (node:test via tsx): 27 Salt
  Bagging plus 34 engine tests. No tests were weakened or deleted.
- `npm run build` — **passes** (`vite build`, ~461 KB JS, ~92 KB CSS).
- Deletion safety was checked by reference search before removing
  anything (imports, routes, config, docs) — see docs/AUDIT.md.
  The two deleted minigame stylesheets were verified rule by rule:
  every selector and `@keyframes` from both already lives in
  `src/index.css`, and the built CSS was grepped to confirm
  `.font-display` (from Tailwind's `@theme --font-display`),
  `.text-paper` (new `--color-paper`), `.plate` (new rule),
  `.font-serif-baked` and `.piece-settle-in` are all present.
- The vertical slice was re-read end to end in code (engine,
  store, config, App, Garage, Map, NodeSheet, all three minigame
  order modes): day loop, settlement, scouting, hiring, endDay,
  save/load all hold; no new gaps found beyond the two small
  fixes in this pass (WorldMap header classes, Garage Desk copy).
- Secrets scan: grep for API keys, tokens and passwords across
  the repo (excluding node_modules and the lockfile) — clean; no
  `.env` files.
- Playtest package refreshed from the audited build (see
  `playtest/HOW-TO-PLAY.txt`): fresh `dist/` + all of `public/`
  (art, video, favicon) zipped as
  `Baked-playtest-2026-12-08.zip` (~4 MB, down from ~19 MB —
  the deleted aistudio images were most of the old zip).
- Still NOT browser-verified: the full day has not been played
  through in a browser or on a real phone. The browser check
  remains BLOCKED as before (no browser here can reach the dev
  server at 127.0.0.1:3000; tunnels blocked) — not failed, and
  not re-attempted for this pass. The `.font-display` / `.plate` /
  `.text-paper` fixes are confirmed in the built CSS only.

## Slice tightening — verified 8 Dec 2026 (evening)

- `npm run lint` (`tsc --noEmit`) — **passes**.
- `npm test` — **70 / 70 tests pass** (node:test via tsx): 27 Salt
  Bagging plus 43 engine tests (34 before + 9 new). No tests were
  weakened or deleted. The 9 new tests: save-shape validation
  (accept/reject), stored-save round-trip and corrupt cases,
  `hasProgress` (fresh vs played), `.baked.json` export/parse
  round-trip, refusal of v1/wrong-app/corrupt/damaged files,
  wrong-shaped settings falling back to defaults,
  `importGameState` applying a valid save and refusing a bad
  one without touching live state, and the Wesley Tell 3 unlock
  message naming the missing Instinct meter.
- `npm run build` — **passes** (`vite build`, ~463 KB JS, ~92 KB CSS).
- Save unification and launch skip were verified by the tests
  above, not by a browser run: the Menu's Load dialog wiring,
  the launch-sequence skip for a save with progress, and the
  corrupt-save reset path are code + test verified only.
- Still NOT browser-verified: same BLOCKED status as before —
  no browser here can reach the dev server; tunnels blocked.
  In particular nobody has watched a `.baked.json` download/
  upload round-trip, a returning-player launch skip, or a
  corrupt-save reset happen on a real phone.

## Base-path independence — verified 8 Dec 2026 (evening)

- `vite.config.ts` sets `base: './'`; `src/App.tsx` uses HashRouter
  (was BrowserRouter); `src/lib/asset.ts` (`asset()`) joins
  `import.meta.env.BASE_URL` with public-dir paths, and all 13
  root-absolute asset references in code go through it. No route
  path, gameplay value, TUNABLE, or bible value changed.
- `npm run lint` (`tsc --noEmit`) — **passes**.
- `npm test` — **70 / 70 tests pass** (unchanged). Under the node
  test runner `import.meta.env.BASE_URL` is undefined, so `asset()`
  falls back to `/` — the tests only need the path strings, they
  never load the assets.
- `npm run build` — **passes** (`vite build`, ~464 KB JS, ~92 KB CSS).
- Built-output check (not just source): `dist/index.html` references
  `./favicon.svg`, `./assets/index-*.js`, `./assets/index-*.css`;
  the built CSS backdrop is `url(../art/garage-interior-2.webp)`; the
  built JS contains the inlined `BASE_URL: './'` in the `asset()`
  helper and a `hashchange` listener with no `createBrowserHistory`.
  No root-absolute asset reference (`"/art/`, `"/video/`, `"/assets/`,
  `href="/`, `src="/`) remains anywhere in `dist/`.
- Subpath serving check: `dist/` copied under `/Baked/` on a local
  static server — index, JS, map/garage art, intro video and favicon
  all returned 200 at the `/Baked/…` URLs.
- Still NOT browser-verified: no browser here can reach a server
  (BLOCKED as before). Nobody has watched the game load from
  `/Baked/` (GitHub Pages) or confirmed the hash routes
  (`/#/garage`, `/#/map`) navigate on a real phone — the Pages URL
  itself is verified separately afterwards.

## Garage hub — verified 8 Dec 2026 (evening)

- `src/components/GarageRoom.tsx` (new): one SVG/CSS room,
  six zone rects from `GARAGE_ZONE_RECTS` in config.ts; zone
  buttons are real `<button>`s with visible labels + live
  captions; the Aquarium Wall is a non-interactive div
  (`aria-disabled`, no handler, no fish). Zero new raster files.
- `src/components/GarageZoneSheet.tsx` (new): generic bottom
  sheet in the NodeSheet pattern (backdrop + X + Escape +
  "← Back to the garage" footer). `src/components/GaragePanels.tsx`
  (new): Wholesaler (live stock + existing engine buy calls),
  Oven (pending orders → existing minigame routes), Hard Rubbish
  (speaker only when found, otherwise "Nothing on display yet").
- `src/screens/GarageScreen.tsx`: room at the top, day-loop
  strip below (Gaz, Stock & cash, orders, End Day, Desk);
  photo backdrop removed (room stands alone — see
  docs/ARCHITECTURE.md); old Actions grid removed, its testids
  moved with the actions (garage-map → Dispatch zone,
  garage-buy-salt/flour → Wholesaler panel buttons).
  Onboarding targets re-pointed to the Wholesaler/Dispatch zone
  buttons; copy untouched. No new game state.
- `src/screens/WorldMap.tsx`: "← Back to the Garage" link added
  beside "← Back to the Menu".
- `npm run lint` (`tsc --noEmit`) — **passes**.
- `npm test` — **70 / 70 tests pass** (unchanged, no tests
  weakened or deleted).
- `npm run build` — **passes** (`vite build`, ~480 KB JS, ~92 KB CSS).
- Built-output check: no root-absolute asset reference
  (`"/art/`, `"/video/`, `"/assets/`, `href="/`, `src="/`)
  anywhere in `dist/` — the base-path work survives this pass.
- Still NOT browser-verified: no browser here can reach a
  server (BLOCKED as before). Nobody has watched the room at
  360 px (tap targets, panel return path) or on desktop, or
  confirmed the map's new garage return on a real phone.

## Garage tabs — verified 8 Dec 2026 (evening)

First pass of the UX optimisation (spec: `docs/AUDIT-UX-2026-12-08.md`).

- `src/screens/GarageScreen.tsx`: Room | Today | Desk tabs
  (local `useState`, save shape untouched); "Stock & cash"
  deleted, its anchors moved to the Hud; "Gaz's Garage" header
  deleted (duplicated the Hud); dead `pb-28`/`pb-64` padding
  deleted; "Last night" is a collapsible section directly above
  End Day (collapsed by default); Desk zone switches to the Desk
  tab; onboarding forces the Room tab and zone taps are ignored
  during the walkthrough; "Skip Intro" is 44 px (was ~36 px).
- `src/components/Hud.tsx`: the single source for
  day/cash/salt/flour/AP — carries the `garage-inventory`,
  `garage-salt`, `garage-flour`, `garage-money` anchors now;
  numbers in JetBrains Mono, labels in the body face.
- `src/components/GarageRoom.tsx`: anime-isometric finish (cel
  shading, drop shadows, lamp + oven glow, thicker outlines);
  zone chips carry a border; same rects, labels, captions,
  interactions. Zero new raster files.
- `src/index.css`: `.pixel-bg` — faint 14 px pixel checker over
  a warm lamp glow, CSS only; the start of the shared
  page-background language.
- Tabs carry `garage-tab-room` / `garage-tab-today` /
  `garage-tab-desk` testids; all preserved anchors verified
  present (`garage`, `gaz-card`, `garage-inventory`,
  `garage-map`, `garage-end-day`, `garage-orders`,
  `garage-desk`, `garage-cat`, `day-summary`, `garage-flash`,
  `garage-buy-salt`, `garage-buy-flour`).
- `npm run lint` (`tsc --noEmit`) — **passes**.
- `npm test` — **70 / 70 tests pass** (unchanged, no tests
  weakened or deleted).
- `npm run build` — **passes** (`vite build`, ~480 KB JS, ~92 KB CSS).
- Built-output check: no root-absolute asset reference
  (`"/art/`, `"/video/`, `"/assets/`, `href="/`, `src="/`)
  anywhere in `dist/` — the base-path work survives this pass.
- Per-tab height estimates at 360 px wide / ~700 px usable
  viewport (estimated from code, NOT measured on a phone):
  - Room: Hud ~96 + tab bar ~54 + room 252 + caption ~28 +
    Gaz line ~56 + page padding ~44 ≈ **~530 px — fits**.
  - Today: Hud ~96 + tab bar ~54 + 3 order rows ~328 +
    "Last night" collapsed ~52 + End Day ~64 + padding ~44 ≈
    **~640 px collapsed — fits**; with "Last night" open
    (~+96 px) ≈ **~690 px — fits, just**; with the flash
    showing as well (~+40 px) ≈ **~730 px — over by ~30 px,
    recorded as a residual risk** (the flash is transient and
    the summary is user-invoked).
  - Desk: Hud ~96 + tab bar ~54 + Desk ~230 empty / ~410 with
    3 resumes + payroll + padding ~44 ≈ **~430 px empty,
    ~580 px with 3 resumes — fits**; ~700 px with a full
    folder (5 resumes) + payroll — borderline.
  - Desktop: the Room tab is capped at max-w-lg (~384 px tall
    room) instead of scaling to the full 4xl shell.
- Still NOT browser-verified: no browser here can reach a
  server (BLOCKED as before). The no-scroll claim, the tab
  heights above, and the panel return paths have never been
  watched on a real phone — the live Pages site is the route
  to a real check.

## Aquarium Wall (Fishtank) — 8 Dec 2026, evening

- `npm run lint` (`tsc --noEmit`) — **passes**.
- `npm test` — **70 / 70 pass** (unchanged, no tests weakened
  or deleted).
- `npm run build` — **passes** (JS 529.53 kB, gzip 159.72 kB;
  CSS 103 kB).
- Built-output check: no root-absolute asset reference
  (`"/art/`, `"/video/`, `"/assets/`, `href="/`, `src="/`)
  anywhere in `dist/`; no `aistudio` reference in the built
  output (the source's two JPGs were not copied — Baked's WebP
  equivalents are used through `asset()`). The aquarium code is
  present in the built JS (`baked-aquarium-tanks-v1` key,
  "Glass Palace" strings).
- Size impact: JS bundle ~480 KB → ~530 KB (+~50 KB), CSS
  ~92 KB → ~103 KB, dist still ~4.4 MB. New build warning: the
  single chunk is over 500 kB after minification — a lazy route
  split would fix it; recorded as a follow-up.
- Verified present: route `/minigames/aquarium`, testids
  `aquarium`, `aquarium-back`, `aquarium-sound`,
  `aquarium-backdrop`, `aquarium-reset`; the Garage zone
  `garage-zone-aquarium` is a button again with the caption
  "8 tanks · tap to visit"; `--font-display` resolves to
  Fraunces in the built CSS (the widget modal's display font).
- Still NOT browser-verified: the wall, its tank stack, the
  expanded modal and the zone tap have never been watched on a
  real phone — the live Pages site is the route to a real check.

## Visual-consistency + UI-win sweep — verified 8 Dec 2026 (evening)

- `npm run lint` (`tsc --noEmit`) — **passes**.
- `npm test` — **70 / 70 pass** (unchanged, no tests weakened
  or deleted).
- `npm run build` — **passes** (JS 528.86 kB, gzip 159.61 kB;
  CSS 102.25 kB, gzip 20.97 kB). The >500 kB single-chunk
  warning is pre-existing (lazy route split recorded as a
  follow-up, not done in this pass).
- Built-output checks on `dist/`: no root-absolute asset refs
  (`"/art/`, `"/video/`, `src="/`, `href="/`); no player-facing
  "Bread Dealer" (0 hits), "Returned Result Object" (0 hits),
  or "Prototype" in player strings — the single "Prototype" hit
  in the built JS is `Object.getPrototypeOf`/`Object.prototype`
  (framework internals); the two source hits are code comments.
- Verified in source: the typewriter font link is gone from
  `index.html`; `hiring-pile.css` points at Fraunces / JetBrains
  Mono / Plus Jakarta Sans; Flour order mode passes
  `EMPTY_MODIFIERS` to the engine (no modifier UI is rendered
  in order mode); `usePourInput` uses pointer capture and has no
  `onPointerLeave`; the Menu door image uses `.menu-door-img`
  (contain below a 6/5 aspect ratio, cover above); the painted
  BAKED bbox was measured from the actual WebP (x 410–1569 of
  1920, y 285–575 of 1019 — the contain threshold is ~1.14:1);
  no "Shelved" remains player-facing; every game screen renders
  the Hud.
- Still NOT browser-verified: the no-scroll claim per screen
  (Flour at 240 px canvas, Salt with the added Hud row, Hiring
  with the Hud, Garage tabs filling the viewport), the masthead
  fix at 360 px, the Flour reskin, the pour-input fix under a
  real finger, and the mid-shift exit — none of it has been
  watched on a real phone yet. The live Pages site is the route
  to a real check (this build has not been uploaded to gh-pages
  yet — neither has the aquarium build before it).

## War-room garage — 8 Dec 2026 (evening)

- **Verified in code/tests:** `npm run lint` passes; `npm test`
  75/75 (70 + 5 new `src/game/warRoom.test.ts` hotspot-geometry
  tests — all seven destinations present, every rect ≥44 px at
  360 px wide, all rects inside the image, no two rects
  overlap; no tests weakened or deleted, and no test referenced
  the removed tabs, so none was removed). `npm run build`
  passes. Built `dist/` has no root-absolute asset refs;
  `garage-war-room.webp` (235 KB, 1344×756) is in the bundle
  and referenced through `asset()`; the war-room hotspots are
  in the built JS. No stale references remain to `GarageRoom`,
  `GARAGE_ZONE_RECTS`, `GarageZoneId` or `garage-tab-*` in
  `src/`. The old SVG room file is deleted; the tab UI is gone.
- **Verified by reading (not by running):** the hotspot rects
  were measured by eye from the supplied art against the image
  as displayed (1344×756): oven on the brick oven, map on the
  radio-mast hill, aquarium on the glass tank, shop on the
  market stalls, menu on the roller door, collectibles on the
  couch corner, desk on the papers + dice. The hold/tap
  interaction was reasoned through the pointer-event code
  (pointerdown → 250 ms hold timer → pulse; pointerup →
  activate; trailing click swallowed by the activation flag,
  reset so a later keyboard Enter still works; sliding off
  cancels) but never exercised by a real finger.
- **Still NOT browser-verified:** hotspot positions on the
  image (a rect measured by eye can sit on the wrong feature),
  the hold-vs-tap feel under a real finger, the haptic pulse,
  the label-chip placement (top-row chips hang below the marker
  so they don't clip out of the image), the one-viewport claim
  for the whole garage (table + Gaz line + 3 order rows + End
  Day), the orders-strip compression (no visible location line),
  and the onboarding re-point to the hotspots. None of it has
  been watched on a real phone yet. The live Pages site is the
  route to a real check; this build has not been uploaded to
  gh-pages yet.

## Hero zoom + fast pour (8 Dec 2026, evening)

- **Verified by test + build:** lint passes; 86/86 tests (75 + 4
  new war-room/map framing tests + 7 new pour tests — the pour
  tests simulate the clock: rate doubles every 800 ms, a full
  hold on 500 g crosses the band top in ~2.5 s, a 100 ms tap
  pours ~6 g, feathering lands in the band, the rate caps at
  600 g/s); build passes; `dist/` has no root-absolute asset
  refs; the new strings ("Drag sideways to look around the
  table", "Feather it") and the 1.12 zoom scale are in the
  built JS.
- **Still NOT browser-verified:** the zoom feel under a real
  finger (does the 1.12× lean read as a bird's-eye hover, or
  just a wobble?), hotspot positions in the new pannable framing
  (the rects were measured against the full image; the window
  crops the top/bottom ~6% and the sides pan), the pan-vs-tap
  feel (does a drag across a hotspot ever navigate? does the
  10 px threshold feel right?), the map's new default framing
  (900 px surface centred on Home Base — is the first view the
  right one?), the one-viewport claim for the garage with the
  taller window (300 px image + Hud + Gaz line + 3 order rows
  + End Day ≈ 700 px on Day 1 by code estimate, ~750 px once
  "Last night" exists), and the pour speed feel (is 60 g/s
  doubling every 800 ms too fast to feather on a real phone,
  or still too slow?). None of it has been watched on a real
  phone yet. The live Pages site is the route to a real check;
  this build has not been uploaded to gh-pages yet.

## Continuous browser loop — 9 Dec 2026

- Opened the forwarded Vite preview in the sandbox browser and confirmed the Garage, Day 1 state, Desk profile, and ledger.
- Launched Wesley's order through the Flour Pouring route. Controlled pointer holds reached 481.6 g, inside the 462.5–537.5 g acceptance band.
- Submitted the order and verified the live settlement: $18 earned, 481.6 g flour consumed, loyalty 0 → 8, and heat 1 → 2. The order became settled and was removed from the pending bake actions.
- Returned to the Garage and verified the updated Hud: $68, 12.0 kg flour, 3 AP, and heat 2.
- Clicked End Day 1 → Day 2 and verified the live transition: $80 after Leopold's $12 supply, fresh Day 2 orders, AP reset to 6, and heat 7 after the two missed-order penalties. The Last night summary and day-transition messages rendered.
- No interaction was attempted from the minigame route to end the day; the only observed End Day control appeared after returning to `/garage`.

## Day 2 mechanics automated verification — 9 Dec 2026

- Focused command `node --import tsx --test src/game/engine.test.ts` passed **60/60** engine tests. This includes Day 2 order regeneration, AP reset, heat decay and missed-order penalties, Leopold's supply, speaker income, regular movement, ledger entries, and the three-day loop.
- Full command `npm test` passed **109/109** tests across engine mechanics, flour pouring, salt bagging, haptics, stings, portraits, war-room geometry, map framing, and pour timing.
- Repository was clean before the run and no test or source files changed during verification.

## Three-day ledger and heat transition audit — 9 Dec 2026

A deterministic Day 1–3 run was audited with scouting, purchasing, rest, five settlements, two partial day transitions, and one full Day 2 service day. The run produced 16 ledger entries and reached Day 4 with money $184, 11.0 kg flour, 0 g salt, 6 AP, heat 15, and loyalty of Wesley 36, Tony 19, and Nigel 7.

The audit passed sequential ledger IDs and sequence numbers, non-negative heat on every entry, continuous before/after chaining for money, flour, salt, AP, and heat, and final-state equality with the final ledger after-values. Loyalty was validated per customer because non-customer entries intentionally carry `0 → 0`; each customer's ledger chain matched the final GameState loyalty value. The transition types were `day-start`, `scout`, `buy`, `rest`, `settle`, `missed-regular`, and `day-end`. No inspection occurred because the deterministic run stayed below the inspection threshold.

## Day 4 Phase 1 implementation — 9 Dec 2026

Added deterministic Day 3 → Day 4 integration coverage in `src/game/engine.test.ts`. The fixture verifies a Day 3 settlement, Leopold's supply, the Hard Rubbish speaker income, stationed-worker net output, pending-order penalties, Day 4 order regeneration, AP reset, resume replenishment, and the complete global ledger chain. A separate deterministic case verifies the guaranteed inspection branch and cash-capped fine.

The new chain assertion exposed an existing inspection bookkeeping defect: after an inspection fine, the `day-end` entry used the pre-inspection cash as its `moneyBefore`, breaking the cash chain. The engine now records the inspection from the last committed ledger cash value and starts `day-end` from the post-inspection value. Gameplay outcomes are unchanged; only the ledger before/after values were corrected.

Verification passed: `node --import tsx --test src/game/engine.test.ts` **62/62**, `npm test` **111/111**, `npm run lint`, and `npm run build`. The build retains the existing Vite warning about a minified chunk over 500 kB.

## Day 4 Phase 2 implementation — 9 Dec 2026

Refactored ledger construction around a shared snapshot-based builder. Standard actions retain the existing delta API, while missed regulars, inspection, and day-end now provide explicit local before/after values through the same builder. Event boundaries, ledger fields, customer-scoped loyalty, and save shape are unchanged.

Verification passed: `node --import tsx --test src/game/engine.test.ts` **62/62**, `npm test` **111/111**, `npm run lint`, and `npm run build`. The build retains the existing Vite warning about a minified chunk over 500 kB.

## Ledger metadata — verified 9 Dec 2026

- `LedgerEntry` now accepts optional `orderId`, `locationId`, and `workerId` fields; older saves remain valid because the fields are additive and omitted when unavailable.
- Settlement and missed-order entries carry the source order ID and location ID; scouting entries carry the scouted location ID; hire entries carry the hired worker ID. No gameplay rules or event boundaries changed.
- Added focused engine coverage for all four metadata-producing paths and for loading a legacy ledger without the optional fields.
- `node --import tsx --test src/game/engine.test.ts` — **63 / 63 tests pass**.
- `npm run lint` — **passes** (`tsc --noEmit`).
- `npm test` — **112 / 112 tests pass**.
- `npm run build` — **passes** (`vite build`, 1729 modules). The existing Vite warning remains for a minified chunk over 500 kB.
- `git diff --check` — **passes**.

## Desk ledger metadata polish — verified 9 Dec 2026

- The Desk ledger now shows compact references for metadata-bearing entries: order ID, resolved location name, and worker ID. Legacy entries without metadata keep the original single-line presentation.
- References are derived from `LedgerEntry` and the shared `LOCATIONS` config; no duplicate gameplay state or new rules were introduced. The narrow-screen layout uses a truncated secondary line with the full reference available as a title.
- `npm run lint` — **passes** (`tsc --noEmit`).
- `npm test` — **112 / 112 tests pass**.
- `npm run build` — **passes** (`vite build`, 1729 modules). The existing Vite warning remains for a minified chunk over 500 kB.
- `git diff --check` — **passes**.

## Vite bundle split — verified 9 Dec 2026

- The previous production build emitted a single ~524 kB JavaScript entry chunk, triggering Vite's 500 kB warning. The cause was eager imports in `App.tsx` for every screen and all three minigames.
- `App.tsx` now lazy-loads route-level screens and minigames with React `lazy()` and wraps the route tree in `Suspense`. The initial entry is now ~289 kB; the largest deferred route chunk is the Salt Bagging game at ~62 kB.
- This is real code splitting rather than raising `chunkSizeWarningLimit`; Vite no longer emits the chunk-size warning.
- `npm run lint` — **passes** (`tsc --noEmit`).
- `npm test` — **112 / 112 tests pass**.
- `npm run build` — **passes** (`vite build`, 1730 modules) with no chunk-size warning.
- `git diff --check` — **passes**.

## Flour and salt minigame mobile polish — verified 9 Dec 2026

- Added a shared `minigame-dock` visual treatment so decisive actions stay readable in the mobile thumb zone and transition back to normal inline controls at wider breakpoints.
- Flour Pouring now uses the shared dock for its hold-to-pour and submit actions, preserves safe-area padding, reduces ticket padding on phones, adds explicit accessible action labels, and uses the same plaque hierarchy as the rest of the game.
- Salt Bagging keeps its existing two-tap inspection and bagging behavior, but its mobile dock now uses the shared treatment and both physical tray and bag pieces have visible keyboard focus rings.
- No settlement, tolerance, input, or minigame rules changed.
- `npm run lint` — **passes** (`tsc --noEmit`).
- `npm test` — **112 / 112 tests pass**.
- `npm run build` — **passes** (`vite build`, 1730 modules) with no chunk-size warning.
- `git diff --check` — **passes**.

## Minigame accessibility audit — verified 9 Dec 2026

- Audited the updated Flour Pouring and Salt Bagging controls in source and in the live forwarded Vite preview. Icon-only controls expose names through `aria-label` or visible text: Flour order info, sound toggle, pour, submit, and Salt sound toggle, Bench, close drawer, tray pieces, bag pieces, and submit actions.
- Flour practice presets expose `aria-pressed`; the live pour feedback and result transitions use polite atomic status semantics. Salt feedback uses a polite status region, and its Bench trigger exposes `aria-expanded` plus `aria-controls="bench-drawer"`.
- Salt tray and bag pieces remain real buttons with gram/type labels and visible keyboard focus rings. The Bench drawer has a labeled modal dialog, focuses its close button on open, closes on Escape, and closes from the backdrop. The close path now restores focus to the Bench trigger, and Tab/Shift+Tab are contained within the modal's enabled controls.
- Live smoke checks reached both minigame routes. The Salt drawer opened with the expected order, modifier, ledger, and close controls, then returned to the game surface through the labeled close button. The live browser tool did not provide a viewport-resize control, so a true 360 px browser run remains unverified; mobile sizing and safe-area behavior were checked in source and existing automated build output.
- The focus-management change is keyboard-only and does not alter gameplay, tolerance, input, settlement, ledger, or event-boundary rules.
- `npm run lint` — **passes**.
- `npm test` — **112 / 112 tests pass**.
- `npm run build` — **passes** (1730 modules) with no Vite chunk-size warning.
- `git diff --check` — **passes**.


### WCAG 2.2 criteria coverage for the audited minigames

This is a scoped implementation audit of Flour Pouring and Salt Bagging controls. It is not a claim of full WCAG conformance for the whole game. Criteria marked verified are supported by source inspection and the live smoke checks recorded above; they still need assistive-technology testing for a conformance claim.

| WCAG 2.2 criterion | Coverage and evidence | Status |
| --- | --- | --- |
| 1.1.1 Non-text content | Decorative icons and tray artwork are hidden or accompanied by button names. Physical salt pieces expose type and gram labels. The Flour canvas has a descriptive accessible label. | Implemented in audited controls; screen-reader pass still needed |
| 1.3.1 Info and relationships | Practice presets use `aria-pressed`; the Salt Bench trigger uses `aria-expanded` and `aria-controls`; the Bench dialog uses `aria-labelledby`; headings and landmark labels identify the main work areas. | Implemented and statically checked |
| 1.3.2 Meaningful sequence | Controls remain native buttons in DOM order. The mobile action docks keep pour/submit actions after the work surface and use CSS positioning without reordering the accessible sequence. | Source-verified |
| 1.4.3 Contrast (minimum) | The audit did not include measured contrast ratios for text, disabled states, focus indicators, or status colors. | Not fully verified |
| 1.4.11 Non-text contrast | Focus rings and control borders are present, including the shared amber focus outline, but their contrast against every adjacent color was not measured. | Partially implemented; measurement pending |
| 2.1.1 Keyboard | Native buttons support Enter/Space. Salt tray and bag pieces have keyboard focus styles. The Bench drawer supports Escape and contains Tab and Shift+Tab. | Implemented for audited controls; keyboard pass still needed |
| 2.1.2 No keyboard trap | The Salt Bench, Flour information sheet, map NodeSheet, aquarium tank modal, and Menu dialogs have intentional, bounded focus traps with Escape exits. The Garage onboarding overlay is a guided progression layer rather than a dismissible sheet and remains a separate follow-up. | Implemented for reviewed modals; keyboard pass still needed |
| 2.4.3 Focus order | Native control order follows the visual task order, and the Bench drawer starts at its close button. A complete keyboard walkthrough of both routes was not recorded. | Source-verified; live walkthrough pending |
| 2.4.6 Headings and labels | The minigames have named controls, section headings, dialog labels, and descriptive status text. | Implemented in audited controls |
| 2.4.7 Focus visible / 2.4.11 Focus not obscured | Shared focus-visible outlines and piece-level focus rings are present. The mobile dock uses safe-area padding, but focus visibility and obstruction were not checked on a real phone or with zoom. | Partially verified |
| 2.5.8 Target size (minimum) | Audited mobile actions use 44–52 px minimum dimensions, and physical salt hit areas use at least 48 px. | Source-verified; 360 px device check pending |
| 3.2.1 On focus | No audited control starts gameplay or changes state merely because it receives focus. | Source-verified |
| 3.3.2 Labels or instructions | Flour includes hold/release and submit instructions. Salt explains the two-tap inspection and bagging interaction. | Implemented in audited controls |
| 4.1.2 Name, role, value | Native buttons provide names and states; live controls expose pressed, expanded, disabled, and dialog relationships where applicable. | Implemented in audited controls; screen-reader pass still needed |
| 4.1.3 Status messages | Flour scale status and result banners, plus Salt feedback, use polite live-region semantics without moving focus. | Implemented and statically checked |

## Flour information-sheet focus management — verified 9 Dec 2026

- The shared `GarageZoneSheet` used by Flour now focuses its close control when opened, keeps Tab and Shift+Tab inside the modal, closes on Escape, and restores focus to the element that opened it after close. The existing backdrop and footer close actions remain available.
- This is a keyboard and assistive-technology navigation change only. It does not alter the order ticket, pouring input, tolerance, settlement, or navigation rules.
- `npm run lint` — **passes**.
- `npm test` — **112 / 112 tests pass**.
- `npm run build` — **passes** (1730 modules) with no Vite chunk-size warning.
- `git diff --check` — **passes**.

The remaining evidence needed before describing these routes as WCAG-conformant is a measured contrast check, a keyboard walkthrough at a 360 px viewport, and testing with at least one desktop screen reader and one mobile screen reader. The Garage onboarding overlay remains outside the modal focus-trap changes because it advances on its guided surface rather than behaving as a dismissible modal.


## Modal and sheet focus review — verified 9 Dec 2026

- Reviewed every `role="dialog"` implementation found under `src/`: the shared Flour `GarageZoneSheet`, map `NodeSheet`, aquarium `TankExpandedModal`, Salt `BenchDrawer`, Menu dialogs, and the Garage onboarding overlay.
- Added equivalent initial-focus, Tab/Shift+Tab containment, Escape handling, and focus restoration to `NodeSheet`, `TankExpandedModal`, and the Menu's New Bake, Load, and Settings dialogs. The existing Flour and Salt implementations retain the same behavior.
- The Menu focus sequence excludes its hidden file input, so opening Load focuses a visible dialog control. The map and aquarium modal close controls retain their existing visible labels and actions.
- The Garage onboarding overlay remains a guided progression layer. It advances from its surface and is not treated as a dismissible modal in this pass; its keyboard and focus model should be reviewed separately if onboarding is converted into a conventional dialog.
- No gameplay rules, settlement ownership, navigation destinations, or save-state fields changed.
- `npm run lint` — **passes**.
- `npm test` — **112 / 112 tests pass**.
- `npm run build` — **passes** (1730 modules) with no Vite chunk-size warning.
- `git diff --check` — **passes**.
