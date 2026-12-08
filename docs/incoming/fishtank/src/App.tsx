import { useEffect, useState } from 'react';
import { IntegrationDrawer } from './components/IntegrationDrawer';
import { downloadWidgetZip } from './utils/exportWidgetZip';
import {
  DEFAULT_GARAGE_TANKS,
  GarageAquariumWidget,
  type TankConfig,
} from './widgets/garage-aquarium';

const STORAGE_KEY = 'garage-aquarium-stack-v4';

const BACKDROP_GARAGE_DOOR = '/assets/aistudio/Garage_Hero_da7a334f.jpg';
const BACKDROP_GARAGE_INSIDE = '/assets/aistudio/Garage_Interior_2_9019ec48.jpg';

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

export default function App() {
  const [tanks, setTanks] = useState<TankConfig[]>(loadSavedTanks);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [backdropMode, setBackdropMode] = useState<'door' | 'inside'>('door');
  const [integrationOpen, setIntegrationOpen] = useState(false);

  const backdropUrl =
    backdropMode === 'door' ? BACKDROP_GARAGE_DOOR : BACKDROP_GARAGE_INSIDE;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tanks));
    } catch {
      // Ignore storage quota issues
    }
  }, [tanks]);

  const handleResetStack = () => {
    setTanks(DEFAULT_GARAGE_TANKS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="relative min-h-screen bg-[#1f1916] text-[#f5efe6]">
      {/* Warm comic-inked top bar */}
      <header className="relative z-20 border-b-2 border-[#181311] bg-[#251e1a]">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-5 py-3">
          <a
            href="#stack"
            className="font-display text-lg font-bold tracking-tight text-[#f5efe6] whitespace-nowrap shrink-0"
          >
            Garage Tank Stack
          </a>

          <nav
            aria-label="Widget Controls"
            className="hidden items-center gap-6 text-sm font-medium text-[#d8cdbd] md:flex"
          >
            <button
              type="button"
              onClick={() =>
                setBackdropMode((m) => (m === 'door' ? 'inside' : 'door'))
              }
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#f4b942] hover:underline underline-offset-4"
            >
              {backdropMode === 'door' ? 'Garage Door' : 'Garage Inside'}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#f4b942] hover:underline underline-offset-4"
            >
              {soundEnabled ? 'Sound On' : 'Sound Off'}
            </button>
            <button
              type="button"
              onClick={handleResetStack}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#f4b942] hover:underline underline-offset-4"
            >
              Reset Stack
            </button>
            <button
              type="button"
              onClick={() => setIntegrationOpen(true)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#f4b942] hover:underline underline-offset-4"
            >
              Widget API
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={downloadWidgetZip}
              className="whitespace-nowrap shrink-0 border-2 border-[#181311] bg-[#f4b942] px-4 py-1.5 text-xs font-bold text-[#181311] shadow-[3px_3px_0_#181311] transition-transform active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-[#ffd06b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Export Widget .zip
            </button>
          </div>
        </div>
      </header>

      {/* Main Stage */}
      <main
        id="stack"
        className="mx-auto max-w-[1160px] px-4 py-6 sm:px-6 lg:py-8"
      >
        <div className="mb-3 flex flex-wrap items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() =>
              setBackdropMode((m) => (m === 'door' ? 'inside' : 'door'))
            }
            className="whitespace-nowrap shrink-0 border-2 border-[#181311] bg-[#2e2621] px-2.5 py-1 text-xs font-semibold text-[#e8dfd1]"
          >
            {backdropMode === 'door' ? 'Garage Door' : 'Garage Inside'}
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="whitespace-nowrap shrink-0 border-2 border-[#181311] bg-[#2e2621] px-2.5 py-1 text-xs font-semibold text-[#e8dfd1]"
          >
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>
          <button
            type="button"
            onClick={() => setIntegrationOpen(true)}
            className="whitespace-nowrap shrink-0 border-2 border-[#181311] bg-[#2e2621] px-2.5 py-1 text-xs font-semibold text-[#e8dfd1]"
          >
            Widget API
          </button>
        </div>

        <GarageAquariumWidget
          tanks={tanks}
          onTanksChange={setTanks}
          fish={[]}
          soundEnabled={soundEnabled}
          garageBackdropUrl={backdropUrl}
        />
      </main>

      <IntegrationDrawer
        open={integrationOpen}
        onClose={() => setIntegrationOpen(false)}
        onDownloadZip={downloadWidgetZip}
      />
    </div>
  );
}
