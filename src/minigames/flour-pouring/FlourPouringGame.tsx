import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Hand, Eye, Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { BIBLE_TOLERANCE_FRACTION } from '../../game/rules.ts';
import { settleOrder } from '../../game/engine.ts';
import { store, useStore } from '../../game/store.ts';
import { ORDER_PRESETS } from './minigame/presets';
import {
  MODIFIER_CATALOG,
  MinigameResult,
  ModifierId,
  ToleranceTier,
} from './minigame/types';
import { calculateImpliedEconomy, computeToleranceBand } from './minigame/rules';
import { EngineSnapshot, FlourPouringEngine } from './minigame/FlourPouringEngine';
import { usePourInput } from './minigame/usePourInput';
import { ScaleVesselCanvas } from './components/ScaleVesselCanvas';
import { ResultPanel } from './components/ResultPanel';
import { soundEngine } from './audio/soundEngine';

export default function FlourPouringGame() {
  const [presetIndex, setPresetIndex] = useState<number>(1); // Standard Tolerance default
  const [modifiers, setModifiers] = useState<ModifierId[]>([]);
  const [muted, setMuted] = useState<boolean>(false);
  const [settlementMessage, setSettlementMessage] = useState<string | null>(null);
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const { game } = useStore();

  // Day-loop order mode: ?order=<id> fulfils one of today's orders
  // instead of a practice preset. The order's weight and price come
  // from the game; the band is always the bible ±7.5%. Submitting
  // settles the order through the engine (the single settlement
  // owner) — money, flour, loyalty and AP all move at once.
  const gameOrder = searchParams.get('order')
    ? game.orders.find((o) => o.id === searchParams.get('order'))
    : undefined;
  const orderMode = Boolean(gameOrder);

  const activePreset = ORDER_PRESETS[presetIndex];
  const order = gameOrder
    ? {
        targetWeight: gameOrder.targetWeight,
        tolerancePercentage: BIBLE_TOLERANCE_FRACTION,
        fixedSalePrice: gameOrder.price,
        ingredientPerGram: 1.0,
      }
    : activePreset.order;
  const band = computeToleranceBand(order);

  const engineRef = useRef<FlourPouringEngine>(
    new FlourPouringEngine(order, modifiers, {}, {}, performance.now())
  );
  const snapshotRef = useRef<EngineSnapshot>({
    actualWeight: 0,
    displayedWeight: 0,
    pouring: false,
    instantRate: 0,
    baselineRate: engineRef.current.baselineFlowRate,
  });
  const lastStepRef = useRef<number>(0);

  const [displayedWeight, setDisplayedWeight] = useState<number>(0);
  const [isPouring, setIsPouring] = useState<boolean>(false);
  const [hasPoured, setHasPoured] = useState<boolean>(false);
  const [submittedResult, setSubmittedResult] = useState<MinigameResult | null>(null);
  const [displayAtSubmit, setDisplayAtSubmit] = useState<number>(0);

  const resetMinigame = useCallback(
    (nextOrder = order, nextMods = modifiers) => {
      soundEngine.stopPourSound();
      const now = performance.now();
      engineRef.current.reset(nextOrder, nextMods, now);
      snapshotRef.current = {
        actualWeight: 0,
        displayedWeight: 0,
        pouring: false,
        instantRate: 0,
        baselineRate: engineRef.current.baselineFlowRate,
      };
      lastStepRef.current = 0;
      setDisplayedWeight(0);
      setIsPouring(false);
      setHasPoured(false);
      setSubmittedResult(null);
      setDisplayAtSubmit(0);
    },
    [order, modifiers]
  );

  // Clean up audio if unmounted
  useEffect(() => {
    return () => {
      soundEngine.stopPourSound();
    };
  }, []);

  const handleSelectPreset = (tier: ToleranceTier) => {
    const idx = ORDER_PRESETS.findIndex((p) => p.id === tier);
    if (idx === -1) return;
    setPresetIndex(idx);
    resetMinigame(ORDER_PRESETS[idx].order, modifiers);
  };

  const handleToggleModifier = (modId: ModifierId) => {
    const exists = modifiers.includes(modId);
    const nextMods = exists
      ? modifiers.filter((m) => m !== modId)
      : [...modifiers, modId];
    setModifiers(nextMods);
    engineRef.current.setModifiers(nextMods);
  };

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    if (next) soundEngine.stopPourSound();
    setMuted(next);
  };

  const handlePourStart = useCallback(() => {
    if (submittedResult) return;
    engineRef.current.startPour();
    setIsPouring(true);
    setHasPoured(true);
    soundEngine.startPourSound();
  }, [submittedResult]);

  const handlePourStop = useCallback(() => {
    if (!engineRef.current.isPouring()) return;
    engineRef.current.stopPour();
    setIsPouring(false);
    soundEngine.stopPourSound();
  }, []);

  const handleManualSubmit = useCallback(() => {
    if (submittedResult || !hasPoured) return;
    handlePourStop();
    const now = performance.now();
    const snapDisplay = engineRef.current.getDisplayWeight(now);
    const result = engineRef.current.submit();

    if (result.overfilled) {
      soundEngine.playSubmitOutcome('overfill');
    } else if (result.underfilled) {
      soundEngine.playSubmitOutcome('underfill');
    } else if (result.hooks.perfectHitCandidate) {
      soundEngine.playSubmitOutcome('perfect');
    } else {
      soundEngine.playSubmitOutcome('inBand');
    }

    setDisplayAtSubmit(snapDisplay);
    setSubmittedResult(result);

    // Day-loop order mode: settle through the engine. The engine
    // owns money, flour, loyalty and AP, and refuses to settle the
    // same order twice — so a re-pour after settling just reports
    // that the order is done.
    if (gameOrder) {
      const settled = store.dispatch((g) =>
        settleOrder(g, gameOrder.id, Math.round(result.finalWeight)),
      );
      setSettlementMessage(settled.ok ? settled.message ?? null : settled.reason);
    }
  }, [submittedResult, hasPoured, handlePourStop, gameOrder]);

  const { pointerHandlers } = usePourInput({
    enabled: submittedResult === null,
    canSubmit: hasPoured && submittedResult === null,
    onPourStart: handlePourStart,
    onPourStop: handlePourStop,
    onSubmit: handleManualSubmit,
  });

  const handleTickFrame = useCallback((dtSeconds: number, nowMs: number) => {
    const snap = engineRef.current.tick(dtSeconds, nowMs);
    snapshotRef.current = snap;
    setDisplayedWeight(snap.displayedWeight);

    if (snap.pouring) {
      soundEngine.modulatePourSound(snap.instantRate, snap.baselineRate);
    }

    if (engineRef.current.hasModifier('CheapScale')) {
      const stepped = Math.round(snap.displayedWeight);
      if (stepped !== lastStepRef.current) {
        if (stepped > 0) soundEngine.playScaleTick();
        lastStepRef.current = stepped;
      }
    }
  }, []);

  const handleNextPreset = () => {
    const nextIdx = (presetIndex + 1) % ORDER_PRESETS.length;
    setPresetIndex(nextIdx);
    resetMinigame(ORDER_PRESETS[nextIdx].order, modifiers);
  };

  const hasCheapScale = modifiers.includes('CheapScale');
  const maxGauge = order.targetWeight * 1.32;
  const pct = (w: number) => Math.max(0, Math.min(100, (w / maxGauge) * 100));
  const needlePct = pct(displayedWeight);
  const bandMinPct = pct(band.minWeight);
  const bandMaxPct = pct(band.maxWeight);
  const targetPct = pct(band.targetWeight);

  const displayOver = displayedWeight > band.maxWeight;
  const displayInBand =
    displayedWeight >= band.minWeight && displayedWeight <= band.maxWeight;

  return (
    <div className="min-h-screen workbench-surface flex flex-col">
      {/* 3-Zone Top Bar — FIXED 8 Dec 2026 (mobile audit): at 360 px
          the brand + three preset tabs + Reset did not fit one row
          (whitespace-nowrap everywhere), so the page scrolled
          sideways. The bar now wraps, the padding drops to px-3,
          and the preset tabs are 44 px targets. */}
      <header className="border-b border-[#2E2925] bg-[#12100E]/90">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-3 sm:px-6 sm:py-4">
          <span className="shrink-0 whitespace-nowrap text-xl font-display font-bold tracking-tight text-[#F4EFE6]">
            Bread Dealer
          </span>

          {orderMode && gameOrder ? (
            <span className="text-sm font-medium text-[#F59E0B]">
              {gameOrder.customerName} · Day {gameOrder.day} order · ${gameOrder.price}
            </span>
          ) : (
            <nav aria-label="Order Tolerance Presets" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium">
              {ORDER_PRESETS.map((preset) => {
                const active = preset.id === activePreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap px-1 py-2 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#F59E0B] border-b border-[#F59E0B]'
                        : 'text-[#A8A29E] hover:text-[#F4EFE6]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </nav>
          )}

          <button
            type="button"
            onClick={() => resetMinigame()}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#3A342F] bg-[#292524] px-4 py-2 text-xs font-semibold text-[#F4EFE6] transition-colors hover:bg-[#3A342F] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Pour</span>
          </button>
        </div>
      </header>

      {/* Harness Strip (Modifiers + Audio) */}
      <div className="border-b border-[#26221F] bg-[#151311]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-3 py-2.5 text-xs sm:px-6">
          <div className="flex flex-wrap items-center gap-3 text-[#A8A29E]">
            <span className="text-[#F4EFE6] font-medium">Flour Pouring Prototype</span>
            <span aria-hidden="true">·</span>
            <span>
              {orderMode && gameOrder
                ? `${gameOrder.customerName} · ${gameOrder.targetWeight} g ±7.5%`
                : activePreset.subtitle}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Fixed Price ${order.fixedSalePrice}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(MODIFIER_CATALOG) as ModifierId[]).map((modId) => {
              const meta = MODIFIER_CATALOG[modId];
              const active = modifiers.includes(modId);
              return (
                <button
                  key={modId}
                  type="button"
                  onClick={() => handleToggleModifier(modId)}
                  aria-pressed={active}
                  title={meta.summary}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D97706]/20 border-[#F59E0B] text-[#FEF3C7]'
                      : 'bg-[#1C1917] border-[#2E2925] text-[#A8A29E] hover:text-[#F4EFE6]'
                  }`}
                >
                  {modId === 'ShakyHands' ? (
                    <Hand className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>{meta.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleToggleMute}
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded border border-[#2E2925] bg-[#1C1917] px-3 py-2 text-xs text-[#D6D3D1] hover:border-[#44403C] cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{muted ? 'Muted' : 'Sound On'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Stage */}
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-3 py-6 sm:px-6 sm:py-8">
        {submittedResult ? (
          <ResultPanel
            order={order}
            result={submittedResult}
            economy={calculateImpliedEconomy(order, submittedResult)}
            displayedWeightAtSubmit={displayAtSubmit}
            usedCheapScale={hasCheapScale}
            onReplaySame={() => resetMinigame()}
            onNextPreset={orderMode ? () => nav('/garage') : handleNextPreset}
            settlementMessage={settlementMessage}
            nextLabel={orderMode ? 'Back to Garage' : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left 8 Columns: Scale, Vessel & Controls */}
            <div className="lg:col-span-8 bg-[#1C1917] border border-[#2E2925] rounded-xl p-5 flex flex-col justify-between gap-4">
              {/* Scale Live Readout Row */}
              <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-[#2E2925]">
                <div>
                  <div className="text-xs text-[#A8A29E]">
                    {hasCheapScale ? 'Cheap Scale (10 g step · lagged)' : 'Scale Readout'}
                  </div>
                  <div className="text-4xl font-mono font-semibold text-[#FAF7F2] tabular-nums mt-0.5">
                    {hasCheapScale
                      ? `${displayedWeight.toFixed(0)} g`
                      : `${displayedWeight.toFixed(1)} g`}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-[#A8A29E]">Target &amp; Band</div>
                  <div className="text-lg font-mono font-medium text-[#F59E0B] tabular-nums mt-0.5">
                    {order.targetWeight} g
                    <span className="text-sm text-[#D6D3D1] ml-2">
                      ({band.minWeight.toFixed(1)}–{band.maxWeight.toFixed(1)} g)
                    </span>
                  </div>
                </div>
              </div>

              {/* Physical Sack + Stream + Graduated Vessel + Analog Dial Canvas */}
              <ScaleVesselCanvas
                order={order}
                modifiers={modifiers}
                snapshotRef={snapshotRef}
                onTickFrame={handleTickFrame}
              />

              {/* Tolerance Band Track */}
              <div>
                <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                  <span className="text-[#A8A29E]">0 g</span>
                  <span
                    className={
                      displayOver
                        ? 'text-[#F87171] font-semibold'
                        : displayInBand
                          ? 'text-[#34D399] font-semibold'
                          : 'text-[#D6D3D1]'
                    }
                  >
                    {displayOver
                      ? 'OVERFILL WASTE ZONE'
                      : displayInBand
                        ? 'IN TOLERANCE BAND'
                        : 'POURING TOWARD TARGET'}
                  </span>
                  <span className="text-[#A8A29E]">{maxGauge.toFixed(0)} g</span>
                </div>

                <div className="relative h-6 bg-[#141210] border border-[#2E2925] rounded-md overflow-hidden">
                  <div
                    className="absolute inset-y-0 bg-[#10B981]/25 border-x border-[#10B981]/70"
                    style={{
                      left: `${bandMinPct}%`,
                      width: `${bandMaxPct - bandMinPct}%`,
                    }}
                  />
                  <div
                    className="absolute inset-y-0 right-0 bg-[#DC2626]/20"
                    style={{ left: `${bandMaxPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 w-0.5 bg-[#F59E0B]"
                    style={{ left: `${targetPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 w-1 bg-[#FAF7F2] shadow-[0_0_8px_rgba(255,255,255,0.6)]"
                    style={{ left: `calc(${needlePct}% - 2px)` }}
                  />
                </div>
              </div>

              {/* Hold to Pour + Manual Submit Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <button
                  type="button"
                  {...pointerHandlers}
                  className={`min-h-[52px] px-6 py-3 rounded-lg font-semibold text-base select-none transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] cursor-pointer ${
                    isPouring
                      ? 'bg-[#B45309] text-[#FFFBEB] border border-[#F59E0B]'
                      : 'bg-[#D97706] hover:bg-[#B45309] text-[#12100E] border border-[#F59E0B]'
                  }`}
                >
                  {isPouring ? 'Pouring… Release to Stop' : 'Hold to Pour (Space)'}
                </button>

                <button
                  type="button"
                  disabled={!hasPoured}
                  onClick={handleManualSubmit}
                  className={`min-h-[52px] px-6 py-3 rounded-lg font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                    hasPoured
                      ? 'bg-[#F4EFE6] hover:bg-[#E7E0D3] text-[#1C1917] cursor-pointer'
                      : 'bg-[#292524] text-[#78716C] cursor-not-allowed border border-[#2E2925]'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>Submit (Enter)</span>
                </button>
              </div>
            </div>

            {/* Right 4 Columns: Order Spec & Pinned Rules Ticket */}
            <div className="lg:col-span-4 ticket-paper rounded-xl p-6 border border-[#D6CFC2] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-[#78716C] pb-3 border-b border-[#D6CFC2]">
                  <span>CUSTOMER ORDER</span>
                  <span>
                    {orderMode && gameOrder
                      ? `${gameOrder.customerName.toUpperCase()} · DAY ${gameOrder.day}`
                      : activePreset.label.toUpperCase()}
                  </span>
                </div>

                <h1 className="text-2xl font-display font-semibold text-[#1C1917] mt-4">
                  {orderMode && gameOrder
                    ? `${gameOrder.customerName}'s loaf`
                    : activePreset.subtitle.split('·')[0].trim()}
                </h1>

                <dl className="mt-5 space-y-3 text-sm border-t border-[#D6CFC2] pt-4">
                  <div className="flex justify-between">
                    <dt className="text-[#57534E]">Target Weight</dt>
                    <dd className="font-mono font-semibold text-[#1C1917] tabular-nums">
                      {order.targetWeight} g
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#57534E]">Tolerance</dt>
                    <dd className="font-mono font-medium text-[#1C1917] tabular-nums">
                      ±{(order.tolerancePercentage * 100).toFixed(1)}% (±{band.toleranceGrams.toFixed(2)} g)
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#57534E]">Accept Range</dt>
                    <dd className="font-mono text-[#1C1917] tabular-nums">
                      {band.minWeight.toFixed(2)}–{band.maxWeight.toFixed(2)} g
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#57534E]">Fixed Sale Price</dt>
                    <dd className="font-mono font-semibold text-[#065F46] tabular-nums">
                      ${order.fixedSalePrice}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#57534E]">Ingredient Ratio</dt>
                    <dd className="font-mono text-[#1C1917] tabular-nums">
                      {order.ingredientPerGram.toFixed(2)} / g poured
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 pt-4 border-t border-[#D6CFC2] text-xs text-[#57534E] space-y-2.5 leading-relaxed">
                <p>
                  <strong className="text-[#1C1917]">Fixed price:</strong> Overfilling consumes extra ingredients with zero extra pay.
                </p>
                <p>
                  <strong className="text-[#1C1917]">Manual commit:</strong> There is no auto-success. Decide when to stop and press Submit.
                </p>
                {modifiers.length > 0 && (
                  <div className="pt-2 border-t border-[#E5DEC9] space-y-1.5">
                    {modifiers.map((m) => (
                      <p key={m} className="text-[#92400E]">
                        <strong>{MODIFIER_CATALOG[m].label}:</strong> {MODIFIER_CATALOG[m].summary}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
