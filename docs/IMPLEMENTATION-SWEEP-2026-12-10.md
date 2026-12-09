# Baked audit implementation sweep

**Date:** 10 Dec 2026  
**Starting point:** `ac97200` — `Celebrate perfect minigame scores`  
**Scope:** autonomous implementation of the highest-impact fixes from `AUDIT-FUN-SYSTEMS-2026-12-10.md`.  
**Result:** implementation complete for the audit's polish, accessibility, runtime-integrity, and performance-risk recommendations. New strategic systems remain deliberately deferred.

## Shipped changes

### First-session agency

The onboarding copy is no longer labelled as a stub. It now explains the market, map, and first order in plain language. The CTA names the action it performs. The market CTA opens the Wholesaler sheet, the map CTA routes to the Map, and the Oven CTA opens the Oven sheet. The tutorial still stays short and skippable.

### Mobile UI and navigation clarity

Garage content now scrolls inside the fixed screen frame instead of relying on hidden overflow. The shared HUD wraps on narrow screens, and the Menu link is a real 44×44 target. The war-room now includes a compact horizontally scrollable destination legend, so players can identify and open locations without probing every marker. Order rows show the AP cost before the player enters a minigame, including Tony's 2 AP cost.

### End Day payoff

End Day now opens the existing night summary automatically and shows a short morning reveal. The reveal displays the new day plus cash, AP, and heat deltas. It disappears after a brief interval and respects reduced-motion styling. The engine's existing `endDay` rules remain unchanged.

### Settings and feedback ownership

Settings now load from and save to `localStorage` under `baked-settings-v1`. The Menu persists changes immediately. Sound effects use the persisted SFX volume in the shared UI sound engine. Shared navigation haptics use a separate haptics preference. The old inactive Music slider was removed from the player-facing settings modal rather than promising a system that does not exist. The flour-dust setting is now labelled “Flour dust and lamp glow,” matching its behavior. Older save files without the new haptics field still load with the default enabled value.

### Hiring clarity

The Hiring Pile start screen now states the swipe directions and sealed-dossier pull gesture. The timed play screen repeats the Keep/Toss interaction in a compact instruction line. No hiring economy or timing rules changed.

### Runtime assets and launch resilience

The repository had source references to art and video paths that were absent from tracked `public/`. Branded fallback media was added for every missing referenced art path, plus a short Baked intro video and poster. The intent is release integrity and a coherent fallback, not a claim that these generated placeholders replace final art direction. The intro component also fails open to the next launch step if a video cannot load or decode.

A new `npm run check:assets` script scans source references and fails when an `/art/` or `/video/` public asset is absent. This makes the previous release-risk finding part of future validation.

### Performance safeguards

Aquarium canvas loops now pause when the document is hidden and restart cleanly when it becomes visible again. Flour's canvas device-pixel-ratio is capped at 2 to avoid multiplying mobile canvas work on high-DPR phones. Existing reduced-motion and event-cleanup paths remain intact.

## Items already present and retained

The current source already had a visible Flour rate label and rate bar, perfect-score celebration particles for Flour and Salt, pre-submit exits for the minigames, reduced-motion rules, route-level lazy loading, event-driven Salt physics, and a centralized settlement engine. This sweep did not duplicate those systems or alter their gameplay behavior.

## Deliberately deferred

The following audit ideas would create new gameplay or progression systems rather than polish the existing slice:

- Additional customer, product, worker-production, or map-node systems.
- A new hard-rubbish loot/dig loop.
- A full unified browser-history navigation architecture.
- A fish or aquarium economy.
- A new save/recovery product beyond the existing validated local save and `.baked.json` export/import.

They remain valid future opportunities, but implementing them in this sweep would expand the game contract and risk changing the established day-loop economy.

## Validation completed

- `npm run check:assets` — passed; every referenced public art/video path exists.
- `npm run lint` — passed.
- Full test suite — **113 passed**.
- `npm run build` — passed.
- `git diff --check` — passed.
- Local HTTP smoke check — app shell, title art, map art, and intro video all returned HTTP 200.

No physical-device testing or human first-time-player testing was performed. FPS, battery use, audio mix, vibration strength, dynamic browser chrome, and safe-area behavior still need a real Android/iOS pass.
