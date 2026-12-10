import {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { settleOrder } from '../../game/engine.ts';
import { store, useStore } from '../../game/store.ts';
import { Hud } from '../../components/Hud.tsx';
import { PerfectCelebration } from '../../components/PerfectCelebration';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Info,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BenchDrawer } from './components/BenchDrawer';
import { PhysicalSaltTray } from './components/PhysicalSaltTray';
import { SaltPieceIcon } from './components/SaltPieceIcon';
import { ToleranceGauge } from './components/ToleranceGauge';
import { WorkbenchBackdrop } from './components/WorkbenchBackdrop';
import {
  BagWeightStatus,
  createCustomerOrder,
  createSampleOrders,
  CustomerOrder,
} from './saltBagging/CustomerOrder';
import {
  FulfillmentLedgerSnapshot,
  FulfillmentManager,
  FulfillmentSettlementResult,
} from './saltBagging/FulfillmentManager';
import {
  MODIFIER_CATALOG,
  ModifierId,
} from './saltBagging/Modifiers';
import {
  PieceActionResult,
  SaltBaggingController,
  SaltBaggingSnapshot,
} from './saltBagging/SaltBaggingController';
import { createSaltPoolForQuantity, SaltPiece } from './saltBagging/SaltPiece';
import { computePieceVisualRadius } from './saltBagging/trayPhysics';
import { useBaggingHaptics } from './hooks/useBaggingHaptics';
import { playTactileTone } from './utils/tactileSound';

const INITIAL_INVENTORY: Record<string, number> = {
  coarse_sea_salt: 160,
  brining_salt: 180,
  flaky_finishing_salt: 100,
};

const DOUBLE_TAP_WINDOW_MS = 280;
const SEAL_ANIMATION_MS = 220;

interface SealSwipeGesture {
  pointerId: number;
  startX: number;
  startY: number;
  startRatio: number;
  width: number;
  moved: boolean;
}

type FeedbackKind = 'info' | 'add' | 'remove' | 'tolerance' | 'overfill' | 'submit' | 'warn';

interface FeedbackBannerState {
  kind: FeedbackKind;
  title: string;
  detail: string;
}

interface BagTooltipState {
  pieceId: string;
  weight: number;
  left: number;
  top: number;
}

interface TransferEffectState {
  key: number;
  piece: Readonly<SaltPiece>;
  left: number;
  top: number;
  dx: number;
  dy: number;
  midX: number;
  midY: number;
  direction: 'into-bag' | 'out-of-bag';
}

type InspectedTarget = {
  zone: 'tray' | 'bag';
  pieceId: string;
} | null;

