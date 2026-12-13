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

// Node art goes through src/lib/asset.ts so the image path works
// from any served base (domain root, /Baked/ on GitHub Pages).
import { asset } from '../lib/asset.ts';

// --- Starting kit (BIBLE §5, provisional) ---
export const STARTING_MONEY = 50;
export const STARTING_SALT_GRAMS = 30;
export const STARTING_FLOUR_GRAMS = 12_500; // one 12.5 kg bag

// --- Action points (HANDOVER §11.1, 9 Dec 2026 audit) ---
// Daily AP is 6. The build ran on MAX_AP 10 (a TUNABLE guess from
// the 8 Dec audit); the bible leaves the AP economy open (§14) and
// the handover — the current audit baseline — locks 6. At 6 AP a
// day is a real choice: serve all three regulars (1 + 2 + 1 AP)
// and scout once (2 AP), or run a hiring shift (2 AP) instead of
// one of those. Recorded in docs/AUDIT-VERTICAL-SLICE-2026-12-09.md.
export const MAX_AP = 6; // HANDOVER §11.1
export const SCOUT_AP = 2; // BIBLE §8: Leopold's Bakery costs 2 AP to scout
export const NORTH_SCOUT_AP = 3; // TUNABLE: expanding into the North is a larger 3 AP commitment
export const SERVE_AP = 1; // TUNABLE: serving an order costs 1 AP…
export const TONY_SERVE_AP = 2; // …except Tony (BIBLE §7: his banter makes serving cost 2 AP)
export const REST_AP_COST = 1; // HANDOVER §11.2: rest costs 1 AP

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

// --- Loyalty (HANDOVER §12.3, 9 Dec 2026 audit) ---
// The build's deltas were TUNABLE guesses (undercut +4, in-band
// +8, overfilled +2). The handover locks the table: a green-zone
// under-delivery is worth +8, a green-zone over-delivery is worth
// nothing — over-giving is accepted, not rewarded. Perfect +12,
// accepted under-green −5 and rejected under-green −10 are
// unchanged (they already matched).
export const LOYALTY_PERFECT = 12; // delivered within ±1% of target
export const LOYALTY_IN_BAND = 0; // green zone but over target: no gain
export const LOYALTY_UNDERCUT = 8; // green zone but below target
export const LOYALTY_OVERFILLED = 0; // over the band, accepted anyway
export const LOYALTY_UNDER_ACCEPTED = -5; // below band, customer accepted
export const LOYALTY_UNDER_REJECTED = -10; // below band, customer rejected
export const LOYALTY_MAX = 100;
// Missed regular day (HANDOVER §12.3 / §17.1): a pending order
// left unfilled at the day transition costs the regular 5 loyalty.
export const MISSED_DAY_LOYALTY = -5;

// --- Under-green accept/reject (BIBLE §5 leaves the chance open) ---
export const UNDER_GREEN_ACCEPT_CHANCE = 0.5; // TUNABLE: 50/50

// --- Major under-delivery (HANDOVER §9.3, 9 Dec 2026 audit) ---
// Delivered at or below this fraction of the target is a major
// under-delivery: automatic rejection, no sale, no ingredients
// consumed. The handover's test case is 425 g on a 500 g order
// (85%), so the boundary is inclusive.
export const MAJOR_UNDER_FRACTION = 0.85; // TUNABLE

// --- Nigel's undercut (HANDOVER §13.3, 9 Dec 2026 audit) ---
// Nigel underpays for undercuts: 0.8x the sale price. The build
// used to pay pro-rata by weight (delivered/target); the handover
// locks the 0.8x multiplier.
export const NIGEL_UNDERCUT_MULTIPLIER = 0.8;

// --- Tony's under-green penalty (HANDOVER §13.2 suggestion) ---
// Tony's closeness tiers were already defined in the build
// (+$6 within 1%, +$4 within 2%), so those stay. The handover
// also suggests −$2 on an accepted under-green delivery for Tony;
// the build defined no such penalty, so it is adopted.
export const TONY_UNDER_ACCEPTED_PENALTY = 2;

