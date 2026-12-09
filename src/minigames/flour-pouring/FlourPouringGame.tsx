import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Hand, Eye, Info, Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { BIBLE_TOLERANCE_FRACTION } from '../../game/rules.ts';
import {
  POUR_MAX_RATE_G_PER_S,
  POUR_RAMP_DOUBLING_MS,
  POUR_START_RATE_G_PER_S,
} from '../../game/config.ts';
import { settleOrder } from '../../game/engine.ts';
import { store, useStore } from '../../game/store.ts';
import { Hud } from '../../components/Hud.tsx';
import { GarageZoneSheet } from '../../components/GarageZoneSheet.tsx';
import { ORDER_PRESETS } from './minigame/presets';
import {
  MODIFIER_CATALOG,
  MinigameResult,
  ModifierId,
  OrderInput,
  ToleranceTier,
} from './minigame/types';
import { computeToleranceBand, type ToleranceBand } from './minigame/rules';
import { EngineSnapshot, FlourPouringEngine } from './minigame/FlourPouringEngine';
import { usePourInput } from './minigame/usePourInput';
import { ScaleVesselCanvas } from './components/ScaleVesselCanvas';
import { ResultPanel } from './components/ResultPanel';
import { soundEngine } from './audio/soundEngine';

/** No modifiers in order mode — a real order is always poured
    clean (see the order-mode note below). One stable empty array
    so the reset callback does not churn every render. */
const EMPTY_MODIFIERS: ModifierId[] = [];

/** The order ticket — target, band, price, rules. On desktop it
    sits beside the scale; on phones it lives behind the ⓘ button
    in the header (same content, one component). */
function OrderTicket({
  order,
  band,
  orderMode,
  customerName,
  day,
  subtitle,
  modifiers,
}: {
  order: OrderInput;
  band: ToleranceBand;
  orderMode: boolean;
  customerName: string | null;
  day: number | null;
  subtitle: string;
  modifiers: ModifierId[];
}) {
  return (
    <div className="ticket-paper rounded-xl p-4 sm:p-6 border border-[#D6CFC2] flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between text-xs text-[#78716C] pb-3 border-b border-[#D6CFC2]">
          <span className="font-semibold uppercase tracking-wide">Customer order</span>
          <span>
            {orderMode && customerName
              ? `${customerName.toUpperCase()} · DAY ${day}`
              : subtitle.toUpperCase()}
          </span>
        </div>

        <h1 className="text-2xl font-display font-semibold text-[#1C1917] mt-4">
          {orderMode && customerName
            ? `${customerName}'s loaf`
            : subtitle.split('·')[0].trim()}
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
        </dl>
      </div>

      <div className="mt-6 pt-4 border-t border-[#D6CFC2] text-xs text-[#57534E] space-y-2.5 leading-relaxed">
        <p>
          <strong className="text-[#1C1917]">Fixed price:</strong> Overfilling consumes extra ingredients with zero extra pay.
        </p>
        <p>No auto-success — press Submit when ready.</p>
        <p>
          <strong className="text-[#1C1917]">Feather it:</strong> the stream speeds up while held — use short taps to walk up to the line.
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
  );
}

