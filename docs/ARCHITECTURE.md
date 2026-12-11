# Architecture

## One app, not three

The uploads contained two complete standalone Vite apps (Flour Pouring,
Salt Bagging) plus a build kit (Hiring Pile) plus three screens from a
different app shell (Garage, Menu, Map). Keeping them as separate apps
would have meant three package.jsons, three dev servers and no shared
day loop, store or settlement. This repo is one Vite + React 19 +
TypeScript + Tailwind 4 app, with each minigame as a component under
`src/minigames/<name>/` and the screens under `src/screens/`.

## Router — react-router-dom, not TanStack

Decision, made while assembling (8 Dec 2026):

- GarageScreen already used `react-router-dom` (`useNavigate` to `/map`).
- Menu.tsx and World_Map.tsx each arrived as a TanStack Router file
  route claiming `/`. Start_up_VFX.tsx was a third claim on `/`.
- TanStack file routing would need its Vite plugin plus a generated
  `routeTree.gen.ts`, and GarageScreen would still have needed rewriting.

So: react-router-dom in `src/App.tsx`, Menu and World Map converted to
plain screen components (originals in `docs/incoming/screens/`), map at
`/map`, Start_up_VFX not routed. If Hamish prefers TanStack, that is a
one-day refactor — the screens are already isolated components — but
don't run both routers in the same app.

Since 8 Dec 2026 the router is a **HashRouter**, not a BrowserRouter.
The same build is served from different roots (domain root, `/Baked/`
on GitHub Pages, a local folder server), and static hosts have no
server-side fallback for client routes — a refresh on `/map` would
404. With the hash the route never leaves the served path:
`/Baked/#/map` always serves `/Baked/index.html`. Route paths and
every `navigate()` call are unchanged; only the router component in
`src/App.tsx` changed. The launch-sequence entry check reads the
router path (`useLocation().pathname`), not `window.location.pathname`,
so it holds at any base.

## Base path — the same build, any root (8 Dec 2026)

GitHub Pages serves the project site from `/Baked/`, Netlify from the
domain root, the playtest zip from a local folder server — and the app
used to assume the domain root (root-absolute `/art/…`, `/video/…`
paths and a BrowserRouter), which would have broken everywhere
except the root. Two changes make the build base-path independent:

- `vite.config.ts` sets `base: './'`, so every built asset reference
  (entry JS/CSS, favicon) is relative, and `import.meta.env.BASE_URL`
  is the served base at runtime.
- `src/lib/asset.ts` exports `asset(path)`, which joins BASE_URL
  with a public-dir path (`asset('/art/map.webp')` → `./art/map.webp`
  on a relative build, `/Baked/art/map.webp` on Pages). All 13
  root-absolute asset references in code go through it (config node
  art, map art, intro video + poster, launch stills, door transition
  art, portraits, Gaz sheet, garage interior, menu door). Route
  paths are NOT assets — those stay `/garage`, `/map`, etc. and are
  resolved by the HashRouter (above). The one CSS reference
  (`hiring-pile.css` backdrop) is left as a root-absolute `url()` —
  Vite rewrites it relative to the base at build time (verified in
  `dist/`: `url(../art/garage-interior-2.webp)`). `index.html` needs
  no hand edits: Vite rewrites the favicon and entry script with
  the base.

Rule for new work: never write a `/art/…` or `/video/…` path
directly in code — always go through `asset()`.

## Alias — `@/` is `./src/`

Menu and World_Map import `@/lib/...` and `@/components/...`. In this
repo `@` resolves to `./src` in both `vite.config.ts` and `tsconfig.json`.
The AI Studio vite.config pointed `@` at the project root, which would
not have resolved those imports in a src-based app. GarageScreen uses
relative imports (`../game/...`) and is unaffected.

## How a minigame plugs in

Each minigame is a self-contained component with a result callback:

