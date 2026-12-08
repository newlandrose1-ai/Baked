/**
 * The Glass Palace — the garage aquarium wall.
 *
 * The Fishtank app (newlandrose1-ai/Fishtank, commit c96e3ee),
 * copied in as an OPTIONAL side feature 8 Dec 2026 (see
 * docs/incoming/fishtank/README.md). It is an interactive
 * aquarium display, not a fishing game: eight glass tanks with
 * Canvas2D water physics — tap/drag to splash, tap a tank to
 * inspect it and change its decor (free upgrades), light,
 * bubbles, current, substrate and water level. No fishing, no
 * catching, no feeding, no shop, no costs.
 *
 * OPTIONAL on purpose: it is not part of the day loop. It costs
 * no AP, no money, no stock, and touches nothing in the engine
 * — no settleOrder, no endDay effects, no GameState fields.
 * Its tank layout lives in its own localStorage key below
 * (validated like the source app's), so older saves are
 * unaffected. The tanks start EMPTY — the source app ships with
 * `fish={[]}` and defines no species anywhere; do not invent
 * fish, acquisition, care rules or capacity.
 *
 * Sound is a local toggle (default on), like the other
 * minigames' mute buttons — the Menu's sound settings are
 * Menu-local state and no game screen reads them.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hud } from '../components/Hud.tsx';
import { asset } from '../lib/asset.ts';
import {
  DEFAULT_GARAGE_TANKS,
  GarageAquariumWidget,
  type TankConfig,
} from '../minigames/aquarium-wall/index.ts';
import { useStore } from '../game/store.ts';

const STORAGE_KEY = 'baked-aquarium-tanks-v1';

const BACKDROPS = {
  door: asset('/art/garage-hero.webp'),
  inside: asset('/art/garage-interior-2.webp'),
} as const;

function loadSavedTanks(): TankConfig[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_GARAGE_TANKS;
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed[0]?.slot?.colStart !== undefined &&
      parsed[0]?.upgradeLevel !== undefined
    ) {
      return parsed as TankConfig[];
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_GARAGE_TANKS;
}

export default function AquariumScreen() {
  const nav = useNavigate();
  const { game } = useStore();
  const [tanks, setTanks] = useState<TankConfig[]>(loadSavedTanks);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [backdropMode, setBackdropMode] = useState<'door' | 'inside'>('door');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tanks));
    } catch {
      // Ignore storage quota issues
    }
  }, [tanks]);

  const handleReset = () => {
    setTanks(DEFAULT_GARAGE_TANKS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  if (!game) return null;

  return (
    <div className="pixel-bg relative min-h-dvh overflow-x-clip text-[#f6ead5]" data-testid="aquarium">
      <Hud game={game} />
      <main className="relative mx-auto w-full max-w-md px-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 lg:max-w-lg">
        <button
          type="button"
          onClick={() => nav('/garage')}
          className="btn-ghost min-h-[44px] px-3"
          data-testid="aquarium-back"
        >
          ← Back to the garage
        </button>

        <h1 className="mt-2 font-display text-2xl font-bold text-[#fbe6cc]">Glass Palace</h1>
        <p className="mt-1 text-sm text-[#d9c4a6]">
          Eight tanks of glass and water. No orders here, no cost — a quiet corner of the
          garage. Tap a tank to look closer; drag the water to splash it.
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-pressed={soundEnabled}
            className="btn-ghost min-h-[44px] px-3"
            data-testid="aquarium-sound"
          >
            {soundEnabled ? 'Sound on' : 'Sound off'}
          </button>
          <button
            type="button"
            onClick={() => setBackdropMode((m) => (m === 'door' ? 'inside' : 'door'))}
            className="btn-ghost min-h-[44px] px-3"
            data-testid="aquarium-backdrop"
          >
            {backdropMode === 'door' ? 'Garage door' : 'Garage inside'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="btn-ghost min-h-[44px] px-3"
            data-testid="aquarium-reset"
          >
            Reset stack
          </button>
        </div>

        <div className="mt-3">
          <GarageAquariumWidget
            tanks={tanks}
            onTanksChange={setTanks}
            fish={[]}
            soundEnabled={soundEnabled}
            garageBackdropUrl={BACKDROPS[backdropMode]}
          />
        </div>

        <p className="mt-2 text-center text-xs text-[#cbb79b]">
          The tanks are empty for now — no fish live here yet.
        </p>
      </main>
    </div>
  );
}