function hashPieceUnit(pieceId: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < pieceId.length; i++) {
    h ^= pieceId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function buildFullStockPool(
  fulfillment: FulfillmentManager,
  order: CustomerOrder
): SaltPiece[] {
  const availableGrams = Math.floor(
    fulfillment.getInventory(order.goodId) / order.ingredientPerGram
  );
  return fulfillment.buildInventoryBackedPool(
    order,
    createSaltPoolForQuantity(availableGrams)
  );
}

function getPieceSettleVars(pieceId: string): CSSProperties {
  const dir = hashPieceUnit(pieceId, 11) >= 0.5 ? 1 : -1;
  const r0Amp = 5.5 + hashPieceUnit(pieceId, 23) * 4.0; // 5.5°–9.5°
  const r1Amp = 2.6 + hashPieceUnit(pieceId, 37) * 2.2; // 2.6°–4.8°
  const r2Amp = 0.8 + hashPieceUnit(pieceId, 53) * 1.1; // 0.8°–1.9°
  const restTilt = (hashPieceUnit(pieceId, 71) - 0.5) * 10; // -5°..+5°
  const durationMs = Math.round(215 + hashPieceUnit(pieceId, 89) * 80); // 215–295ms

  return {
    '--settle-duration': `${durationMs}ms`,
    '--settle-rest': `${restTilt.toFixed(1)}deg`,
    '--settle-r0': `${(dir * r0Amp).toFixed(1)}deg`,
    '--settle-r1': `${(-dir * r1Amp).toFixed(1)}deg`,
    '--settle-r2': `${(dir * r2Amp).toFixed(1)}deg`,
  } as CSSProperties;
}

function getScaleStatusStyle(status: BagWeightStatus): {
  label: string;
  textClass: string;
} {
  switch (status) {
    case BagWeightStatus.WithinTolerance:
      return {
        label: 'In Tolerance',
        textClass: 'text-[#9bd896]',
      };
    case BagWeightStatus.Overweight:
      return {
        label: 'Overfilled',
        textClass: 'text-[#ebb15d]',
      };
    case BagWeightStatus.Underweight:
      return {
        label: 'Underweight',
        textClass: 'text-[#d9cbb3]',
      };
  }
}

export default function SaltBaggingGame() {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const { game } = useStore();

  // Day-loop order mode: ?order=<id> fulfils one of today's salt
  // orders (Nigel's 30 g bag) instead of the demo queue. The demo
  // customers (Maren, Bram, Ilya) are replaced by the single game
  // order, and the bench's coarse-salt stock is the game's salt —
  // so the bag you pack is the salt you actually own. Submitting
  // settles through the engine (the single settlement owner); the
  // minigame's own demo ledger is display only in this mode.
  const gameOrder = searchParams.get('order')
    ? game.orders.find((o) => o.id === searchParams.get('order') && o.kind === 'salt')
    : undefined;
  const orderMode = Boolean(gameOrder);
  const SAMPLE_ORDERS: CustomerOrder[] = gameOrder
    ? [
        createCustomerOrder({
          id: gameOrder.id,
          customerId: gameOrder.regularId,
          customerName: gameOrder.customerName,
          goodId: 'coarse_sea_salt',
          goodName: 'Coarse Sea Salt',
          targetWeight: gameOrder.targetWeight,
          tolerancePercent: 7.5,
          fixedSalePrice: gameOrder.price,
          ingredientPerGram: 1,
        }),
      ]
    : createSampleOrders();
  const orderInventory = orderMode
    ? { ...INITIAL_INVENTORY, coarse_sea_salt: game.salt }
    : INITIAL_INVENTORY;

  const fulfillmentRef = useRef<FulfillmentManager | null>(null);
  if (!fulfillmentRef.current) {
    fulfillmentRef.current = new FulfillmentManager({
      inventoryByGoodId: orderInventory,
    });
  }
  const fulfillment = fulfillmentRef.current;

  const controllerRef = useRef<SaltBaggingController | null>(null);
  if (!controllerRef.current) {
    const firstOrder = SAMPLE_ORDERS[0];
    const backedPool = buildFullStockPool(fulfillment, firstOrder);
    controllerRef.current = new SaltBaggingController(
      backedPool,
      {},
      firstOrder,
      fulfillment
    );
  }
  const controller = controllerRef.current;

  const [snapshot, setSnapshot] = useState<SaltBaggingSnapshot>(() =>
    controller.getSnapshot()
  );
  const [ledger, setLedger] = useState<FulfillmentLedgerSnapshot>(() =>
    fulfillment.getLedgerSnapshot()
  );
  const [lastSettlement, setLastSettlement] =
    useState<FulfillmentSettlementResult | null>(null);
  const [displayedAtSubmit, setDisplayedAtSubmit] = useState<number | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackBannerState>({
    kind: 'info',
    title: 'Bench ready',
    // The two-tap rule lives here now (8 Dec 2026 sweep): the strip
    // used to render the title only, so the rule was nowhere on
    // the main screen — only in the drawer's fine print.
    detail: 'Double-tap a chunk to split it; click or drag pieces into the bag.',
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [isDragOverBag, setIsDragOverBag] = useState<boolean>(false);
  const [transferEffect, setTransferEffect] =
    useState<TransferEffectState | null>(null);
  const transferSequenceRef = useRef(0);
  const benchButtonRef = useRef<HTMLButtonElement | null>(null);
  const [sealProgress, setSealProgress] = useState(0);
  const [isSealing, setIsSealing] = useState(false);
  const [isSealed, setIsSealed] = useState(false);
  const [sealSucceeded, setSealSucceeded] = useState(false);
  const isSealingRef = useRef(false);
  const sealGestureRef = useRef<SealSwipeGesture | null>(null);
  const suppressSealClickRef = useRef(false);
  const sealTimerRef = useRef<number | null>(null);
  const lastBagTouchTapRef = useRef<{ pieceId: string; at: number } | null>(null);
  const pendingBagTapRef = useRef<{
    pieceId: string;
    at: number;
    timer: number;
  } | null>(null);

  const closeBenchDrawer = () => {
    setDrawerOpen(false);
    window.requestAnimationFrame(() => benchButtonRef.current?.focus());
  };

  const resetSealState = () => {
    if (sealTimerRef.current !== null) {
      window.clearTimeout(sealTimerRef.current);
      sealTimerRef.current = null;
    }
    isSealingRef.current = false;
    sealGestureRef.current = null;
    suppressSealClickRef.current = false;
    setIsSealing(false);
    setIsSealed(false);
    setSealSucceeded(false);
    setSealProgress(0);
  };

  const clearPendingBagTap = () => {
    if (pendingBagTapRef.current) {
      window.clearTimeout(pendingBagTapRef.current.timer);
      pendingBagTapRef.current = null;
    }
    lastBagTouchTapRef.current = null;
  };

  useEffect(
    () => () => {
      if (sealTimerRef.current !== null) window.clearTimeout(sealTimerRef.current);
      if (pendingBagTapRef.current) {
        window.clearTimeout(pendingBagTapRef.current.timer);
      }
    },
    []
  );

  // Unified single-tooltip inspection state across both salt tray and baggie
  const bagZoneRef = useRef<HTMLDivElement | null>(null);
  const trayZoneRef = useRef<HTMLDivElement | null>(null);
  const bagPointerTypeRef = useRef<string>('mouse');
  const [inspectedTarget, setInspectedTarget] = useState<InspectedTarget>(null);
  const [bagTooltip, setBagTooltip] = useState<BagTooltipState | null>(null);
  const [splitCandidateBagPieceId, setSplitCandidateBagPieceId] = useState<string | null>(null);

  useEffect(() => {
    if (!transferEffect) return;
    const timer = window.setTimeout(() => setTransferEffect(null), 500);
    return () => window.clearTimeout(timer);
  }, [transferEffect]);

  const bagPieceById = useMemo(
    () => new Map(snapshot.bag.map((p) => [p.id, p])),
    [snapshot.bag]
  );
  const splitCandidateBagPiece = splitCandidateBagPieceId
    ? bagPieceById.get(splitCandidateBagPieceId) ?? null
    : null;
  const trayPieceById = useMemo(
    () => new Map(snapshot.pool.map((p) => [p.id, p])),
    [snapshot.pool]
  );

  const isCheapScaleActive = snapshot.modifierState.cheapScale;
  const isShakyHandsActive = snapshot.modifierState.shakyHands;

  const scaleEval =
    isCheapScaleActive && !snapshot.hasSubmitted
      ? snapshot.displayedOrderEvaluation
      : snapshot.orderEvaluation;
  const shownWeight =
    isCheapScaleActive && !snapshot.hasSubmitted
      ? snapshot.displayedWeight
      : snapshot.runningWeight;

  const { triggerHaptic } = useBaggingHaptics({
    enabled: soundEnabled,
    bagCount: snapshot.bag.length,
    bagStatus: scaleEval?.status ?? null,
    hasSubmitted: snapshot.hasSubmitted,
    submissionSucceeded: Boolean(snapshot.hasSubmitted && sealSucceeded),
  });

  useEffect(() => {
    if (!isCheapScaleActive || snapshot.hasSubmitted || snapshot.runningWeight === 0) {
      return;
    }
    const timer = window.setInterval(() => {
      controller.refreshScaleDisplayReading();
      setSnapshot(controller.getSnapshot());
    }, 1100);
    return () => window.clearInterval(timer);
  }, [controller, isCheapScaleActive, snapshot.hasSubmitted, snapshot.runningWeight]);

  useEffect(() => {
    if (
      inspectedTarget?.zone === 'bag' &&
      !snapshot.bag.some((p) => p.id === inspectedTarget.pieceId)
    ) {
      setInspectedTarget(null);
      setBagTooltip(null);
    } else if (inspectedTarget?.zone !== 'bag' && bagTooltip !== null) {
      setBagTooltip(null);
    }
  }, [inspectedTarget, snapshot.bag, bagTooltip]);

  // 9 Dec 2026 text sweep: a null feedback means "nothing to
  // say" — routine adds/removes leave the strip showing whatever
  // it showed (usually the Bench-ready instruction).
  const syncAll = (nextFeedback: FeedbackBannerState | null) => {
    setSnapshot(controller.getSnapshot());
    setLedger(fulfillment.getLedgerSnapshot());
    if (nextFeedback) setFeedback(nextFeedback);
  };

  const buildPieceFeedback = (
    action: 'add' | 'remove',
    res: PieceActionResult,
    prevStatus: BagWeightStatus | null
  ): FeedbackBannerState | null => {
    if (!res.ok) {
      return {
        kind: 'warn',
        title: res.fumbled ? 'Shaky hands fumbled' : 'Action blocked',
        detail: res.reason,
      };
    }

    const nextStatus = controller.getBagStatus();
    const order = controller.getOrder();
    const band = controller.getToleranceBand();
    const cheapScale = controller.getModifierState().cheapScale;
    // A slip names the piece it landed on and the one it was
    // meant to be — never a raw internal id (9 Dec 2026 text
    // sweep: `piece-7` used to print here).
    const intended =
      action === 'add'
        ? trayPieceById.get(res.intendedPieceId)
        : bagPieceById.get(res.intendedPieceId);
    const slipNote =
      res.inputOutcome === 'slipped'
        ? `Shaky hands slipped onto ${res.piece.type} (${res.piece.weight}g)${
            intended ? ` instead of ${intended.type} (${intended.weight}g)` : ''
          }. `
        : '';

    const shownEval = cheapScale
      ? controller.getDisplayedOrderEvaluation()
      : controller.getOrderEvaluation();
    const shownStatus = shownEval?.status ?? nextStatus;

    if (
      action === 'add' &&
      shownStatus === BagWeightStatus.Overweight &&
      order &&
      band
    ) {
      // "Over by" uses the weight the player actually sees — the
      // drifted display when Cheap Scale is on, the real weight
      // otherwise — so it never reads "Over by 0g".
      const overBy =
        (cheapScale ? controller.getDisplayedWeight() : res.runningWeight) -
        band.maxWeight;
      return {
        kind: 'overfill',
        title: 'Overfilled',
        detail: `${slipNote}Over by ${overBy}g — excess salt is wasted.`,
      };
    }

    if (
      shownStatus === BagWeightStatus.WithinTolerance &&
      prevStatus !== BagWeightStatus.WithinTolerance &&
      band
    ) {
      playTactileTone('tolerance', soundEnabled);
      return {
        kind: 'tolerance',
        title: 'In tolerance',
        detail: slipNote,
      };
    }

    // Routine adds/removes say nothing — the piece is visibly
    // in the baggie or back on the tray. Only a slip still speaks,
    // so the wrong piece never appears by magic.
    if (action === 'add') {
      return slipNote
        ? {
            kind: 'add',
            title: `Added ${res.piece.type} (${res.piece.weight}g)`,
            detail: `${slipNote}Placed inside baggie.`,
          }
        : null;
    }

    return slipNote
      ? {
          kind: 'remove',
          title: `Removed ${res.piece.type} (${res.piece.weight}g)`,
          detail: `${slipNote}Returned to salt tray.`,
        }
      : null;
  };

  const animateSaltTransfer = (
    piece: Readonly<SaltPiece>,
    direction: TransferEffectState['direction']
  ) => {
    const fromElement =
      direction === 'into-bag' ? trayZoneRef.current : bagZoneRef.current;
    const toElement =
      direction === 'into-bag' ? bagZoneRef.current : trayZoneRef.current;
    const fromRect = fromElement?.getBoundingClientRect();
    const toRect = toElement?.getBoundingClientRect();
    if (!fromRect || !toRect) return;

    const fromX = fromRect.left + fromRect.width / 2;
    const fromY = fromRect.top + fromRect.height / 2;
    const dx = toRect.left + toRect.width / 2 - fromX;
    const dy = toRect.top + toRect.height / 2 - fromY;

    setTransferEffect({
      key: ++transferSequenceRef.current,
      piece,
      left: fromX - 18,
      top: fromY - 18,
      dx,
      dy,
      midX: dx * 0.58,
      midY: dy * 0.58 - 18,
      direction,
    });
  };

  const handleSplitPiece = (pieceId: string) => {
    clearPendingBagTap();
    const result = controller.splitPiece(pieceId);
    playTactileTone(result.ok ? 'select' : 'error', soundEnabled);
    triggerHaptic(result.ok ? 'split' : 'error');
    setRecentlyAddedId(null);
    setInspectedTarget(null);
    setBagTooltip(null);

    if (!result.ok) {
      syncAll({ kind: 'warn', title: 'Cannot split piece', detail: result.reason });
      return;
    }

    const childWeights = result.pieces.map((piece) => `${piece.weight}g`).join(' + ');
    syncAll({
      kind: 'info',
      title: `Split ${result.original.weight}g piece`,
      detail: `${childWeights} · no salt added or lost.`,
    });
  };

  const handleToggleModifier = (id: ModifierId) => {
    const active = snapshot.activeModifiers.some((m) => m.id === id);
    if (active) {
      controller.disableModifier(id);
    } else {
      controller.enableModifier(id);
    }
    playTactileTone('select', soundEnabled);
    const mod = MODIFIER_CATALOG[id];
    syncAll({
      kind: active ? 'info' : 'warn',
      title: `${mod.name} ${active ? 'off' : 'on'}`,
      detail: '',
    });
  };

  const handleSelectOrder = (order: CustomerOrder) => {
    const backedPool = buildFullStockPool(fulfillment, order);
    const check = fulfillment.canStartOrder(order, backedPool);
    if (!check.ok) {
      playTactileTone('error', soundEnabled);
      setFeedback({
        kind: 'warn',
        title: 'Cannot start order',
        detail: check.reason,
      });
      return;
    }

    resetSealState();
    clearPendingBagTap();
    controller.reset(backedPool, order);
    setLastSettlement(null);
    setDisplayedAtSubmit(null);
    setRecentlyAddedId(null);
    setInspectedTarget(null);
    setBagTooltip(null);
    playTactileTone('select', soundEnabled);
    syncAll({
      kind: 'info',
      title: `${order.customerName}`,
      detail: '',
    });
  };

  const handleAddFromTray = (pieceId: string, animateTransfer = true) => {
    const prevStatus = isCheapScaleActive
      ? snapshot.displayedOrderEvaluation?.status ?? null
      : snapshot.orderEvaluation?.status ?? null;
    const res = controller.addPieceToBag(pieceId);
    playTactileTone(res.ok ? 'add' : 'error', soundEnabled);
    if (!res.ok) {
      triggerHaptic('error');
    } else {
      setRecentlyAddedId(res.piece.id);
      if (animateTransfer) {
        animateSaltTransfer(res.piece, 'into-bag');
      }
    }
    setInspectedTarget(null);
    syncAll(buildPieceFeedback('add', res, prevStatus));
  };

  const handleRemoveFromBag = (pieceId: string) => {
    clearPendingBagTap();
    const prevStatus = isCheapScaleActive
      ? snapshot.displayedOrderEvaluation?.status ?? null
      : snapshot.orderEvaluation?.status ?? null;
    const res = controller.removePieceFromBag(pieceId);
    playTactileTone(res.ok ? 'remove' : 'error', soundEnabled);
    triggerHaptic(res.ok ? 'remove' : 'error');
    if (res.ok) {
      animateSaltTransfer(res.piece, 'out-of-bag');
    }
    if (res.ok && recentlyAddedId === res.piece.id) {
      setRecentlyAddedId(null);
    }
    setInspectedTarget(null);
    setBagTooltip(null);
    syncAll(buildPieceFeedback('remove', res, prevStatus));
  };

  const handleSubmitBag = () => {
    clearPendingBagTap();
    setSealSucceeded(false);
    const readingBeforeSubmit = controller.getDisplayedWeight();
    const res = controller.submitBag();
    if (res.ok) {
      setDisplayedAtSubmit(readingBeforeSubmit);
      const settlement = res.fulfillmentResult as FulfillmentSettlementResult | null;
      let settlementSucceeded = !settlement || settlement.ok;
      setLastSettlement(settlement);
      setInspectedTarget(null);
      setBagTooltip(null);
      playTactileTone('submit', soundEnabled);
      if (settlement && settlement.ok) {
        const r = settlement.receipt;
        // Day-loop order mode: the engine is the settlement owner —
        // it applies the money, salt, loyalty and AP to the game.
        // The demo ledger above is display only in this mode.
        let detail = `Deducted ${r.ingredientConsumed}u of ${r.goodName} · Earned $${r.revenueEarned}.`;
        if (orderMode && gameOrder) {
          const settled = store.dispatch((g) =>
            settleOrder(g, gameOrder.id, r.finalWeight),
          );
          settlementSucceeded = settled.ok;
          detail = settled.ok
            ? (settled.message ?? detail)
            : `Game settlement failed: ${settled.reason}`;
        }
        setIsSealed(settlementSucceeded);
        setSealSucceeded(settlementSucceeded);
        setSealProgress(settlementSucceeded ? 100 : 0);
        setIsSealing(false);
        isSealingRef.current = false;
        syncAll({
          kind: r.wasOverfilled ? 'overfill' : 'submit',
          title: `Submitted ${r.finalWeight}g (${r.bagStatus})`,
          detail,
        });
      } else if (settlement && !settlement.ok) {
        setIsSealed(false);
        setSealProgress(0);
        setIsSealing(false);
        isSealingRef.current = false;
        triggerHaptic('error');
        syncAll({
          kind: 'warn',
          title: 'Settlement rejected',
          detail: settlement.reason,
        });
      } else {
        setIsSealed(true);
        setSealSucceeded(true);
        setSealProgress(100);
        setIsSealing(false);
        isSealingRef.current = false;
        syncAll({
          kind: 'submit',
          title: `Submitted ${res.result.finalWeight}g`,
          detail: '',
        });
      }
    } else {
      setIsSealed(false);
      setSealProgress(0);
      setIsSealing(false);
      isSealingRef.current = false;
      playTactileTone('error', soundEnabled);
      triggerHaptic('error');
      syncAll({
        kind: 'warn',
        title: 'Submit blocked',
        detail: res.reason,
      });
    }
  };

  const handleSealAndSubmit = () => {
    if (
      controller.getHasSubmitted() ||
      snapshot.sessionBlockedReason ||
      snapshot.bag.length === 0 ||
      isSealingRef.current
    ) {
      return;
    }
    clearPendingBagTap();
    isSealingRef.current = true;
      setIsSealing(true);
      setIsSealed(false);
      setSealSucceeded(false);
      setSealProgress(100);
      const sealDelay = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ? 0
        : SEAL_ANIMATION_MS;
      sealTimerRef.current = window.setTimeout(() => {
        sealTimerRef.current = null;
        handleSubmitBag();
      }, sealDelay);
    };

  const handleSealPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (
      !e.isPrimary ||
      (e.pointerType === 'mouse' && e.button !== 0) ||
      isSealingRef.current ||
      snapshot.sessionBlockedReason ||
      snapshot.bag.length === 0
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const startRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    sealGestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startRatio,
      width: rect.width,
      moved: false,
    };
    setSealProgress(startRatio * 100);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture is an enhancement; the pointer handlers still work in place.
    }
  };

  const handleSealPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const gesture = sealGestureRef.current;
    if (!gesture || gesture.pointerId !== e.pointerId) return;
    const dx = e.clientX - gesture.startX;
    const dy = e.clientY - gesture.startY;
    if (Math.hypot(dx, dy) >= 6) gesture.moved = true;
    if (gesture.startRatio > 0.25 || dx < 0) {
      setSealProgress(0);
      return;
    }
    const endRatio = Math.max(0, Math.min(1, gesture.startRatio + dx / gesture.width));
    setSealProgress(endRatio * 100);
  };

  const handleSealPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const gesture = sealGestureRef.current;
    if (!gesture || gesture.pointerId !== e.pointerId) return;
    sealGestureRef.current = null;

    const dx = e.clientX - gesture.startX;
    const dy = e.clientY - gesture.startY;
    const endRatio = gesture.startRatio + dx / gesture.width;
    const completed =
      gesture.startRatio <= 0.25 &&
      dx >= gesture.width * 0.58 &&
      endRatio >= 0.82 &&
      Math.abs(dy) <= 24;

    if (completed) {
      suppressSealClickRef.current = true;
      window.setTimeout(() => {
        suppressSealClickRef.current = false;
      }, 0);
      handleSealAndSubmit();
      return;
    }

    setSealProgress(0);
    if (gesture.moved || Math.hypot(dx, dy) >= 6) {
      suppressSealClickRef.current = true;
      window.setTimeout(() => {
        suppressSealClickRef.current = false;
      }, 0);
    }
  };

  const handleSealPointerCancel = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const gesture = sealGestureRef.current;
    if (!gesture || gesture.pointerId !== e.pointerId) return;
    sealGestureRef.current = null;
    setSealProgress(0);
    suppressSealClickRef.current = true;
    window.setTimeout(() => {
      suppressSealClickRef.current = false;
    }, 0);
  };

  const handleSealClick = () => {
    if (suppressSealClickRef.current) {
      suppressSealClickRef.current = false;
      return;
    }
    handleSealAndSubmit();
  };

  const handleResetActiveOrder = () => {
    if (!snapshot.order) return;
    if (fulfillment.hasProcessedOrder(snapshot.order.id)) {
      playTactileTone('error', soundEnabled);
      triggerHaptic('error');
      setFeedback({
        kind: 'warn',
        title: 'Order already settled',
        detail: 'Select another order.',
      });
      return;
    }
    const backedPool = buildFullStockPool(fulfillment, snapshot.order);
    resetSealState();
    clearPendingBagTap();
    controller.reset(backedPool, snapshot.order);
    setLastSettlement(null);
    setDisplayedAtSubmit(null);
    setRecentlyAddedId(null);
    setInspectedTarget(null);
    setBagTooltip(null);
    playTactileTone('remove', soundEnabled);
    triggerHaptic('remove');
    syncAll({
      kind: 'info',
      title: 'Baggie emptied',
      detail: '',
    });
  };

  const handleResetDemoLedger = () => {
    const freshFulfillment = new FulfillmentManager({
      inventoryByGoodId: orderInventory,
    });
    fulfillmentRef.current = freshFulfillment;
    const firstOrder = SAMPLE_ORDERS[0];
    const backedPool = buildFullStockPool(freshFulfillment, firstOrder);
    resetSealState();
    clearPendingBagTap();
    controller.setFulfillmentPort(freshFulfillment);
    controller.reset(backedPool, firstOrder);
    setLastSettlement(null);
    setDisplayedAtSubmit(null);
    setRecentlyAddedId(null);
    setInspectedTarget(null);
    setBagTooltip(null);
    setSnapshot(controller.getSnapshot());
    setLedger(freshFulfillment.getLedgerSnapshot());
    setFeedback({
      kind: 'info',
      title: 'Pantry restocked',
      detail: '',
    });
  };

  // Baggie piece inspection tooltip placement (clamped to both baggie zone and viewport)
  const showBagTooltip = (el: HTMLElement, pieceId: string) => {
    const piece = bagPieceById.get(pieceId);
    const zone = bagZoneRef.current;
    if (!piece || !zone) return;

    const zoneRect = zone.getBoundingClientRect();
    const pieceRect = el.getBoundingClientRect();
    const tipW = 64;
    const tipH = 28;

    const rawLeft =
      pieceRect.left - zoneRect.left + pieceRect.width / 2 - tipW / 2;
    const minViewportLeft = 8 - zoneRect.left;
    const maxViewportLeft = window.innerWidth - tipW - 8 - zoneRect.left;
    const clampedLeft = Math.max(
      Math.max(6, minViewportLeft),
      Math.min(Math.min(Math.max(6, zoneRect.width - tipW - 6), maxViewportLeft), rawLeft)
    );

    const spaceAbove = pieceRect.top - zoneRect.top;
    const viewportSpaceAbove = pieceRect.top;
    const placeBelow = spaceAbove < tipH + 8 || viewportSpaceAbove < tipH + 10;
    const rawTop = placeBelow
      ? pieceRect.bottom - zoneRect.top + 6
      : spaceAbove - tipH - 6;
    const minViewportTop = 8 - zoneRect.top;
    const maxViewportTop = window.innerHeight - tipH - 8 - zoneRect.top;
    const clampedTop = Math.max(
      Math.max(6, minViewportTop),
      Math.min(Math.min(Math.max(6, zoneRect.height - tipH - 6), maxViewportTop), rawTop)
    );

    setSplitCandidateBagPieceId(pieceId);
    setInspectedTarget({ zone: 'bag', pieceId });
    triggerHaptic('inspect');
    setBagTooltip({
      pieceId,
      weight: piece.weight,
      left: Math.round(clampedLeft),
      top: Math.round(clampedTop),
    });
  };

  const clearBagTooltip = (pieceId?: string) => {
    setInspectedTarget((prev) => {
      if (!prev || prev.zone !== 'bag') return prev;
      if (pieceId && prev.pieceId !== pieceId) return prev;
      return null;
    });
    setBagTooltip((prev) => {
      if (!prev) return null;
      if (pieceId && prev.pieceId !== pieceId) return null;
      return null;
    });
  };

  const handleBagPiecePointerEnter = (
    e: ReactPointerEvent<HTMLButtonElement>,
    pieceId: string
  ) => {
    if (e.pointerType === 'mouse') {
      showBagTooltip(e.currentTarget, pieceId);
    }
  };

  const handleBagPiecePointerLeave = (
    e: ReactPointerEvent<HTMLButtonElement>,
    pieceId: string
  ) => {
    if (e.pointerType === 'mouse') {
      clearBagTooltip(pieceId);
    }
  };

  const handleBagPieceClick = (
    e: ReactMouseEvent<HTMLButtonElement>,
    pieceId: string
  ) => {
    if (snapshot.hasSubmitted || snapshot.sessionBlockedReason || isSealing) return;
    if (e.detail === 0) {
      clearPendingBagTap();
      handleRemoveFromBag(pieceId);
      return;
    }
    const pType = bagPointerTypeRef.current;
    if (pType === 'touch' || pType === 'pen') {
      const now = Date.now();
      const previousTap = lastBagTouchTapRef.current;
      const isDoubleTap =
        previousTap?.pieceId === pieceId &&
        now - previousTap.at <= DOUBLE_TAP_WINDOW_MS;
      const piece = bagPieceById.get(pieceId);
      if (isDoubleTap && piece && piece.weight > 1) {
        clearPendingBagTap();
        handleSplitPiece(pieceId);
        return;
      }
      if (previousTap?.pieceId !== pieceId) {
        lastBagTouchTapRef.current = { pieceId, at: now };
        playTactileTone('select', soundEnabled);
        showBagTooltip(e.currentTarget, pieceId);
        return;
      }
      lastBagTouchTapRef.current = null;
      clearBagTooltip(pieceId);
      handleRemoveFromBag(pieceId);
      return;
    }

    const now = Date.now();
    const pending = pendingBagTapRef.current;
    if (
      pending?.pieceId === pieceId &&
      now - pending.at <= DOUBLE_TAP_WINDOW_MS
    ) {
      window.clearTimeout(pending.timer);
      pendingBagTapRef.current = null;
      const piece = bagPieceById.get(pieceId);
      if (piece && piece.weight > 1) handleSplitPiece(pieceId);
      else handleRemoveFromBag(pieceId);
      return;
    }

    if (pending) {
      window.clearTimeout(pending.timer);
      pendingBagTapRef.current = null;
      handleRemoveFromBag(pending.pieceId);
    }

    const tap = { pieceId, at: now, timer: 0 };
    tap.timer = window.setTimeout(() => {
      if (pendingBagTapRef.current !== tap) return;
      pendingBagTapRef.current = null;
      handleRemoveFromBag(pieceId);
    }, DOUBLE_TAP_WINDOW_MS);
    pendingBagTapRef.current = tap;
  };

  const nextAvailableOrder =
    SAMPLE_ORDERS.find(
      (o) => !fulfillment.hasProcessedOrder(o.id) && o.id !== snapshot.order?.id
    ) ?? null;

  const scaleStyle = scaleEval ? getScaleStatusStyle(scaleEval.status) : null;
  const bagTargetWeight = scaleEval?.order.targetWeight ?? 30;
  const bagFillPct = Math.min(
    100,
    Math.max(0, Math.round((shownWeight / bagTargetWeight) * 100)),
  );
  const interactionDisabled =
    snapshot.hasSubmitted || Boolean(snapshot.sessionBlockedReason) || isSealing;
  const perfectBag =
    snapshot.hasSubmitted &&
    scaleEval?.status === BagWeightStatus.WithinTolerance &&
    scaleEval.deltaFromTarget === 0;

  const inspectedTrayPiece =
    inspectedTarget?.zone === 'tray'
      ? trayPieceById.get(inspectedTarget.pieceId) ?? null
      : null;
  const inspectedBagPiece =
    inspectedTarget?.zone === 'bag'
      ? bagPieceById.get(inspectedTarget.pieceId) ?? null
      : null;
  const lastBagSplitCandidate = splitCandidateBagPiece;
  const lastBagPiece =
    snapshot.bag.length > 0 ? snapshot.bag[snapshot.bag.length - 1] : null;

  const activeOrderIndex = Math.max(
    1,
    SAMPLE_ORDERS.findIndex((o) => o.id === snapshot.order?.id) + 1
  );

  const bagStatusFrameClass = isDragOverBag
    ? 'ring-2 ring-[#8fd18b] border-[#8fd18b] shadow-[0_0_20px_rgba(143,209,139,0.28)]'
    : scaleEval?.status === BagWeightStatus.WithinTolerance
    ? 'border-[#88b982]/75'
    : scaleEval?.status === BagWeightStatus.Overweight
    ? 'border-[#e2a048]/75'
    : '';

  return (
    <div className="screen-frame salt-bagging-scene flex min-h-0 flex-col overflow-hidden text-[#e8e6e3]">
      <WorkbenchBackdrop />
      <div className="salt-bagging-content">
      <Hud game={game} />
      {/* Minimal Status Top Bar — the Hud above is the game's
          header (day/cash/salt/flour/AP); this row is the bench's
          own: a way back to the Garage before submitting (the
          audit's missing pre-submit exit), the screen name, order
          progress, sound, and the Bench drawer. The demo-ledger
          revenue used to sit here — fake numbers in order mode —
          so it is gone; revenue lives in the drawer ledger. */}
      <header className="border-b border-[#4c3420] bg-[#1e120a]/90 shrink-0">
        {/* 9 Dec 2026 mobile-format pass: the header row had no
            wrap and its contents ran ~25 px over at 360 px, so
            the Bag counter / Bench button clipped silently. It
            wraps now; the counter hides below sm (the Bench
            drawer carries the progress). */}
        <div className="mx-auto flex min-h-11 max-w-5xl flex-nowrap items-center justify-between gap-1.5 overflow-hidden px-2.5 sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => nav('/garage')}
              className="btn-ghost min-h-[44px] shrink-0 px-2 text-xs sm:px-2.5 sm:text-sm"
            >
              ← Garage
            </button>
            <span className="whitespace-nowrap font-serif-baked text-base font-bold tracking-tight text-[#f6ead5] sm:text-xl">
              Salt Bagging
            </span>
            <span className="hidden text-xs font-mono tabular-nums text-[#dfbd82] whitespace-nowrap sm:inline">
              Bag {activeOrderIndex}/{SAMPLE_ORDERS.length}
            </span>
          </div>

          <div className="ml-auto flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md baked-plaque text-[#d9c4a6] hover:text-[#f6ead5] cursor-pointer"
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              ref={benchButtonRef}
              aria-expanded={drawerOpen}
              aria-controls="bench-drawer"
              className={`min-h-[44px] px-2 inline-flex items-center gap-1 rounded-md text-xs font-serif-baked font-semibold cursor-pointer whitespace-nowrap sm:gap-1.5 sm:px-3 ${
                snapshot.activeModifiers.length > 0
                  ? 'baked-plaque-active text-[#fae6c3]'
                  : 'baked-plaque text-[#f2dec0] hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Bench</span>
              {snapshot.activeModifiers.length > 0 && (
                <span className="font-mono text-xs tabular-nums">
                  ({snapshot.activeModifiers.length})
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-2 overflow-hidden px-2.5 pb-1 pt-2 sm:gap-3.5 sm:px-5 sm:pb-5 sm:pt-4">
        {/* Order target, tolerance band and live feedback */}
        {scaleEval && scaleStyle && (
          <section
            aria-label="Customer request and tolerance"
            className="scratched-metal-tray shrink-0 space-y-1.5 rounded-xl border-2 border-[#261810] px-2.5 py-1.5 sm:space-y-2 sm:px-4 sm:py-3"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:gap-3 items-center">
              {/* Target Goal */}
              <div className="order-slate rounded-md px-2.5 py-1.5 sm:px-3 sm:py-2 min-w-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-serif-baked text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#fbf0db] leading-none">
                    {scaleEval.order.targetWeight} g
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#dfbd82] whitespace-nowrap">
                    ({scaleEval.toleranceBand.minWeight}–{scaleEval.toleranceBand.maxWeight} g)
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-[#cbb79b] truncate">
                  {scaleEval.order.customerName} · ${scaleEval.fixedSalePrice}
                </div>
              </div>

            </div>

            <ToleranceGauge
              evaluation={scaleEval}
              shownWeight={shownWeight}
              isCheapScaleActive={isCheapScaleActive}
              hasSubmitted={snapshot.hasSubmitted}
            />

            {/* Single compact real-time feedback strip — title AND
                detail (8 Dec 2026 sweep): the detail was computed
                and never shown, so the two-tap rule and the
                overfill warning never reached the player. */}
            <div
              role="status"
              aria-live="polite"
              className="flex items-start justify-between gap-2 border-t border-[#ffffff]/10 pt-0.5 text-xs"
            >
              <div className="flex items-start gap-1.5 min-w-0">
                {feedback.kind === 'overfill' || feedback.kind === 'warn' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-[#ebb15d] shrink-0 mt-px" />
                ) : feedback.kind === 'tolerance' || feedback.kind === 'submit' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#9bd896] shrink-0 mt-px" />
                ) : (
                  <Info className="w-3.5 h-3.5 text-[#d6c2a5] shrink-0 mt-px" />
                )}
                <span className="min-w-0 leading-snug">
                  <span className="font-medium text-[#f3e4cd]">{feedback.title}</span>
                  <span className="block text-[#cbb79b]">{feedback.detail}</span>
                </span>
              </div>
              {isCheapScaleActive &&
                snapshot.hasSubmitted &&
                displayedAtSubmit !== null && (
                  <span className="font-mono tabular-nums text-[#e8d5b5] shrink-0">
                    Shown ~{displayedAtSubmit}g · Real {snapshot.runningWeight}g
                  </span>
                )}
            </div>
          </section>
        )}

        {/* PRIMARY WORKSPACE: Portrait puts Baggie upper-middle + Salt Tray in lower reach; Desktop side-by-side */}
        <section
          aria-label="Salt tray and baggie workspace"
          className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(130px,1.25fr)_minmax(130px,0.75fr)] gap-2 overflow-hidden sm:grid-cols-2 sm:grid-rows-none sm:gap-4"
        >
          {/* Transparent Zip-Top Baggie (Upper-Middle focal on portrait; Right on desktop) */}
          <div className="salt-bagging-panel relative order-1 flex min-h-0 min-w-0 flex-col justify-between overflow-hidden rounded-xl border-2 border-[#4d3420] p-2 sm:order-2 sm:p-4">
            {perfectBag && (
              <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
                <PerfectCelebration label="Perfect bag" />
              </div>
            )}
            <div className="mb-1 flex items-center justify-between gap-2 px-1 sm:mb-2">
              <div className="flex items-baseline gap-2">
                <h2 className="font-serif-baked text-sm sm:text-base font-bold text-[#f7ebd4]">
                  Baggie
                </h2>
              {isDragOverBag && (
                <span className="text-xs text-[#9bd896]">
                  Drop to bag
                </span>
              )}
            </div>
              <div className="flex items-center gap-1">
                {!interactionDisabled && lastBagSplitCandidate && lastBagSplitCandidate.weight > 1 && (
                  <button
                    type="button"
                    disabled={interactionDisabled}
                    onClick={() => {
                      handleSplitPiece(lastBagSplitCandidate.id);
                      setSplitCandidateBagPieceId(null);
                    }}
                    aria-label={`Split ${lastBagSplitCandidate.weight} gram bag piece`}
                    className="inline-flex min-h-[44px] items-center rounded border border-[#b88a4a]/70 bg-[#2b1c11]/90 px-2 text-[10px] font-semibold text-[#f4dfbd] hover:text-white disabled:opacity-45 cursor-pointer sm:hidden"
                  >
                    Split
                  </button>
                )}
              <button
                type="button"
                onClick={handleResetActiveOrder}
                disabled={interactionDisabled || snapshot.bag.length === 0}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 px-2 py-1 text-xs font-serif-baked rounded baked-plaque text-[#e4d3b8] hover:text-white disabled:opacity-40 cursor-pointer whitespace-nowrap sm:gap-1.5 sm:px-3"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Empty</span>
              </button>
              </div>
            </div>

            {/* Transparent Zip-Top Plastic Baggie Drop Zone */}
            <div
              ref={bagZoneRef}
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) {
                  clearBagTooltip();
                }
              }}
                className="bag-scale-stage relative min-h-0 flex-1 sm:mb-3"
              >
                <div className="bag-scale-stack relative flex h-full min-h-0 w-full flex-col items-center justify-end">
                  <div
                  className={`transparent-baggie min-h-0 w-[72%] max-w-[360px] flex flex-1 flex-col overflow-hidden rounded-b-xl rounded-t-md transition-shadow duration-150 sm:w-[82%] ${bagStatusFrameClass} ${isSealed ? 'bag-is-sealed' : ''}`}
                >
                {/* Wide accessible hit target; the visible ridge stays narrow. */}
                <div className="h-1.5 bg-white/10" aria-hidden="true" />
                <button
                  type="button"
                  disabled={interactionDisabled || snapshot.bag.length === 0}
                  onPointerDown={handleSealPointerDown}
                  onPointerMove={handleSealPointerMove}
                  onPointerUp={handleSealPointerUp}
                  onPointerCancel={handleSealPointerCancel}
                  onLostPointerCapture={handleSealPointerCancel}
                  onClick={handleSealClick}
                  aria-label={isSealed
                    ? 'Bag is sealed and submitted'
                    : 'Seal and submit bag by swiping left to right across the zipper, or activate this control'}
                  aria-pressed={isSealed}
                  style={{ '--seal-progress': `${sealProgress}%` } as CSSProperties}
                  className={`bag-zipper-control ${isSealing ? 'is-sealing' : ''} ${isSealed ? 'is-sealed' : ''}`}
                >
                  <span className="bag-zipper-ridge" aria-hidden="true" />
                  <span className="bag-zipper-progress" aria-hidden="true" />
                  <span
                    className="bag-zipper-pull"
                    style={{ left: `${sealProgress}%` }}
                    aria-hidden="true"
                  />
                  <span className="bag-zipper-label">
                    {isSealed ? 'SEALED' : isSealing ? 'Zipping…' : '← Swipe right to seal'}
                  </span>
                  <span className="bag-zipper-count">
                    {snapshot.bag.length} inside
                  </span>
                </button>
                <div
                  className="h-1 bg-black/20"
                  role="progressbar"
                  aria-label="Bag fill progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={bagFillPct}
                >
                  <div
                    className={`h-full transition-[width,background-color] duration-200 ${
                      scaleEval?.status === BagWeightStatus.Overweight
                        ? 'bg-[#e2a048]'
                        : scaleEval?.status === BagWeightStatus.WithinTolerance
                          ? 'bg-[#8fd18b]'
                          : 'bg-[#d6c2a5]/70'
                    }`}
                    style={{ width: `${bagFillPct}%` }}
                  />
                </div>

                {/* Baggie interior holding physical crystalline chunks */}
                <div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden p-1.5 sm:p-3">
                  {snapshot.bag.length === 0 ? (
                    <div className="my-auto text-center text-xs text-[#d6c2a5]/75">
                      {isDragOverBag && 'Release to drop salt into baggie'}
                    </div>
                  ) : (
                    <div className="flex flex-wrap-reverse items-end justify-center gap-1">
                      {snapshot.bag.map((piece) => {
                        const isFresh = recentlyAddedId === piece.id;
                        const isInspected =
                          inspectedTarget?.zone === 'bag' &&
                          inspectedTarget.pieceId === piece.id;
                        const visualDiameter = Math.round(
                          computePieceVisualRadius(piece.weight, piece.type) * 1.48
                        );
                        const hitSize = Math.max(48, visualDiameter);

                        return (
                          <button
                            key={piece.id}
                            type="button"
                            disabled={interactionDisabled}
                            onPointerEnter={(e) =>
                              handleBagPiecePointerEnter(e, piece.id)
                            }
                            onPointerLeave={(e) =>
                              handleBagPiecePointerLeave(e, piece.id)
                            }
                            onPointerDown={(e) => {
                              bagPointerTypeRef.current = e.pointerType || 'mouse';
                            }}
                            onFocus={(e) => showBagTooltip(e.currentTarget, piece.id)}
                            onBlur={() => clearBagTooltip(piece.id)}
                            onKeyDown={(e) => {
                              if (e.key.toLowerCase() === 's' && piece.weight > 1) {
                                e.preventDefault();
                                handleSplitPiece(piece.id);
                              }
                            }}
                            onClick={(e) => handleBagPieceClick(e, piece.id)}
                            aria-label={`${piece.type} salt piece in bag, ${piece.weight} grams${piece.weight > 1 ? '. Double-tap or press S to split it.' : ''}`}
                            aria-keyshortcuts={piece.weight > 1 ? 'S' : undefined}
                            style={{
                              width: `${hitSize}px`,
                              height: `${hitSize}px`,
                            }}
                            className={`rounded-full flex items-center justify-center transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8a33d] cursor-pointer disabled:cursor-not-allowed ${
                              isInspected || isFresh
                                ? 'drop-shadow-[0_0_8px_rgba(246,223,168,0.5)]'
                                : 'drop-shadow-[0_3px_4px_rgba(0,0,0,0.6)]'
                            } ${isShakyHandsActive ? 'shaky-hands-target' : ''}`}
                          >
                            <span
                              style={{
                                ...getPieceSettleVars(piece.id),
                                width: `${visualDiameter}px`,
                                height: `${visualDiameter}px`,
                              }}
                              className="piece-settle-in block pointer-events-none"
                            >
                              <SaltPieceIcon
                                type={piece.type}
                                pieceId={piece.id}
                                highlighted={isInspected}
                                className="w-full h-full pointer-events-none"
                              />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                </div>

                <div className="bag-scale-hardware" role="group" aria-label="Digital kitchen scale">
                  <div className="bag-scale-deck" aria-hidden="true" />
                  <div className="bag-scale-base">
                    <div className="scale-lcd w-[84%] max-w-[240px] rounded px-2 py-1 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[9px] uppercase tracking-wider text-[#95a18e] leading-none">
                          {isCheapScaleActive && !snapshot.hasSubmitted
                            ? 'Cheap Scale'
                            : snapshot.hasSubmitted
                            ? 'Settled'
                            : 'Live Weight'}
                        </div>
                        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#dce5cf] leading-tight">
                          {isCheapScaleActive && !snapshot.hasSubmitted && shownWeight > 0
                            ? `~${shownWeight} g`
                            : `${shownWeight} g`}
                        </div>
                      </div>
                      <div className="border-l border-[#394236] pl-2 text-right shrink-0">
                        <div className={`text-[10px] font-semibold ${scaleStyle?.textClass ?? 'text-[#d9cbb3]'}`}>
                          {scaleStyle?.label ?? 'No order'}
                        </div>
                        <div className="text-[10px] font-mono tabular-nums text-[#a8b39f]">
                          {(scaleEval?.deltaFromTarget ?? 0) >= 0
                            ? `+${scaleEval?.deltaFromTarget ?? 0} g`
                            : `${scaleEval?.deltaFromTarget ?? 0} g`}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Single reused weight tooltip inside baggie zone */}
              {inspectedTarget?.zone === 'bag' && bagTooltip && (
                <div
                  role="tooltip"
                  style={{
                    left: `${bagTooltip.left}px`,
                    top: `${bagTooltip.top}px`,
                    width: '64px',
                    height: '28px',
                  }}
                  className="pointer-events-none absolute z-30 flex items-center justify-center rounded border border-[#b88a4a] bg-[#1b120c]/96 text-[#f7ebd4] text-xs font-mono font-bold tabular-nums shadow-[inset_0_1px_0_rgba(246,216,162,0.22),0_5px_12px_rgba(0,0,0,0.72)]"
                >
                  {bagTooltip.weight} g
                </div>
              )}
            </div>

            {/* Desktop Submit / Next Order actions (Mobile uses dedicated bottom thumb bar) */}
            <div className="hidden sm:block space-y-2">
              <button
                type="button"
                onClick={handleSealAndSubmit}
                disabled={interactionDisabled || snapshot.bag.length === 0}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-serif-baked font-semibold rounded baked-plaque-active text-[#fbf0db] hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                <span>{snapshot.hasSubmitted ? 'Bag Submitted' : 'Seal & Submit'}</span>
              </button>

              {snapshot.hasSubmitted && nextAvailableOrder && (
                <button
                  type="button"
                  onClick={() => handleSelectOrder(nextAvailableOrder)}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-serif-baked rounded baked-plaque text-[#f2dec0] hover:text-white cursor-pointer whitespace-nowrap"
                >
                  <span>Next Order: {nextAvailableOrder.customerName}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {snapshot.hasSubmitted && !nextAvailableOrder && (
                <button
                  type="button"
                  onClick={orderMode ? () => nav('/garage') : handleResetDemoLedger}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-serif-baked rounded baked-plaque text-[#f2dec0] hover:text-white cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{orderMode ? 'Back to Garage' : 'Restock Pantry'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Physical Salt Tray (Lower-Middle on portrait; Left on desktop) */}
          <div ref={trayZoneRef} className="order-2 flex min-h-0 flex-col sm:order-1">
            <PhysicalSaltTray
              pieces={snapshot.pool}
              disabled={interactionDisabled}
              shakyHandsActive={isShakyHandsActive}
              inspectedId={
                inspectedTarget?.zone === 'tray' ? inspectedTarget.pieceId : null
              }
              onInspectChange={(pieceId) => {
                if (pieceId) {
                  setBagTooltip(null);
                  setInspectedTarget({ zone: 'tray', pieceId });
                  triggerHaptic('inspect');
                } else {
                  setInspectedTarget((prev) =>
                    prev?.zone === 'tray' ? null : prev
                  );
                }
              }}
              onBagPiece={handleAddFromTray}
              onSplitPiece={handleSplitPiece}
              dropZoneRef={bagZoneRef}
              onDragOverDropZone={setIsDragOverBag}
            />
          </div>
        </section>

        {/* Mobile Sticky Thumb-Zone Controls (48-54px touch targets + button fallback) */}
        <div className="minigame-dock sticky bottom-0 z-30 -mx-2.5 shrink-0 px-2.5 pb-[max(0.2rem,env(safe-area-inset-bottom))] pt-1 sm:hidden">
          <div className="flex items-center gap-2.5">
            {inspectedTrayPiece && !interactionDisabled ? (
              <button
                type="button"
                onClick={() => handleAddFromTray(inspectedTrayPiece.id)}
                className="min-h-[52px] px-4 rounded-lg baked-plaque text-[#fae6c3] font-serif-baked font-semibold text-sm inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-transform"
              >
                <Plus className="w-4 h-4" />
                <span>Bag {inspectedTrayPiece.weight}g</span>
              </button>
            ) : inspectedBagPiece && !interactionDisabled ? (
              <button
                type="button"
                onClick={() => handleRemoveFromBag(inspectedBagPiece.id)}
                className="min-h-[52px] px-4 rounded-lg baked-plaque text-[#fae6c3] font-serif-baked font-semibold text-sm inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-transform"
              >
                <Undo2 className="w-4 h-4" />
                <span>Drop {inspectedBagPiece.weight}g</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={interactionDisabled || !lastBagPiece}
                onClick={() => lastBagPiece && handleRemoveFromBag(lastBagPiece.id)}
                className="min-h-[52px] px-4 rounded-lg baked-plaque text-[#e4d3b8] font-serif-baked font-semibold text-sm inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed active:scale-95 transition-transform"
              >
                <Undo2 className="w-4 h-4" />
                <span>{lastBagPiece ? `Undo ${lastBagPiece.weight}g` : 'Undo'}</span>
              </button>
            )}

            {snapshot.hasSubmitted && nextAvailableOrder ? (
              <button
                type="button"
                onClick={() => handleSelectOrder(nextAvailableOrder)}
                className="flex-1 min-h-[52px] px-4 rounded-lg baked-plaque-active text-[#fbf0db] font-serif-baked font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform"
              >
                <span>Next: {nextAvailableOrder.customerName.split(' ')[0]}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : snapshot.hasSubmitted && !nextAvailableOrder ? (
              <button
                type="button"
                onClick={orderMode ? () => nav('/garage') : handleResetDemoLedger}
                className="flex-1 min-h-[52px] px-4 rounded-lg baked-plaque-active text-[#fbf0db] font-serif-baked font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{orderMode ? 'Back to Garage' : 'Restock Pantry'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSealAndSubmit}
                disabled={interactionDisabled || snapshot.bag.length === 0}
                className="flex-1 min-h-[52px] px-4 rounded-lg baked-plaque-active text-[#fbf0db] font-serif-baked font-bold text-base inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98] transition-transform"
              >
                <Check className="w-5 h-5" />
                <span>Seal & Submit</span>
              </button>
            )}
          </div>
        </div>
      </main>
      </div>

      {transferEffect && (
        <div
          key={transferEffect.key}
          aria-hidden="true"
          className="salt-transfer-fly"
          style={{
            left: `${transferEffect.left}px`,
            top: `${transferEffect.top}px`,
            '--transfer-x': `${transferEffect.dx}px`,
            '--transfer-y': `${transferEffect.dy}px`,
            '--transfer-mid-x': `${transferEffect.midX}px`,
            '--transfer-mid-y': `${transferEffect.midY}px`,
          } as CSSProperties}
        >
          <SaltPieceIcon
            type={transferEffect.piece.type}
            pieceId={transferEffect.piece.id}
            highlighted
            className="w-full h-full"
          />
          <span className="salt-transfer-fly__label">
            {transferEffect.direction === 'into-bag'
              ? `+${transferEffect.piece.weight} g`
              : `−${transferEffect.piece.weight} g`}
          </span>
        </div>
      )}

      {/* Collapsible Bottom Sheet / Drawer for Orders, Modifiers, Ledger, and Restock */}
      <BenchDrawer
        open={drawerOpen}
        orderMode={orderMode}
        availableSalt={game.salt}
        onClose={closeBenchDrawer}
        orders={SAMPLE_ORDERS}
        activeOrderId={snapshot.order?.id ?? null}
        fulfilledOrderIds={ledger.processedOrderIds}
        activeModifierIds={snapshot.activeModifiers.map((m) => m.id)}
        ledger={ledger}
        lastSettlement={lastSettlement}
        sessionBlockedReason={snapshot.sessionBlockedReason}
        onSelectOrder={handleSelectOrder}
        onToggleModifier={handleToggleModifier}
        onRestockLedger={handleResetDemoLedger}
      />
    </div>
  );
}
