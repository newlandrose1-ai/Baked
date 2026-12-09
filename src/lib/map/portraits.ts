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
 * Tony and Nigel (the other two starting regulars) got their
 * portraits 9 Dec 2026, when Hamish supplied both sheets:
 * - Tony: a 945×2048 phone screenshot; the black bars were
 *   stripped (content y 551–1496) and the sheet stored as
 *   `characters/tony.webp` (944×946). DEFAULT portrait cropped
 *   (285, 888)–(413, 1016), 128×128, verified clean by eye.
 * - Nigel: a 1536×1024 sheet in the same layout as Gaz's.
 *   Stored as `characters/nigel.webp`. DEFAULT portrait cropped
 *   (12, 536)–(312, 836), 300×300, verified clean by eye.
 * Epithet note: the sheets title Tony "THE TAPEMEASURER" and
 * Nigel "The Crackhead", while the handover/config say "The
 * Tapemeasure" / "Plays the Game". The portraits are wired
 * regardless — do not rename epithets until Hamish confirms
 * which titles are canon (docs/OPEN-QUESTIONS.md #8).
 */
// Portrait paths go through src/lib/asset.ts so they work from any
// served base (domain root, /Baked/ on GitHub Pages).
import { asset } from '../asset.ts';

export const portraitUrls: Record<string, string> = {
  wesley: asset('/art/characters/wesley-default.webp'),
  tony: asset('/art/characters/tony-default.webp'),
  nigel: asset('/art/characters/nigel-default.webp'),
};
