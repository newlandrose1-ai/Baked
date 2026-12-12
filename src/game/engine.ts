import {
  CHECKLIST_AP_GOAL,
  CHECKLIST_RESOLVED_GOAL,
  CHECKLIST_STATIONED_GOAL,
  FLOUR_CAP_GRAMS,
  FLOUR_PACK_GRAMS,
  FLOUR_PACK_PRICE,
  HEAT_END_DAY_DECAY,
  HEAT_FIRST_SALE,
  HEAT_INSPECTION_GUARANTEED,
  HEAT_INSPECTION_THRESHOLD,
  HEAT_MISSED_REGULAR,
  HEAT_PER_SALE,
  HEAT_PER_SCOUT,
  HEAT_REST,
  HEAT_UNDER_ACCEPTED_EXTRA,
  INSPECTION_FINE,
  LEOPOLD_DAILY_SUPPLY,
  locationById,
  LOCATIONS,
  LOYALTY_IN_BAND,
  LOYALTY_MAX,
  LOYALTY_OVERFILLED,
  LOYALTY_PERFECT,
  LOYALTY_UNDER_ACCEPTED,
  LOYALTY_UNDER_REJECTED,
  LOYALTY_UNDERCUT,
  MAJOR_UNDER_FRACTION,
  MAX_AP,
  MISSED_DAY_LOYALTY,
  NIGEL_UNDERCUT_MULTIPLIER,
  PILE_DAILY_MAX,
  PILE_DAILY_MIN,
  regularById,
  REGULARS,
  REST_AP_COST,
  SALT_CAP_GRAMS,
  SALT_PACK_GRAMS,
  SALT_PACK_PRICE,
  SERVE_AP,
  SHIFT_AP_COST,
  SHIFTS_PER_DAY,
  SPEAKER_DAILY_BONUS,
  TELL_1_SERVICES,
  TELL_2_SERVICES,
  TELL_3_MIN_DAY,
  TELL_3_MIN_LOYALTY,
  TONY_CLOSE_BONUS_LOOSE,
  TONY_CLOSE_BONUS_TIGHT,
  TONY_TELL_1_REVEAL_COUNT,
  TONY_UNDER_ACCEPTED_PENALTY,
  UNDER_GREEN_ACCEPT_CHANCE,
  WESLEY_TELL_1_CHANCE,
  WORKER_BASE_OUTPUT,
  WORKER_MAX_NET,
  WORKER_MIN_NET,
  WORKER_OUTPUT_PER_SKILL,
  WORKER_OUTPUT_MULTIPLIER,
} from './config.ts';
import { bibleToleranceBand, heatLabel } from './rules.ts';
import { generateOrders } from './store.ts';
import type { ActionResult, GameState, LedgerEntry, LedgerEventType, Order } from './store.ts';
import type { KeptRecruit, ShiftReport } from '../minigames/hiring-pile/types.ts';
import { createResumeFactory } from '../minigames/hiring-pile/resumes.ts';

/**
 * Engine — the single settlement owner for the vertical slice.
 *
 * Bible §6: "Minigames report their results; a single settlement
 * owner should handle the transaction and its state changes." That
 * owner is this file. Flour Pouring, Salt Bagging and the Hiring
 * Pile all report into it; nothing else mutates money, inventory,
 * loyalty or AP after a minigame.
 *
 * The audit (docs/AUDIT.md) found the day loop could not run at
 * all: `todaysOrders()` returned `[]`, buying salt could never
 * succeed (the cap equalled the starting stock), and there was no
 * settlement, scouting, hiring or day transition. Those now exist
 * here, with every invented number in config.ts marked TUNABLE.
 *
 * Randomness: the two rolls in `settleOrder` (under-green accept,
 * Wesley's Tell 1) and regular movement in `endDay` take an
 * optional `rng` so tests can pass a deterministic one.
 */

export type { Order };

