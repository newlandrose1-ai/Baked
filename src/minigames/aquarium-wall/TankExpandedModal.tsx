/**
 * Adapted from newlandrose1-ai/Fishtank (commit c96e3ee) — 'Garage Aquarium Wall' widget. Originals preserved in docs/incoming/fishtank/. See that README for what was left out and why. Baked change: interactive controls raised to the 44 px minimum tap target (the source's Prev/Next/Back and upgrade-row buttons were ~26–33 px tall). Layout and behaviour otherwise unchanged.
 */
import React, { useEffect, useRef } from 'react';
import {
  LIGHT_PALETTES,
  SHAPE_LABELS,
  SUBSTRATE_STYLES,
  THEME_UPGRADE_STEPS,
} from './presets';
import { TankCanvas } from './TankCanvas';
import type {
  AerationLevel,
  FishEntity,
  FlowLevel,
  LightMode,
  SubstrateType,
  TankConfig,
  TankRenderContext,
  TankUpgradeLevel,
  WaterTapEvent,
} from './types';

interface TankExpandedModalProps {
  tank: TankConfig;
  fishInTank: FishEntity[];
  soundEnabled: boolean;
  splashSignal: number;
  tankIndex: number;
  totalTanks: number;
  onClose: () => void;
  onPrevTank: () => void;
  onNextTank: () => void;
  onUpdateTank: (patch: Partial<TankConfig>) => void;
  onUpgradeNext: () => void;
  onSetLevel: (level: TankUpgradeLevel) => void;
  onSplash: () => void;
  onWaterTap?: (event: WaterTapEvent) => void;
  renderFishLayer?: (
    ctx: CanvasRenderingContext2D,
    tank: TankConfig,
    fishInTank: FishEntity[],
    bounds: TankRenderContext
  ) => void;
}

const LIGHT_MODES: LightMode[] = ['daylight', 'amber', 'moonlight', 'off'];
const AERATION_LEVELS: AerationLevel[] = ['off', 'gentle', 'turbo'];
const FLOW_LEVELS: FlowLevel[] = ['calm', 'breeze', 'current'];
const SUBSTRATE_OPTIONS: SubstrateType[] = [
  'river-sand',
  'dark-slate',
  'quartz-gravel',
  'coral-crushed',
];

