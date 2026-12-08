import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, RotateCcw, ArrowRight } from 'lucide-react';
import {
  MinigameResult,
  OrderInput,
} from '../minigame/types';

/**
 * Flour result — REBUILT 8 Dec 2026 (visual-consistency sweep).
 *
 * The old panel was a developer tool: dense settlement tables,
 * band flags (`inBand=true · over=false`), an accuracy metric,
 * a perfect-hit hook row, and a raw JSON dump of the result
 * object ("Returned Result Object (Delivered to Caller)"). It is
 * replaced by one clean outcome card: what you poured vs the
 * target, what the band says, what it cost you in flour, and —
 * in order mode — the engine's real settlement message (money,
 * loyalty, tells). No debug tables, no JSON, no "Bread Dealer"
 * or "Prototype" anywhere on the screen.
 */
interface ResultPanelProps {
  order: OrderInput;
  result: MinigameResult;
  onReplaySame: () => void;
  onNextPreset: () => void;
  /** Day-loop order mode: the engine already settled this pour, so
      show the real settlement instead of the practice note. */
  settlementMessage?: string | null;
  /** True once an order-mode pour was accepted by the engine.
      A failed settlement leaves the order pending, so the player
      still gets a re-pour. Practice is never settled. */
  settled?: boolean;
  nextLabel?: string;
}

export const ResultPanel: React.FC<ResultPanelProps> = ({
  order,
  result,
  onReplaySame,
  onNextPreset,
  settlementMessage = null,
  settled = false,
  nextLabel = 'Next Order Configuration',
}) => {
  const bandGrams = order.targetWeight * order.tolerancePercentage;
  const minWeight = order.targetWeight - bandGrams;
  const maxWeight = order.targetWeight + bandGrams;
  const delta = result.finalWeight - order.targetWeight;
  const deltaSign = delta >= 0 ? '+' : '';
  const wasteGrams = Math.max(0, result.finalWeight - maxWeight);
  const inBand = result.inBand;
  const perfect = result.hooks.perfectHitCandidate && inBand;

  let bannerStyles = 'bg-[#2f4a2c]/60 border-[#8fd18b]/60 text-[#e3f5dd]';
  let StatusIcon = CheckCircle2;
  let statusHeading = perfect ? 'Perfect pour' : 'In the band';
  let statusDetail = perfect
    ? 'Dead on the target. The customer gets exactly what they asked for.'
    : 'Inside the customer’s tolerance band. Clean serve.';
  let outcomeChip = perfect ? 'Perfect' : 'In band';

  if (result.overfilled) {
    bannerStyles = 'bg-[#5e1b17]/60 border-[#e0705f]/60 text-[#ffd9d4]';
    StatusIcon = AlertTriangle;
    statusHeading = 'Overfilled';
    statusDetail =
      'Over the top of the band. The extra flour is wasted — the sale price stays fixed.';
    outcomeChip = 'Overfilled';
  } else if (result.underfilled) {
    bannerStyles = 'bg-[#5e3d17]/60 border-[#e8a33d]/60 text-[#fae6c3]';
    StatusIcon = XCircle;
    statusHeading = 'Under the band';
    statusDetail =
      'Short of the band. On a real order the customer may take it short — or turn it away.';
    outcomeChip = 'Underfilled';
  } else if (result.finalWeight < order.targetWeight) {
    outcomeChip = 'Undercut';
  }

  return (
    <div className="space-y-4">
      {/* Outcome banner */}
      <div className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${bannerStyles}`}>
        <div className="flex items-start gap-3.5">
          <StatusIcon className="w-6 h-6 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-xl font-display font-semibold">{statusHeading}</h2>
            <p className="text-sm opacity-90 mt-1">{statusDetail}</p>
          </div>
        </div>
        <div className="shrink-0 whitespace-nowrap rounded-full border border-current px-3 py-1 text-sm font-semibold">
          {outcomeChip}
        </div>
      </div>

      {/* The pour, in plain numbers */}
      <div className="ticket-paper rounded-xl p-6 border border-[#D6CFC2]">
        <div className="text-xs font-semibold uppercase tracking-wide text-[#78716C] pb-3 border-b border-[#D6CFC2]">
          What you poured
        </div>

        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-[#57534E]">Delivered</dt>
            <dd className="font-mono font-semibold text-[#1C1917] tabular-nums">
              {result.finalWeight.toFixed(1)} g
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#57534E]">Target</dt>
            <dd className="font-mono tabular-nums">
              {order.targetWeight.toFixed(1)} g ({minWeight.toFixed(1)}–{maxWeight.toFixed(1)} g)
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#57534E]">Difference</dt>
            <dd className="font-mono font-medium tabular-nums">
              {deltaSign}{delta.toFixed(1)} g
            </dd>
          </div>
          <div className="flex justify-between pt-2 border-t border-[#E5DEC9]">
            <dt className="text-[#57534E]">Flour used</dt>
            <dd className="font-mono font-semibold text-[#1C1917] tabular-nums">
              {result.finalWeight.toFixed(1)} g — the flour is gone either way
            </dd>
          </div>
          {wasteGrams > 0 && (
            <div className="flex justify-between">
              <dt className="text-[#57534E]">Wasted overfill</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#991B1B]">
                +{wasteGrams.toFixed(1)} g, $0 extra pay
              </dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-[#57534E]">Sale price</dt>
            <dd className="font-mono font-semibold text-[#065F46] tabular-nums">
              ${order.fixedSalePrice} fixed
            </dd>
          </div>
        </dl>
      </div>

      {/* Settlement — real in order mode, a practice note otherwise */}
      <p className="rounded-xl border border-[#4c3420] bg-[#241a12] px-4 py-3 text-sm leading-snug text-[#d9c4a6]">
        {settlementMessage ??
          'Practice pour — no money, loyalty, AP or flour moved. The real orders are on the Today tab in the Garage.'}
      </p>

      {/* Actions — a settled order is one button back to the
          Garage; practice (or a failed settlement, where the order
          is still pending) keeps a re-pour. */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {!settled && (
          <button
            type="button"
            onClick={onReplaySame}
            className="btn-ghost min-h-[44px] px-5 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Pour Same Order</span>
          </button>
        )}
        <button
          type="button"
          onClick={onNextPreset}
          className="btn-primary min-h-[44px] px-5 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <span>{nextLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
