import { useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
import LaunchSequence from './components/LaunchSequence.tsx';
import { keepResumes } from './game/engine.ts';
import { store } from './game/store.ts';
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
  // Launch sequence (video → garage ext → logo → door opens →
  // interior → onboarding) runs on app launch, when the app opens at
  // the entry point "/". It ends in the Garage, where GarageScreen's
  // onboarding walkthrough is already waiting. `replace` so the back
  // button does not replay the intro. Deep links skip the sequence.
  const [runSeq] = useState(() => window.location.pathname === '/');
  const [seqDone, setSeqDone] = useState(false);
  if (runSeq && !seqDone) {
    return (
      <LaunchSequence
        onDone={() => {
          setSeqDone(true);
          navigate('/garage', { replace: true });
        }}
      />
    );
  }
  return (
    <>
      {/* DEV-ONLY nav: lets each supplied piece be opened in isolation
          while the game flow is still being wired together. Remove it
          once the Menu -> Garage -> Map flow is the real entry point. */}
      <nav
        aria-label="Development navigation"
        style={{
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
          padding: '0.5rem 1rem',
          fontSize: '0.8rem',
          background: '#1a1411',
          color: '#f4efe6',
        }}
      >
        <span>BAKED — dev nav:</span>
        <Link to="/">Menu</Link>
        <Link to="/garage">Garage</Link>
        <Link to="/map">Map</Link>
        <Link to="/minigames/flour">Flour Pouring</Link>
        <Link to="/minigames/salt">Salt Bagging</Link>
        <Link to="/minigames/hiring">Hiring Pile</Link>
      </nav>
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
                // Kept resumes go on the Desk (Garage) — hiring itself
                // happens there, via the engine, not in the minigame.
                store.dispatch((g) => keepResumes(g, report.pool));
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