export function todaysOrders(game: GameState): Order[] {
  return game.orders;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

// --- Ledger (HANDOVER §18) ---
// One entry per economic or state-changing event. The caller
// passes the deltas; before/after pairs are computed from the
// pre-action state, so an entry is auditable on its own.

export interface LedgerDeltas {
  money?: number;
  flour?: number;
  salt?: number;
  ap?: number;
  loyalty?: number;
  heat?: number;
}

interface LedgerValues {
  money: number;
  flour: number;
  salt: number;
  ap: number;
  loyalty: number;
  heat: number;
}

interface LedgerOptions {
  customerId?: string;
  orderId?: string;
  locationId?: string;
  workerId?: number;
  outcome?: string;
  note: string;
}

function ledgerValues(game: GameState, customerId?: string): LedgerValues {
  return {
    money: game.money,
    flour: game.flourGrams,
    salt: game.salt,
    ap: game.ap,
    loyalty: customerId ? (game.loyalty[customerId] ?? 0) : 0,
    heat: game.heat,
  };
}

function ledgerEntryFromValues(
  game: GameState,
  entryIndex: number,
  type: LedgerEventType,
  before: LedgerValues,
  after: LedgerValues,
  opts: LedgerOptions,
): LedgerEntry {
  return {
    id: `d${game.day}-${entryIndex}`,
    day: game.day,
    seq: entryIndex,
    type,
    ...(opts.customerId ? { customerId: opts.customerId } : {}),
    ...(opts.orderId ? { orderId: opts.orderId } : {}),
    ...(opts.locationId ? { locationId: opts.locationId } : {}),
    ...(opts.workerId !== undefined ? { workerId: opts.workerId } : {}),
    ...(opts.outcome ? { outcome: opts.outcome } : {}),
    note: opts.note,
    moneyBefore: before.money,
    moneyAfter: after.money,
    flourBefore: before.flour,
    flourAfter: after.flour,
    saltBefore: before.salt,
    saltAfter: after.salt,
    apBefore: before.ap,
    apAfter: after.ap,
    loyaltyBefore: before.loyalty,
    loyaltyAfter: after.loyalty,
    heatBefore: before.heat,
    heatAfter: after.heat,
  };
}

export function ledgerEntry(
  game: GameState,
  type: LedgerEventType,
  deltas: LedgerDeltas,
  opts: LedgerOptions,
): LedgerEntry {
  const before = ledgerValues(game, opts.customerId);
  const after = {
    money: before.money + (deltas.money ?? 0),
    flour: before.flour + (deltas.flour ?? 0),
    salt: before.salt + (deltas.salt ?? 0),
    ap: before.ap + (deltas.ap ?? 0),
    loyalty: before.loyalty + (deltas.loyalty ?? 0),
    heat: before.heat + (deltas.heat ?? 0),
  };
  return ledgerEntryFromValues(game, game.ledger.length + 1, type, before, after, opts);
}

/** Ingredient cost of a delivered amount, from the pack prices
    (HANDOVER §10.1: settlement must calculate the ingredient
    cost consumed). Flour $4/kg, salt $5/30 g. */
export function ingredientCost(kind: 'flour' | 'salt', grams: number): number {
  return kind === 'flour'
    ? (grams * FLOUR_PACK_PRICE) / FLOUR_PACK_GRAMS
    : (grams * SALT_PACK_PRICE) / SALT_PACK_GRAMS;
}

export function buySalt(game: GameState): ActionResult {
  if (game.salt + SALT_PACK_GRAMS > SALT_CAP_GRAMS) {
    return { ok: false, reason: 'Salt tub is already full.' };
  }
  if (game.money < SALT_PACK_PRICE) {
    return { ok: false, reason: 'Not enough cash for salt.' };
  }
  const note = `Bought ${SALT_PACK_GRAMS} g salt for $${SALT_PACK_PRICE}.`;
  return {
    ok: true,
    message: note,
    patch: {
      money: game.money - SALT_PACK_PRICE,
      salt: game.salt + SALT_PACK_GRAMS,
      ledger: [
        ...game.ledger,
        ledgerEntry(game, 'buy', { money: -SALT_PACK_PRICE, salt: SALT_PACK_GRAMS }, { note }),
      ],
    },
  };
}

export function buyFlour(game: GameState): ActionResult {
  if (game.flourGrams + FLOUR_PACK_GRAMS > FLOUR_CAP_GRAMS) {
    return { ok: false, reason: 'Flour store is already full.' };
  }
  if (game.money < FLOUR_PACK_PRICE) {
    return { ok: false, reason: 'Not enough cash for flour.' };
  }
  const note = `Bought ${FLOUR_PACK_GRAMS / 1000} kg flour for $${FLOUR_PACK_PRICE}.`;
  return {
    ok: true,
    message: note,
    patch: {
      money: game.money - FLOUR_PACK_PRICE,
      flourGrams: game.flourGrams + FLOUR_PACK_GRAMS,
      ledger: [
        ...game.ledger,
        ledgerEntry(game, 'buy', { money: -FLOUR_PACK_PRICE, flour: FLOUR_PACK_GRAMS }, { note }),
      ],
    },
  };
}

export function scoutLocation(game: GameState, locationId: string): ActionResult {
  const loc = locationById(locationId);
  if (!loc) return { ok: false, reason: 'Unknown location.' };
  if (game.scouted.includes(locationId)) {
    return { ok: false, reason: `${loc.name} is already scouted.` };
  }
  if (game.ap < loc.scoutAp) {
    return { ok: false, reason: `Scouting ${loc.name} needs ${loc.scoutAp} AP.` };
  }
  // Hard Rubbish 01 (bible §8): scouting it finds the speaker for
  // Home Base — a one-time find, rigged on the garage from tonight.
  const foundSpeaker = loc.id === 'hard-rubbish-01' && !game.speakerFound;
  // 9 Dec 2026 text sweep: the find is revealed only after the
  // dig — never printed on the sheet beforehand. A blank note
  // means the flash is just "Scouted {name}."
  const message = foundSpeaker
    ? `Found: a speaker. +$${SPEAKER_DAILY_BONUS}/day from tonight.`
    : loc.note
      ? `Scouted ${loc.name}. ${loc.note}`
      : `Scouted ${loc.name}.`;
  return {
    ok: true,
    message,
    patch: {
      ap: game.ap - loc.scoutAp,
      scouted: [...game.scouted, locationId],
      apSpentTotal: (game.apSpentTotal ?? 0) + loc.scoutAp,
      heat: game.heat + HEAT_PER_SCOUT,
      ...(foundSpeaker ? { speakerFound: true } : {}),
      ledger: [
        ...game.ledger,
        ledgerEntry(
          game,
          'scout',
          { ap: -loc.scoutAp, heat: HEAT_PER_SCOUT },
          { locationId: loc.id, note: message },
        ),
      ],
    },
  };
}

/**
 * Rest (HANDOVER §11.2 / §14.2): spend 1 AP to cool off — heat
 * −3, floored at 0. The defined way to bring heat down before
 * the day transition; pointless with no heat, so it refuses then.
 */
export function rest(game: GameState): ActionResult {
  if (game.heat <= 0) {
    return { ok: false, reason: 'Nothing to cool off — heat is already 0.' };
  }
  if (game.ap < REST_AP_COST) {
    return { ok: false, reason: `Resting needs ${REST_AP_COST} AP — only ${game.ap} left today.` };
  }
  const heatAfter = Math.max(0, game.heat + HEAT_REST);
  const note = `Rested — heat ${game.heat} → ${heatAfter}.`;
  return {
    ok: true,
    message: note,
    patch: {
      ap: game.ap - REST_AP_COST,
      apSpentTotal: (game.apSpentTotal ?? 0) + REST_AP_COST,
      heat: heatAfter,
      ledger: [
        ...game.ledger,
        ledgerEntry(
          game,
          'rest',
          { ap: -REST_AP_COST, heat: heatAfter - game.heat },
          { note },
        ),
      ],
    },
  };
}

/** Wesley Tell 3: read projected inspection risk once per day without spending AP. */
export function readInstinct(game: GameState): ActionResult {
  if ((game.tells.wesley ?? 0) < 3) {
    return { ok: false, reason: 'Wesley has not opened the Third Eye yet.' };
  }
  if (game.instinctReadDay === game.day) {
    return { ok: false, reason: 'Wesley has already read the heat today.' };
  }

  const pendingHeat = game.orders.filter((order) => order.status === 'pending').length * HEAT_MISSED_REGULAR;
  const projectedHeat = game.heat + pendingHeat;
  const risk =
    projectedHeat >= HEAT_INSPECTION_GUARANTEED
      ? 'certain'
      : projectedHeat >= HEAT_INSPECTION_THRESHOLD
        ? `${projectedHeat}% likely`
        : '0% — the Bread Police cannot inspect below 30 heat';
  const note = `Wesley reads the heat: inspection ${risk}.`;
  const entry = ledgerEntry(game, 'instinct', {}, { note });
  return {
    ok: true,
    message: `${note} Current band: ${heatLabel(game.heat)}.`,
    patch: { instinctReadDay: game.day, ledger: [...game.ledger, entry] },
  };
}

/**
 * The visible cost of serving an order. Keep this beside settlement so the
 * Garage, Patch and minigames cannot drift from the rule that actually
 * deducts AP. Wesley's bonus opportunity is free; Tony's mature Tell 3 can
 * waive his usual 2 AP price.
 */
export function serveApCost(game: GameState, order: Order): number {
  const regular = regularById(order.regularId);
  if (order.bonus) return 0;
  if (regular?.id === 'tony' && (game.tells.tony ?? 0) >= 3 && (game.loyalty.tony ?? 0) >= LOYALTY_MAX) {
    return 0;
  }
  return regular?.serveAp ?? SERVE_AP;
}

/** Shared affordability gate for service buttons and deep-link entry points. */
export function canServeOrder(game: GameState, order: Order): { ok: boolean; reason: string } {
  const cost = serveApCost(game, order);
  if (game.ap < cost) {
    return {
      ok: false,
      reason: `Serving ${order.customerName} needs ${cost} AP — only ${game.ap} left today.`,
    };
  }
  return { ok: true, reason: '' };
}

/**
 * Settle one order after a minigame reports its final weight.
 * Applies — exactly once — the ingredient consumption, the fixed
 * sale price, loyalty, AP, services and tell unlocks.
 */
export function settleOrder(
  game: GameState,
  orderId: string,
  deliveredGrams: number,
  rng: () => number = Math.random,
): ActionResult {
  const order = game.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, reason: 'Order not found.' };
  if (order.status !== 'pending') {
    return { ok: false, reason: 'That order is already settled.' };
  }
  if (!Number.isFinite(deliveredGrams) || deliveredGrams < 0) {
    return { ok: false, reason: 'Invalid delivered weight.' };
  }

  const regular = regularById(order.regularId);
  const tells = game.tells[order.regularId] ?? 0;
  const services = game.services[order.regularId] ?? 0;
  const loyaltyNow = game.loyalty[order.regularId] ?? 0;

  // --- AP cost (Tony's banter costs 2 AP; his Tell 3 removes it
  // at max loyalty; a Wesley bonus order costs no AP) ---
  const apCost = serveApCost(game, order);
  const serveGate = canServeOrder(game, order);
  if (!serveGate.ok) return { ok: false, reason: serveGate.reason };

  // --- Ingredient (the poured amount is consumed, whatever happens) ---
  const stock = order.kind === 'flour' ? game.flourGrams : game.salt;
  if (stock < deliveredGrams) {
    return {
      ok: false,
      reason: `Not enough ${order.kind} — need ${deliveredGrams} g, have ${stock} g.`,
    };
  }

  // --- The band (bible §5: ±7.5%) and the outcome ---
  const band = bibleToleranceBand(order.targetWeight);
  const delta = deliveredGrams - order.targetWeight;
  const pct = Math.abs(delta) / order.targetWeight;

  let revenue = 0;
  let loyaltyDelta = 0;
  let outcome: NonNullable<Order['outcome']>;
  let status: 'settled' | 'rejected';

  // Major under-delivery (HANDOVER §9.3): at or below 85% of the
  // target the sale is automatically rejected — no roll, no sale,
  // and (HANDOVER §9.4/§10.3) no ingredients consumed.
  if (deliveredGrams <= order.targetWeight * MAJOR_UNDER_FRACTION) {
    revenue = 0;
    loyaltyDelta = LOYALTY_UNDER_REJECTED;
    outcome = 'under-rejected';
    status = 'rejected';
  } else if (deliveredGrams < band.minWeight) {
    // Below green but not major: the customer may accept
    // (underpaying) or reject. Accepted under-green pays by the
    // handover formula (§9.4): price × (0.50 + 0.50 × accuracy) —
    // never full price, never more than a green-zone delivery.
    // The build used to pay pro-rata (price × accuracy); the
    // handover formula is adopted as the locked rule.
    if (rng() < UNDER_GREEN_ACCEPT_CHANCE) {
      revenue = Math.round(
        order.price * (0.5 + 0.5 * (deliveredGrams / order.targetWeight)),
      );
      loyaltyDelta = LOYALTY_UNDER_ACCEPTED;
      outcome = 'under-accepted';
      status = 'settled';
    } else {
      revenue = 0;
      loyaltyDelta = LOYALTY_UNDER_REJECTED;
      outcome = 'under-rejected';
      status = 'rejected';
    }
  } else if (deliveredGrams > band.maxWeight) {
    // Over the band: generally accepted (bible §5), but wasteful.
    revenue = order.price;
    loyaltyDelta = LOYALTY_OVERFILLED;
    outcome = 'overfilled';
    status = 'settled';
  } else if (pct <= 0.01) {
    revenue = order.price;
    loyaltyDelta = LOYALTY_PERFECT;
    outcome = 'perfect';
    status = 'settled';
  } else if (deliveredGrams < order.targetWeight) {
    // In band but under target: an undercut. Nigel underpays for
    // undercuts (his Tell 1, HANDOVER §13.3): 0.8x the sale price.
    // Everyone else pays the fixed price.
    revenue =
      regular?.id === 'nigel'
        ? Math.round(order.price * NIGEL_UNDERCUT_MULTIPLIER)
        : order.price;
    loyaltyDelta = LOYALTY_UNDERCUT;
    outcome = 'undercut';
    status = 'settled';
  } else {
    revenue = order.price;
    loyaltyDelta = LOYALTY_IN_BAND;
    outcome = 'in-band';
    status = 'settled';
  }

  // --- Tell effects on the payout ---
  let bonus = 0;
  if (regular?.id === 'tony' && tells >= 2 && status === 'settled') {
    if (pct <= 0.01) bonus = TONY_CLOSE_BONUS_TIGHT;
    else if (pct <= 0.02) bonus = TONY_CLOSE_BONUS_LOOSE;
    revenue += bonus;
    // Tony's closeness penalty (HANDOVER §13.2 suggestion): an
    // accepted under-green delivery costs him $2 of the payout.
    if (outcome === 'under-accepted') {
      revenue = Math.max(0, revenue - TONY_UNDER_ACCEPTED_PENALTY);
    }
  }
  // Nigel Tell 2: loyalty-insensitive — his loyalty never drops.
  if (regular?.id === 'nigel' && tells >= 2 && loyaltyDelta < 0) {
    loyaltyDelta = 0;
  }
  // Wesley Tell 2: early loyalty max — loyalty gains are doubled.
  if (regular?.id === 'wesley' && tells >= 2 && loyaltyDelta > 0) {
    loyaltyDelta *= 2;
  }

  const loyalty = clamp(loyaltyNow + loyaltyDelta, 0, LOYALTY_MAX);
  const newServices = services + (status === 'settled' ? 1 : 0);

  let newTells = tells;
  if (newServices >= TELL_1_SERVICES) newTells = Math.max(newTells, 1);
  if (newServices >= TELL_2_SERVICES) newTells = Math.max(newTells, 2);
  if (loyalty >= TELL_3_MIN_LOYALTY && game.day >= TELL_3_MIN_DAY) {
    newTells = Math.max(newTells, 3);
  }

  // Nigel Tell 3: his experience reveals a new location for free.
  let scouted = game.scouted;
  let tell3Note = '';
  if (regular?.id === 'nigel' && tells < 3 && newTells >= 3) {
    const next = LOCATIONS.find((l) => !scouted.includes(l.id));
    if (next) {
      scouted = [...scouted, next.id];
      tell3Note = ` Nigel's experience revealed ${next.name} — scouted free.`;
    }
  }

  // Tony Tell 1 (bible §7): when he becomes a regular, he reveals
  // three random map locations once per run. "Becoming a regular"
  // is Tell 2 (third service) — so this fires on that transition,
  // and only then.
  let tonyNote = '';
  if (regular?.id === 'tony' && tells < 2 && newTells >= 2) {
    const pool = LOCATIONS.filter((l) => !scouted.includes(l.id));
    const revealed: string[] = [];
    while (revealed.length < TONY_TELL_1_REVEAL_COUNT && pool.length > 0) {
      const idx = Math.floor(rng() * pool.length);
      revealed.push(pool.splice(idx, 1)[0].id);
    }
    if (revealed.length > 0) {
      scouted = [...scouted, ...revealed];
      const names = revealed.map((id) => locationById(id)?.name ?? id).join(', ');
      tonyNote = `Tony's been talking — he put you onto ${names}.`;
    }
  }

  // --- Heat (HANDOVER §14.2) ---
  // A completed sale builds heat; an accepted under-green sale
  // builds more; the first sale of the day is a little cooler
  // (the day is still fresh). A rejected sale builds none — no
  // sale, no heat. Heat never drops below 0.
  const settledTodayBefore = game.orders.filter(
    (o) => o.status === 'settled' && o.day === game.day,
  ).length;
  let heatDelta = 0;
  if (status === 'settled') {
    heatDelta += HEAT_PER_SALE;
    if (outcome === 'under-accepted') heatDelta += HEAT_UNDER_ACCEPTED_EXTRA;
    if (settledTodayBefore === 0) heatDelta += HEAT_FIRST_SALE;
  }
  const heatAfter = Math.max(0, game.heat + heatDelta);

  // --- Wesley Tell 1 (HANDOVER §13.1, 9 Dec 2026 audit) ---
  // Bible §7: a 30% chance of two service opportunities in a day
  // for the price of one. The build used to make the serve itself
  // free on a proc — that is not two opportunities. The handover
  // locks the real behaviour: on a proc, a second Wesley order
  // appears today, settled independently, costing no AP to serve.
  // It fires once a day at most, and never on the bonus order.
  let bonusOrder: Order | null = null;
  let wesleyNote = '';
  if (
    regular?.id === 'wesley' &&
    tells >= 1 &&
    !order.bonus &&
    status === 'settled' &&
    !game.orders.some((o) => o.bonus && o.day === game.day) &&
    rng() < WESLEY_TELL_1_CHANCE
  ) {
    bonusOrder = {
      id: `d${game.day}-wesley-bonus`,
      day: game.day,
      regularId: 'wesley',
      customerName: 'Wesley',
      kind: order.kind,
      targetWeight: order.targetWeight,
      price: order.price,
      locationId: order.locationId,
      locationName: order.locationName,
      status: 'pending',
      deliveredGrams: null,
      revenue: null,
      outcome: null,
      bonus: true,
    };
    wesleyNote = "The Third Eye: Wesley's put in a second order today — serve it for no AP.";
  }

  const settledOrder: Order = {
    ...order,
    status,
    deliveredGrams,
    revenue,
    outcome,
  };

  // Ingredients: a rejected delivery uses none (HANDOVER §9.4 /
  // §10.3). An accepted one consumes exactly what was delivered —
  // over-giving included, so the waste shows in the profit.
  const consumed = status === 'rejected' ? 0 : deliveredGrams;
  const cost = ingredientCost(order.kind, consumed);

  const parts = [
    `${order.customerName}: ${deliveredGrams} g vs ${order.targetWeight} g — ${outcome.replace('-', ' ')}.`,
    status === 'settled'
      ? `Earned $${revenue}${bonus ? ` (includes $${bonus} closeness bonus)` : ''}. Ingredients $${cost.toFixed(2)}.`
      : 'Rejected — no sale. No ingredients used.',
    `Loyalty ${loyaltyNow} → ${loyalty}.`,
    `Heat ${game.heat} → ${heatAfter}.`,
  ];
  if (wesleyNote) parts.push(wesleyNote);
  if (newTells > tells) parts.push(`Tell ${newTells} unlocked for ${order.customerName}!`);
  if (regular?.id === 'wesley' && tells < 3 && newTells >= 3) {
    parts.push('The Third Eye is open — Wesley can read the inspection risk once per day from the Garage.');
  }
  if (tell3Note) parts.push(tell3Note.trim());
  if (tonyNote) parts.push(tonyNote);

  const nextOrders = game.orders.map((o) => (o.id === order.id ? settledOrder : o));
  if (bonusOrder) nextOrders.push(bonusOrder);

  return {
    ok: true,
    message: parts.join(' '),
    patch: {
      money: game.money + revenue,
      flourGrams:
        order.kind === 'flour' ? game.flourGrams - consumed : game.flourGrams,
      salt: order.kind === 'salt' ? game.salt - consumed : game.salt,
      ap: game.ap - apCost,
      apSpentTotal: (game.apSpentTotal ?? 0) + apCost,
      orders: nextOrders,
      loyalty: { ...game.loyalty, [order.regularId]: loyalty },
      services: { ...game.services, [order.regularId]: newServices },
      tells: { ...game.tells, [order.regularId]: newTells },
      scouted,
      heat: heatAfter,
      ledger: [
        ...game.ledger,
        ledgerEntry(
          game,
          status === 'settled' ? 'settle' : 'rejected',
          {
            money: revenue,
            flour: order.kind === 'flour' ? -consumed : 0,
            salt: order.kind === 'salt' ? -consumed : 0,
            ap: -apCost,
            loyalty: loyalty - loyaltyNow,
            heat: heatAfter - game.heat,
          },
          {
            customerId: order.regularId,
            orderId: order.id,
            locationId: order.locationId,
            outcome,
            note: parts.join(' '),
          },
        ),
      ],
    },
  };
}