// --- Heat (HANDOVER §14, 9 Dec 2026 audit) ---
// The build had no heat at all — no field, no Instinct meter, no
// rest action. The handover is the first definition, so its values
// are adopted whole. Heat is the slice's pressure: sales and
// scouting build it, rest and the day transition bleed it off,
// and at 30+ the Bread Police may come calling.
export const HEAT_PER_SALE = 2; // each completed sale
export const HEAT_UNDER_ACCEPTED_EXTRA = 4; // accepted under-green sale, extra
export const HEAT_PER_SCOUT = 1; // scouting a location
export const HEAT_FIRST_SALE = -1; // serving the first customer of the day
export const HEAT_REST = -3; // rest action
export const HEAT_END_DAY_DECAY = -1; // end-of-day decay
export const HEAT_MISSED_REGULAR = 3; // a regular left unserved at day transition
// Inspection (HANDOVER §14.3): at 30+ heat an inspection may fire
// at the day transition — chance = heat/100, guaranteed at 90+.
// The consequence is a fine and the heat resetting: the inspector
// leaves satisfied. Fine and thresholds are TUNABLE.
export const HEAT_INSPECTION_THRESHOLD = 30;
export const HEAT_INSPECTION_GUARANTEED = 90;
export const INSPECTION_FINE = 10;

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

// --- Hiring shifts (TUNABLE, 8 Dec 2026 — Hiring Pile v2 merge) ---
// The bible (§9) puts the resume-swipe minigame on the Desk and
// says hiring costs money, but leaves the shift itself open. So a
// shift costs AP and is limited to one a day: sorting resumes is
// work, and the folder only opens once. The engine enforces this
// (canStartShift/startShift) — no free back-door from any entry
// point. The pile starts with 7 resumes on day 1 (v2's day-one
// count) and 3–5 more land in the folder every morning at endDay.
// SHIFT_DURATION_MS is the v2 shift length (20 s, was 10 s in v1).
export const SHIFT_AP_COST = 2; // AP per shift
export const SHIFTS_PER_DAY = 1; // shifts allowed per in-game day
export const SHIFT_DURATION_MS = 20_000; // 20-second shift
// Workbench prep timer: presentation state only; settlement remains in the
// flour/salt minigame and the game engine.
export const BAKE_TIMER_MS = 8_000;
export const PILE_START = 7; // resumes in the folder on day 1
export const PILE_DAILY_MIN = 3; // new resumes each morning
export const PILE_DAILY_MAX = 5;

// --- Workers (TUNABLE) ---
// Stationed workers produce resources at the day transition, based
// on skill; the day rate is their wage. Output is money for now —
// the bible's "products supplied" detail is still open.
// The first balance pass aligns ordinary output with the resume market:
// a fair skill-3 hire produces roughly its $120 fair rate before any
// bargain/rip-off variance. The multiplier is deliberately separate so
// the economy can move from break-even to rewarding without changing the
// skill curve.
export const WORKER_BASE_OUTPUT = 30; // $/day before skill
export const WORKER_OUTPUT_PER_SKILL = 30; // $/day per skill point
export const WORKER_OUTPUT_MULTIPLIER = 1; // 1.1 is the rewarding follow-up test
export const WORKER_MAX_NET = 30; // $/day maximum profit from one worker
export const WORKER_MIN_NET = -30; // $/day maximum loss from one worker

// --- Hard Rubbish 01's speaker (BIBLE §8: reveals a speaker for
// Home Base; §9: hard-rubbish finds are functional upgrades) ---
// TUNABLE: the speaker is rigged on the garage and pulls in a small
// daily amount from the foot traffic it draws. One-time find.
export const SPEAKER_DAILY_BONUS = 3; // $/day once found

// --- Tony's Tell 1 (BIBLE §7: when he becomes a regular, he
// reveals three random map locations once per run) ---
export const TONY_TELL_1_REVEAL_COUNT = 3; // TUNABLE

// --- Neighbourhood checklist (BIBLE §8: the checklist tracks AP
// spent, locations scouted, locations stationed, locations resolved
// daily; later neighbourhoods are gated by an overall-checklist
// threshold) ---
// TUNABLE goals. The board is shown, never unlocked: reaching the
// goals only reports that Northsbury is next — the area itself is
// not in this slice.
export const CHECKLIST_AP_GOAL = 40; // cumulative AP spent
export const CHECKLIST_STATIONED_GOAL = 3; // distinct locations with a worker stationed
export const CHECKLIST_RESOLVED_GOAL = 3; // distinct locations with an order settled today
// Scouted goal is LOCATIONS.length (all 8 nodes).

