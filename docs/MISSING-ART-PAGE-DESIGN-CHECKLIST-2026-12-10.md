# Missing art and page-design checklist

Created 10 December 2026 from the current repository inventory, the existing visual audits, and the first-session browser playthrough. This is a planning checklist, not a claim that the remaining items are defects in the current vertical slice.

## Stage 1 completed

- [x] Garage destination rail now uses 44px minimum controls and a persistent “Swipe the table · or choose a destination” cue.
- [x] Map overview now allows vertical touch gestures to reach the location register; focused neighbourhood maps retain horizontal panning.
- [x] **Map hierarchy:** the first view fits the whole patch, while The West and South-Land expand into centred, horizontally explorable territory views without removing existing node actions.
- [x] Live browser checks confirmed all seven Garage destinations remain exposed and the map overview reports the new vertical-browse label.

## Priority order

- [x] **P0 — Mobile screen contract (Garage/map scope):** `/garage` and `/map` were verified at 320×568, 360×800, 390×844, and 412×915. Measurements and remaining device-level gaps are recorded in `docs/AUDIT-MOBILE-GARAGE-MAP-2026-12-10.md`. Other routes and physical-device behavior remain outstanding.
- [ ] **P0 — First-session flow:** make the launch intro and garage-door sequence name Baked consistently. The supplied Grey.Filter video still says “The New Baseline Velocity”; it is currently used by direction, but needs a corrected Baked intro if one is supplied.
- [ ] **P1 — Aquarium / Glass Palace:** decide whether this slice keeps the aquarium diversion. The screen has a shell but no authored fish or collection content. Either supply the missing aquarium art and progression content or label the zone as a deliberate locked preview.
- [ ] **P1 — Cat the Analyst:** wire the supplied `public/art/cat-character.webp` into one purposeful first-session teaching beat, or explicitly defer the character to the next slice. Avoid reintroducing the removed pet-cat widget.
- [ ] **P1 — Location art coverage:** supply or intentionally reuse art for the seven non-Hard-Rubbish locations: Leopold’s Bakery, Auto Farm, Landmark Location, Recruit Location, South Markets, The Old Mill, and Riverside Stalls. The current map has one authored location image and uses the drawn map plus node sheets for the rest.
- [ ] **P1 — Garage action-state art:** add distinct visual states for the oven, wholesaler, Desk, map, and recovery-zone hotspots when they are ready, empty, blocked, or completed. Current labels and sheets carry the state mostly through text.
- [ ] **P2 — Garage character art:** decide whether Gaz’s unused full-body render and the unused Gaz/Cat pose sheets should become gameplay art. The pose sheets have checkerboard backgrounds baked into the files and cannot be dropped into the UI as transparent sprites.
- [ ] **P2 — Garage transition:** replace the CSS door-lift fallback with a supplied door-opening clip only if it preserves the current fast reduced-motion path. The repository has no authored door-opening clip.
- [ ] **P2 — Map neighbourhood presentation:** add authored neighbourhood plates or a deliberate visual treatment for South-Land. The current two-level interaction uses the whole-patch illustration with interactive overlays; South-Land has fewer authored visual cues than The West.
- [ ] **P2 — Flour and salt feedback:** keep the current one-screen minigame layouts, then audit active-state contrast, progress visibility, and pointer/touch release behavior at narrow widths. The flour route worked in browser play; physical-device timing remains unverified.
- [ ] **P2 — Hiring pile art:** retain the folder/dossier presentation, but decide whether the final kept-candidate view needs a portrait or role-specific stamp. Current candidates are readable and functional without extra art.
- [ ] **P3 — Result and ledger polish:** add small, consistent result motifs for clean serve, undercut, accepted under-green, rejection, scouting, and missed orders. Keep all economic truth in the engine and use art only as feedback.

## Page-by-page checklist

### `/` — launch and menu

- [x] Closed garage title image is wired into the launch sequence.
- [ ] Replace or re-author the mismatched Grey.Filter intro title.
- [ ] Verify skip, reduced-motion, and returning-player behavior at phone heights.
- [ ] Confirm the launch sequence never creates a dead-end before `/garage`.