/** Kept resumes from a Hiring Pile shift go on the Desk, hireable. */
export function keepResumes(game: GameState, resumes: KeptRecruit[]): ActionResult {
  const existing = new Set(game.keptResumes.map((r) => r.id));
  const fresh = resumes.filter((r) => !existing.has(r.id));
  if (fresh.length === 0) {
    return { ok: true, message: 'No new resumes for the Desk.' };
  }
  return {
    ok: true,
    message: `${fresh.length} resume${fresh.length === 1 ? '' : 's'} kept on the Desk — hire them from the Garage.`,
    patch: { keptResumes: [...game.keptResumes, ...fresh] },
  };
}

/**
 * The hiring shift economy (8 Dec 2026, Hiring Pile v2 merge).
 *
 * A shift costs SHIFT_AP_COST AP and the day allows SHIFTS_PER_DAY
 * of them. The engine is the gate — the Desk button and the Recruit
 * Location sheet both ask `canStartShift` before navigating, and the
 * minigame charges through `startShift` when the folder opens, so
 * there is no free back-door (not even by typing the URL: the
 * wrapper asks the engine too). A shift abandoned mid-sort is
 * still spent — the folder only opens once a day, and the
 * unreviewed sheets stay in the pile for tomorrow.
 */
export function canStartShift(game: GameState): { ok: boolean; reason: string } {
  if (game.shiftsToday >= SHIFTS_PER_DAY) {
    return { ok: false, reason: 'Shift already run today — the folder opens again tomorrow.' };
  }
  if (game.ap < SHIFT_AP_COST) {
    return { ok: false, reason: `A shift needs ${SHIFT_AP_COST} AP — only ${game.ap} left today.` };
  }
  if (game.resumePile.length === 0) {
    return { ok: false, reason: "The folder's empty — more resumes land tomorrow morning." };
  }
  return { ok: true, reason: '' };
}

