import { OrderPreset } from './types';

// Presets now all use the bible band (BIBLE_TOLERANCE_FRACTION,
// ±7.5% — see src/game/rules.ts). The three presets differ only in
// target weight and price, not in tolerance: the old ±8% / ±5% /
// ±2.5% were demo numbers from the AI Studio prototype, aligned to
// the bible in the 8 Dec 2026 vertical-slice audit.
export const ORDER_PRESETS: OrderPreset[] = [
  {
    id: 'easy',
    label: 'Easy Tolerance',
    subtitle: 'Corner Pastry Bag · 250 g ±7.5%',
    order: {
      targetWeight: 250,
      tolerancePercentage: 0.075, // ±18.75 g (231.25–268.75 g)
      fixedSalePrice: 18,
      ingredientPerGram: 1.0,
    },
  },
  {
    id: 'standard',
    label: 'Standard Tolerance',
    subtitle: 'Daily Hearth Loaf · 500 g ±7.5%',
    order: {
      targetWeight: 500,
      tolerancePercentage: 0.075, // ±37.5 g (462.5–537.5 g)
      fixedSalePrice: 32,
      ingredientPerGram: 1.0,
    },
  },
  {
    id: 'tight',
    label: 'Tight Tolerance',
    subtitle: 'Artisan Bulk Sack · 750 g ±7.5%',
    order: {
      targetWeight: 750,
      tolerancePercentage: 0.075, // ±56.25 g (693.75–806.25 g)
      fixedSalePrice: 48,
      ingredientPerGram: 1.05,
    },
  },
];