export const TankExpandedModal: React.FC<TankExpandedModalProps> = ({
  tank,
  fishInTank,
  soundEnabled,
  splashSignal,
  tankIndex,
  totalTanks,
  onClose,
  onPrevTank,
  onNextTank,
  onUpdateTank,
  onUpgradeNext,
  onSetLevel,
  onSplash,
  onWaterTap,
  renderFishLayer,
}) => {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const previousActiveElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        const focusable = modalRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusable || focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
        return;
      }
      if (e.key === 'ArrowLeft') {
        onPrevTank();
      } else if (e.key === 'ArrowRight') {
        onNextTank();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.requestAnimationFrame(() => {
        if (previousActiveElement?.isConnected) previousActiveElement.focus();
      });
    };
  }, [onClose, onPrevTank, onNextTank]);

  const rawRatio = tank.slot.colSpan / tank.slot.rowSpan;
  const clampedRatio = Math.max(0.65, Math.min(2.35, rawRatio));

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${tank.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#100d0b]/82 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden border-2 border-[#181311] bg-[#231d19] text-[#f5efe6] shadow-[8px_8px_0_#181311]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#181311] bg-[#1c1714] px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h2
              className="text-base font-bold text-[#f4b942] sm:text-lg"
              style={{ fontFamily: 'var(--font-display, inherit)' }}
            >
              {tank.name}
            </h2>
            <span className="text-xs text-[#cfc4b4]">
              {SHAPE_LABELS[tank.shape]} ·{' '}
              <span className="font-mono tabular-nums">{tank.gallons}G</span> ·{' '}
              <span className="font-mono tabular-nums text-[#a89c8c]">
                {tankIndex + 1}/{totalTanks}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrevTank}
              aria-label="Previous tank"
              className="flex min-h-[44px] shrink-0 items-center whitespace-nowrap border-2 border-[#181311] bg-[#2e2621] px-3 py-1 text-xs font-bold text-[#e8dfd1] transition-colors hover:bg-[#3d332c]"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={onNextTank}
              aria-label="Next tank"
              className="flex min-h-[44px] shrink-0 items-center whitespace-nowrap border-2 border-[#181311] bg-[#2e2621] px-3 py-1 text-xs font-bold text-[#e8dfd1] transition-colors hover:bg-[#3d332c]"
            >
              Next
            </button>
            <button
              type="button"
              onClick={onClose}
              ref={closeButtonRef}
              className="flex min-h-[44px] shrink-0 items-center whitespace-nowrap border-2 border-[#181311] bg-[#f4b942] px-3 py-1 text-xs font-bold text-[#181311] shadow-[2px_2px_0_#181311] transition-transform active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-[#ffd06b]"
            >
              {/* 9 Dec 2026 mobile-format pass: the three-button
                  group ran ~22 px over at 320 px and the panel's
                  overflow-hidden clipped "Back to Stack". Short
                  label below sm. */}
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">Back to Stack</span>
            </button>
          </div>
        </div>

        {/* Main Content: Zoomed Tank + Upgrade & Water Menu */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Left: Zoomed Interactive Tank Stage */}
          <div className="flex flex-col items-center justify-center border-b-2 border-[#181311] bg-[#161210] p-5 md:col-span-7 md:border-b-0 md:border-r-2 sm:p-7">
            <div
              className="w-full max-w-[460px] shadow-[6px_6px_0_#0f0c0b]"
              style={{
                aspectRatio: `${clampedRatio}`,
                maxHeight: '400px',
              }}
            >
              <TankCanvas
                tank={tank}
                fishInTank={fishInTank}
                isSelected={true}
                soundEnabled={soundEnabled}
                splashSignal={splashSignal}
                mode="expanded"
                onSelect={() => undefined}
                onWaterTap={onWaterTap}
                renderFishLayer={renderFishLayer}
              />
            </div>

            <div className="mt-4 flex w-full max-w-[460px] items-center justify-end text-xs text-[#b5aa99]">
              <button
                type="button"
                onClick={onSplash}
                className="flex min-h-[44px] shrink-0 items-center whitespace-nowrap border-2 border-[#181311] bg-[#f4b942] px-3 py-1 text-xs font-bold text-[#181311] shadow-[2px_2px_0_#181311] transition-transform active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-[#ffd06b]"
              >
                Splash
              </button>
            </div>
          </div>

          {/* Right: Tank Upgrade Menu & Water Settings */}
          <div className="flex flex-col justify-between gap-5 p-4 md:col-span-5 sm:p-5">
            {/* 3-Tier Upgrade Track */}
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#cfc4b4]">
                  Tank Upgrades
                </h3>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#8fd9a8]">
                  Lv {tank.upgradeLevel}/3
                </span>
              </div>

              <div className="space-y-1.5">
                {([1, 2, 3] as TankUpgradeLevel[]).map((lvl) => {
                  const unlocked = tank.upgradeLevel >= lvl;
                  const isCurrent = tank.upgradeLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onSetLevel(lvl)}
                      className={`flex min-h-[44px] w-full items-center justify-between border-2 border-[#181311] px-3 py-2 text-left text-xs transition-colors ${
                        unlocked
                          ? 'bg-[#2f4a38] text-[#e6faec]'
                          : 'bg-[#2c241f] text-[#cfc4b4] hover:bg-[#382e28]'
                      }`}
                    >
                      <span className="font-semibold">
                        Lv {lvl} · {THEME_UPGRADE_STEPS[tank.decorTheme][lvl]}
                      </span>
                      <span className="font-mono text-xs tabular-nums">
                        {isCurrent ? 'Active' : unlocked ? 'Owned' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={tank.upgradeLevel >= 3}
                  onClick={onUpgradeNext}
                  className={`min-h-[44px] flex-1 border-2 border-[#181311] px-3 py-2 text-xs font-bold transition-transform ${
                    tank.upgradeLevel >= 3
                      ? 'cursor-default bg-[#355440] text-[#b9e6c9]'
                      : 'bg-[#8fd9a8] text-[#181311] shadow-[3px_3px_0_#181311] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-[#a6e6bc]'
                  }`}
                >
                  {tank.upgradeLevel >= 3
                    ? 'Maxed'
                    : `Upgrade to Lv ${tank.upgradeLevel + 1}`}
                </button>

                {tank.upgradeLevel > 0 && (
                  <button
                    type="button"
                    onClick={() => onSetLevel(0)}
                    className="flex min-h-[44px] shrink-0 items-center whitespace-nowrap border-2 border-[#181311] bg-[#2e2621] px-3 py-2 text-xs font-semibold text-[#d8cdbd] hover:bg-[#3d332c]"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Water & Lighting Controls */}
            <div className="space-y-3 border-t-2 border-[#181311] pt-4">
              {/* Light */}
              <div className="space-y-1">
                <span className="text-xs text-[#b5aa99]">Light</span>
                <div className="grid grid-cols-4 border-2 border-[#181311] bg-[#181311]">
                  {LIGHT_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateTank({ lightMode: mode })}
                      className={`min-h-[44px] py-1.5 text-xs font-semibold transition-colors ${
                        tank.lightMode === mode
                          ? 'bg-[#f4b942] text-[#181311]'
                          : 'bg-[#2e2621] text-[#e8dfd1] hover:bg-[#3d332c]'
                      }`}
                    >
                      {LIGHT_PALETTES[mode].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Air & Flow */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <span className="text-xs text-[#b5aa99]">Bubbles</span>
                  <div className="grid grid-cols-3 border-2 border-[#181311] bg-[#181311]">
                    {AERATION_LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => onUpdateTank({ aeration: lvl })}
                        className={`min-h-[44px] py-1 text-xs font-semibold capitalize transition-colors ${
                          tank.aeration === lvl
                            ? 'bg-[#68d6e8] text-[#181311]'
                            : 'bg-[#2e2621] text-[#e8dfd1] hover:bg-[#3d332c]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-[#b5aa99]">Current</span>
                  <div className="grid grid-cols-3 border-2 border-[#181311] bg-[#181311]">
                    {FLOW_LEVELS.map((flow) => (
                      <button
                        key={flow}
                        type="button"
                        onClick={() => onUpdateTank({ flow })}
                        className={`min-h-[44px] py-1 text-xs font-semibold capitalize transition-colors ${
                          tank.flow === flow
                            ? 'bg-[#8fd9a8] text-[#181311]'
                            : 'bg-[#2e2621] text-[#e8dfd1] hover:bg-[#3d332c]'
                        }`}
                      >
                        {flow}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Substrate & Fill */}
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1 text-xs text-[#b5aa99]">
                  <span>Substrate</span>
                  <select
                    value={tank.substrate}
                    onChange={(e) =>
                      onUpdateTank({ substrate: e.target.value as SubstrateType })
                    }
                    className="min-h-[44px] border-2 border-[#181311] bg-[#2e2621] px-2 py-1.5 text-xs font-semibold text-[#f5efe6] focus:outline-none"
                  >
                    {SUBSTRATE_OPTIONS.map((sub) => (
                      <option
                        key={sub}
                        value={sub}
                        className="bg-[#231d19] text-[#f5efe6]"
                      >
                        {SUBSTRATE_STYLES[sub].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs text-[#b5aa99]">
                  <span className="flex justify-between">
                    <span>Water Level</span>
                    <span className="font-mono tabular-nums text-[#f5efe6]">
                      {Math.round(tank.waterLevel * 100)}%
                    </span>
                  </span>
                  <span className="flex min-h-[44px] items-center">
                    <input
                      type="range"
                      min={0.68}
                      max={0.9}
                      step={0.01}
                      value={tank.waterLevel}
                      onChange={(e) =>
                        onUpdateTank({ waterLevel: parseFloat(e.target.value) })
                      }
                      className="h-2 w-full accent-[#f4b942]"
                    />
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