/** Charge a shift: deduct the AP and use up the day's allowance. */
export function startShift(game: GameState): ActionResult {
  const gate = canStartShift(game);
  if (!gate.ok) return { ok: false, reason: gate.reason };
  const note = `Shift started — ${SHIFT_AP_COST} AP. ${game.resumePile.length} resumes in the folder.`;
  return {
    ok: true,
    message: note,
    patch: {
      ap: game.ap - SHIFT_AP_COST,
      apSpentTotal: (game.apSpentTotal ?? 0) + SHIFT_AP_COST,
      shiftsToday: game.shiftsToday + 1,
      ledger: [
        ...game.ledger,
        ledgerEntry(game, 'shift', { ap: -SHIFT_AP_COST }, { note }),
      ],
    },
  };
}

/**
 * Settle a finished shift: kept resumes go on the Desk (deduped by
 * id, as in keepResumes) and the unreviewed remainder goes back in
 * the folder. Safe to call twice with the same report — the second
 * call dedupes to nothing and writes back the same pile.
 */
export function settleShift(game: GameState, report: ShiftReport): ActionResult {
  const kept = keepResumes(game, report.pool);
  const remaining = report.remainingPile ?? [];
  return {
    ok: true,
    message: kept.ok ? kept.message : 'Shift settled.',
    patch: { ...(kept.patch ?? {}), resumePile: remaining },
  };
}

