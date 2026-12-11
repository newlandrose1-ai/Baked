import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Hand, Eye, Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { BIBLE_TOLERANCE_FRACTION } from '../../game/rules.ts';
import {
  POUR_MAX_RATE_G_PER_S,
  POUR_RAMP_DOUBLING_MS,
  POUR_START_RATE_G_PER_S,
} from '../../game/config.ts';
import { serveApCost, settleOrder } from '../../game/engine.ts';
import { store, useStore } from '../../game/store.ts';
import { Hud } from '../../components/Hud.tsx';
import { ORDER_PRESETS } from './minigame/presets';
import {
  MODIFIER_CATALOG,
  MinigameResult,
  ModifierId,
  ToleranceTier,
} from './minigame/types';
import { EngineSnapshot, FlourPouringEngine } from './minigame/FlourPouringEngine';
import { usePourInput } from './minigame/usePourInput';
import { ScaleVesselCanvas } from './components/ScaleVesselCanvas';
import { ResultPanel } from './components/ResultPanel';
import { soundEngine } from './audio/soundEngine';

/** No modifiers in order mode — a real order is always poured
    clean (see the order-mode note below). One stable empty array
    so the reset callback does not churn every render. */
const EMPTY_MODIFIERS: ModifierId[] = [];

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
  const orderApCost = gameOrder ? serveApCost(game, gameOrder) : 0;

  // MODIFIERS REMOVED FROM THE ORDER PATH (8 Dec 2026,
  // visual-consistency sweep): Shaky Hands / Cheap Scale were a
  // prototype harness that changed a real order's difficulty — a
  // back door in the day loop. In order mode the pour is always
  // clean: an accelerating pour from the POUR_* start rate, true
  // scale readout. Practice presets keep the toggles; they are
  // the demo harness, not a real order.
  const effectiveModifiers = orderMode ? EMPTY_MODIFIERS : modifiers;

  const activePreset = ORDER_PRESETS[presetIndex];
  const order = useMemo(
    () => gameOrder
      ? {
          targetWeight: gameOrder.targetWeight,
          tolerancePercentage: BIBLE_TOLERANCE_FRACTION,
          fixedSalePrice: gameOrder.price,
          ingredientPerGram: 1.0,
        }
      : activePreset.order,
    [gameOrder, activePreset],
  );

  const engineRef = useRef<FlourPouringEngine>(
    new FlourPouringEngine(
      order,
      effectiveModifiers,
      {
        startRateGPerSec: POUR_START_RATE_G_PER_S,
        rampDoublingMs: POUR_RAMP_DOUBLING_MS,
        maxRateGPerSec: POUR_MAX_RATE_G_PER_S,
      },
      {},
      performance.now(),
    )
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
  const [pressForce, setPressForce] = useState<number>(0.5);
  const [hasPoured, setHasPoured] = useState<boolean>(false);
  const [submittedResult, setSubmittedResult] = useState<MinigameResult | null>(null);
  /** Order mode: did the engine accept the settlement? A failed
      settlement (not enough stock/AP) leaves the order pending,
      so the player must be able to re-pour. */
  const [settledOk, setSettledOk] = useState<boolean>(false);

  const resetMinigame = useCallback(
    (nextOrder = order, nextMods = effectiveModifiers) => {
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
      setPressForce(0.5);
      setHasPoured(false);
      setSubmittedResult(null);
      setSettledOk(false);
    },
    [order, effectiveModifiers]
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
    // Practice only — the toggles are not rendered in order mode.
    if (orderMode) return;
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

  const handlePourStart = useCallback((pressure: number) => {
    if (submittedResult || isPouring) return;
    engineRef.current.startPour(pressure);
    setPressForce(pressure);
    setIsPouring(true);
    setHasPoured(true);
    soundEngine.triggerHaptic('pourStart');
    soundEngine.startPourSound();
  }, [isPouring, submittedResult]);

  const handlePressureChange = useCallback((pressure: number) => {
    engineRef.current.setPourPressure(pressure);
    setPressForce(pressure);
  }, []);

  const handlePourStop = useCallback(() => {
    if (!engineRef.current.isPouring()) return;
    engineRef.current.stopPour();
    setIsPouring(false);
    setPressForce(0.5);
    soundEngine.triggerHaptic('pourStop');
    soundEngine.stopPourSound();
  }, []);

  const handleManualSubmit = useCallback(() => {
    if (submittedResult || !hasPoured) return;
    handlePourStop();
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

    setSubmittedResult(result);

    // Day-loop order mode: settle through the engine. The engine
    // owns money, flour, loyalty and AP, and refuses to settle the
    // same order twice — so a re-pour after settling just reports
    // that the order is done.
    if (gameOrder) {
      const settled = store.dispatch((g) =>
        settleOrder(g, gameOrder.id, Math.round(result.finalWeight)),
      );
      setSettledOk(settled.ok);
      setSettlementMessage(settled.ok ? settled.message ?? null : settled.reason);
    }
  }, [submittedResult, hasPoured, handlePourStop, gameOrder]);

  const { pointerHandlers } = usePourInput({
    enabled: submittedResult === null,
    canSubmit: hasPoured && submittedResult === null,
    onPourStart: handlePourStart,
    onPressureChange: handlePressureChange,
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

  return (
    <div className="screen-frame bakery-worktop flour-pour-scene flex min-h-0 flex-col overflow-hidden text-[#e8e6e3]">
      {orderMode && <Hud game={game} />}
      <header className="shrink-0 border-b border-[#4c3420]/70 bg-[#1e120a]/75">
        <div className="mx-auto flex min-w-0 max-w-[1200px] items-center gap-2 px-2.5 py-1.5 sm:px-6 sm:py-2">
          <button
            type="button"
            onClick={() => nav('/garage')}
            aria-label="Return to the garage"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[#4c3420] bg-[#241a12]/80 text-[#f6ead5] transition-colors hover:border-[#e8a33d]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          {!orderMode && (
            <nav aria-label="Practice orders" className="hidden shrink-0 items-center gap-3 text-xs font-medium sm:flex">
              {ORDER_PRESETS.map((preset) => {
                const active = preset.id === activePreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    aria-pressed={active}
                    className={`min-h-[40px] whitespace-nowrap border-b px-1 transition-colors ${
                      active ? 'border-[#e8a33d] text-[#e8a33d]' : 'border-transparent text-[#a89a80] hover:text-[#f6ead5]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </nav>
          )}

          <span className="ml-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Enable sound' : 'Mute sound'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#4c3420] bg-[#241a12]/80 text-[#f6ead5]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => resetMinigame()}
              aria-label="Reset the pour"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#4c3420] bg-[#241a12]/80 text-[#f6ead5] transition-colors hover:border-[#e8a33d]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </span>
        </div>
      </header>

      {/* Practice harness strip — practice presets only. The order
          path has no strip at all: no prototype label, no modifier
          toggles, nothing between the player and the pour. */}
      {!orderMode && (
        <div className="shrink-0 border-b border-[#4c3420] bg-[#1e120a]/80">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-2.5 py-1.5 sm:flex-row sm:items-center sm:justify-end sm:gap-4 sm:px-6 sm:py-2">
            <nav aria-label="Practice orders" className="flex gap-2 overflow-x-auto sm:hidden">
              {ORDER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  aria-pressed={preset.id === activePreset.id}
                  className={`min-h-[40px] shrink-0 rounded border px-2 text-[11px] ${
                    preset.id === activePreset.id
                      ? 'border-[#e8a33d] text-[#e8a33d]'
                      : 'border-[#4c3420] text-[#a89a80]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </nav>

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
                    className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded border px-2 py-1 text-xs font-medium transition-colors cursor-pointer sm:px-3 sm:py-2 ${
                      active
                        ? 'bg-[#e8a33d]/20 border-[#e8a33d] text-[#fae6c3]'
                        : 'bg-[#241a12] border-[#4c3420] text-[#a89a80] hover:text-[#f6ead5]'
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
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto flex min-h-0 w-full max-w-[1200px] flex-1 flex-col overflow-hidden px-2.5 py-2 sm:px-6 sm:py-3">
        {submittedResult ? (
          <ResultPanel
            order={order}
            result={submittedResult}
            onReplaySame={() => resetMinigame()}
            onNextPreset={orderMode ? () => nav('/garage') : handleNextPreset}
            settlementMessage={settlementMessage}
            settled={orderMode ? settledOk : false}
            nextLabel={orderMode ? 'Back to Garage' : undefined}
          />
        ) : (
          <div className="mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col gap-2">
            <div className="flour-order-chit flex min-h-[42px] shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-1.5 sm:min-h-[48px] sm:px-5">
              <span className="truncate font-serif-baked text-sm font-semibold uppercase tracking-[0.12em] sm:text-base">
                {orderMode && gameOrder ? gameOrder.customerName : activePreset.subtitle.split('·')[0].trim()}
              </span>
              <span className="flex shrink-0 items-end gap-2">
                {orderMode && <span className="font-mono text-xs font-bold uppercase tracking-wide text-[#6b3f18]">{orderApCost === 0 ? 'free serve' : `${orderApCost} AP to serve`}</span>}
                <span className="font-mono text-xl font-bold tabular-nums sm:text-2xl">{order.targetWeight} g</span>
              </span>
            </div>

            <ScaleVesselCanvas
              order={order}
              modifiers={effectiveModifiers}
              snapshotRef={snapshotRef}
              displayedWeight={displayedWeight}
              onTickFrame={handleTickFrame}
            />

            <div className="minigame-dock shrink-0 pt-1 pb-[max(0.2rem,env(safe-area-inset-bottom))]">
              <div className="mx-auto grid max-w-[420px] grid-cols-[1fr_58px] gap-2 sm:gap-3">
                <button
                  type="button"
                  {...pointerHandlers}
                  aria-label={isPouring ? 'Release to stop pouring flour' : 'Press gently to pour; hold to increase the flow'}
                  aria-pressed={isPouring}
                  style={{
                    transform: isPouring
                      ? `translateY(${pressForce * 3}px) scale(${1 - pressForce * 0.018})`
                      : undefined,
                  }}
                  className={`pour-pressure-pad inline-flex min-h-[56px] select-none items-center justify-center rounded-xl border transition-[background-color,box-shadow,transform] duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8a33d] touch-none ${
                    isPouring
                      ? 'baked-plaque-active border-[#e8a33d] text-[#fffbeb]'
                      : 'border-[#e8a33d] bg-[#e8a33d] text-[#241914] hover:bg-[#d18f2e]'
                  }`}
                >
                  <Hand aria-hidden="true" className="h-6 w-6" />
                  <span className="ml-2 text-sm font-semibold">{isPouring ? 'Release to stop' : 'Hold to add'}</span>
                </button>

                <button
                  type="button"
                  disabled={!hasPoured}
                  onClick={handleManualSubmit}
                  aria-label="Weigh and finish this pour"
                  className={`inline-flex min-h-[56px] items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd18b] ${
                    hasPoured
                      ? 'baked-plaque text-[#f6ead5] hover:brightness-110'
                      : 'cursor-not-allowed border-[#4c3420] bg-[#2a2018] text-[#78716c]'
                  }`}
                >
                  <Check aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
