/**
 * Adapted from newlandrose1-ai/Fishtank (commit c96e3ee) — 'Garage Aquarium Wall' widget. Originals preserved in docs/incoming/fishtank/. See that README for what was left out and why. Baked change: the default backdrop is Baked's own garage-hero art through asset() instead of the source's root-absolute /assets/aistudio/…jpg (which would 404 on GitHub Pages).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { asset } from '../../lib/asset.ts';
import { waterAudio } from './audio';
import { DEFAULT_GARAGE_TANKS } from './presets';
import { TankCanvas } from './TankCanvas';
import { TankExpandedModal } from './TankExpandedModal';
import type {
  GarageAquariumWidgetProps,
  TankConfig,
  TankUpgradeLevel,
} from './types';

export const GarageAquariumWidget: React.FC<GarageAquariumWidgetProps> = ({
  initialTanks = DEFAULT_GARAGE_TANKS,
  tanks: controlledTanks,
  onTanksChange,
  fish = [],
  selectedTankId: controlledSelectedId,
  onSelectTank,
  onWaterTap,
  onUpgradeTank,
  renderFishLayer,
  garageBackdropUrl = asset('/art/garage-hero.webp'),
  soundEnabled = true,
  className = '',
}) => {
  const [internalTanks, setInternalTanks] = useState<TankConfig[]>(initialTanks);
  const [internalExpandedId, setInternalExpandedId] = useState<string | null>(
    null
  );
  const [splashSignals, setSplashSignals] = useState<Record<string, number>>({});
  const [backdropFailed, setBackdropFailed] = useState(false);

  useEffect(() => {
    setBackdropFailed(false);
  }, [garageBackdropUrl]);

  const tanks = controlledTanks ?? internalTanks;
  const activeTankId =
    controlledSelectedId !== undefined
      ? controlledSelectedId
      : internalExpandedId;

  const expandedTankIndex = useMemo(
    () => (activeTankId ? tanks.findIndex((t) => t.id === activeTankId) : -1),
    [tanks, activeTankId]
  );

  const expandedTank =
    expandedTankIndex >= 0 ? tanks[expandedTankIndex] : null;

  const updateTank = (tankId: string, patch: Partial<TankConfig>) => {
    const next = tanks.map((t) => (t.id === tankId ? { ...t, ...patch } : t));
    if (!controlledTanks) {
      setInternalTanks(next);
    }
    onTanksChange?.(next);
  };

  const openTankZoom = (tank: TankConfig) => {
    if (controlledSelectedId === undefined) {
      setInternalExpandedId(tank.id);
    }
    onSelectTank?.(tank);
  };

  const closeTankZoom = () => {
    if (controlledSelectedId === undefined) {
      setInternalExpandedId(null);
    }
    onSelectTank?.(null);
  };

  const cycleExpandedTank = (delta: number) => {
    if (tanks.length === 0 || expandedTankIndex < 0) return;
    const nextIndex =
      (expandedTankIndex + delta + tanks.length) % tanks.length;
    openTankZoom(tanks[nextIndex]);
  };

  const handleUpgradeNext = (tank: TankConfig) => {
    if (tank.upgradeLevel >= 3) return;
    const nextLevel = (tank.upgradeLevel + 1) as TankUpgradeLevel;
    updateTank(tank.id, { upgradeLevel: nextLevel });
    if (soundEnabled) {
      waterAudio.playUpgradeChime(nextLevel);
    }
    onUpgradeTank?.({ ...tank, upgradeLevel: nextLevel }, nextLevel);
  };

  const handleSetLevel = (tank: TankConfig, level: TankUpgradeLevel) => {
    if (tank.upgradeLevel === level) return;
    updateTank(tank.id, { upgradeLevel: level });
    if (soundEnabled && level > tank.upgradeLevel) {
      waterAudio.playUpgradeChime(level);
    }
    onUpgradeTank?.({ ...tank, upgradeLevel: level }, level);
  };

  const triggerSplash = (tankId: string) => {
    setSplashSignals((prev) => ({
      ...prev,
      [tankId]: (prev[tankId] ?? 0) + 1,
    }));
  };

  const fishByTank = useMemo(() => {
    const map: Record<string, typeof fish> = {};
    for (const f of fish) {
      if (!map[f.tankId]) map[f.tankId] = [];
      map[f.tankId].push(f);
    }
    return map;
  }, [fish]);

  return (
    <section
      className={`relative overflow-hidden border-2 border-[#181311] bg-[#2a231e] text-[#f5efe6] shadow-[6px_6px_0_#181311] ${className}`}
    >
      {/* Pure Garage Scene + Flush Stacked Square Tanks (Zero Bottom UI) */}
      <div className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          {!backdropFailed && garageBackdropUrl ? (
            <img
              src={garageBackdropUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBackdropFailed(true)}
              className="h-full w-full object-cover object-center"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-b from-[#1a1512]/28 via-[#1a1512]/12 to-[#181311]/65" />
        </div>

        <div className="relative z-10 flex flex-col items-center px-4 pb-8 pt-6 sm:px-8 sm:pb-10 sm:pt-8">
          <div className="relative w-full max-w-[560px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 -right-2 left-2 top-2 bg-[#14100f]/65"
            />

            {/* Flush 12x12 Perfect Square Grid of 8 Varied Tanks.
                9 Dec 2026 mobile-format pass: square at 320 px made
                the 2-row tanks ~41 px tall — under the 44 px tap
                target. Below 400 px the grid runs taller (10/11)
                so the shortest tank stays ≥44 px. */}
            <div className="relative z-10 grid aspect-[10/11] min-[400px]:aspect-square w-full grid-cols-12 grid-rows-12 gap-[2px] border-2 border-[#181311] bg-[#181311] p-[2px]">
              {tanks.map((tank) => (
                <div
                  key={tank.id}
                  style={{
                    gridColumn: `${tank.slot.colStart} / span ${tank.slot.colSpan}`,
                    gridRow: `${tank.slot.rowStart} / span ${tank.slot.rowSpan}`,
                  }}
                  className="min-h-0 min-w-0"
                >
                  <TankCanvas
                    tank={tank}
                    fishInTank={fishByTank[tank.id] ?? []}
                    isSelected={expandedTank?.id === tank.id}
                    soundEnabled={soundEnabled}
                    splashSignal={splashSignals[tank.id] ?? 0}
                    mode="stack"
                    onSelect={openTankZoom}
                    onWaterTap={onWaterTap}
                    renderFishLayer={renderFishLayer}
                  />
                </div>
              ))}
            </div>

            {/* Cel-shaded Blue Garage Tarp beneath the bottom tank row */}
            <div
              aria-hidden="true"
              className="relative z-0 mx-auto -mt-1.5 h-6 w-[108%] -translate-x-[3.7%] border-2 border-[#181311] bg-[#4c79a6] shadow-[4px_4px_0_rgba(24,19,17,0.75)]"
              style={{
                clipPath: 'polygon(3% 0%, 97% 0%, 100% 100%, 0% 100%)',
              }}
            >
              <div className="h-2 w-full bg-[#385d82]" />
              <div className="absolute right-4 top-2 h-2.5 w-10 rounded-full border-2 border-[#181311] bg-[#798891]" />
            </div>
          </div>
        </div>
      </div>

      {/* Expanded Tank Zoom View & Upgrade Menu (only opens when tapping a tank) */}
      {expandedTank && (
        <TankExpandedModal
          tank={expandedTank}
          fishInTank={fishByTank[expandedTank.id] ?? []}
          soundEnabled={soundEnabled}
          splashSignal={splashSignals[expandedTank.id] ?? 0}
          tankIndex={expandedTankIndex}
          totalTanks={tanks.length}
          onClose={closeTankZoom}
          onPrevTank={() => cycleExpandedTank(-1)}
          onNextTank={() => cycleExpandedTank(1)}
          onUpdateTank={(patch) => updateTank(expandedTank.id, patch)}
          onUpgradeNext={() => handleUpgradeNext(expandedTank)}
          onSetLevel={(lvl) => handleSetLevel(expandedTank, lvl)}
          onSplash={() => triggerSplash(expandedTank.id)}
          onWaterTap={onWaterTap}
          renderFishLayer={renderFishLayer}
        />
      )}
    </section>
  );
};