/** Hire a kept resume. The first wage is settled at the next day boundary. */
export function hireWorker(game: GameState, resumeId: number): ActionResult {
  const resume = game.keptResumes.find((r) => r.id === resumeId);
  if (!resume) return { ok: false, reason: 'Resume not on the Desk.' };
  if (game.workers.some((w) => w.id === resumeId)) {
    return { ok: false, reason: `${resume.name} already works for you.` };
  }
  const committedWages = game.workers.reduce((total, worker) => total + worker.rate, 0);
  if (game.money < committedWages + resume.rate) {
    const shortfall = committedWages + resume.rate - game.money;
    return {
      ok: false,
      reason: `Hiring ${resume.name} needs $${resume.rate} reserved for wages. Cash $${game.money}; $${committedWages} committed; $${shortfall} short.`,
    };
  }
  const note = `Hired ${resume.name} ($${resume.rate}/day). Their first wage is settled at End Day. Station them from the Map to put them to work.`;
  return {
    ok: true,
    message: note,
    patch: {
      workers: [
        ...game.workers,
        { id: resume.id, name: resume.name, skill: resume.skill, rate: resume.rate, stationedAt: null },
      ],
      keptResumes: game.keptResumes.filter((r) => r.id !== resumeId),
      ledger: [
        ...game.ledger,
        ledgerEntry(game, 'hire', {}, { workerId: resume.id, note }),
      ],
    },
  };
}