// --- Locations ---
// The West's five are BIBLE §8 (locked). South-Land's node set is
// unresolved in the bible — the three below are PROVISIONAL,
// invented for the vertical slice (docs/AUDIT.md). Northsbury and
// The Eastern Fields are later areas, gated by the checklist, and
// are not in this slice.
//
// Identity fields (glyph / accent / flavour / does) are presentation
// for the turf board: each node gets a distinct look and a line in
// the world's voice. They change no rules. Flavour copy is
// deadpan-suburban on purpose — play the bit straight.
export type LocationCategory =
  | 'daily-harvest'
  | 'hard-rubbish'
  | 'customer'
  | 'hiring'
  | 'landmark'
  | 'ambient';

export const LOCATION_CATEGORY_META: Record<LocationCategory, { label: string; shortLabel: string }> = {
  'daily-harvest': { label: 'Daily harvest', shortLabel: 'Harvest' },
  'hard-rubbish': { label: 'Hard rubbish', shortLabel: 'Rummage' },
  customer: { label: 'Customer turf', shortLabel: 'Customer' },
  hiring: { label: 'Hiring ground', shortLabel: 'Hiring' },
  landmark: { label: 'Landmark', shortLabel: 'Landmark' },
  ambient: { label: 'Local colour', shortLabel: 'Local' },
};

export type LocationGlyph =
  | 'loaf'
  | 'speaker'
  | 'cards'
  | 'landmark'
  | 'clipboard'
  | 'stall'
  | 'mill'
  | 'waves';

export interface LocationDef {
  id: string;
  name: string;
  category: LocationCategory;
  area: 'north' | 'west' | 'south';
  note: string;
  scoutAp: number;
  glyph: LocationGlyph;
  accent: string; // node colour on the turf board
  flavour: string; // one line in the world's voice
  does: string; // what this place does, plainly
  image?: string; // sheet art for the node, e.g. the Hard Rubbish pile — public/art path
  // Pin position on the drawn map (public/art/map.webp, 1280×853),
  // as % of the image width/height. TUNABLE — placed by eye against
  // the supplied art: the bakery/home base is bottom-centre, the
  // river runs top-left to bottom-right, and pins sit on the town
  // rather than in the water where that makes sense (the Riverside
  // Stalls and the Old Mill are meant to be by the water).
  map: { x: number; y: number };
}

// Home Base (Gaz's garage) on the drawn map — the bakery with the
// bread icon at the bottom-centre of the art. Red strings on the
// map run from here to each claimed node. TUNABLE, % of the art.
export const HOME_BASE_MAP = { x: 50, y: 73 };

/**
 * Neighbourhood placement contract for the supplied 1280×853 map art.
 *
 * These are percentage coordinates, not pixels. They describe the readable
 * pin field reserved for each section on the overview: North is the upper
 * estates strip, East is the far-side residential strip, West stays in the
 * west-side residential/rail district, and South-Land stays on the
 * river-and-industry side. Keep the bounds slightly larger than the current
 * pins so individual nodes can move within their neighbourhood without
 * dissolving the section separation. East remains reserved for future
 * content; North is now active and has live LocationDef nodes below.
 *
 * The bounds are presentation-only. They do not gate scouting or change the
 * game rules; tests use them to prevent future node edits from scattering a
 * neighbourhood across the whole board again.
 */
export interface MapAreaBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** All planned neighbourhood sections, including future sections without nodes yet. */
export type MapAreaId = 'north' | 'east' | 'west' | 'south';

export const MAP_AREA_BOUNDS: Record<MapAreaId, MapAreaBounds> = {
  // Reserved future section: the northern estates and upper map edge.
  north: { left: 15, right: 52, top: 3, bottom: 13 },
  // Reserved future section: the eastern residential strip beyond the river.
  east: { left: 55, right: 92, top: 14, bottom: 37 },
  // Current section: west-side residential streets and rail yards.
  west: { left: 15, right: 52, top: 15, bottom: 65 },
  // Current section: river markets and the lower industrial strip.
  south: { left: 65, right: 87, top: 39, bottom: 72 },
};

