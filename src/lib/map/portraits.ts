/**
 * Map portraits — keyed by regular / character id.
 *
 * World_Map.tsx preloads every URL in `portraitUrls`.
 *
 * Wesley was the first portrait supplied (8 Dec 2026): the bearded
 * man with glasses, a doodled cap and a green duffel bag, identified
 * by Hamish as Wesley — The Third Eye, one of the three starting
 * regulars (bible §7). His tells: 30% chance of two service
 * opportunities in a day for the price of one; early loyalty max;
 * +30% Instinct-meter accuracy.
 *
 * The v2 Hiring Pile supply (8 Dec 2026) included a full Wesley
 * character sheet (public/art/characters/wesley-sheet.webp). The
 * DEFAULT portrait was cropped from it — rect (306, 350)–(438, 516)
 * of the 1024×1024 sheet, verified clean by eye — and is what the
 * map pins use now. The earlier full-body render
 * (public/art/characters/wesley.webp) is kept, not deleted.
 *
 * Tony and Nigel (the other two starting regulars) have no portrait
 * yet. Add entries here when their sheets are supplied — do not
 * invent portrait URLs.
 */
// Portrait paths go through src/lib/asset.ts so they work from any
// served base (domain root, /Baked/ on GitHub Pages).
import { asset } from '../asset.ts';

export const portraitUrls: Record<string, string> = {
  wesley: asset('/art/characters/wesley-default.webp'),
};