### `/garage` — war-room hub

- [x] Seven hotspots have labels and route destinations.
- [x] Day 1 onboarding advances market → map → oven.
- [x] Check Garage viewport ownership, hotspot surface containment, destination rail, onboarding fit, and minimum controls at 320–412 px widths; see the mobile audit report. Individual sheets remain a separate follow-up.
- [ ] Add stronger ready/blocked/completed visual states without increasing UI density.
- [ ] Decide where Cat appears in the first-session teaching beat.

### `/map` — Patch and node sheets

- [x] Whole-patch view, neighbourhood expansion, node cards, and screen-reader location register exist.
- [x] Test initial map framing and the narrow-height location-register path at 320–412 px widths; see the mobile audit report. Physical touch-device behavior remains unverified.
- [x] Test territory expansion framing: The West and South-Land retain horizontal pan range and open on their own location clusters at 390×844.
- [ ] Supply or classify art for the seven locations without authored images.
- [ ] Make scouting, harvest, customer service, rummage, and hiring node states visually distinct with one shared category language.
- [ ] Recheck that map zoom and sheet opening do not leave stale focus or hidden scroll position.

### `/minigames/flour` — Flour pouring

- [x] Target, acceptance band, live grams, hold control, submit control, and result state are visible.
- [ ] Run narrow-width audit for the control row and customer-order panel.
- [ ] Verify pointer capture, release, audio, and haptics on a real touch device when available.
- [ ] Decide whether a small authored flour-sack detail asset adds value without cluttering the one-screen layout.

### `/minigames/salt` — Salt bagging

- [x] Discrete-piece interaction, tolerance classification, and submit flow are implemented.
- [ ] Run the same narrow-width and release-state audit as flour.
- [ ] Check that piece labels, bag state, and tolerance feedback remain legible at 320 px.
- [ ] Add authored ingredient art only if it improves recognition without reducing the usable tray.

### `/minigames/hiring` — Hiring pile

- [x] Folder, dossier, Keep/Toss controls, timed shift, retained candidates, and Desk handoff exist.
- [ ] Add a compact cash-versus-wage reserve cue before the player presses Hire.
- [ ] Check dossier text and buttons at short phone heights; no critical action should sit below the fold.
- [ ] Decide whether candidate portraits are needed or whether the paper-dossier fiction is the intended art direction.

### `/minigames/aquarium` — Glass Palace

- [ ] Decide whether this is an active feature or a locked-preview surface in the vertical slice.
- [ ] Supply fish, tank, and collection art if it remains active.
- [ ] Add a clear next action or locked-state explanation if content is deferred.
- [ ] Ensure the route does not imply progression that the engine does not yet support.

## Asset inventory decisions

- **Keep and use:** `garage-war-room.webp`, `map.webp`, `locations/hard-rubbish.webp`, regular default portraits, intro poster/video, launch images, and transition stings already wired into the slice.
- **Available but not yet wired:** `cat-character.webp`, extra Gaz/Cat pose sheets, Gaz full-body render, alternate garage interiors, spare welding angle, and unused character expressions.
- **Needs replacement or explicit acceptance:** the Grey.Filter video title mismatch.
- **Do not treat as transparent sprites:** the Gaz/Cat pose sheets with baked checkerboard backgrounds.
- **Not a current requirement:** the removed pet-cat art. The current direction uses Cat the Analyst instead.

## Evidence and validation

- [x] Current production build passes TypeScript, tests, asset checks, and diff checks.
- [x] Seeded simulation batch completed 300 runs with no invariant failures.
- [x] Worker sample batch completed 700 samples; 366 were negative net and 313 positive net under the current authored resume distribution.
- [x] Browser play verified market → map → Garage → oven → flour pour → clean serve → Desk hire block.
- [x] Run the Garage/map narrow-viewport audit and attach its findings in `docs/AUDIT-MOBILE-GARAGE-MAP-2026-12-10.md`.
- [x] Complete a true narrow-viewport browser pass for the Garage/map scope after the latest UI changes.
- [ ] Do not mark physical-device testing complete until it happens on a real touch device.
