# Baked full game-systems fun audit

**Date:** 10 Dec 2026  
**Audited commit:** `ac97200` — `Celebrate perfect minigame scores`  
**Scope:** Menu, UI/UX, navigation, gameplay, performance, haptics/audio, and visual effects/juice.  
**Method:** source and test review, comparison with the previous UX and visual audits, and production-build inspection. No code was changed during this audit.

## Overall verdict

Baked is a coherent, authored, playable slice with strong local moments. The garage door, minigames, route sheets, hiring reactions, sound cues, haptics, and new perfect-score celebrations give the game a clear identity. The current automated evidence is also strong: the existing HEAD validation reports 113 passing tests, lint passing, and a successful production build.

The overall fun score is **6.8/10**. This is the arithmetic mean of the six system scores below. The score is held down by incomplete first-session teaching, uncertain short-phone layout behavior, weak end-of-day payoff, fragmented sound settings, and a current asset-integrity risk. The game is more fun once the player discovers the systems than it is during the first few minutes.

| System | Score | Main judgment |
|---|---:|---|
| Menu and UI/UX | **6.2/10** | Strong authored entry and good sheets, but onboarding reduces agency and the garage is still hard to read at rest. |
| Navigation and flow | **7.4/10** | Routes are recoverable and deep links are useful; day transitions and save continuity lack visible payoff. |
| Gameplay and core loop | **6.6/10** | The economy and minigames have real consequences, but costs, risk, and next actions are not always legible. |
| Performance and mobile stability | **6.0/10** | Lazy routes and good input cleanup help, but animation loops, fixed-height shells, DPR, and assets need release checks. |
| Haptics and audio | **7.4/10** | The richest feedback system in the slice, weakened by fragmented mute and haptic settings. |
| Visual juice and fun feedback | **7.1/10** | Hiring, Salt, and the minigame celebrations are playful; the biggest systemic rewards remain text-first. |

## What already feels fun

The title screen has a clear action. The full-screen garage door has an accessible open label, a visible “TAP TO OPEN” cue, flour-burst feedback, and a reusable door-lift transition. New Bake also performs a meaningful reset and routes directly into the Oven rather than leaving the player at an abstract menu.

The route structure is dependable. Garage sheets use close, Escape, backdrop dismissal, focus restoration, scroll locking, and a visible return-to-garage action. Order-location links can open the relevant map node through a query parameter. The game engine keeps settlement in one owner, so cash, ingredients, AP, loyalty, tells, heat, and ledger changes arrive together rather than as disconnected effects.

The minigames carry most of the current fun. Flour has an accelerating pour that rewards short taps and careful timing. Salt turns piece size into a readable physical choice, then adds weight feedback, tolerance feedback, haptics, and outcome cues. Hiring Pile has the strongest authored reaction set: cards crumple, swipe, stamp, recoil, and trigger combo or rarity responses. The new perfect-pour and perfect-bag badges add a visible reward for precision in both games.

The code also shows good foundations for mobile interaction. Salt physics only runs while bodies are awake. Flour and garage input use pointer capture and cancellation paths. Reduced-motion handling exists in the global CSS, aquarium, and hiring effects. Route-level lazy loading keeps the initial JavaScript smaller than the earlier monolithic build.

## The six system scores

### Menu and UI/UX — 6.2/10

The menu is the clearest screen in the game. The garage-door action is obvious, the New Bake flow is wired, and the shared sheets are much more trustworthy than the earlier prototype. Most primary controls are at or above the 44 px touch-target floor.

The first-session experience still feels like a presentation. Onboarding explains stock and map, but its CTA only advances the tutorial. Hotspot taps are suppressed during onboarding, so “Show me the stock” does not open stock. The two steps do not teach the first order, Bake it, a minigame, or End Day. The player must discover the core loop after the tutorial ends.

The war-room table is visually attractive but ambiguous when idle. Destination labels appear through hover, focus, or interaction. A touch player may see several glyphs on an image without knowing which one is the Oven, Map, Desk, or Aquarium. The HUD also compresses several values and a Menu link into a narrow line. The current Menu utility uses `min-h-[32px] min-w-[32px]`, which is below the intended 44 px target.

Settings weaken trust. `settings.sfx` affects Menu blips, but the shared UI sound engine and garage haptics do not use the same setting. `settings.music` is displayed and stored but is not read by a music system. Menu setting changes are component-local and are not clearly persisted when the player leaves the screen.

