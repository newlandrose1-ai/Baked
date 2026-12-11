import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { HashRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import LaunchSequence from './components/LaunchSequence.tsx';
import StingOverlay from './components/StingOverlay.tsx';
import ChannelSwapOverlay from './components/ChannelSwapOverlay.tsx';
import { CustomerDiscoveryProvider } from './components/CustomerReveal.tsx';
import { STING_DURATION_MS } from './game/config.ts';
import { routeTransitionForChange, type RouteSnapshot, type RouteTransitionDecision } from './game/page-transition.ts';
import { settleShift } from './game/engine.ts';
import { hasProgress, store } from './game/store.ts';
import { loadSettings } from './lib/menu-config.ts';
import { gameMusic } from './lib/game-music.ts';

// Route-level code splitting keeps the launch shell small. The minigames are
// only downloaded when the player enters one, which also avoids loading three
// separate interaction engines for a player who is still in the Garage.
const GarageScreen = lazy(() => import('./screens/GarageScreen.tsx'));
const MenuScreen = lazy(() => import('./screens/Menu.tsx'));
const WorldMapScreen = lazy(() => import('./screens/WorldMap.tsx'));
const AquariumScreen = lazy(() => import('./screens/AquariumScreen.tsx'));
const FlourPouringGame = lazy(() => import('./minigames/flour-pouring/FlourPouringGame.tsx'));
const SaltBaggingGame = lazy(() => import('./minigames/salt-bagging/SaltBaggingGame.tsx'));
const HiringPileGame = lazy(() => import('./minigames/hiring-pile/HiringPileGame.tsx'));

function RouteLoading() {
  return (
    <main className="flex min-h-[50vh] items-center justify-center px-6 text-center text-[#d9c4a6]">
      <p role="status">Loading the next room…</p>
    </main>
  );
}

/**
 * App shell — one router for the whole game.
 *
 * Router decision (see docs/ARCHITECTURE.md): react-router-dom with
 * a HashRouter. GarageScreen already used react-router-dom; Menu.tsx
 * and World_Map.tsx arrived as TanStack Router file routes, both
 * claiming `/`, and Start_up_VFX.tsx was a third claim on `/`.
 * Keeping TanStack would have meant a file-route plugin, a generated
 * route tree, and rewriting GarageScreen anyway. So Menu and World
 * Map were converted to plain screen components (originals preserved
 * in docs/incoming/screens/) and wired here. Start_up_VFX was a
 * Lovable blank-page placeholder, not a screen — it is parked in
 * docs/incoming/start-up-vfx/ and not routed.
 *
 * HashRouter, not BrowserRouter: the same build is served from
 * different roots (domain root, /Baked/ on GitHub Pages, a local
 * folder server), and static hosts have no server-side fallback for
 * client routes — a refresh on /map would 404. With the hash, the
 * route never leaves the served path: /Baked/#/map always serves
 * /Baked/index.html. Route paths and every navigate() call stay
 * exactly as they were; only the router component changed.
 */
export default function App() {
  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  // Launch sequence (TV static → anime video → garage ext → logo) runs on app launch,
  // when the app opens at the entry route "/". It ends at the Menu —
  // the closed-garage title scene — whose garage exterior is the
  // player's own way in: tapping it plays the door-open transition
  // into the Garage. `replace` so the back button does not replay
  // the intro. Deep links skip the sequence. Returning players skip
  // it too: if the save has real progress, land straight on the
  // Menu (docs/OPEN-QUESTIONS.md #19). Fresh players still see it.
  // See docs/ARCHITECTURE.md ("Opening flow").
  // `location.pathname` is the *router* path (the hash), not the
  // served URL — so this holds at any base path, root or /Baked/.
  const [runSeq] = useState(
    () => location.pathname === '/' && !hasProgress(store.getState()),
  );
  const [seqDone, setSeqDone] = useState(false);
  // Ordinary route changes use the CRT/VHS channel swap. Map/scouting and
  // order-service flows keep their existing owned stings; the title-to-
  // garage roller-door opening is also left alone. First load and first-
  // customer reveals never get an extra route effect.
  const previousLocationRef = useRef<RouteSnapshot>({ pathname: location.pathname, search: location.search });
  const [routeTransition, setRouteTransition] = useState<RouteTransitionDecision>(null);
  const clearRouteTransition = useCallback(() => setRouteTransition(null), []);

  useEffect(() => {
    gameMusic.setVolume(loadSettings().music);
    return gameMusic.mount();
  }, []);

  useEffect(() => {
    gameMusic.setGarageMode(location.pathname === '/garage');
  }, [location.pathname]);

  useEffect(() => {
    const previous = previousLocationRef.current;
    const current = { pathname: location.pathname, search: location.search };
    previousLocationRef.current = current;
    if (location.pathname === previous.pathname) return;
    const orderId = new URLSearchParams(location.search).get('order');
    const order = orderId ? store.getState().orders.find((candidate) => candidate.id === orderId) : undefined;
    const firstCustomerOrder = location.pathname.startsWith('/minigames/')
      && order !== undefined
      && !store.getState().seenCustomerReveals.includes(order.regularId);
    setRouteTransition(routeTransitionForChange(previous, current, { firstCustomerOrder }));
  }, [location.pathname, location.search]);
  if (runSeq && !seqDone) {
    return (
      <LaunchSequence
        onDone={() => {
          setSeqDone(true);
          navigate('/', { replace: true });
        }}
      />
    );
  }
  return (
    <CustomerDiscoveryProvider>
      <Suspense fallback={<RouteLoading />}>
        {routeTransition?.kind === 'channel-swap' && (
          <ChannelSwapOverlay onDone={clearRouteTransition} />
        )}
        {routeTransition?.kind === 'route-sting' && (
          <StingOverlay
            tone={routeTransition.sting.tone}
            alt={routeTransition.sting.alt}
            durationMs={STING_DURATION_MS}
            onDone={clearRouteTransition}
          />
        )}
        <Routes>
          <Route path="/" element={<MenuScreen />} />
          <Route path="/garage" element={<GarageScreen />} />
          <Route path="/map" element={<WorldMapScreen />} />
          <Route path="/minigames/aquarium" element={<AquariumScreen />} />
          <Route path="/minigames/flour" element={<FlourPouringGame />} />
          <Route path="/minigames/salt" element={<SaltBaggingGame />} />
          <Route
            path="/minigames/hiring"
            element={
              <HiringPileGame
                onShiftEnd={(report) => {
                  // Kept resumes go on the Desk (Garage) and the
                  // unreviewed remainder stays in the folder — both
                  // through the engine, which owns the pile. Hiring
                  // itself happens on the Desk, via the engine, not
                  // in the minigame.
                  store.dispatch((g) => settleShift(g, report));
                }}
              />
            }
          />
          <Route
            path="*"
            element={
              <main style={{ padding: '2rem' }}>
                <h1>Not found</h1>
                <p>
                  <Link to="/">Back to the menu</Link>
                </p>
              </main>
            }
          />
        </Routes>
      </Suspense>
    </CustomerDiscoveryProvider>
  );
}
