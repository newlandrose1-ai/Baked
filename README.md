# Baked — Gaz and Cat Presents

A mobile-first game set in modern-day Pane De-Casey, a fictional city in
Melbourne's south-eastern suburbs, where everyone treats baking and bread
like illicit business. The bread is still just bread; the comedy comes
from the whole world taking the operation deadly seriously. Play the bit
straight, don't wink at the camera.

Gaz handles scouting, map work and expansion. Cat — the Analyst — handles
the minigames, the Oven and the Desk. Regular service is shared.

**Source of truth:** `docs/bible/Gaz_and_Cat_Presents__Baked.pdf`
(the updated game bible). If code and the bible disagree, the bible wins
and the disagreement goes in `docs/OPEN-QUESTIONS.md` — don't silently
"fix" the bible in code.

## Status — read this first

This repo was assembled on 8 Dec 2026 from pieces that arrived separately,
then audited the same day for vertical-slice playability
(`docs/AUDIT.md`). It is now a **playable vertical slice in code,
not yet watched in a browser**:

- The day loop is real: one order per starting regular per day,
  minigames that settle through a single settlement owner
  (`engine.settleOrder`), loyalty and tells, scouting, hiring and
  stationing workers, a day transition, and a localStorage save.
- The launch sequence plays on app launch (video → garage ext →
  garage ext logo → door-open VFX → garage interior → onboarding).
- Remaining stubs are `src/lib/menu-config.ts` (plate boxes) and
  portraits for Tony/Nigel. The map is an interactive node list,
  not a drawn map. The garage cat animal and menu art are still
  missing files.
- Verified from this repo on 8 Dec 2026: `npm run lint` passes,
  all 41 tests pass (27 Salt Bagging + 14 engine), `npm run build`
  passes. The dev server has not yet been opened in a browser, so
  the full day has not been played through visually. See
  `docs/VERIFICATION.md` for the full picture.

## Quickstart

```sh
npm install
npm run dev      # http://localhost:3000
npm run lint     # tsc --noEmit
npm run test     # Salt Bagging tests (node:test via tsx)
npm run build    # tsc --noEmit && vite build
```

No backend, no API keys, no account. The two AI Studio prototypes
shipped `@google/genai` / `express` / `dotenv` dependencies; nothing in
their `src/` uses them, so they were dropped here. See `docs/INVENTORY.md`.

## Structure

```
src/
  App.tsx                 # one react-router-dom shell; dev nav included
  main.tsx  index.css     # entry + unified theme (placeholders noted in-file)
  game/
    config.ts            # TUNABLE economy, regulars, locations, tells
    store.ts             # state + localStorage save (baked-save-v1)
    engine.ts            # THE settlement owner + day loop + scouting + hiring
    onboarding.ts        # 2-step Garage walkthrough (draft)
    rules.ts             # bible-locked 7.5% green band (shared constant)
    settlement.ts        # settlement is unified in engine.settleOrder
  screens/
    Menu.tsx             # adapted from a TanStack file route (see header)
    GarageScreen.tsx     # home hub: orders, Desk, End Day, buying
    WorldMap.tsx         # adapted; map lives at /map, not /
  components/
    Hud.tsx              # day, cash, salt, flour, AP
    map/TerritoryMap.tsx # interactive scouting + worker stationing
    LaunchSequence.tsx   # app launch: video → garage → onboarding
    IntroVideo.tsx       # Grey.Filter launch video (step 1)
    StingOverlay.tsx     # skippable sting player (not wired in yet)
  lib/
    menu-config.ts       # STUB — save format is real, plate boxes are not
    map/portraits.ts     # Wesley's portrait wired in; Tony/Nigel missing
  minigames/
    flour-pouring/       # AI Studio prototype, verbatim logic
    salt-bagging/        # AI Studio prototype, verbatim logic + tests
    hiring-pile/         # build-kit starter files + new HiringPileGame.tsx
  assets/
    menu-ui.png.asset.json  # STUB — menu art was not supplied
public/assets/aistudio/ # 5 prototype images, deduplicated (unused in src)
docs/
  bible/                 # the game bible PDF
  INVENTORY.md           # every supplied file, where it went, what is missing
  ARCHITECTURE.md        # decisions, routing, how minigames plug in
  OPEN-QUESTIONS.md      # bible §14 + conflicts found while assembling
  VERIFICATION.md        # what was actually run, and what was not
  incoming/              # originals, untouched, for diffing
```

## Routes (dev)

| Route | What it is |
| --- | --- |
| `/` | Menu |
| `/garage` | Gaz's Garage (home hub) |
| `/map` | Territory Map |
| `/minigames/flour` | Flour Pouring (`?order=<id>` fulfils a day-loop order) |
| `/minigames/salt` | Salt Bagging (`?order=<id>` fulfils a day-loop order) |
| `/minigames/hiring` | Hiring Pile (kept resumes go to the Desk) |

The dev nav bar in `App.tsx` links to all of these. Remove it once the
Menu → Garage → Map flow is the real entry point.

## The core loop (bible §4)

Collect daily territory / worker output → review customer opportunities
and regular orders → buy ingredients → prepare products through the
relevant minigames → serve customers and settle the sale → spend remaining
AP on scouting, staffing or supplies → resolve daily effects, advance the day.

The three pressures are: what to reveal, whom to serve, and how accurately
to fulfil the order.

## Contributing / next steps

1. Read `docs/OPEN-QUESTIONS.md` before changing a rule — most of the
   open items are decisions for Hamish, not code to guess at.
2. Keep prototypes' logic verbatim until a decision lands; record
   changes in the relevant doc, not just in a commit message.
3. Every build stage needs build, test and manual-check evidence
   before being described as complete (bible §13).
