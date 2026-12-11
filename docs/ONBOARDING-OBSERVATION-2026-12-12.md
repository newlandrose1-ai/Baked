# Baked first-run observation

The feature branch shortens launch and makes the first map and bake handoffs match the actions a new player sees. The published baseline still needs a separate release: this work is on `feature/first-day-garage-intro`, with no merge or deployment performed. [1] [2]

## Baseline and test setup

I inspected the published game on 12 December 2026 in a fresh mobile browser context at 390 × 844 CSS pixels, with touch enabled and reduced motion off. The page returned HTTP 200, reported `Last-Modified: Thu, 10 Dec 2026 11:06:36 GMT`, and loaded `assets/index-DAdUtNjq.js`. [1]

The feature branch was then tested locally at the same viewport with a fresh Chromium context. The browser used `/usr/bin/chromium`; no page or console errors were reported. The local evidence below records the branch, not the published site. [2]

## Published first-run path

The live launch played a six-second Grey.Filter clip that ended on “THE NEW BASELINE VELOCITY,” a title unrelated to Baked. After the clip, the nearly black screen kept a “Tap to skip” prompt visible. The menu appeared about 9.5 seconds after navigation. The menu itself had a clear “TAP TO OPEN” cue and the New Bake, Load, and Settings actions. Opening the garage took about 2.55 seconds. [1]

![Live launch with Grey.Filter branding.](observation-assets/live-launch-greys-filter.png)

![Live launch clip ending on the unrelated title.](observation-assets/live-launch-wrong-title.png)

![Live title menu with the garage-door cue.](observation-assets/live-title-menu.png)

The tutorial’s “Show me the map” action opened The Patch without an explanation of scouting. Its last step told the player to choose “Bake it,” but the Oven showed “Start baking · 8s” buttons and only offered “Complete bake” after the timer. [1]

![Live map handoff without a scouting cue.](observation-assets/live-map-handoff.png)

![Live Oven handoff with the actual start action.](observation-assets/live-oven-handoff.png)

## Changes and verification

The branch replaces the unrelated launch clip and duplicate logo frame with one short `garage-hero.webp` preview. A fallback wordmark appears while the image loads; a timeout, image failure, skip action, and reduced-motion setting all continue to the Menu. The player's garage-door action remains on the Menu. The existing Day One Gaz and Cat arrival scene is preserved.

The map handoff now shows a one-time scouting tip with the real 2 AP cost and makes clear that the first order is ready without scouting. Dismissing the tip and using browser Back or Forward does not show it again. Tutorial wording now matches “Start baking” and “Complete bake.” The Oven keeps a two-phase guide beside its controls, and the direct New Bake route opens the same guide.

On local Chromium, the launch preview reached the Menu in about 1,974 ms. The map tip appeared and dismissed as intended. The Oven guide changed after starting a bake, and “Complete bake” became available after the eight-second timer. The New Bake → Day One → Oven-guide route also passed.

`npm run lint`, `npm test` (148 tests, zero failures), `npm run build`, and `npm run check:assets` (21 referenced media files found) passed. The branch includes focused onboarding tests and updated architecture and open-question notes. [2]

![Feature-branch Day One arrival scene.](observation-assets/local-day-one-intro.png)

![Feature-branch launch preview.](observation-assets/local-launch-preview.png)

![Feature-branch map scouting tip.](observation-assets/local-map-tip.png)

![Feature-branch Oven guide before the bake.](observation-assets/local-oven-start.png)

![Feature-branch Oven guide after the timer.](observation-assets/local-oven-complete.png)

## Release status

The feature branch is not merged or deployed. The published page remains the baseline observed above until a separate release. The completed source and verification record are on the [feature branch](https://github.com/newlandrose1-ai/Baked/tree/feature/first-day-garage-intro). [2]

## References

[1]: https://newlandrose1-ai.github.io/Baked/ "Baked published game"
[2]: https://github.com/newlandrose1-ai/Baked/tree/feature/first-day-garage-intro "Baked feature branch"
