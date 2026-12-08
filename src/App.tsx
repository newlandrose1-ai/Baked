import { useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
import LaunchSequence from './components/LaunchSequence.tsx';
import { settleShift } from './game/engine.ts';
import { hasProgress, store } from './game/store.ts';
import GarageScreen from './screens/GarageScreen.tsx';
import MenuScreen from './screens/Menu.tsx';
import WorldMapScreen from './screens/WorldMap.tsx';
import FlourPouringGame from './minigames/flour-pouring/FlourPouringGame.tsx';
import SaltBaggingGame from './minigames/salt-bagging/SaltBaggingGame.tsx';
import HiringPileGame from './minigames/hiring-pile/HiringPileGame.tsx';

/**
 * App shell — one router for the whole game.
 *
 * Router decision (see docs/ARCHITECTURE.md): react-router-dom.
 * GarageScreen already used it. Menu.tsx and World_Map.tsx arrived as
 * TanStack Router file routes, both claiming `/`, and Start_up_VFX.tsx
 * was a third claim on `/`. Keeping TanStack would have meant a file-route
 * plugin, a generated route tree, and rewriting GarageScreen anyway.
 * So Menu and World Map were converted to plain screen components
 * (originals preserved in docs/incoming/screens/) and wired here.
 * Start_up_VFX was a Lovable blank-page placeholder, not a screen —
 * it is parked in docs/incoming/start-up-vfx/ and not routed.
 */
export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

function AppShell() {
  const navigate = useNavigate();
  // Launch sequence (video → garage ext → logo) runs on app launch,
  // when the app opens at the entry point "/". It ends at the Menu —
  // the closed-garage title scene — whose garage exterior is the
  // player's own way in: tapping it plays the door-open transition
  // into the Garage. `replace` so the back button does not replay
  // the intro. Deep links skip the sequence. Returning players skip
  // it too: if the save has real progress, land straight on the
  // Menu (docs/OPEN-QUESTIONS.md #19). Fresh players still see it.
  // See docs/ARCHITECTURE.md ("Opening flow").
  const [runSeq] = useState(
    () => window.location.pathname === '/' && !hasProgress(store.getState()),
  );
  const [seqDone, setSeqDone] = useState(false);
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
    <>
      <Routes>
        <Route path="/" element={<MenuScreen />} />
        <Route path="/garage" element={<GarageScreen />} />
        <Route path="/map" element={<WorldMapScreen />} />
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
    </>
  );
}