- **Flour Pouring** — `FlourPouringGame` reads `?order=<id>` from the
  URL. With an order it plays that day-loop order (weight and price
  from the game, bible ±7.5% band) and settles through the engine on
  submit; without one it plays a practice preset. `evaluatePour()` /
  `calculateImpliedEconomy()` are still pure — the engine owns the
  state change. **Pour speed (8 Dec 2026, Hamish: "way too fucking
  slow"):** the pour is NOT a slow linear trickle. It starts at
  `POUR_START_RATE_G_PER_S` (60 g/s) and doubles every
  `POUR_RAMP_DOUBLING_MS` (800 ms) of continuous hold, capped at
  `POUR_MAX_RATE_G_PER_S` (600 g/s) — a full hold on a 500 g order
  blows past the band top in ~2.5 s, while a ~100 ms tap pours only
  ~6 g, so precision is feathering (short bursts), not waiting.
  Releasing resets the ramp. The rates are TUNABLE in config.ts;
  the band, prices and settlement are untouched. The canvas stream
  and the pour hiss follow the live rate (clamped, so a 10× rate
  does not flood the canvas or saturate the sound).
- **Salt Bagging** — `SaltBaggingGame` also reads `?order=<id>`. In
  order mode the demo queue is replaced by the single game order and
  the bench's coarse-salt stock is the game's salt. Its
  `FulfillmentManager` still runs its own demo ledger, but the game
  settlement (via the engine) is the truth in order mode.
- **Hiring Pile** — `HiringPileGame({ onShiftEnd })`. App.tsx wires
  `onShiftEnd` to `engine.keepResumes`, so kept resumes land on the
  Desk in the Garage; hiring itself happens there via
  `engine.hireWorker`.

## Map — Gaz's turf board, on the drawn map (8 Dec 2026)

The map is a corkboard ledger of the patch, not a district
register. `TerritoryMap` renders one card per node from the same
`LOCATIONS` list in config — each node has a hand-drawn inline-SVG
glyph (`NodeGlyph`), an accent colour, a flavour line and a plain
"what it does" (`LocationDef`). Tapping a card opens `NodeSheet`,
a mobile bottom sheet with who is there, what the place does, and
its actions (Scout / Station a worker / Bake the order here). The
sheet is a view: scouting and stationing dispatch through the
engine, and serving an order just navigates to the minigame that
already settles it — no second settlement path.

Scouting claims turf: the card flashes and a red CLAIMED stamp
slams on (CSS, reduced-motion safe). Regulars, workers and pending
orders show as chips on the card, live from the store.

**The drawn map** (`DrawnMap`, 8 Dec 2026): Hamish supplied the
hand-drawn map art (`public/art/map.webp`, 1280×853; original in
`docs/incoming/art/world-map-supplied.webp`) and it is now the
surface above the cards. Pins sit on the art at the % coordinates
in config (`LocationDef.map`, TUNABLE) and an SVG overlay draws
red string from Home Base (the bakery, bottom-centre) to each
claimed node. Regulars show on their pins (Wesley's portrait;
initial discs for Tony/Nigel), stationed workers as a count
badge, pending orders as a "!" badge. Tapping a pin opens the
same NodeSheet as tapping its card. On phones the surface renders
at least 900 px wide (`MAP_SURFACE_MIN_WIDTH_PX`, TUNABLE) inside
a horizontally pannable clipped container (the page never scrolls
sideways) and the window opens centred on Home Base, so the art
and pins read at first glance instead of showing the whole town
as a tiny postcard (8 Dec 2026, Hamish: the map opened "too
zoomed out / far back"). The cards below stay as the accessible fallback.

Two bible-grounded systems live on the map:
- **The Landmark Board** (`ChecklistPanel`, `engine.checklistProgress`):
  the neighbourhood checklist (AP spent, locations scouted,
  locations stationed, locations resolved daily) with a standing
  score toward the next neighbourhood. The board is shown, never
  unlocked. Per bible §8 the Landmark displays the checklist, so
  until the Landmark is scouted the board is locked (goals
  visible, numbers hidden).
- **Hard Rubbish 01's speaker**: scouting it finds the speaker
  for Home Base (bible §8/§9) — a one-time find, +$3/day
  (TUNABLE) collected at the day transition.
- **Tony Tell 1** (bible §7): when Tony becomes a regular (third
  service), up to three unscouted locations are revealed free.


## Opening flow — garage preview → title scene → door → Garage (12 Dec 2026)

The new-player flow keeps the Menu as the branded title scene and the
garage door as the player's own entry action:

1. **Launch preview** (`LaunchSequence`, fresh app at `/`): one
   `garage-hero.webp` still, then the Menu. The still advances
   900 ms after its image loads. A load failure or four-second
   timeout fails forward to the Menu. Tap/click or Escape skips it;
   reduced motion bypasses it. The unrelated Grey.Filter clip and
   duplicate logo still are not in the launch path. Deep links and
   returning players skip the preview in `App.tsx`.
2. **Menu** (`/`): the closed-garage title scene. The garage
   exterior (door with BAKED painted on it) fills the screen
   and is the way in. Tapping it plays the door-open transition
   and lands in the Garage interior. New Bake / Load / Settings
   remain visible buttons in the bar below the door.
3. **Garage door transition** (`GarageDoorTransition`): the CSS
   roller-door lift extracted from the old launch sequence —
   closed door on top lifting away to reveal the open garage
   underneath. It is skippable by tap/click/Enter/Space/Escape
   and reduced-motion safe.
4. **Garage** (`/garage`): a fresh door entry shows the Day One
   Gaz + Cat scene, then the three-step walkthrough. The map handoff
   carries a one-time scouting cue. Opening the Oven from the last
   step keeps first-bake instructions beside its controls. The
   direct New Bake route shows the same Oven guide.

Opening the door remains the player's own move on the Menu. The
legacy intro-video component and media files remain in the repo for
reference, but are not loaded by `LaunchSequence`.

## War-room garage — the tabletop menu (8 Dec 2026, evening)

The Garage (`/garage`) is Hamish's war-room table
(`src/components/WarRoomGarage.tsx`): the supplied art
(`public/art/garage-war-room.webp`, original
`docs/incoming/art/war-room-garage.jpg`) — a garage interior
with a tabletop campaign diorama — is the menu surface. It
replaces BOTH the code-drawn SVG room and the Room | Today |
Desk tabs of the morning (the room file is deleted; the tab
UI is gone). One screen, one viewport, no scrolling: the
table, Gaz's line, a compact orders strip, the "Last night"
summary, and End Day pinned at the bottom. The Hud is the
single source for day/cash/salt/flour/AP, and its anchors
(`garage-inventory`, `garage-salt`, `garage-flour`,
`garage-money`) still live on the Hud.

Seven hotspots at fixed % rects in config.ts
(`WAR_ROOM_HOTSPOTS`, same pattern as the map pin positions);
a hotspot's own screen evolves without the table being
redesigned. Every rect is at least a 44 px tap target on the
hero surface (600 px minimum width — enforced by
`src/game/warRoom.test.ts`), and no two overlap. Rects were
measured by eye from the supplied art and have never been
verified on a real phone.

**Hero framing + hover-zoom (8 Dec 2026):** the table is the
star, not a tiny postcard. The surface renders at least 600 px
wide (`WAR_ROOM_SURFACE_MIN_WIDTH_PX`, TUNABLE) inside a
horizontally pannable window (300 px tall on phones), so the
table is ~1.7× the size it was at full width, and the window
opens on the middle of the table — drag sideways to look around
(the desk and the door are one drag away; onboarding scrolls
its target into view). Hovering the tabletop zooms slightly
into it (1.12×, `WAR_ROOM_ZOOM_SCALE`, TUNABLE) — a lean over
the battlefield, on a slightly bird's-eye feel. The zoom is a
CSS scale on the surface element that carries BOTH the image
and the hotspots, so the markers never drift off their table
features; it leans toward the thing being pointed at (the
active hotspot's centre, else the mouse position) and is off
under reduced motion.

| Table feature | Hotspot | Destination |
|---|---|---|
| Brick oven, top-left of the table | `oven` (21, 26, 13, 26) | Oven panel — today's orders with Bake-it links |
| Radio-mast hill, top-centre-right | `map` (58, 22, 14, 24) | `/map` (keeps the `garage-map` anchor) |
| Glass tank, centre-right | `aquarium` (55, 48, 15, 22) | `/minigames/aquarium` (Glass Palace) |
| Market stalls + barrels, bottom-centre | `shop` (29, 62, 15, 26) | Wholesaler panel (ingredients only) |
| Roller door, top-right | `menu` (86, 0, 14, 22) | `/` (Main Menu) |
| Couch corner, bottom-right | `collectibles` (64, 70, 15, 26) | Hard Rubbish panel (the collection) |
| Papers + dice, left | `desk` (7, 52, 14, 24) | Desk sheet (resumes, payroll, hiring) |

**Interaction:** hover (pointer: fine) highlights the marker,
shows its label chip, and zooms the table toward the pointer;
press-and-hold (~250 ms) highlights + zooms toward the hotspot
+ fires a ~12 ms `navigator.vibrate` pulse; a plain tap
navigates with a brief highlight + the same pulse — a hold is
never required to go somewhere. A pointer that moves ~10 px
from where it went down is a pan, not a press — dragging
across a hotspot never navigates. Keyboard: focus shows the
label, Enter/Space activates. `touch-action: pan-x` on the
surface and the buttons lets a horizontal drag pan the table
(`touch-action: none` would have killed panning); a suppressed
context menu keeps a long press from opening the browser menu.
The marker ring pulses (`.hotspot-ping`,
off under reduced motion, as is the haptic). The haptic is
gated on `prefers-reduced-motion` only — the Menu's SFX setting
lives only in Menu state and is not reachable from the garage
without new state plumbing (recorded in OPEN-QUESTIONS.md).

**Orders strip:** one line per order (name · weight · price +
Bake it, or the settled outcome). The order's name IS the map
link — tap it to see where the customer is today; full detail
(location, loyalty, tells) lives in the Oven panel, one tap on
the oven away. The Desk is a bottom sheet now, with the same
content as the old Desk tab. Onboarding re-points to the
hotspots ('inventory' → shop, 'map' → map); the walkthrough
needs no tab-forcing anymore, and hotspot taps are still
ignored while it is active.

Hotspot panels use `GarageZoneSheet`, the NodeSheet pattern
(bottom sheet, backdrop + X + Escape, "← Back to the garage"
footer). `/map` links back to the Garage as well as the Menu.
No new game state, no engine/settlement/save/bible changes —
this is a menu-surface redesign only. The old eye-level photo
backdrop (`garage-interior.webp`) is still used by the door
transition; the Menu door transition itself is unchanged.

### Shared visual language — applied everywhere (8 Dec 2026)

The UX audit found four visual languages in the game; the
visual-consistency sweep (8 Dec 2026, evening) applied the one
pattern to every screen, using Salt Bagging — warm brown wood
bench, dark slate panels, cream serif headings, gold accents —
as the reference. The hub's black/orange chrome keeps its
structure but was warmed toward the family (`.pixel-bg` base
#0d0704 → warm dark brown #17100a) so it reads as the same game:

- **One header:** the sticky Hud (Day · $ · salt · flour · AP ·
  bakery name · Menu) on every game screen — Garage, Map, Flour,
  Salt, Hiring, Aquarium. No screen duplicates its numbers.
- **One sheet:** `GarageZoneSheet`'s pattern — bottom sheet,
  drag handle, title + tagline, 44 px X, "← Back to …" footer —
  for garage zones, the map's NodeSheet, the Salt Bench drawer,
  and Flour's order-ticket info sheet (back label "← Back to
  pouring"). The sheet footer label is a prop (`backLabel`).
- **One button language:** `btn-primary` (amber, 44 px min,
  52 px for primary actions) and `btn-ghost` for everything the
  player taps. One-off button styles are removed as screens are
  done; Hiring's round keep/toss buttons and paper pills are the
  one deliberate exception (the desk scene's own chrome).
- **One type scale:** Fraunces for display headings, Plus
  Jakarta Sans for body, JetBrains Mono for numbers only. The
  typewriter faces (Special Elite / IBM Plex Mono/Sans) were
  removed in the sweep — no screen may introduce a fourth
  typeface. (Hiring's anime "DON!"-style VFX glyphs still use a
  system Arial Black/Impact stack for the sound-effect lettering;
  that is a VFX glyph, not a UI face.)
- **One card:** `neon-card` (dark, amber border) for game UI.
- **One brand:** "Baked" everywhere. "Bread Dealer" (the
  codename) and "Prototype" leave player-facing UI.
- **One background:** `.pixel-bg` (`src/index.css`) — a faint
  14 px pixel checker over a warm lamp glow, CSS only, no image
  files. It starts on the Garage page.
- **One feedback style:** the Garage flash (rounded, green/red,
  `role="status"`) for settle/buy/scout/hire messages.
- **Room finish:** the room leans further into the anime-style
  isometric look — cel shading (light top edge + dark bottom
  edge per piece), drop shadows under the furniture, lamp glow,
  oven-door glow — same zone rects, same interactions. Zone
  chips carry a border so they read as buttons. The room scene
  is 400×340 (aspect 20/17) so it fills a tall phone better.

No minigame may mutate the game store directly — each one calls the
engine, and the engine is the only settlement owner
(`engine.settleOrder` in `src/game/engine.ts`).

## Settlement — built 8 Dec 2026 (vertical-slice audit)

Bible §6: minigames report results; a single settlement owner handles
the transaction and its state changes. The owner is
`engine.settleOrder` in `src/game/engine.ts`. It takes an order id
and a delivered weight, and applies — exactly once — the fixed-price
revenue, the exact ingredients consumed, loyalty, AP, services and
tell unlocks, including the under-green accept/reject roll (50%,
TUNABLE). It refuses to settle the same order twice. Tests:
`src/game/engine.test.ts`.

## State — where things live (today)

- `src/game/store.ts` — `GameState` (day, money, salt, flour, AP,
  bakery name, orders, loyalty, services, tells, scouted locations,
  regular locations, workers, kept resumes, day summary, plus
  `apSpentTotal` and `speakerFound` for the checklist and the
  Hard Rubbish speaker), persisted to localStorage
  (`baked-save-v1`) on every change. Menu's `.baked.json`
  download/upload is file-based only and is not connected to this
  store. The Menu's New Bake flow does write the bakery name into
  this store (`engine.setBakeryName`) and navigates to the Garage.
- `src/game/config.ts` — starting kit (bible) + TUNABLE economy,
  regulars, locations and tell rules (audit, 8 Dec 2026).
- `src/game/onboarding.ts` — 2-step draft onboarding state.
- Minigame-internal state stays inside the minigame (engines,
  controllers, `useShift`); only settled results cross into the
  game layer, via the engine.

## Styling

Tailwind 4 (`@import "tailwindcss"` in `src/index.css`), plus the
Salt prototype's base styles as the unified base (they define
`.font-serif-baked`, `.bakery-worktop`, etc., which GarageScreen uses).
Flour's helpers (`.workbench-surface`, `.ticket-paper`) are appended.
The `btn-primary` / `neon-card` / `bg-background` classes the screens
expect from the missing app shell are minimal placeholders in the same
file — replace them with the real theme when that shell is supplied.
Hiring Pile keeps its own `hiring-pile.css`, imported by its component.

## What "from scratch" means here

This repo does not pretend the game is built. It gives the build a
single home, a single toolchain, and a truthful map of what is real,
what is a prototype, what is a stub, and what is missing — so the next
piece of work starts from evidence, not from re-reading three zips.

## The Glass Palace — the aquarium wall (8 Dec 2026)

The Fishtank app (newlandrose1-ai/Fishtank, commit c96e3ee) is
in Baked as an OPTIONAL side feature, not a minigame in the day
loop and not a fishing game — see docs/incoming/fishtank/README.md
for the full inspection. The widget (`src/minigames/aquarium-wall/`,
8 files) renders eight glass tanks in a 12×12 square stack with
Canvas2D water physics; the player splashes water, inspects tanks
and changes decor (free upgrades Lv 0–3), light, bubbles, current,
substrate and water level. It ships with no fish (`fish={[]}`) and
defines no species — the tanks are empty until Hamish supplies a
way to get fish, which is deliberately not invented here.

- Route `/minigames/aquarium` (`src/screens/AquariumScreen.tsx`):
  Hud, "← Back to the garage", sound toggle (local, default on),
  backdrop toggle (garage-hero / garage-interior-2, Baked's own
  WebP through `asset()`), Reset stack. Tank layout persists in
  its own localStorage key (`baked-aquarium-tanks-v1`), validated
  like the source app's.
- The Garage Aquarium Wall zone is a real button now ("8 tanks ·
  tap to visit") and navigates to the route. The "Shelved" tag is
  gone. The zone stays on the Room tab; onboarding is untouched
  (the aquarium is not a walkthrough target).
- Costs the player nothing: no AP, no money, no stock, no engine
  calls, no GameState fields, no settlement. The day loop cannot
  see it.
- Bible tension: the bible shelves the Glass Palace. Hamish
  directed this feature in anyway — his decision, recorded in
  docs/OPEN-QUESTIONS.md, overriding the shelved status for this
  feature only. The bible was not rewritten.
- Size: the JS bundle grew ~480 KB → ~530 KB (+~50 KB, the water
  renderer + widget) and CSS ~92 KB → ~103 KB (the widget's
  Tailwind classes); dist stays ~4.4 MB. The build now warns the
  single chunk is over 500 kB — a lazy route split would fix it,
  recorded as a follow-up, not done in this pass.
