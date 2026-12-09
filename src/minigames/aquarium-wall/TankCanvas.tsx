/**
 * Adapted from newlandrose1-ai/Fishtank (commit c96e3ee) — 'Garage Aquarium Wall' widget. Originals preserved in docs/incoming/fishtank/. See that README for what was left out and why. This file is verbatim except for this header.
 */
import React, { useEffect, useRef, useState } from 'react';
import { waterAudio } from './audio';
import { LIGHT_PALETTES, SHAPE_LABELS, THEME_UPGRADE_STEPS } from './presets';
import type {
  FishEntity,
  TankConfig,
  TankRenderContext,
  WaterTapEvent,
} from './types';
import { TankWaterSimulation } from './waterRenderer';

interface TankCanvasProps {
  tank: TankConfig;
  fishInTank: FishEntity[];
  isSelected: boolean;
  soundEnabled: boolean;
  splashSignal?: number;
  mode?: 'stack' | 'expanded';
  onSelect: (tank: TankConfig) => void;
  onWaterTap?: (event: WaterTapEvent) => void;
  renderFishLayer?: (
    ctx: CanvasRenderingContext2D,
    tank: TankConfig,
    fishInTank: FishEntity[],
    bounds: TankRenderContext
  ) => void;
}

export const TankCanvas: React.FC<TankCanvasProps> = ({
  tank,
  fishInTank,
  isSelected,
  soundEnabled,
  splashSignal = 0,
  mode = 'stack',
  onSelect,
  onWaterTap,
  renderFishLayer,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<TankWaterSimulation | null>(null);
  const isPointerDownRef = useRef(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const didDragRef = useRef(false);
  const lastDragSplashRef = useRef(0);
  const prevUpgradeLevelRef = useRef(tank.upgradeLevel);

  const tankRef = useRef(tank);
  tankRef.current = tank;

  const fishRef = useRef(fishInTank);
  fishRef.current = fishInTank;

  const renderFishLayerRef = useRef(renderFishLayer);
  renderFishLayerRef.current = renderFishLayer;

  const [size, setSize] = useState({ width: 240, height: 180 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 16 && rect.height > 16) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);

    if (!simRef.current) {
      simRef.current = new TankWaterSimulation(size.width, size.height);
    } else {
      simRef.current.resize(size.width, size.height);
    }
  }, [size.width, size.height]);

  useEffect(() => {
    if (splashSignal <= 0 || !simRef.current) return;
    simRef.current.splash(0.5, 42);
    simRef.current.spawnBubbleBurst(0.5, 0.5, 10);
    if (soundEnabled) {
      waterAudio.playSplash(0.78);
    }
  }, [splashSignal, soundEnabled]);

  useEffect(() => {
    if (tank.upgradeLevel > prevUpgradeLevelRef.current && simRef.current) {
      simRef.current.splash(0.52, 36);
      simRef.current.spawnBubbleBurst(0.52, 0.65, 14);
    }
    prevUpgradeLevelRef.current = tank.upgradeLevel;
  }, [tank.upgradeLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!simRef.current) {
      simRef.current = new TankWaterSimulation(size.width, size.height);
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let active = document.visibilityState === 'visible';
    let lastTime = performance.now();
    const startTime = lastTime;

    const schedule = () => {
      if (active) rafId = window.requestAnimationFrame(frame);
    };

    const frame = (now: number) => {
      if (!active) return;
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      const sim = simRef.current;
      if (sim) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        sim.step(dt, elapsed, tankRef.current, mediaQuery.matches);
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        sim.render(
          ctx,
          tankRef.current,
          elapsed,
          fishRef.current,
          renderFishLayerRef.current
        );
        ctx.restore();
      }

      schedule();
    };

    const onVisibilityChange = () => {
      active = document.visibilityState === 'visible';
      window.cancelAnimationFrame(rafId);
      if (active) {
        lastTime = performance.now();
        schedule();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    schedule();
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.cancelAnimationFrame(rafId);
    };
  }, [size.width, size.height]);

  const disturbWaterAtPointer = (
    clientX: number,
    clientY: number,
    isDrag: boolean
  ) => {
    const canvas = canvasRef.current;
    const sim = simRef.current;
    if (!canvas || !sim) return;

    const rect = canvas.getBoundingClientRect();
    const normX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const normY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const waterTopNorm = 1 - tank.waterLevel;
    const isSurface = Math.abs(normY - waterTopNorm) < 0.14;

    if (isDrag) {
      const now = performance.now();
      if (now - lastDragSplashRef.current < 48) return;
      lastDragSplashRef.current = now;
      sim.splash(normX, isSurface ? 22 : 12);
      if (normY > waterTopNorm) {
        sim.spawnBubbleBurst(normX, normY, 2);
      }
    } else {
      sim.splash(normX, isSurface ? 44 : 26);
      if (normY > waterTopNorm) {
        sim.spawnBubbleBurst(normX, normY, 8);
      }
      if (soundEnabled) {
        waterAudio.playSplash(isSurface ? 0.85 : 0.55);
      }
    }

    onWaterTap?.({
      tankId: tank.id,
      normX,
      normY,
      isSurface,
    });
  };

  const palette = LIGHT_PALETTES[tank.lightMode];
  const isRimless = tank.frameStyle === 'rimless';
  const isHeavyIron = tank.frameStyle === 'heavy-iron';
  const isBrass = tank.frameStyle === 'brass-trim';
  const isExpanded = mode === 'expanded';

  return (
    <div
      role={isExpanded ? undefined : 'button'}
      tabIndex={isExpanded ? undefined : 0}
      aria-label={
        isExpanded
          ? undefined
          : `${tank.name}, ${tank.gallons} gallons, Lv ${tank.upgradeLevel}/3. Tap to inspect and upgrade.`
      }
      onKeyDown={
        isExpanded
          ? undefined
          : (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(tank);
              }
            }
      }
      onPointerDown={(e) => {
        isPointerDownRef.current = true;
        didDragRef.current = false;
        pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
        disturbWaterAtPointer(e.clientX, e.clientY, false);
      }}
      onPointerMove={(e) => {
        if (!isPointerDownRef.current) return;
        if (pointerDownPosRef.current) {
          const dist = Math.hypot(
            e.clientX - pointerDownPosRef.current.x,
            e.clientY - pointerDownPosRef.current.y
          );
          if (dist > 8) {
            didDragRef.current = true;
          }
        }
        disturbWaterAtPointer(e.clientX, e.clientY, true);
      }}
      onPointerUp={() => {
        const shouldOpen =
          !isExpanded && isPointerDownRef.current && !didDragRef.current;
        isPointerDownRef.current = false;
        pointerDownPosRef.current = null;
        if (shouldOpen) {
          onSelect(tank);
        }
      }}
      onPointerLeave={() => {
        isPointerDownRef.current = false;
        pointerDownPosRef.current = null;
      }}
      className={`group relative flex h-full w-full select-none flex-col overflow-hidden border-2 bg-[#161210] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
        isExpanded
          ? 'cursor-crosshair border-[#181311]'
          : isSelected
          ? 'z-20 cursor-pointer border-[#f4b942]'
          : 'cursor-pointer border-[#181311] hover:border-[#f4b942]/80'
      }`}
    >
      {/* Top tank rim + hood light */}
      <div
        className={`relative flex w-full shrink-0 items-center justify-center border-b border-[#181311] ${
          isRimless
            ? isExpanded
              ? 'h-[6px] bg-[#2a3436]'
              : 'h-[4px] bg-[#2a3436]'
            : isBrass
            ? isExpanded
              ? 'h-[10px] bg-[#4a3a24]'
              : 'h-[7px] bg-[#4a3a24]'
            : isHeavyIron
            ? isExpanded
              ? 'h-[11px] bg-[#222528]'
              : 'h-[8px] bg-[#222528]'
            : isExpanded
            ? 'h-[10px] bg-[#2a2522]'
            : 'h-[7px] bg-[#2a2522]'
        }`}
      >
        <div
          className="h-[2px] w-[80%]"
          style={{
            backgroundColor: palette.hoodStrip,
            opacity: tank.lightMode === 'off' ? 0.25 : 0.95,
          }}
        />
      </div>

      {/* Main glass tank viewport */}
      <div
        ref={containerRef}
        className={`relative min-h-0 flex-1 overflow-hidden bg-[#0e1518] ${
          isRimless
            ? 'border-x border-[#496366]/60'
            : isBrass
            ? 'border-x-[3px] border-[#453520]'
            : isHeavyIron
            ? 'border-x-[4px] border-[#24282b]'
            : 'border-x-[3px] border-[#26211e]'
        }`}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none"
        />

        {/* Corner hardware accents for heavy-iron / brass frames */}
        {(isHeavyIron || isBrass) && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <span
              className={`absolute left-0 top-0 h-2 w-2 border-b border-r border-[#181311] ${
                isBrass ? 'bg-[#b3893b]' : 'bg-[#464c52]'
              }`}
            />
            <span
              className={`absolute right-0 top-0 h-2 w-2 border-b border-l border-[#181311] ${
                isBrass ? 'bg-[#b3893b]' : 'bg-[#464c52]'
              }`}
            />
            <span
              className={`absolute bottom-0 left-0 h-2 w-2 border-r border-t border-[#181311] ${
                isBrass ? 'bg-[#b3893b]' : 'bg-[#464c52]'
              }`}
            />
            <span
              className={`absolute bottom-0 right-0 h-2 w-2 border-l border-t border-[#181311] ${
                isBrass ? 'bg-[#b3893b]' : 'bg-[#464c52]'
              }`}
            />
          </div>
        )}

        {/* Hover tag on stack view only */}
        {!isExpanded && (
          <span
            className={`pointer-events-none absolute right-1.5 top-1.5 border border-[#181311] px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums leading-none transition-opacity ${
              isSelected
                ? 'bg-[#f4b942] text-[#181311] opacity-100'
                : 'bg-[#1c1715]/90 text-[#efe7da] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
            }`}
          >
            {tank.gallons}G · Lv{tank.upgradeLevel}
          </span>
        )}
      </div>

      {/* Bottom tank rim */}
      <div
        className={`w-full shrink-0 border-t border-[#181311] ${
          isRimless
            ? isExpanded
              ? 'h-[5px] bg-[#242e30]'
              : 'h-[3px] bg-[#242e30]'
            : isBrass
            ? isExpanded
              ? 'h-[10px] bg-[#42331f]'
              : 'h-[7px] bg-[#42331f]'
            : isHeavyIron
            ? isExpanded
              ? 'h-[11px] bg-[#1e2124]'
              : 'h-[8px] bg-[#1e2124]'
            : isExpanded
            ? 'h-[10px] bg-[#241f1c]'
            : 'h-[7px] bg-[#241f1c]'
        }`}
      />
    </div>
  );
};
