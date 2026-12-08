# Fishtank — originals (preserved, not edited)

Source: **newlandrose1-ai/Fishtank**, branch `main`, commit
`c96e3ee` — "feat: initialize Garage Aquarium Wall application"
(a Google AI Studio export), fetched 8 Dec 2026 via the GitHub
connector. These files are the verbatim source; the adapted copy
that Baked actually runs lives in `src/minigames/aquarium-wall/`.

## What it is

**Not a fishing game.** The app is a "Garage Aquarium Wall": an
interactive display widget — 8 glass fish tanks in a 12×12 square
stack on a garage backdrop, Canvas2D water physics (ripples,
bubbles, light rays, caustics), tap/drag to splash, tap a tank to
inspect it and change its decor (free upgrades Lv 0–3 per theme),
light mode, aeration, flow, substrate and water level. There is
no fishing, no catching, no feeding, no shop, no currency, no
costs. Fish are host-injected via a `fish` prop; the app ships
with `fish={[]}` — **no fish, no species defined anywhere**. The
tanks start empty: water + decor only.

## Files here

- `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`,
  `.gitignore` — the AI Studio scaffold (verbatim).
- `src/App.tsx`, `src/main.tsx`, `src/index.css` — the host shell
  (verbatim). Its header, backdrop toggle, sound toggle, Reset
  Stack, "Export Widget .zip" and Widget API drawer are host
  tooling, NOT copied into Baked's game.
- `src/widgets/garage-aquarium/` — the widget itself (8 files,
  ~94 KB): `index.ts`, `types.ts`, `presets.ts`,
  `GarageAquariumWidget.tsx`, `TankCanvas.tsx`,
  `TankExpandedModal.tsx`, `waterRenderer.ts`, `audio.ts`.
- `src/components/IntegrationDrawer.tsx` — host integration docs
  (verbatim, not copied into the game; needs lucide-react).
- `src/utils/exportWidgetZip.ts` — AI Studio export tooling
  (verbatim, not copied into the game).

## What was NOT copied, and why

- **Two binary backdrop JPGs** — `public/assets/aistudio/
  Garage_Hero_da7a334f.jpg` and `Garage_Interior_2_9019ec48.jpg`
  (confirmed present in the repo). The connector cannot push
  binaries, and Baked already holds the same images as WebP
  (`public/art/garage-hero.webp`, `public/art/garage-interior-2.webp`).
  The widget takes the backdrop as a prop, so Baked passes its
  own art through `asset()` instead. Nothing is lost: the two
  JPGs are the same pictures Baked already ships.
- **`@google/genai`, `express`, `dotenv`, `motion`** — listed in
  the source `package.json` but **unused by any of its code**
  (verified by grep: no genai/express/fetch/process.env imports,
  no motion import, no server file). They are AI Studio scaffold
  leftovers; Baked does not install them. The widget works fully
  offline on a static host.
- **The host shell** (`App.tsx` header/controls, `IntegrationDrawer`,
  `exportWidgetZip`, `index.css`, `index.html`, `vite.config.ts`) —
  replaced by Baked's own screen, router, fonts and build. The
  widget's own fonts resolve to Baked's: `--font-display` is
  Fraunces in Baked (`src/index.css`), JetBrains Mono is already
  loaded.

## Adaptations in `src/minigames/aquarium-wall/`

- `GarageAquariumWidget.tsx`: the default backdrop is Baked's
  `asset('/art/garage-hero.webp')` instead of the root-absolute
  `/assets/aistudio/…jpg` (which would 404 on GitHub Pages).
- `TankExpandedModal.tsx`: interactive controls raised to the
  44 px minimum tap target (Baked's mobile rule — the source's
  Prev/Next/Back and upgrade-row buttons were ~26–33 px tall).
- Everything else in the widget is verbatim, including its own
  palette (`#f4b942` amber, `#181311` ink) and its Web Audio
  splash/chime engine (`audio.ts`, synthesised, no audio files).