/**
 * Active North region structure. North is now part of the live location list,
 * but its nodes deliberately use the higher NORTH_SCOUT_AP cost so opening a
 * new section competes with regular service inside the same daily budget.
 */
export const NORTH_REGION_LOCATIONS: LocationDef[] = [
  {
    id: 'north-estates', name: 'North Estates', category: 'ambient', area: 'north',
    note: 'Quiet residential footfall', scoutAp: NORTH_SCOUT_AP,
    glyph: 'landmark', accent: '#c9a66b',
    flavour: 'The houses are too tidy. Someone here definitely owns a label maker.',
    does: 'Residential footfall — a future source of high-trust regulars.',
    map: { x: 22, y: 9 },
  },
  {
    id: 'north-water-tower', name: 'North Water Tower', category: 'landmark', area: 'north',
    note: 'High ground and clean water', scoutAp: NORTH_SCOUT_AP,
    glyph: 'waves', accent: '#6fa8a0',
    flavour: 'A clean tank, a long view, and no obvious reason for the ladder.',
    does: 'North landmark — future overview and supply-route utility.',
    map: { x: 35, y: 7 },
  },
  {
    id: 'north-gardens', name: 'North Gardens', category: 'daily-harvest', area: 'north',
    note: 'Seasonal produce ground', scoutAp: NORTH_SCOUT_AP,
    glyph: 'stall', accent: '#7fb069',
    flavour: 'Everything grows in neat rows, including the rumours.',
    does: 'Seasonal harvest — a future ingredient or daily-supply node.',
    map: { x: 48, y: 10 },
  },
];

/** Layout contract for the active North section: west-to-east reading order. */
export const NORTH_REGION_LAYOUT = {
  area: 'north' as const,
  title: 'North',
  subtitle: 'Upper estates · quiet money and long views',
  bounds: MAP_AREA_BOUNDS.north,
  nodeOrder: ['north-estates', 'north-water-tower', 'north-gardens'] as const,
  label: { x: 16, y: 4, width: 36, height: 5 },
};

