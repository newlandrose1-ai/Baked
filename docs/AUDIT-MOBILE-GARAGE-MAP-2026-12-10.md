# Mobile Responsiveness Audit: Garage and Map Overview

**Date:** 10 December 2026  
**Scope:** `/garage` and `/map` at narrow phone widths, with source inspection and live Chromium rendering.

## Method

The routes were rendered in headless Chromium with true mobile CSS viewport metrics, not screenshot scaling. Tested viewports were **320×568**, **360×800**, **390×844**, and **412×915**. The checks covered viewport ownership, horizontal and vertical overflow, nested scroll regions, safe-area-aware layout, control dimensions, map gesture configuration, focus behavior, and rendered screenshots. The rendered contact sheet is retained outside the repository at `/tmp/baked-mobile-audit/contact-sheet-rendered.png`.

This is an automated browser/source audit. It is not a physical-device test or a first-time-player human usability study.

## Measurements

### Garage

| Viewport | Frame/body | Garage main | War-room table | Destination rail | Main scroll state |
|---|---:|---:|---:|---:|---|
| 320×568 | 320×568 | x0, y82.3, 320×297.7 | x12, y25.3, 296×396 | x12, y448.3, 296×48 | 745px content in 298px viewport; vertical internal scroll |
| 360×800 | 360×800 | x0, y82.3, 360×529.7 | x12, y94.3, 336×396 | x12, y517.3, 336×48 | 745px content in 530px viewport; vertical internal scroll |
| 390×844 | 390×844 | x0, y82.3, 390×573.7 | x12, y94.3, 366×396 | x12, y517.3, 366×48 | 745px content in 574px viewport; vertical internal scroll |
| 412×915 | 412×915 | x0, y58.6, 412×684.9 | x0, y70.6, 388×381 | x12, y478.6, 388×48 | 730px content in 685px viewport; vertical internal scroll |

The document body remained exactly viewport-sized at every width: no page-level horizontal overflow and no page-level vertical overflow. The Garage main region owns scrolling. Its table remains intentionally wider internally and the destination rail exposes a 723px scroll surface; the rail itself is 48px high.

Every measured Garage button and link was at least 44px high and 44px wide where both dimensions applied. The 320px first-session walkthrough is dense but rendered within the frame; no screenshot evidence showed clipping of the card or its CTA.

### Map

| Viewport | Frame/body | Scroll container | Overview | Register position | Gesture / overflow |
|---|---:|---:|---:|---:|---|
| 320×568 | 320×568 | client 318px / scroll 422px | 320×217.3 | starts around y575.5 | vertical internal scroll; `pan-y`; no horizontal range |
| 360×800 | 360×800 | 602px / 602px | 360×243.9 | starts around y550.2 | content fits; no extra scroll range |
| 390×844 | 390×844 | 646px / 646px | 390×263.9 | starts around y570.2 | content fits; no extra scroll range |
| 412×915 | 412×915 | 740px / 740px | 412×278.5 | starts around y561.1 | content fits; no extra scroll range |

The 320×568 map intentionally places the location register below the first viewport. It is reachable through the map screen's internal vertical scroller, while the document body remains fixed to the viewport. The whole-patch overview fits the viewport with no horizontal pan range and computes to `touch-action: pan-y`; tapping The West or South-Land expands a readable territory surface that retains horizontal panning and opens centred on that territory's location cluster. The overview accessibility label explicitly tells players to tap a neighbourhood or swipe vertically to browse the register.

## Verified strengths

- The fixed screen frame prevents accidental whole-page scrolling on both routes.
- Garage and map scrolling are owned by the appropriate internal regions rather than competing with browser/page scrolling.
- The Garage destination rail is complete, horizontally scrollable, and uses 44px controls; its persistent hint states “Swipe the table · or choose a destination”.
- The map overview no longer captures horizontal-swipe intent when there is no horizontal content to pan.
- The map register remains an accessible fallback action surface below the overview, including at the narrowest tested width.
- The first map view shows the complete patch; territory expansion provides the larger, explorable view without changing node actions or the register fallback.
- Safe-area padding and bottom action-bar treatment are present in the Garage source, so the End Day action is not placed directly against a phone edge.
- No tested viewport showed horizontal clipping, body overflow, or an undersized Garage control.

## Findings and risks

### Fixed during this audit

**Garage walkthrough focus semantics — source-level finding.** The walkthrough previously focused its CTA but did not expose modal semantics or constrain keyboard Tab focus. The dialog now declares `aria-modal="true"`, traps forward and reverse Tab within its controls, and restores focus when the step changes or closes. This is especially relevant to narrow phones using an external keyboard or switch-access navigation.

### Remaining risks

1. **320px Garage density — screenshot-level observation.** The first-session table, walkthrough card, and persistent action surfaces are visually dense at 320×568 even though they fit and remain scrollable. A human review should confirm that the target hotspot and CTA hierarchy are immediately understood.
2. **Map register discoverability at 320px — screenshot-level observation.** The register begins below the initial viewport. This is intentional and technically reachable, but the map should be checked by a human for a sufficiently obvious scroll cue on a real touch device.
3. **Touch physics and safe-area behavior — device-level gap.** Headless Chromium verifies CSS geometry and computed touch actions, not iOS Safari rubber-banding, Android gesture navigation, browser chrome changes, or actual thumb reach. Physical-device testing remains outstanding.
4. **Map-node target dimensions — follow-up measurement.** The overview surface and register were verified for containment and gesture behavior; node-by-node target sizing should be audited in a focused interaction pass if the art or node layout changes.

## Recommended follow-up

- Run a short physical-device pass on one narrow iOS Safari device and one narrow Android Chrome device, concentrating on the 320px-equivalent Garage walkthrough, horizontal destination rail, map register reveal, browser safe areas, and keyboard/switch focus behavior.
- If human testing finds the 320px map register too undiscoverable, add a lightweight non-blocking “Swipe up for locations” cue rather than restoring page-level scrolling.
- Re-run this audit after any changes to the war-room art geometry, map node positions, or mobile typography. The current live territory framing check was run at 390×844 and measured distinct centred offsets for The West and South-Land.

## Validation

After the territory-framing update: **122 tests passed**, TypeScript/lint passed, production build passed, asset checks passed, and `git diff --check` passed. Live Chromium checks at 320×568, 360×800, 390×844, and 412×915 confirmed a full-width overview, 55px neighbourhood controls, centred focused views, and return to the overview.
