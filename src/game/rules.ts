/**
 * Shared rules — bible-locked values only.
 *
 * Bible §5: the agreed sale price is fixed. The green band covers
 * 15% total around the requested ingredient weight: 7.5% below and
 * 7.5% above the exact target.
 *
 * ALIGNED 8 Dec 2026 (vertical-slice audit): both prototypes now
 * use this band. Flour Pouring presets were ±8% / ±5% / ±2.5% and
 * Salt Bagging's sample orders were 10% / 8% / 15% — demo numbers
 * from the AI Studio prototypes. Hamish authorised fixing values
 * where the bible states them, so they were aligned to ±7.5% here
 * and in their own folders.
 */
export const BIBLE_TOLERANCE_FRACTION = 0.075;
export const BIBLE_TOLERANCE_PERCENT = 7.5;

export interface ToleranceBand {
  targetWeight: number;
  minWeight: number;
  maxWeight: number;
}

export function bibleToleranceBand(targetWeight: number): ToleranceBand {
  const margin = targetWeight * BIBLE_TOLERANCE_FRACTION;
  return {
    targetWeight,
    minWeight: targetWeight - margin,
    maxWeight: targetWeight + margin,
  };
}

/** The common shape both minigames report, in bible terms. */
export interface MinigameSettlement {
  finalWeight: number;
  targetWeight: number;
  delta: number;
  inBand: boolean;
  overfilled: boolean;
  underfilled: boolean;
  accuracy: number;
}

/**
 * Loyalty status bands (HANDOVER §12.2, 9 Dec 2026 audit).
 * Display only — regular conversion itself still follows the
 * bible (§7: third service), not the 50-loyalty line; see
 * docs/AUDIT-VERTICAL-SLICE-2026-12-09.md for the conflict.
 */
export type LoyaltyStatus = 'Customer' | 'Regular' | 'Loyal' | 'Devoted';

export function loyaltyStatus(loyalty: number): LoyaltyStatus {
  if (loyalty >= 100) return 'Devoted';
  if (loyalty >= 80) return 'Loyal';
  if (loyalty >= 50) return 'Regular';
  return 'Customer';
}

/**
 * Heat threshold label (HANDOVER §14.3, 9 Dec 2026 audit).
 * The Instinct meter shows this alongside the heat number.
 */
export function heatLabel(heat: number): string {
  if (heat >= 90) return 'Inspection guaranteed';
  if (heat >= 60) return 'Inspection likely';
  if (heat >= 30) return 'Inspection possible';
  return 'Safe';
}
