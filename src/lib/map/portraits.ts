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
 * Tony and Nigel (the other two starting regulars) have no portrait
 * yet. Add entries here when their sheets are supplied — do not
 * invent portrait URLs.
 */
export const portraitUrls: Record<string, string> = {
  wesley: '/art/characters/wesley.webp',
};