**Best updates:** make onboarding actionable; show persistent hotspot labels or a compact legend; restore the shared 44 px Menu target; reduce HUD density at narrow widths; remove or wire the Music control; and persist settings through one shared preferences source.

### Navigation and flow — 7.4/10

Navigation is the most structurally complete system. `HashRouter` supports static-host deep links. Garage hotspots have tested destinations and non-overlapping geometry. Map query parameters can open a requested node. Minigames have pre-submit exits in current source, and sheets have consistent escape and return behavior. Save validation and engine continuity are covered by tests.

The main navigation weakness is payoff rather than reachability. End Day dispatches the engine and sets a status flash, but the result is still a collapsed “Last night” text list above the action. The player does not see a morning state, count-up, changed regular location, or new order reveal. Save writes are also silent, so continuity is reliable in code but invisible in play.

The Map still offers both Garage and Menu exits. Those routes work, but the Menu path is a detour from the normal loop. Stale or missing minigame query parameters can fall back to practice mode, which may look valid while no longer affecting the day order.

**Best updates:** make End Day land in a short morning reveal; use one normal back policy; explain stale order queries instead of silently entering practice; and show a small saved-state indicator without turning saving into a new system.

### Gameplay and core loop — 6.6/10

The engine supports a real loop: review orders, buy ingredients, fulfil orders, settle them, spend AP, manage heat, scout or hire, and end the day. Settlement is consequential and centralized. Flour has a skill curve, Salt has physical selection, and Hiring Pile has a focused 20-second decision loop.

The strategic layer is harder to enjoy because its costs and consequences are not surfaced at the moment of choice. Order rows do not consistently show AP cost, Tony’s 2 AP exception, or what missing an order does. Settlement messages contain useful information about ingredients, loyalty, heat, and tells, but the player must assemble those changes from prose and HUD values.

Heat currently risks feeling like a tax meter. Inspection pressure exists, but counterplay is limited and Wesley’s Tell 3 can announce that its future benefit has nothing to improve yet. Customer movement and some worker output are provisional, so the player often reacts to movement instead of planning a route. Replayability is mostly numerical variation after the first few days, with several map nodes still serving as parking spots.

Hiring’s sealed-dossier gesture remains undiscoverable on first play. The player must pull the string, but the start and play screens do not plainly teach that gesture.

**Best updates:** surface AP and missed-order consequences on order rows; present a compact “what changed / what next” settlement card; teach sealed dossiers; show the next tell’s effect in plain language; and improve heat counterplay before adding more systems.

### Performance and mobile stability — 6.0/10

Route-level lazy loading is a real improvement. The current build completes successfully. The entry chunk is approximately 292.86 kB uncompressed and 94.97 kB gzip, with the larger minigames deferred into route chunks. Salt physics is event-driven and cleans up pointer listeners. Reduced-motion paths exist in several motion-heavy systems.

The largest likely runtime risks are the Aquarium and Flour canvases. Aquarium renders eight `TankCanvas` instances, each with its own requestAnimationFrame loop. The loops do not visibly pause when hidden or offscreen, and the water simulation allocates `Float32Array` objects per frame. Flour also renders continuously while mounted, allocates particle data, creates gradients, and uses uncapped device-pixel-ratio scaling. These are source-based risks, not measured frame-rate failures.

The mobile shell uses `100svh` with `overflow:hidden`. Garage, Flour, and Salt also use fixed full-screen shells. This can clip content on short phones, with dynamic browser chrome, or around safe areas if the content is taller than the frame. No 360×640 device pass has proved that the sticky actions, map pan, flour stage, and salt tray remain unobscured.

A release-integrity concern is verified in the current checkout: source references art and video paths such as `/art/garage-title.webp`, `/art/garage-war-room.webp`, `/art/map.webp`, and `/video/intro/grey-filter-presents.webm`, while tracked `public/` currently contains only four character WebPs and the favicon. The production build therefore cannot prove that the referenced visual assets are present in this repository or emitted to `dist/`. The intended deployment source should be confirmed before release.

**Best updates:** confirm and restore the intended asset pipeline; add a browser smoke test that checks asset requests; pause Aquarium loops when hidden; cap Flour DPR; reduce avoidable per-frame allocations; and measure 360×640 behavior before making larger layout claims.

### Haptics and audio — 7.4/10

Audio and haptics are the strongest cross-screen feedback system. Shared UI SFX distinguish selection, harvesting, route swipes, opening, closing, confirmation, errors, toggles, map zoom, neighbourhood expansion, and garage-door stops. Flour links a continuous pour sound to rate and maps perfect, in-band, overfill, and underfill to different outcomes. Salt has dedicated transitions for piece land, tolerance entry, successful submit, removal, inspection, and error. Hiring has the richest physical identity through crumple, slice, stamp, and combo cues.