export const LOCATIONS: LocationDef[] = [
  {
    id: 'leopolds-bakery', name: "Leopold's Bakery", category: 'daily-harvest', area: 'west',
    note: 'optional daily supply, no AP, no loyalty', scoutAp: 2,
    glyph: 'loaf', accent: '#e8a33d',
    flavour: "The old bakery. Leopold still thinks you're a customer.",
    does: 'Optional daily supply — $12 a day, no AP, no loyalty. Guaranteed money, no mates made.',
    // West cluster: keep the bakery and its regular close to the west-side
    // residential streets instead of floating at the top edge of the board.
    map: { x: 34, y: 27 },
  },
  {
    // 9 Dec 2026 text sweep: flavour/does/note are blank on
    // purpose — the pile photo + the "Dig in" button are the
    // invitation, and the find is revealed only after the dig.
    id: 'hard-rubbish-01', name: 'Hard Rubbish 01', category: 'hard-rubbish', area: 'west',
    note: '', scoutAp: 2,
    glyph: 'speaker', accent: '#c0452f',
    flavour: '',
    does: '',
    image: asset('/art/locations/hard-rubbish.webp'),
    // West cluster: the rubbish pile sits down by the west rail yards.
    map: { x: 20, y: 60 },
  },
  {
    id: 'auto-farm', name: 'Auto Farm', category: 'customer', area: 'west',
    note: '', scoutAp: 2,
    glyph: 'cards', accent: '#7fb069',
    flavour: "Trading cards. Hot models. Don't ask what the cards are for.",
    does: 'Trading cards — not in this slice.',
    // West cluster: Auto Farm stays west of the river, near the customer
    // streets and close enough to read as the same neighbourhood.
    map: { x: 39, y: 42 },
  },
  {
    id: 'landmark', name: 'Landmark Location', category: 'landmark', area: 'west',
    note: '', scoutAp: 2,
    glyph: 'landmark', accent: '#6fa8a0',
    flavour: 'The highest point in the patch. From here you can see the whole board.',
    does: 'The Landmark Board.',
    // West cluster: the overlook anchors the upper edge of the district.
    map: { x: 47, y: 20 },
  },
  {
    id: 'recruit-location', name: 'Recruit Location', category: 'hiring', area: 'west',
    note: 'Run a hiring shift here — sort the resume folder, 2 AP, once a day', scoutAp: 2,
    glyph: 'clipboard', accent: '#9b7ec4',
    flavour: 'People drift through looking for work. Some of them can hold a bag.',
    does: 'Hiring shifts: sort the resume folder, keep the ones worth their day rate.',
    // West cluster: hiring remains on the central-west approach to Home Base.
    map: { x: 29, y: 43 },
  },
  // PROVISIONAL South-Land nodes (TUNABLE names/effects).
  {
    id: 'south-markets', name: 'South Markets', category: 'ambient', area: 'south',
    note: 'Busy stalls', scoutAp: 2,
    glyph: 'stall', accent: '#d97b2f',
    flavour: "Stalls, shouting, and the smell of fried things that aren't bread.",
    does: 'Busy stalls — nothing to buy here yet.',
    // South-Land cluster: markets follow the east bank and sit above the
    // industrial strip, giving the section a clear entry point.
    map: { x: 70, y: 44 },
  },
  {
    id: 'old-mill', name: 'The Old Mill', category: 'ambient', area: 'south',
    note: 'Disused mill', scoutAp: 2,
    glyph: 'mill', accent: '#6f87a8',
    flavour: "Disused. The wheel still turns when nobody's watching.",
    does: 'Disused mill.',
    // South-Land cluster: the old mill anchors the lower-right industry.
    map: { x: 82, y: 67 },
  },
  {
    id: 'riverside-stalls', name: 'Riverside Stalls', category: 'ambient', area: 'south',
    note: 'Riverside traders', scoutAp: 2,
    glyph: 'waves', accent: '#4fa3a5',
    flavour: "Traders by the water. Everything's a bit damp, including the deals.",
    does: 'Riverside traders.',
    // South-Land cluster: riverside stalls bridge the market and mill.
    map: { x: 72, y: 56 },
  },
  // North is appended to preserve the established West/South reveal order
  // for existing Tell mechanics while making the new section fully active.
  ...NORTH_REGION_LOCATIONS,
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
  /**
   * The selection-facing dossier. These are deliberately separate from
   * loyalty/tells in GameState: they describe the customer before the
   * player commits to building the relationship.
   */
  stats: {
    patience: number; // how forgiving they are when a delivery is short
    precision: number; // how much they care about hitting the ask exactly
    spending: number; // how much upside they bring to a good relationship
    loyalty: number; // how strongly service quality moves the relationship
    influence: number; // how much their tells open the wider game
  };
  profile: string;
  signature: string;
}

export const REGULAR_STAT_META = [
  { key: 'patience', label: 'Patience', shortLabel: 'PAT' },
  { key: 'precision', label: 'Precision', shortLabel: 'PRE' },
  { key: 'spending', label: 'Spending', shortLabel: 'SPN' },
  { key: 'loyalty', label: 'Loyalty', shortLabel: 'LOY' },
  { key: 'influence', label: 'Influence', shortLabel: 'INF' },
] as const;

export const REGULARS: RegularDef[] = [
  {
    id: 'wesley', name: 'Wesley', epithet: 'The Third Eye', kind: 'flour', serveAp: SERVE_AP,
    homeLocationId: 'leopolds-bakery',
    stats: { patience: 2, precision: 5, spending: 3, loyalty: 5, influence: 5 },
    profile: 'A watchful flour customer who rewards a clean, exact bake with fast-growing loyalty.',
    signature: 'Perfect pours can open a second service without spending more AP.',
  },
  {
    id: 'tony', name: 'Tony', epithet: 'The Tapemeasurer', kind: 'flour', serveAp: TONY_SERVE_AP,
    homeLocationId: 'hard-rubbish-01',
    stats: { patience: 3, precision: 5, spending: 5, loyalty: 3, influence: 4 },
    profile: 'A demanding flour customer who turns accuracy into cash, but costs time and attention.',
    signature: 'Close measurements unlock payout bonuses; a mature relationship can waive his AP cost.',
  },
  {
    id: 'nigel', name: 'Nigel', epithet: 'The Crackhead', kind: 'salt', serveAp: SERVE_AP,
    homeLocationId: 'auto-farm',
    stats: { patience: 5, precision: 2, spending: 1, loyalty: 4, influence: 3 },
    profile: 'A chaotic salt customer who shrugs off missed days, but bargains hard on loose work.',
    signature: 'He tolerates rough patches and eventually reveals an unscouted location.',
  },
];