export default function FlourPouringGame() {
  const [presetIndex, setPresetIndex] = useState<number>(1); // Standard Tolerance default
  const [modifiers, setModifiers] = useState<ModifierId[]>([]);
  const [muted, setMuted] = useState<boolean>(false);
  const [settlementMessage, setSettlementMessage] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState<boolean>(false);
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

  // MODIFIERS REMOVED FROM THE ORDER PATH (8 Dec 2026,
  // visual-consistency sweep): Shaky Hands / Cheap Scale were a
  // prototype harness that changed a real order's difficulty — a
  // back door in the day loop. In order mode the pour is always
  // clean: an accelerating pour from the POUR_* start rate, true
  // scale readout. Practice presets keep the toggles; they are
  // the demo harness, not a real order.
  const effectiveModifiers = orderMode ? EMPTY_MODIFIERS : modifiers;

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

  const handlePourStart = useCallback(() => {
    if (submittedResult || isPouring) return;
    engineRef.current.startPour();
    setIsPouring(true);
    setHasPoured(true);
    soundEngine.triggerHaptic('pourStart');
    soundEngine.startPourSound();
  }, [isPouring, submittedResult]);

  const handlePourStop = useCallback(() => {
    if (!engineRef.current.isPouring()) return;
    engineRef.current.stopPour();
    setIsPouring(false);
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

  const hasCheapScale = effectiveModifiers.includes('CheapScale');
  const maxGauge = order.targetWeight * 1.32;
  const pct = (w: number) => Math.max(0, Math.min(100, (w / maxGauge) * 100));
  const needlePct = pct(displayedWeight);
  const bandMinPct = pct(band.minWeight);
  const bandMaxPct = pct(band.maxWeight);
  const targetPct = pct(band.targetWeight);

  const liveRate = snapshotRef.current.instantRate;
  const rateLabel = !isPouring
    ? 'Ready'
    : liveRate < 120
      ? 'Feathering'
      : liveRate < 300
        ? 'Building speed'
        : 'Rushing';
  const ratePct = isPouring
    ? Math.max(4, Math.min(100, (liveRate / POUR_MAX_RATE_G_PER_S) * 100))
    : 0;
  const rateTone = rateLabel === 'Rushing'
    ? 'bg-[#c0452f]'
    : rateLabel === 'Building speed'
      ? 'bg-[#e8a33d]'
      : 'bg-[#8fd18b]';

  const displayOver = displayedWeight > band.maxWeight;
  const displayInBand =
    displayedWeight >= band.minWeight && displayedWeight <= band.maxWeight;

  return (
    <div className="screen-frame bakery-worktop flex min-h-0 flex-col overflow-hidden text-[#e8e6e3]">
      <Hud game={game} />

      {/* Header — the shared game-screen header: title, order (or
          practice presets), info, sound, reset, and a way back to
          the garage before anything is poured. "Bread Dealer" and
          "Flour Pouring Prototype" are gone from the screen (8 Dec
          2026 sweep) — the codename stays in docs/repo names only. */}
      <header className="border-b border-[#4c3420] bg-[#1e120a]/90 shrink-0">
        <div className="mx-auto flex min-w-0 max-w-[1200px] flex-nowrap items-center gap-x-2 gap-y-2 overflow-hidden px-2.5 py-1.5 sm:flex-wrap sm:gap-x-3 sm:px-6 sm:py-2.5">
          <button
            type="button"
            onClick={() => nav('/garage')}
            className="btn-ghost min-h-[44px] shrink-0 px-2.5 text-xs sm:px-3 sm:text-sm"
          >
            ← Garage
          </button>
            <span className="shrink-0 whitespace-nowrap font-serif-baked text-lg font-bold tracking-tight text-[#f6ead5] sm:text-xl">
            Flour Pouring
          </span>

          {orderMode && gameOrder ? (
            <span className="hidden truncate text-sm font-medium text-[#e8a33d] sm:inline">
              {gameOrder.customerName} · Day {gameOrder.day} order · ${gameOrder.price}
            </span>
          ) : (
            <nav aria-label="Practice orders" className="flex min-w-0 items-center gap-x-2 overflow-hidden text-xs font-medium sm:gap-x-4 sm:text-sm">
              {ORDER_PRESETS.map((preset) => {
                const active = preset.id === activePreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    aria-pressed={active}
                    className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap px-1 py-1 transition-colors cursor-pointer sm:py-2 ${
                      active
                        ? 'text-[#e8a33d] border-b border-[#e8a33d]'
                        : 'text-[#a89a80] hover:text-[#f6ead5]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </nav>
          )}

          <span className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              aria-label="About this order"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#4c3420] bg-[#241a12] text-[#f6ead5] cursor-pointer"
            >
              <Info className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Enable sound' : 'Mute sound'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#4c3420] bg-[#241a12] text-[#f6ead5] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => resetMinigame()}
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#4c3420] bg-[#241a12] px-3 py-2 text-xs font-semibold text-[#f6ead5] transition-colors hover:border-[#e8a33d] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Pour</span>
            </button>
          </span>
        </div>
      </header>

      {/* Practice harness strip — practice presets only. The order
          path has no strip at all: no prototype label, no modifier
          toggles, nothing between the player and the pour. */}
      {!orderMode && (
        <div className="shrink-0 border-b border-[#4c3420] bg-[#1e120a]/80">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-2.5 py-1.5 text-xs sm:flex-wrap sm:gap-4 sm:px-6 sm:py-2.5">
            <div className="flex flex-wrap items-center gap-3 text-[#a89a80]">
              <span className="hidden font-mono tabular-nums sm:inline">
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

      {/* Main Stage — one phone viewport: readout, vessel, band,
          pour + submit. The order ticket is a side column on
          desktop and an info sheet on phones. */}
      <main className="mx-auto min-h-0 w-full max-w-[1200px] flex-1 overflow-hidden px-2.5 py-2 sm:px-6 sm:py-6">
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
          <div className="grid min-h-0 grid-cols-1 items-stretch gap-2 lg:grid-cols-12 lg:gap-6">
            {/* Scale, Vessel & Controls */}
            <div className="flex min-h-0 flex-col justify-between gap-2 rounded-xl border border-[#4c3420] bg-[#241a12] p-2.5 sm:gap-3 sm:p-5 lg:col-span-8">
              {/* Scale Live Readout Row */}
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#4c3420] pb-2 sm:gap-4 sm:pb-3">
                <div>
                  {hasCheapScale && (
                    <div className="text-xs text-[#a89a80]">10 g steps · lagged</div>
                  )}
                  <div className="flex items-end gap-3">
                    <div className="mt-0.5 text-3xl font-mono font-semibold tabular-nums text-[#fbf0db] sm:text-4xl">
                      {hasCheapScale
                        ? `${displayedWeight.toFixed(0)} g`
                        : `${displayedWeight.toFixed(1)} g`}
                    </div>
                    <div className="pb-1 text-xs text-[#a89a80]" aria-live="polite">
                      <div className="font-semibold text-[#e8a33d]">{rateLabel}</div>
                      <div className="font-mono tabular-nums">
                        {isPouring ? `${Math.round(liveRate)} g/s` : '0 g/s'}
                      </div>
                      <div
                        className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-[#3b2a1b]"
                        aria-label={`Pour speed ${Math.round(ratePct)} percent`}
                      >
                        <div
                          className={`h-full rounded-full transition-[width,background-color] duration-100 ${rateTone}`}
                          style={{ width: `${ratePct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-[#a89a80]">Target &amp; Band</div>
                  <div className="mt-0.5 text-base font-medium text-[#e8a33d] sm:text-lg">
                    <span className="font-mono tabular-nums">{order.targetWeight} g</span>
                    <span className="text-sm text-[#d9c4a6] ml-2 font-mono tabular-nums">
                      ({band.minWeight.toFixed(1)}–{band.maxWeight.toFixed(1)} g)
                    </span>
                  </div>
                </div>
              </div>

              {/* Physical Sack + Stream + Graduated Vessel + Analog Dial Canvas */}
              <ScaleVesselCanvas
                order={order}
                modifiers={effectiveModifiers}
                snapshotRef={snapshotRef}
                onTickFrame={handleTickFrame}
              />

              {/* Tolerance Band Track */}
              <div className="shrink-0">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-mono tabular-nums text-[#a89a80]">0 g</span>
                  <span
                    role="status"
                    aria-live="polite"
                    aria-atomic="true"
                    className={
                      displayOver
                        ? 'text-[#f87171] font-semibold'
                        : displayInBand
                          ? 'text-[#8fd18b] font-semibold'
                          : 'text-[#d9c4a6]'
                    }
                  >
                    {displayOver
                      ? 'Overfill'
                      : displayInBand
                        ? 'In band'
                        : 'Pouring'}
                  </span>
                  <span className="font-mono tabular-nums text-[#a89a80]">{maxGauge.toFixed(0)} g</span>
                </div>

                <div className="relative h-5 overflow-hidden rounded-md border border-[#4c3420] bg-[#1a120b]">
                  <div
                    className="absolute inset-y-0 bg-[#8fd18b]/25 border-x border-[#8fd18b]/70"
                    style={{
                      left: `${bandMinPct}%`,
                      width: `${bandMaxPct - bandMinPct}%`,
                    }}
                  />
                  <div
                    className="absolute inset-y-0 right-0 bg-[#c0452f]/25"
                    style={{ left: `${bandMaxPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 w-0.5 bg-[#e8a33d]"
                    style={{ left: `${targetPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 w-1 bg-[#fbf0db] shadow-[0_0_8px_rgba(255,255,255,0.6)]"
                    style={{ left: `calc(${needlePct}% - 2px)` }}
                  />
                </div>
              </div>

              {/* Hold to Pour + Manual Submit Controls */}
              <div className="minigame-dock sticky bottom-0 z-20 -mx-2.5 px-2.5 pb-[max(0.2rem,env(safe-area-inset-bottom))] pt-1.5 sm:static sm:mx-0 sm:px-0 sm:pb-0 sm:pt-1">
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <button
                  type="button"
                  {...pointerHandlers}
                  aria-label={isPouring ? 'Release to stop pouring flour' : 'Hold to pour flour'}
                  className={`min-h-[50px] px-2 py-2 text-sm rounded-lg font-semibold select-none transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8a33d] cursor-pointer touch-none sm:min-h-[52px] sm:px-6 sm:py-3 sm:text-base ${
                    isPouring
                      ? 'baked-plaque-active text-[#fffbeb] border-[#e8a33d]'
                      : 'bg-[#e8a33d] hover:bg-[#d18f2e] text-[#241914] border border-[#e8a33d]'
                  }`}
                >
                  {isPouring ? 'Release to stop' : 'Hold to pour'}
                </button>

                <button
                  type="button"
                  disabled={!hasPoured}
                  onClick={handleManualSubmit}
                  aria-label="Submit flour pour"
                  className={`min-h-[50px] px-2 py-2 text-sm rounded-lg font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd18b] sm:min-h-[52px] sm:px-6 sm:py-3 sm:text-base ${
                    hasPoured
                      ? 'baked-plaque text-[#f6ead5] cursor-pointer hover:brightness-110'
                      : 'bg-[#2a2018] text-[#78716c] cursor-not-allowed border border-[#4c3420]'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>Submit</span>
                </button>
                </div>
              </div>
            </div>

            {/* Order ticket — desktop side column only; phones get
                the same ticket from the ⓘ sheet. */}
            <div className="hidden lg:col-span-4 lg:flex flex-col">
              <OrderTicket
                order={order}
                band={band}
                orderMode={orderMode}
                customerName={gameOrder?.customerName ?? null}
                day={gameOrder?.day ?? null}
                subtitle={activePreset.subtitle}
                modifiers={effectiveModifiers}
              />
            </div>
          </div>
        )}
      </main>

      {/* Order ticket sheet (phones): the same ticket, behind one
          info button — the screen fits one viewport without it. */}
      {infoOpen && (
        <GarageZoneSheet
          title="The order"
          tagline={orderMode && gameOrder ? `${gameOrder.customerName} · Day ${gameOrder.day}` : 'Practice pour'}
          accent="#e8a33d"
          backLabel="← Back to pouring"
          onClose={() => setInfoOpen(false)}
        >
          <OrderTicket
            order={order}
            band={band}
            orderMode={orderMode}
            customerName={gameOrder?.customerName ?? null}
            day={gameOrder?.day ?? null}
            subtitle={activePreset.subtitle}
            modifiers={effectiveModifiers}
          />
        </GarageZoneSheet>
      )}
    </div>
  );
}