/** Station a worker at a scouted location so they produce at the day transition. */
export function stationWorker(
  game: GameState,
  workerId: number,
  locationId: string,
): ActionResult {
  const worker = game.workers.find((w) => w.id === workerId);
  if (!worker) return { ok: false, reason: 'Worker not found.' };
  const loc = locationById(locationId);
  if (!loc) return { ok: false, reason: 'Unknown location.' };
  if (!game.scouted.includes(locationId)) {
    return { ok: false, reason: `${loc.name} must be scouted before anyone can work there.` };
  }
  return {
    ok: true,
    message: `${worker.name} is now stationed at ${loc.name}.`,
    patch: {
      workers: game.workers.map((w) =>
        w.id === workerId ? { ...w, stationedAt: locationId } : w,
      ),
    },
  };
}

/** Daily worker economics shared by the Desk preview and End Day settlement. */
export function workerDailyGross(skill: number): number {
  return Math.round(
    ((WORKER_BASE_OUTPUT + skill * WORKER_OUTPUT_PER_SKILL) * WORKER_OUTPUT_MULTIPLIER) / 5,
  ) * 5;
}

export function workerDailyNet(skill: number, rate: number): number {
  return clamp(workerDailyGross(skill) - rate, WORKER_MIN_NET, WORKER_MAX_NET);
}