Fallbacks are generally safe. Audio creation catches failures, haptic helpers check for `navigator.vibrate`, and reduced motion can suppress haptics. The game should continue when sound or vibration is unavailable.

The weakness is fragmented ownership. Flour, Salt, Hiring, Aquarium, Menu, and the shared UI engine each have different toggles or state. The persisted Menu SFX setting does not govern shared navigation sounds or garage haptics. Salt also couples haptics to its sound-enabled state, so a player who wants silent audio may lose tactile feedback as well.

The system has not been auditioned on a physical Android or iOS device. Loudness, latency, vibration strength, autoplay unlock, AudioContext lifecycle, and synchronization with CSS or canvas motion remain unverified.

**Best updates:** create one shared audio preference and a separate haptics preference; thread both through every engine; persist them consistently; then test mute, reduced motion, rapid actions, route changes, and backgrounding.

### Visual juice and fun feedback — 7.1/10

The latest changes materially improve moment-to-moment reward. Perfect Flour and Salt outcomes now show an authored badge, particles, sparkle, glow, and reduced-motion fallback. Salt’s tray and live gauge communicate action well. Hiring remains the most expressive screen. The Garage door, map claim stamp, route swipes, embers, and hotspot pulses give the world an authored tone.

The biggest rewards in the game are still visually quiet. End Day is a flash and a bullet list. Scouting can stamp a node, but broader map progress does not create a strong unlock or world-state reveal. Garage ambience is decorative rather than reactive to orders, cash, heat, or completed work. Flour’s accelerating pour is supported by audio modulation, but the stream, vessel, or rate does not visibly intensify enough.

The perfect celebration is useful but small. It says “Perfect pour” or “Perfect bag” without showing what the precision earned. Flour and Salt also do not yet have a clearly shared perfect-result sound and haptic beat.

**Best updates:** turn End Day into the strongest short celebration in the game; add a visible Flour rate cue; unify the perfect-result cue and include the settlement delta; and let claimed nodes or completed goals create a visible world change.

## Ranked improvement plan

1. **Make onboarding perform the first loop.** Replace the stub CTA flow with a short actionable path: open the relevant surface, point to the first order, enter Bake it, complete one minigame, show the result, and explain End Day. Keep the existing engine and routes.
2. **Fix the mobile frame contract.** Make Garage content scroll inside the intended frame or revise the fixed-height rule. Verify 360×640 and 375×667 layouts for HUD, sticky actions, sheets, Map, Flour, Salt, safe areas, and browser chrome.
3. **Repair clarity at rest.** Restore the HUD Menu target to 44×44, show persistent war-table labels or a legend, and reduce HUD truncation and label density on narrow screens.
4. **Unify sound and haptics preferences.** Use one source of truth for SFX volume/mute and a separate haptics preference. Apply them to shared UI, garage, map, door, and minigames.
5. **Make End Day a reward moment.** Reuse the existing transition primitives for a brief night-to-morning beat, count up cash/AP/heat/loyalty deltas, reveal changed customer locations, and focus the next actionable state.
6. **Make Flour acceleration visible.** Add a stream-width, vessel-tremor, or compact rate indicator without changing the existing pour mechanics.
7. **Close the asset-integrity gap.** Confirm the deployment source for all referenced art and video files. Restore or emit missing assets, then run a network/browser smoke check.
8. **Reduce measured performance risk.** Pause Aquarium work when hidden, cap Flour DPR, avoid avoidable per-frame allocations, and add a reduced-capability path if device measurements require it.
9. **Defer new strategic systems until the above ships.** More products, richer worker production, extra map rewards, and deeper customer variety may improve replayability, but the current evidence says the first gains should come from teaching, layout, feedback, and runtime integrity.

## Validation gate before the next score

The next audit should include a fresh current-HEAD browser smoke run and a real touch-device pass. The minimum path is launch, onboarding, every war-table hotspot, New Bake, Flour, Salt, Hiring, End Day, save/load, settings persistence, short-height layout, stale minigame query, reduced motion, audio mute, and haptics. Record screenshots or short captures for the 360×640 viewport and confirm all visual asset requests return successfully.

The current scores are source- and automation-grounded. They do not claim human browser playtesting, physical-device fit, measured FPS, battery behavior, audible mix quality, or vibration quality.