export function regularById(id: string): RegularDef | undefined {
  return REGULARS.find((r) => r.id === id);
}

// --- Garage room zone footprints (8 Dec 2026, garage hub pass) ---
//
// The Home Base garage is Hamish's war-room table (src/components/
// WarRoomGarage.tsx): the supplied garage-war-room.jpg art — a
// tabletop campaign diorama in the garage — is the menu surface.
// Each hotspot is a fixed footprint in % of the 16:9 image (same
// pattern as LocationDef.map pin positions), so a hotspot's own
// screen can evolve without the table being redesigned. TUNABLE —
// move a hotspot by changing its rect here; the markers are
// positioned by the same %s, so they move with it. Every rect is
// at least a 44 px tap target at 360 px phone width (w ≥ 12.2%,
// h ≥ 21.7% of the 16:9 surface) — verified by
// src/game/warRoom.test.ts, which also asserts no two rects
// overlap. Rects were measured by eye from the supplied art and
// have never been verified on a real phone (docs/VERIFICATION.md).
// Nothing is locked in this pass: hotspot positions, fish
// capacity, decoration limits, aquarium progression and any new
// economy rules are all open (docs/OPEN-QUESTIONS.md).
export type WarRoomHotspotId =
  | 'oven'
  | 'map'
  | 'aquarium'
  | 'shop'
  | 'menu'
  | 'collectibles'
  | 'desk';

export type WarRoomDest =
  | { kind: 'panel'; panel: 'oven' | 'wholesaler' | 'rubbish' | 'desk' }
  | { kind: 'route'; to: string };

export interface WarRoomHotspot {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Short label shown on the hotspot when it is highlighted. */
  label: string;
  dest: WarRoomDest;
}

export const WAR_ROOM_HOTSPOTS: Record<WarRoomHotspotId, WarRoomHotspot> = {  // Top-left of the table — the brick oven with the fire in it.
  // Opens the Oven panel: today's orders with Bake-it links.
  oven: { x: 21, y: 26, w: 13, h: 26, label: 'Field Furnace', dest: { kind: 'panel', panel: 'oven' } },
  // Top-centre-right — the hill with the radio mast. The road out:
  // the World Map, where customers are scouted and served.
  map: { x: 58, y: 22, w: 14, h: 24, label: 'Tactical Board', dest: { kind: 'route', to: '/map' } },
  // Centre-right of the table — the glass tank with green water.
  // Opens the Glass Palace (the Fishtank app, an optional side
  // feature — no AP, no cost, not part of the day loop).
  aquarium: { x: 55, y: 48, w: 15, h: 22, label: 'Quarantine Tank', dest: { kind: 'route', to: '/minigames/aquarium' } },
  // Bottom-centre — the market stalls and barrels. The shop:
  // the Wholesaler panel (ingredients only, no cosmetic shop).
  shop: { x: 29, y: 62, w: 15, h: 26, label: 'Quartermaster', dest: { kind: 'panel', panel: 'wholesaler' } },
  // Top-right of the garage — the roller door, the way out.
  // Back to the Main Menu (the title door).
  menu: { x: 86, y: 0, w: 14, h: 22, label: 'Command Shutter', dest: { kind: 'route', to: '/' } },
  // Bottom-right of the table — the couch corner with the tray
  // and dice. The collection: the Hard Rubbish display panel.
  collectibles: { x: 64, y: 70, w: 15, h: 26, label: 'Recovered Relics', dest: { kind: 'panel', panel: 'rubbish' } },
  // Left of the table — the papers and dice tray. The Desk:
  // kept resumes, payroll and the hiring-shift launcher.
  desk: { x: 7, y: 52, w: 14, h: 24, label: 'Recruitment Office', dest: { kind: 'panel', panel: 'desk' } },
};