/** The neighbourhood checklist (bible §8). Pure derivation from
    the live state — no duplicated tracking. "Resolved daily" is
    the distinct locations with an order settled today; "stationed"
    is the distinct locations with a worker on them. Standing is
    the mean of the four fractions, capped at 100%. */
export interface ChecklistProgress {
  apSpent: number;
  apGoal: number;
  scouted: number;
  scoutedGoal: number;
  stationed: number;
  stationedGoal: number;
  resolvedToday: number;
  resolvedGoal: number;
  standing: number; // 0–100
}

export function checklistProgress(game: GameState): ChecklistProgress {
  const apSpent = game.apSpentTotal ?? 0;
  const scouted = game.scouted.length;
  const stationed = new Set(
    game.workers.filter((w) => w.stationedAt).map((w) => w.stationedAt),
  ).size;
  const resolvedToday = new Set(
    game.orders.filter((o) => o.status === 'settled').map((o) => o.locationId),
  ).size;
  const frac = (n: number, goal: number) => Math.min(1, n / goal);
  const standing = Math.round(
    (100 *
      (frac(apSpent, CHECKLIST_AP_GOAL) +
        frac(scouted, LOCATIONS.length) +
        frac(stationed, CHECKLIST_STATIONED_GOAL) +
        frac(resolvedToday, CHECKLIST_RESOLVED_GOAL))) /
      4,
  );
  return {
    apSpent,
    apGoal: CHECKLIST_AP_GOAL,
    scouted,
    scoutedGoal: LOCATIONS.length,
    stationed,
    stationedGoal: CHECKLIST_STATIONED_GOAL,
    resolvedToday,
    resolvedGoal: CHECKLIST_RESOLVED_GOAL,
    standing,
  };
}

/** Rename the bakery (the Menu's New Bake flow). */
export function setBakeryName(game: GameState, name: string): ActionResult {
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, reason: 'Give the bakery a name.' };
  return { ok: true, patch: { bakeryName: trimmed } };
}

/**
 * End the day: collect Leopold's daily supply, pay workers and
 * collect their output, apply missed-regular penalties, run the
 * heat check (inspection, then decay), move regulars among
 * scouted locations, and start tomorrow with fresh orders and
 * full AP.
 *
 * Order matters (HANDOVER §17.1): income first, then the
 * missed-regular penalties, then inspection, then decay — so the
 * heat that triggers an inspection is the heat the day actually
 * built, and the fine lands before the new day starts.
 */
