import {
  CHECKLIST_AP_GOAL,
  CHECKLIST_RESOLVED_GOAL,
  CHECKLIST_STATIONED_GOAL,
  FLOUR_CAP_GRAMS,
  FLOUR_PACK_GRAMS,
  FLOUR_PACK_PRICE,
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
  MAX_AP,
  PILE_DAILY_MAX,
  PILE_DAILY_MIN,
  regularById,
  REGULARS,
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
  UNDER_GREEN_ACCEPT_CHANCE,
  WESLEY_TELL_1_CHANCE,
  WORKER_OUTPUT_PER_SKILL,
} from './config.ts';
import { bibleToleranceBand } from './rules.ts';
import { generateOrders } from './store.ts';
import type { ActionResult, GameState, Order } from './store.ts';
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

export function buySalt(game: GameState): ActionResult {
  if (game.salt + SALT_PACK_GRAMS > SALT_CAP_GRAMS) {
    return { ok: false, reason: 'Salt tub is already full.' };
  }
  if (game.money < SALT_PACK_PRICE) {
    return { ok: false, reason: 'Not enough cash for salt.' };
  }
  return {
    ok: true,
    message: `Bought ${SALT_PACK_GRAMS} g salt for $${SALT_PACK_PRICE}.`,
    patch: {
      money: game.money - SALT_PACK_PRICE,
      salt: game.salt + SALT_PACK_GRAMS,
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
  return {
    ok: true,
    message: `Bought ${FLOUR_PACK_GRAMS / 1000} kg flour for $${FLOUR_PACK_PRICE}.`,
    patch: {
      money: game.money - FLOUR_PACK_PRICE,
      flourGrams: game.flourGrams + FLOUR_PACK_GRAMS,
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
  const message = foundSpeaker
    ? `Scouted ${loc.name}. Found: a speaker for Home Base — rigged on the garage, +$${SPEAKER_DAILY_BONUS} a day from tonight.`
    : `Scouted ${loc.name}. ${loc.note}`;
  return {
    ok: true,
    message,
    patch: {
      ap: game.ap - loc.scoutAp,
      scouted: [...game.scouted, locationId],
      apSpentTotal: (game.apSpentTotal ?? 0) + loc.scoutAp,
      ...(foundSpeaker ? { speakerFound: true } : {}),
    },
  };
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

  // --- AP cost (Tony's banter costs 2 AP; his Tell 3 removes it at
  // max loyalty; Wesley's Tell 1 can make a serve free) ---
  let apCost = regular?.serveAp ?? SERVE_AP;
  if (regular?.id === 'tony' && tells >= 3 && loyaltyNow >= LOYALTY_MAX) {
    apCost = 0;
  }
  let wesleyFree = false;
  if (regular?.id === 'wesley' && tells >= 1 && rng() < WESLEY_TELL_1_CHANCE) {
    apCost = 0;
    wesleyFree = true;
  }
  if (game.ap < apCost) {
    return { ok: false, reason: `Serving ${order.customerName} needs ${apCost} AP.` };
  }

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

  if (deliveredGrams < band.minWeight) {
    // Below green: the customer may accept (underpaying) or reject.
    if (rng() < UNDER_GREEN_ACCEPT_CHANCE) {
      revenue = Math.round(order.price * (deliveredGrams / order.targetWeight));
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
    // undercuts (his Tell 1) — everyone else pays the fixed price.
    revenue =
      regular?.id === 'nigel'
        ? Math.round(order.price * (deliveredGrams / order.targetWeight))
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

  const settledOrder: Order = {
    ...order,
    status,
    deliveredGrams,
    revenue,
    outcome,
  };

  const parts = [
    `${order.customerName}: ${deliveredGrams} g vs ${order.targetWeight} g — ${outcome.replace('-', ' ')}.`,
    status === 'settled' ? `Earned $${revenue}${bonus ? ` (includes $${bonus} closeness bonus)` : ''}.` : 'Rejected — no sale.',
    `Loyalty ${loyaltyNow} → ${loyalty}.`,
  ];
  if (wesleyFree) parts.push("Wesley's Third Eye: two for the price of one — no AP spent.");
  if (newTells > tells) parts.push(`Tell ${newTells} unlocked for ${order.customerName}!`);
  // Wesley Tell 3 is unlocked but has no effect yet — there is no
  // Instinct meter in the slice. Say so plainly in the unlock
  // message instead of letting it promise a power that isn't there.
  if (regular?.id === 'wesley' && tells < 3 && newTells >= 3) {
    parts.push('The Third Eye is open, but there is no Instinct meter in the game yet — so this tell waits for now.');
  }
  if (tell3Note) parts.push(tell3Note.trim());
  if (tonyNote) parts.push(tonyNote);

  return {
    ok: true,
    message: parts.join(' '),
    patch: {
      money: game.money + revenue,
      flourGrams:
        order.kind === 'flour' ? game.flourGrams - deliveredGrams : game.flourGrams,
      salt: order.kind === 'salt' ? game.salt - deliveredGrams : game.salt,
      ap: game.ap - apCost,
      apSpentTotal: (game.apSpentTotal ?? 0) + apCost,
      orders: game.orders.map((o) => (o.id === order.id ? settledOrder : o)),
      loyalty: { ...game.loyalty, [order.regularId]: loyalty },
      services: { ...game.services, [order.regularId]: newServices },
      tells: { ...game.tells, [order.regularId]: newTells },
      scouted,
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
  return {
    ok: true,
    message: `Shift started — ${SHIFT_AP_COST} AP. ${game.resumePile.length} resumes in the folder.`,
    patch: {
      ap: game.ap - SHIFT_AP_COST,
      apSpentTotal: (game.apSpentTotal ?? 0) + SHIFT_AP_COST,
      shiftsToday: game.shiftsToday + 1,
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

/** Hire a kept resume. The first day's wage is paid up front. */
export function hireWorker(game: GameState, resumeId: number): ActionResult {
  const resume = game.keptResumes.find((r) => r.id === resumeId);
  if (!resume) return { ok: false, reason: 'Resume not on the Desk.' };
  if (game.workers.some((w) => w.id === resumeId)) {
    return { ok: false, reason: `${resume.name} already works for you.` };
  }
  if (game.money < resume.rate) {
    return { ok: false, reason: `Hiring ${resume.name} needs $${resume.rate} for the first day's wage.` };
  }
  return {
    ok: true,
    message: `Hired ${resume.name} ($${resume.rate}/day). Station them from the Map to put them to work.`,
    patch: {
      money: game.money - resume.rate,
      workers: [
        ...game.workers,
        { id: resume.id, name: resume.name, skill: resume.skill, rate: resume.rate, stationedAt: null },
      ],
      keptResumes: game.keptResumes.filter((r) => r.id !== resumeId),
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
 * collect their output, move regulars among scouted locations,
 * and start tomorrow with fresh orders and full AP.
 */
export function endDay(game: GameState, rng: () => number = Math.random): ActionResult {
  const lines: string[] = [];
  let money = game.money;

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
    const output = w.skill * WORKER_OUTPUT_PER_SKILL;
    money += output - w.rate;
    lines.push(
      `${w.name} at ${locationById(w.stationedAt)?.name ?? w.stationedAt} produced $${output}, wage $${w.rate}.`,
    );
  }

  const unsettled = game.orders.filter((o) => o.status === 'pending').length;
  if (unsettled > 0) {
    lines.push(`${unsettled} order${unsettled === 1 ? '' : 's'} left unfilled — the customers went elsewhere.`);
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
    },
  };
}