// HERO FRAMING (8 Dec 2026, Hamish: the garage was "a tiny
// postcard" — the table must take up a large portion of the
// shot). The war-room surface renders at least this wide inside
// a horizontally pannable window, so on a 360 px phone the table
// is ~1.7× the size it was at full width. The window is shorter
// than the surface, so the surface is vertically centred in it
// (top/bottom crop). TUNABLE.
export const WAR_ROOM_SURFACE_MIN_WIDTH_PX = 600;

// HOVER-ZOOM (8 Dec 2026): hovering the tabletop zooms slightly
// into it — a lean over the battlefield, not a new page. The
// zoom is a CSS scale on the same element that carries the image
// AND the hotspots, so the markers never drift off their table
// features. TUNABLE: keep it slight (just over 1×).
export const WAR_ROOM_ZOOM_SCALE = 1.12;

/** Centre of a hotspot rect, in % of the surface — the zoom leans toward the thing being pointed at. */
export function warRoomHotspotCenter(id: WarRoomHotspotId): { x: number; y: number } {
  const r = WAR_ROOM_HOTSPOTS[id];
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// MAP FRAMING (8 Dec 2026, Hamish: the map opened "too zoomed
// out / far back" to read). The drawn-map surface renders at
// least this wide inside its pannable window, so the art and
// pins read at first glance; the window opens centred on Home
// Base. TUNABLE.
export const MAP_SURFACE_MIN_WIDTH_PX = 900;

/** Half the width of a map pin button (h-11 w-11 = 44 px) — the
    framing math treats a pin as this wide, so a pin is never
    left half-cut by the window edge. TUNABLE with the pin size. */
export const MAP_PIN_HALF_WIDTH_PX = 22;

/** Clear margin a fully-visible pin keeps from the window edge
    at the initial framing (9 Dec 2026 niggle fix). TUNABLE. */
export const MAP_PIN_CLEARANCE_PX = 8;

// Left bias for the initial scroll (9 Dec 2026 mobile-format
// pass): one pin radius plus a little, so Recruit (x 30%) is
// fully visible at 320 px as well as 360 px — centring Home Base
// exactly left it half-clipped at 360 px and hidden at 320 px.
// Now only the fallback when no framing satisfies every pin
// (a window too narrow to hold both Recruit and Home Base).
export const MAP_INITIAL_SCROLL_BIAS_PX = 42;

/** Scroll offset that frames the map on open. The window opens
    as close to centred on Home Base (x 50% of the map) as the
    pins allow, with two guarantees: Recruit is fully inside
    with MAP_PIN_CLEARANCE_PX to spare, and no pin is left
    half-cut by either window edge — each pin is fully inside
    with clearance, or fully outside the window. A fixed bias
    cannot do that at every width: at 540 px the old bias left
    the rightmost in-window pin (Landmark) under the edge fade
    with its right arc reading as clipped (live check 9 Dec
    2026), and at 320 px it left Riverside 21 px cut. Pure so
    the framing is testable. */
export function mapInitialScrollLeft(scrollWidth: number, clientWidth: number): number {
  const width = clientWidth;
  if (width <= 0 || scrollWidth <= 0) return 0;
  const maxScroll = Math.max(0, scrollWidth - width);
  if (maxScroll === 0) return 0;
  const homePx = (HOME_BASE_MAP.x / 100) * scrollWidth;
  const ideal = homePx - width / 2;
  const clear = MAP_PIN_CLEARANCE_PX;
  const half = MAP_PIN_HALF_WIDTH_PX;
  const spans = LOCATIONS.map((loc) => {
    const centre = (loc.map.x / 100) * scrollWidth;
    return { left: centre - half, right: centre + half };
  });
  const recruit = LOCATIONS.find((loc) => loc.id === 'recruit-location');
  const recruitSpan = recruit
    ? { left: (recruit.map.x / 100) * scrollWidth - half, right: (recruit.map.x / 100) * scrollWidth + half }
    : null;
  // Every scroll offset where some pin's status changes (in /
  // out / straddling), plus the window ends and the ideal — the
  // feasible offsets form closed intervals, so if one exists it
  // has an endpoint in this set.
  const candidates = new Set<number>([0, maxScroll, ideal, homePx, homePx - width]);
  for (const span of spans) {
    candidates.add(span.right);
    candidates.add(span.left - width);
    candidates.add(span.right - width + clear);
    candidates.add(span.left - clear);
  }
  const valid = (scroll: number): boolean => {
    if (scroll < 0 || scroll > maxScroll) return false;
    if (scroll > homePx || homePx > scroll + width) return false;
    if (recruitSpan && !(recruitSpan.left >= scroll + clear && recruitSpan.right <= scroll + width - clear)) {
      return false;
    }
    return spans.every(
      (span) =>
        span.right <= scroll ||
        span.left >= scroll + width ||
        (span.left >= scroll + clear && span.right <= scroll + width - clear),
    );
  };
  let best: number | null = null;
  for (const candidate of [...candidates].sort((a, b) => a - b)) {
    const scroll = Math.min(maxScroll, Math.max(0, candidate));
    if (!valid(scroll)) continue;
    if (best === null || Math.abs(scroll - ideal) < Math.abs(best - ideal)) best = scroll;
  }
  if (best !== null) return best;
  // No framing satisfies every pin (a window too narrow to hold
  // both Recruit and Home Base): fall back to centring Home Base
  // with the left bias, as before.
  return Math.max(0, homePx - width / 2 - MAP_INITIAL_SCROLL_BIAS_PX);
}

/** Scroll offset that opens a chosen territory in the middle of the window. */
export function mapAreaInitialScrollLeft(
  area: LocationDef['area'],
  scrollWidth: number,
  clientWidth: number,
): number {
  if (scrollWidth <= 0 || clientWidth <= 0) return 0;
  const locations = LOCATIONS.filter((location) => location.area === area);
  if (locations.length === 0) return mapInitialScrollLeft(scrollWidth, clientWidth);
  const centre = locations.reduce((sum, location) => sum + location.map.x, 0) / locations.length;
  return Math.max(0, Math.min(scrollWidth - clientWidth, (centre / 100) * scrollWidth - clientWidth / 2));
}

// FLOUR POUR SPEED (8 Dec 2026, Hamish: the pour was "way too
// fucking slow — quick, gone too fast, gotta slow down"). The
// pour starts at POUR_START_RATE and DOUBLES every
// POUR_RAMP_DOUBLING_MS of continuous hold, capped at
// POUR_MAX_RATE: a full hold on a 500 g order blows past the
// band top in ~2.5 s, while a ~100 ms tap pours only ~6 g — so
// precision is feathering (short bursts), not waiting. TUNABLE.
// The bible ±7.5% band, order prices and settlement are
// untouched — only the speed changed.
export const POUR_START_RATE_G_PER_S = 60;
export const POUR_RAMP_DOUBLING_MS = 800;
export const POUR_MAX_RATE_G_PER_S = 600;

// PAGE-TRANSITION SWIPES (9 Dec 2026): the anime image stings are
// paused in favour of a crisp full-screen swipe. Cat actions use
// pink; Gaz actions use warm gold. The route map remains the single
// source of ownership so the transition language can change without
// scattering logic through screens.
export const STING_DURATION_MS = 420;

/** One entry of the route → swipe map. */
export interface RouteSting {
  tone: 'cat' | 'gaz';
  alt: string;
}

/**
 * Route → sting shown on arrival. Single source of truth — keep
 * the map here, not logic spread through screens. Routes with no
 * entry get no sting (e.g. the aquarium: nothing fits yet, do not
 * force one). The launch intro and first load never play a sting:
 * App.tsx only plays on a route *change*.
 */
export const ROUTE_STINGS: Record<string, RouteSting> = {
  '/': {
    tone: 'gaz',
    alt: 'Gaz action swipe',
  },
  '/garage': {
    tone: 'cat',
    alt: 'Cat action swipe',
  },
  '/map': {
    tone: 'gaz',
    alt: 'Gaz action swipe',
  },
  '/minigames/flour': {
    tone: 'gaz',
    alt: 'Gaz flour action swipe',
  },
  '/minigames/salt': {
    tone: 'gaz',
    alt: 'Gaz salt action swipe',
  },
  '/minigames/hiring': {
    tone: 'cat',
    alt: 'Cat hiring action swipe',
  },
};

/** The sting for a route pathname, or null when that route has none. Pure so it is testable. */
export function stingForRoute(pathname: string): RouteSting | null {
  return ROUTE_STINGS[pathname] ?? null;
}
