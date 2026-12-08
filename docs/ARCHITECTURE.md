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
  state change.
- **Salt Bagging** — `SaltBaggingGame` also reads `?order=<id>`. In
  order mode the demo queue is replaced by the single game order and
  the bench's coarse-salt stock is the game's salt. Its
  `FulfillmentManager` still runs its own demo ledger, but the game
  settlement (via the engine) is the truth in order mode.
- **Hiring Pile** — `HiringPileGame({ onShiftEnd })`. App.tsx wires
  `onShiftEnd` to `engine.keepResumes`, so kept resumes land on the
  Desk in the Garage; hiring itself happens there via
  `engine.hireWorker`.

No minigame may mutate the game store directly — each one calls the
engine, and the engine is the only settlement owner. See
`src/game/settlement.ts`.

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
  regular locations, workers, kept resumes, day summary), persisted
  to localStorage (`baked-save-v1`) on every change. Menu's
  `.baked.json` download/upload is file-based only and is not
  connected to this store.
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
