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
