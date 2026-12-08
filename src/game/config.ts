/**
 * Game config — the tunable numbers for the vertical slice.
 *
 * Two kinds of values live here, kept apart on purpose:
 *
 * - BIBLE: stated in the bible (docs/bible/Gaz_and_Cat_Presents__Baked.pdf).
 *   Do not change these without a bible decision.
 * - TUNABLE: invented 8 Dec 2026 during the vertical-slice audit
 *   (docs/AUDIT.md) because the bible leaves the value open and
 *   Hamish said to make up suitable values and tweak later. Every
 *   TUNABLE value is marked as such. Change them freely — the engine
 *   reads them from here, so there is one place to tune.
 */

// --- Starting kit (BIBLE §5, provisional) ---
export const STARTING_MONEY = 50;
export const STARTING_SALT_GRAMS = 30;
export const STARTING_FLOUR_GRAMS = 12_500; // one 12.5 kg bag

// --- Action points (BIBLE §14 leaves the final AP economy open) ---
export const MAX_AP = 10; // TUNABLE
export const SCOUT_AP = 2; // BIBLE §8: Leopold's Bakery costs 2 AP to scout
export const SERVE_AP = 1; // TUNABLE: serving an order costs 1 AP…
export const TONY_SERVE_AP = 2; // …except Tony (BIBLE §7: his banter makes serving cost 2 AP)

// --- Buying (TUNABLE) ---
// BUG FIXED 8 Dec 2026: the salt cap used to equal the starting
// amount (30 g), so "Buy salt" could never succeed on day 1.
export const SALT_CAP_GRAMS = 200;
export const SALT_PACK_GRAMS = 30;
export const SALT_PACK_PRICE = 5;
export const FLOUR_CAP_GRAMS = 25_000;
export const FLOUR_PACK_GRAMS = 1_000; // 1 kg
export const FLOUR_PACK_PRICE = 4;

// --- Order prices (TUNABLE) ---
// Fixed sale prices per order. Flour loaves by target weight; salt
// bags are always 30 g. The minigame prototypes' demo prices
// ($18/$32/$48 flour, $24/$38/$15 salt) are NOT these — they were
// demo numbers. Day-loop orders use this table.
export const FLOUR_ORDER_PRICES: Record<number, number> = {
  250: 10,
  500: 18,
  750: 26,
};
export const SALT_ORDER_PRICE = 12; // 30 g salt bag
export const FLOUR_ORDER_WEIGHTS = [250, 500, 750];

// --- Loyalty (TUNABLE) ---
export const LOYALTY_PERFECT = 12; // delivered within ±1% of target
export const LOYALTY_IN_BAND = 8;
export const LOYALTY_UNDERCUT = 4; // in band but below target
export const LOYALTY_OVERFILLED = 2; // over the band, accepted anyway
export const LOYALTY_UNDER_ACCEPTED = -5; // below band, customer accepted
export const LOYALTY_UNDER_REJECTED = -10; // below band, customer rejected
export const LOYALTY_MAX = 100;

// --- Under-green accept/reject (BIBLE §5 leaves the chance open) ---
export const UNDER_GREEN_ACCEPT_CHANCE = 0.5; // TUNABLE: 50/50

// --- Tells (BIBLE §7: first tell early, regularisation on the third
// service/day, third tell gated late-game) ---
export const TELL_1_SERVICES = 1;
export const TELL_2_SERVICES = 3;
export const TELL_3_MIN_DAY = 10; // TUNABLE
export const TELL_3_MIN_LOYALTY = 80; // TUNABLE

// --- Tony's closeness bonus (BIBLE §7 Tell 2, TUNABLE tiers) ---
export const TONY_CLOSE_BONUS_TIGHT = 6; // within ±1% of target
export const TONY_CLOSE_BONUS_LOOSE = 4; // within ±2% of target

// --- Wesley's Tell 1 (BIBLE §7: 30% chance of two service
// opportunities in a day for the price of one) ---
// TUNABLE interpretation: on a proc, this serve costs 0 AP.
export const WESLEY_TELL_1_CHANCE = 0.3;

// --- Leopold's Bakery daily supply (BIBLE §8: optional daily supply,
// no AP, guarantees sales/money, no loyalty) ---
export const LEOPOLD_DAILY_SUPPLY = 12; // TUNABLE, $/day once scouted

// --- Workers (TUNABLE) ---
// Stationed workers produce resources at the day transition, based
// on skill; the day rate is their wage. Output is money for now —
// the bible's "products supplied" detail is still open.
export const WORKER_OUTPUT_PER_SKILL = 6; // $/day per skill point

// --- Locations ---
// The West's five are BIBLE §8 (locked). South-Land's node set is
// unresolved in the bible — the three below are PROVISIONAL,
// invented for the vertical slice (docs/AUDIT.md). Northsbury and
// The Eastern Fields are later areas, gated by the checklist, and
// are not in this slice.
export interface LocationDef {
  id: string;
  name: string;
  area: 'west' | 'south';
  note: string;
  scoutAp: number;
}

export const LOCATIONS: LocationDef[] = [
  { id: 'leopolds-bakery', name: "Leopold's Bakery", area: 'west', note: '2 AP to scout · optional daily supply, no AP, no loyalty', scoutAp: 2 },
  { id: 'hard-rubbish-01', name: 'Hard Rubbish 01', area: 'west', note: 'Reveals a speaker for Home Base', scoutAp: 2 },
  { id: 'auto-farm', name: 'Auto Farm', area: 'west', note: 'Rare-resource trading cards (premium currency)', scoutAp: 2 },
  { id: 'landmark', name: 'Landmark Location', area: 'west', note: 'Neighbourhood progress, discovered regulars, checklist', scoutAp: 2 },
  { id: 'recruit-location', name: 'Recruit Location', area: 'west', note: 'Recruitment — exact interaction open', scoutAp: 2 },
  // PROVISIONAL South-Land nodes (TUNABLE names/effects).
  { id: 'south-markets', name: 'South Markets', area: 'south', note: 'Busy stalls — provisional South-Land node', scoutAp: 2 },
  { id: 'old-mill', name: 'The Old Mill', area: 'south', note: 'Disused mill — provisional South-Land node', scoutAp: 2 },
  { id: 'riverside-stalls', name: 'Riverside Stalls', area: 'south', note: 'Riverside traders — provisional South-Land node', scoutAp: 2 },
];

export function locationById(id: string): LocationDef | undefined {
  return LOCATIONS.find((l) => l.id === id);
}

// --- Starting regulars (BIBLE §7) ---
export interface RegularDef {
  id: string;
  name: string;
  epithet: string;
  kind: 'flour' | 'salt'; // which minigame fulfils their orders
  serveAp: number;
  homeLocationId: string;
}

export const REGULARS: RegularDef[] = [
  { id: 'wesley', name: 'Wesley', epithet: 'The Third Eye', kind: 'flour', serveAp: SERVE_AP, homeLocationId: 'leopolds-bakery' },
  { id: 'tony', name: 'Tony', epithet: 'The Tapemeasure', kind: 'flour', serveAp: TONY_SERVE_AP, homeLocationId: 'hard-rubbish-01' },
  { id: 'nigel', name: 'Nigel', epithet: 'Plays the Game', kind: 'salt', serveAp: SERVE_AP, homeLocationId: 'auto-farm' },
];

export function regularById(id: string): RegularDef | undefined {
  return REGULARS.find((r) => r.id === id);
}