export function endDay(game: GameState, rng: () => number = Math.random): ActionResult {
  const lines: string[] = [];
  const entries: LedgerEntry[] = [];
  let money = game.money;
  let heat = game.heat;
  const loyalty = { ...game.loyalty };

  if (game.scouted.includes('leopolds-bakery')) {
    money += LEOPOLD_DAILY_SUPPLY;
    lines.push(`Leopold's Bakery supplied $${LEOPOLD_DAILY_SUPPLY}.`);
  }

  if (game.speakerFound) {
    money += SPEAKER_DAILY_BONUS;
    lines.push(`The garage speaker pulled in $${SPEAKER_DAILY_BONUS}.`);
  }

  for (const w of game.workers) {
    if (!w.stationedAt) {
      lines.push(`${w.name} is unstationed and produced nothing.`);
      continue;
    }
    const output = workerDailyGross(w.skill);
    const net = workerDailyNet(w.skill, w.rate);
    money += net;
    lines.push(
      `${w.name} at ${locationById(w.stationedAt)?.name ?? w.stationedAt} produced $${output}, wage $${w.rate}, net $${net}.`,
    );
  }

  // Missed regulars (HANDOVER §12.3 / §14.2 / §17.1): every order
  // left pending costs that regular 5 loyalty and builds 3 heat.
  // Nigel Tell 2 is loyalty-insensitive — once unlocked, a missed
  // day does not anger him (the heat still builds: the Bread
  // Police do not care whose fault it was).
  const missed = game.orders.filter((o) => o.status === 'pending');
  for (const o of missed) {
    const nigelExempt =
      o.regularId === 'nigel' && (game.tells.nigel ?? 0) >= 2;
    const loyaltyBefore = loyalty[o.regularId] ?? 0;
    const loyaltyAfter = nigelExempt
      ? loyaltyBefore
      : clamp(loyaltyBefore + MISSED_DAY_LOYALTY, 0, LOYALTY_MAX);
    loyalty[o.regularId] = loyaltyAfter;
    heat += HEAT_MISSED_REGULAR;
    lines.push(
      nigelExempt
        ? `${o.customerName} went unserved — Nigel shrugs it off, but heat +${HEAT_MISSED_REGULAR}.`
        : `${o.customerName} went unserved — loyalty ${loyaltyBefore} → ${loyaltyAfter}, heat +${HEAT_MISSED_REGULAR}.`,
    );
    entries.push(
      ledgerEntryFromValues(
        game,
        game.ledger.length + entries.length + 1,
        'missed-regular',
        {
          money: game.money,
          flour: game.flourGrams,
          salt: game.salt,
          ap: game.ap,
          loyalty: loyaltyBefore,
          heat: heat - HEAT_MISSED_REGULAR,
        },
        {
          money: game.money,
          flour: game.flourGrams,
          salt: game.salt,
          ap: game.ap,
          loyalty: loyaltyAfter,
          heat,
        },
        {
          customerId: o.regularId,
          orderId: o.id,
          locationId: o.locationId,
          note: `${o.customerName} went unserved — loyalty ${loyaltyBefore} → ${loyaltyAfter}, heat +${HEAT_MISSED_REGULAR}.`,
        },
      ),
    );
  }
  if (missed.length > 0) {
    lines.push(
      `${missed.length} order${missed.length === 1 ? '' : 's'} left unfilled — the customers went elsewhere.`,
    );
  }

  // Inspection (HANDOVER §14.3): at 30+ heat the Bread Police may
  // visit at the day transition — chance = heat/100, guaranteed
  // at 90+. The consequence is a fine and the heat resetting: the
  // inspector leaves satisfied. The fine never drives cash
  // negative (no loan system in the slice — it is capped at what
  // the till holds).
  const heatBeforeInspection = heat;
  let inspected = false;
  if (heat >= HEAT_INSPECTION_THRESHOLD) {
    const chance = heat >= HEAT_INSPECTION_GUARANTEED ? 1 : heat / 100;
    if (rng() < chance) {
      inspected = true;
      const fine = Math.min(INSPECTION_FINE, money);
      money -= fine;
      heat = 0;
      lines.push(
        `Inspection! The Bread Police came calling at ${heatBeforeInspection} heat — $${fine} fine, heat back to 0.`,
      );
      entries.push(
        ledgerEntryFromValues(
          game,
          game.ledger.length + entries.length + 1,
          'inspection',
          {
            money: game.money,
            flour: game.flourGrams,
            salt: game.salt,
            ap: game.ap,
            loyalty: 0,
            heat: heatBeforeInspection,
          },
          {
            money,
            flour: game.flourGrams,
            salt: game.salt,
            ap: game.ap,
            loyalty: 0,
            heat: 0,
          },
          { note: `Inspection at ${heatBeforeInspection} heat — $${fine} fine, heat reset to 0.` },
        ),
      );
    }
  }

  // End-of-day heat decay (HANDOVER §14.2) — skipped when an
  // inspection already reset the heat to 0.
  const heatBeforeDecay = heat;
  if (!inspected) {
    heat = Math.max(0, heat + HEAT_END_DAY_DECAY);
  }

  // Regulars move among the scouted locations for tomorrow — and
  // the summary says where they ended up, so the move is visible
  // without opening the map.
  const spots = game.scouted.length > 0 ? game.scouted : REGULARS.map((r) => r.homeLocationId);
  const regularLocations = { ...game.regularLocations };
  for (const r of REGULARS) {
    regularLocations[r.id] = spots[Math.floor(rng() * spots.length)];
    lines.push(`${r.name} is at ${locationById(regularLocations[r.id])?.name ?? regularLocations[r.id]}.`);
  }

  const newDay = game.day + 1;
  const newOrders = generateOrders(newDay, regularLocations);
  lines.push(`Day ${newDay} begins — fresh orders are in.`);

  // The hiring folder: the day's shift allowance resets, and 3–5
  // new resumes land on top of whatever was left unreviewed.
  // Ids come from the store counter so they never collide with
  // resumes already in the pile or on the Desk.
  const addedCount = PILE_DAILY_MIN + Math.floor(rng() * (PILE_DAILY_MAX - PILE_DAILY_MIN + 1));
  const factory = createResumeFactory(game.nextResumeId);
  const newResumes = Array.from({ length: addedCount }, () => factory.next());
  lines.push(`${addedCount} new resume${addedCount === 1 ? '' : 's'} landed in the hiring folder (${game.resumePile.length + addedCount} in total).`);

  // The day-end entry records the day's money (income, and the
  // inspection fine via the money before/after), the AP reset and
  // the heat decay — the per-customer penalties and the inspection
  // itself have their own entries above.
  const dayEndMoneyBefore = inspected ? money : game.money;
  entries.push(
    ledgerEntryFromValues(
      game,
      game.ledger.length + entries.length + 1,
      'day-end',
      {
        money: dayEndMoneyBefore,
        flour: game.flourGrams,
        salt: game.salt,
        ap: game.ap,
        loyalty: 0,
        heat: heatBeforeDecay,
      },
      {
        money,
        flour: game.flourGrams,
        salt: game.salt,
        ap: MAX_AP,
        loyalty: 0,
        heat,
      },
      { note: `Day ${game.day} ends — money $${dayEndMoneyBefore} → $${money}, AP ${game.ap} → ${MAX_AP}, heat ${heatBeforeDecay} → ${heat}.` },
    ),
  );

  return {
    ok: true,
    message: `Day ${game.day} done. ` + lines.join(' '),
    patch: {
      day: newDay,
      money,
      ap: MAX_AP,
      orders: newOrders,
      regularLocations,
      daySummary: lines,
      shiftsToday: 0,
      resumePile: [...game.resumePile, ...newResumes],
      nextResumeId: game.nextResumeId + addedCount,
      loyalty,
      heat,
      instinctReadDay: null,
      ledger: [...game.ledger, ...entries],
    },
  };
}
