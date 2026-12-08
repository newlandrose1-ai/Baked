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
npm test         # Salt Bagging tests only (node:test via tsx)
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
- `npm run dev` — **not yet run in a browser.** Routes render
  according to the build only; open each route and check it visually
  before calling any screen "working".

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
- Still NOT browser-verified: the full day has not been played
  through in a browser. The logic is tested; the screens are not
  yet watched.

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

## Known unverified items (do not claim otherwise)

- The full day has not been played through in a browser — the
  loop's logic is tested (41 tests), the screens are not watched.
- "Deployment 1" from the previous handover — not rechecked.
- Hiring Pile's new `HiringPileGame.tsx` wrapper — written from the
  kit's instructions in this repo; not yet run in a browser.
- The remaining stub modules (menu-config plate boxes, portraits
  for Tony/Nigel) — they typecheck by design; they are not the real
  systems. `src/game/*`, Hud and TerritoryMap are no longer stubs.
- Menu art and the garage cat animal — files do not exist; the Menu
  still uses a stub image and the cat button will show a broken
  image until they are supplied. Gaz's sheet and the garage interior
  ARE now in the repo (see below).
- The map is an interactive node list, not a drawn connected
  network — map art/layout is still missing.
