import assert from 'node:assert/strict';
import test from 'node:test';
import { CHECKLIST_NEIGHBORHOODS, HOME_BASE_MAP, LOCATIONS, PILE_DAILY_MAX, PILE_DAILY_MIN, PILE_START, REGULARS, REGULAR_STAT_META, SHIFT_AP_COST, SHIFTS_PER_DAY, mapAreaInitialScrollLeft } from './config.ts';
import { heatLabel, loyaltyStatus } from './rules.ts';
import {
  buyFlour,
  buySalt,
  canStartShift,
  checklistProgress,
  endDay,
  hireWorker,
  isNeighborhoodUnlocked,
  keepResumes,
  rest,
  setBakeryName,
  settleOrder,
  settleShift,
  scoutLocation,
  startShift,
  stationWorker,
} from './engine.ts';
import { generateOrders, hasProgress, initialGameState, isValidGameState, parseStoredSave, store } from './store.ts';
import type { ActionResult, GameState } from './store.ts';
import { DEFAULT_SETTINGS, exportSaveFile, parseSaveFile } from '../lib/menu-config.ts';
import type { KeptRecruit, Resume, ShiftReport } from '../minigames/hiring-pile/types.ts';

// The engine is pure over GameState: actions take a state and return
// a patch. These tests drive it without the store or a browser.

test('every regular has a complete selection dossier', () => {
  assert.equal(REGULARS.length, 3);
  for (const regular of REGULARS) {
    assert.ok(regular.profile.length > 20);
    assert.ok(regular.signature.length > 20);
    for (const { key } of REGULAR_STAT_META) {
      assert.ok(Number.isInteger(regular.stats[key]));
      assert.ok(regular.stats[key] >= 1 && regular.stats[key] <= 5);
    }
  }
});

function fresh(): GameState {
  return {
    ...initialGameState,
    orders: generateOrders(1),
    loyalty: { ...initialGameState.loyalty },
    services: { ...initialGameState.services },
    tells: { ...initialGameState.tells },
    regularLocations: { ...initialGameState.regularLocations },
    scouted: [],
    workers: [],
    keptResumes: [],
    daySummary: null,
  };
}

function apply(state: GameState, result: ActionResult): GameState {
  return result.patch ? { ...state, ...result.patch } : state;
}

function assertLedgerChain(game: GameState): void {
  assert.ok(game.ledger.length > 0);
  for (let i = 1; i < game.ledger.length; i += 1) {
    const previous = game.ledger[i - 1];
    const current = game.ledger[i];
    assert.equal(current.seq, previous.seq + 1);
    assert.equal(current.moneyBefore, previous.moneyAfter);
    assert.equal(current.flourBefore, previous.flourAfter);
    assert.equal(current.saltBefore, previous.saltAfter);
    assert.equal(current.apBefore, previous.apAfter);
    assert.equal(current.heatBefore, previous.heatAfter);
    assert.ok(current.heatAfter >= 0);
    if (!current.customerId) {
      assert.equal(current.loyaltyBefore, 0);
      assert.equal(current.loyaltyAfter, 0);
    }
  }

  const last = game.ledger[game.ledger.length - 1];
  assert.equal(game.money, last.moneyAfter);
  assert.equal(game.flourGrams, last.flourAfter);
  assert.equal(game.salt, last.saltAfter);
  assert.equal(game.ap, last.apAfter);
  assert.equal(game.heat, last.heatAfter);

  for (const [customerId, value] of Object.entries(game.loyalty)) {
    const customerEntries = game.ledger.filter((entry) => entry.customerId === customerId);
    if (customerEntries.length > 0) {
      assert.equal(customerEntries[customerEntries.length - 1].loyaltyAfter, value);
    }
  }
}

const noProc = () => 0.99; // never triggers Wesley's 30% or the 50% under-green accept
const alwaysProc = () => 0.01; // always triggers them

test('day 1 starts with the bible kit and one order per starting regular', () => {
  const game = fresh();
  assert.equal(game.money, 50);
  assert.equal(game.salt, 30);
  assert.equal(game.flourGrams, 12_500);
  assert.equal(game.ap, 6); // handover §11.1: 6 AP a day, not 10
  assert.equal(game.heat, 0);
  // The ledger is seeded with the day-start entry so every
  // change after it has something to compare against.
  assert.equal(game.ledger.length, 1);
  assert.equal(game.ledger[0].type, 'day-start');
  assert.equal(game.ledger[0].moneyAfter, 50);
  assert.equal(game.ledger[0].flourAfter, 12_500);
  assert.equal(game.ledger[0].saltAfter, 30);
  assert.equal(game.ledger[0].apAfter, 6);
  assert.equal(game.orders.length, 3);
  assert.deepEqual(
    game.orders.map((o) => o.customerName),
    ['Wesley', 'Tony', 'Nigel'],
  );
  assert.ok(game.orders.every((o) => o.status === 'pending'));
});

test('buySalt works now that the cap is above the starting stock', () => {
  const game = fresh();
  const after = apply(game, buySalt(game));
  assert.equal(after.money, 45);
  assert.equal(after.salt, 60);
});

test('buyFlour adds a kilo for $4', () => {
  const game = fresh();
  const after = apply(game, buyFlour(game));
  assert.equal(after.money, 46);
  assert.equal(after.flourGrams, 13_500);
});

test('perfect pour settles: fixed price, flour consumed, AP spent, loyalty and Tell 1', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  const result = settleOrder(game, order.id, 500, noProc);
  assert.equal(result.ok, true);
  const after = apply(game, result);
  assert.equal(after.money, 68); // 50 + 18
  assert.equal(after.flourGrams, 12_000);
  assert.equal(after.ap, 5);
  assert.equal(after.loyalty.wesley, 12);
  assert.equal(after.services.wesley, 1);
  assert.equal(after.tells.wesley, 1);
  // First sale of the day: +2 heat, −1 first-sale discount.
  assert.equal(after.heat, 1);
  const settled = after.orders.find((o) => o.id === order.id);
  assert.equal(settled?.status, 'settled');
  assert.equal(settled?.outcome, 'perfect');
  assert.equal(settled?.revenue, 18);
});

test('overfilling is accepted at the fixed price but wastes flour and loyalty', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'tony');
  assert.ok(order);
  const result = settleOrder(game, order.id, 850, noProc);
  assert.equal(result.ok, true);
  const after = apply(game, result);
  assert.equal(after.money, 76); // 50 + 26
  assert.equal(after.flourGrams, 11_650);
  assert.equal(after.ap, 4); // Tony costs 2 AP
  assert.equal(after.loyalty.tony, 0); // overfilled earns nothing now (handover §12.3)
  assert.equal(after.orders.find((o) => o.id === order.id)?.outcome, 'overfilled');
});

test('in-band undercut pays full price for Wesley, loyalty less than a perfect pour', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, 480, noProc));
  assert.equal(after.money, 68);
  assert.equal(after.loyalty.wesley, 8); // undercut pays +8 now (handover §12.3)
  assert.equal(after.orders.find((o) => o.id === order.id)?.outcome, 'undercut');
});

test('Nigel underpays for an in-band undercut — 0.8x the price (handover §13.3)', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'nigel');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, 28, noProc));
  assert.equal(after.money, 50 + 10); // round(12 * 0.8)
  assert.equal(after.salt, 2);
  assert.equal(after.orders.find((o) => o.id === order.id)?.outcome, 'undercut');
});

test('major under-delivery is auto-rejected: no sale, loyalty hit, no ingredients used (handover §9.3/§9.4)', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'nigel');
  assert.ok(order);
  // 20 g on a 30 g target is 67% — well under the 85% line — so
  // it is rejected even with a proc roll that would accept.
  const result = settleOrder(game, order.id, 20, alwaysProc);
  assert.equal(result.ok, true);
  const after = apply(game, result);
  assert.equal(after.money, 50);
  assert.equal(after.salt, 30); // nothing consumed on a rejection
  assert.equal(after.loyalty.nigel, 0); // clamped at 0
  assert.equal(after.heat, 0); // no sale, no heat
  const settled = after.orders.find((o) => o.id === order.id);
  assert.equal(settled?.status, 'rejected');
  assert.equal(settled?.outcome, 'under-rejected');
});

test('below the green band but not major, the customer may accept — handover formula (handover §9.4)', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'nigel');
  assert.ok(order);
  // 27 g on 30 g is 90% — in the under-green window [0.85, 0.925).
  const after = apply(game, settleOrder(game, order.id, 27, alwaysProc));
  assert.equal(after.money, 50 + 11); // round(12 * (0.5 + 0.5 * 0.9)) = round(11.4)
  assert.equal(after.salt, 3);
  assert.equal(after.orders.find((o) => o.id === order.id)?.outcome, 'under-accepted');
});

test('below the green band but not major, a rejection uses no ingredients (handover §9.4)', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'nigel');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, 27, noProc));
  assert.equal(after.money, 50);
  assert.equal(after.salt, 30);
  assert.equal(after.orders.find((o) => o.id === order.id)?.outcome, 'under-rejected');
});

test('an order cannot settle twice, and settling needs the ingredient in stock', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  const once = apply(game, settleOrder(game, order.id, 500, noProc));
  const twice = settleOrder(once, order.id, 500, noProc);
  assert.equal(twice.ok, false);

  const poor = { ...fresh(), flourGrams: 100 };
  const tony = poor.orders.find((o) => o.regularId === 'tony');
  assert.ok(tony);
  assert.equal(settleOrder(poor, tony.id, 750, noProc).ok, false);
});

test('three services unlock Tell 2 (regularisation)', () => {
  let game = fresh();
  for (let day = 1; day <= 3; day++) {
    const order = game.orders.find((o) => o.regularId === 'wesley');
    assert.ok(order);
    game = apply(game, settleOrder(game, order.id, order.targetWeight, noProc));
    if (day < 3) game = apply(game, endDay(game, () => 0));
  }
  assert.equal(game.services.wesley, 3);
  assert.equal(game.tells.wesley, 2);
});

test('scouting costs 2 AP, reveals the location, and cannot repeat', () => {
  const game = fresh();
  const after = apply(game, scoutLocation(game, 'leopolds-bakery'));
  assert.equal(after.ap, 4);
  assert.deepEqual(after.scouted, ['leopolds-bakery']);
  assert.equal(scoutLocation(after, 'leopolds-bakery').ok, false);
  const broke = { ...fresh(), ap: 1 };
  assert.equal(scoutLocation(broke, 'leopolds-bakery').ok, false);
  // Scouting builds heat (handover §14.2).
  assert.equal(after.heat, 1);
});

test('endDay collects Leopold supply, refreshes AP and orders, and moves regulars', () => {
  let game = apply(fresh(), scoutLocation(fresh(), 'leopolds-bakery'));
  assert.equal(game.money, 50);
  game = apply(game, endDay(game, () => 0));
  assert.equal(game.day, 2);
  assert.equal(game.money, 62); // 50 + 12 supply
  assert.equal(game.ap, 6);
  assert.equal(game.orders.length, 3);
  assert.ok(game.orders.every((o) => o.day === 2));
  assert.ok(game.daySummary?.some((l) => l.includes("Leopold's Bakery")));
});

test('scouting Hard Rubbish finds the speaker and tracks AP spent', () => {
  const game = fresh();
  const result = scoutLocation(game, 'hard-rubbish-01');
  assert.equal(result.ok, true);
  assert.match(result.message ?? '', /speaker/i);
  const after = apply(game, result);
  assert.equal(after.speakerFound, true);
  assert.equal(after.apSpentTotal, 2);
  assert.equal(after.ap, 4);
  // Scouting it again finds nothing new.
  assert.equal(scoutLocation(after, 'hard-rubbish-01').ok, false);
  assert.equal(after.apSpentTotal, 2);
});

test('the speaker pays $3 a day at the day transition', () => {
  let game = apply(fresh(), scoutLocation(fresh(), 'hard-rubbish-01'));
  assert.equal(game.money, 50);
  game = apply(game, endDay(game, () => 0));
  assert.equal(game.money, 53); // 50 + 3 speaker
  assert.ok(game.daySummary?.some((l) => l.includes('speaker')));
});

test('serving an order tracks AP spent for the checklist', () => {
  let game = apply(fresh(), scoutLocation(fresh(), 'leopolds-bakery'));
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  game = apply(game, settleOrder(game, order.id, order.targetWeight, noProc));
  assert.equal(game.apSpentTotal, 3); // 2 scout + 1 serve
});

test("Tony Tell 1: becoming a regular reveals three locations, once", () => {
  let game = fresh();
  // Serve Tony three days running; rng 0 picks the first hidden
  // location each time, so the reveal is deterministic.
  for (let day = 1; day <= 3; day++) {
    const order = game.orders.find((o) => o.regularId === 'tony');
    assert.ok(order);
    game = apply(game, settleOrder(game, order.id, order.targetWeight, () => 0));
    if (day < 3) game = apply(game, endDay(game, () => 0));
  }
  assert.equal(game.tells.tony, 2);
  assert.deepEqual(game.scouted, ['leopolds-bakery', 'hard-rubbish-01', 'auto-farm']);
  // A fourth service (fresh day-4 order) reveals nothing more.
  game = apply(game, endDay(game, () => 0));
  const order = game.orders.find((o) => o.regularId === 'tony');
  assert.ok(order);
  game = apply(game, settleOrder(game, order.id, order.targetWeight, () => 0));
  assert.deepEqual(game.scouted, ['leopolds-bakery', 'hard-rubbish-01', 'auto-farm']);
});

test("Wesley Tell 1: the 30% proc grants a second opportunity the same day (handover §13.1)", () => {
  const game = { ...fresh(), tells: { wesley: 1, tony: 0, nigel: 0 } };
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  // The serve itself still costs 1 AP — the proc is a second
  // order, not a free serve.
  const after = apply(game, settleOrder(game, order.id, order.targetWeight, alwaysProc));
  assert.equal(after.ap, 5);
  assert.equal(after.money, 68);
  const bonus = after.orders.find((o) => o.id === 'd1-wesley-bonus');
  assert.ok(bonus);
  assert.equal(bonus.status, 'pending');
  assert.equal(bonus.bonus, true);
  assert.equal(bonus.targetWeight, order.targetWeight);
  assert.equal(bonus.price, order.price);
  // The bonus serve costs no AP and settles independently.
  const done = apply(after, settleOrder(after, bonus.id, bonus.targetWeight, noProc));
  assert.equal(done.ap, 5);
  assert.equal(done.money, 86);
  assert.equal(done.orders.find((o) => o.id === bonus.id)?.status, 'settled');
  // No proc, no second opportunity.
  const cold = apply(game, settleOrder(game, order.id, order.targetWeight, noProc));
  assert.equal(cold.orders.find((o) => o.id === 'd1-wesley-bonus'), undefined);
});

test("Wesley Tell 2: loyalty gains are doubled (early loyalty max)", () => {
  const game = { ...fresh(), tells: { wesley: 2, tony: 0, nigel: 0 } };
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, order.targetWeight, noProc));
  assert.equal(after.loyalty.wesley, 24); // 12 perfect × 2
});

test("Tony Tell 2: closeness bonus tiers — +$6 within 1%, +$4 within 2%", () => {
  const tony2 = { ...fresh(), tells: { wesley: 0, tony: 2, nigel: 0 } };
  const order = tony2.orders.find((o) => o.regularId === 'tony');
  assert.ok(order);
  assert.equal(order.targetWeight, 750);
  const tight = apply(tony2, settleOrder(tony2, order.id, 750, noProc));
  assert.equal(tight.orders.find((o) => o.id === order.id)?.revenue, 32); // 26 + 6
  const looseGame = { ...fresh(), tells: { wesley: 0, tony: 2, nigel: 0 } };
  const looseOrder = looseGame.orders.find((o) => o.regularId === 'tony');
  assert.ok(looseOrder);
  const loose = apply(looseGame, settleOrder(looseGame, looseOrder.id, 765, noProc));
  assert.equal(loose.orders.find((o) => o.id === looseOrder.id)?.revenue, 30); // 26 + 4
});

test("Tony Tell 3: serving costs no AP at max loyalty", () => {
  const game = {
    ...fresh(),
    loyalty: { wesley: 0, tony: 100, nigel: 0 },
    tells: { wesley: 0, tony: 3, nigel: 0 },
  };
  const order = game.orders.find((o) => o.regularId === 'tony');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, order.targetWeight, noProc));
  assert.equal(after.ap, 6); // banter's on the house at max loyalty
  assert.equal(after.money, 82); // 50 + 26 price + 6 closeness bonus
});

test("Nigel Tell 2: loyalty never drops, even on a rejected under-green", () => {
  const game = {
    ...fresh(),
    loyalty: { wesley: 0, tony: 0, nigel: 50 },
    tells: { wesley: 0, tony: 0, nigel: 2 },
  };
  const order = game.orders.find((o) => o.regularId === 'nigel');
  assert.ok(order);
  // 27 g is under-green but not major — a genuine 50% rejection.
  const after = apply(game, settleOrder(game, order.id, 27, noProc));
  assert.equal(after.orders.find((o) => o.id === order.id)?.status, 'rejected');
  assert.equal(after.loyalty.nigel, 50); // the −10 never lands
});

test("Nigel Tell 3: unlocking it reveals a free location", () => {
  const game: GameState = {
    ...fresh(),
    day: 10,
    orders: generateOrders(10),
    loyalty: { wesley: 0, tony: 0, nigel: 85 },
    tells: { wesley: 0, tony: 0, nigel: 2 },
  };
  const order = game.orders.find((o) => o.regularId === 'nigel');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, 30, noProc));
  assert.equal(after.tells.nigel, 3);
  assert.ok(after.scouted.includes('leopolds-bakery')); // first unscouted, free
});

test('map pins: every location has a valid position and every regular has a home', () => {
  assert.equal(LOCATIONS.length, 13);
  assert.equal(new Set(LOCATIONS.map((l) => l.id)).size, LOCATIONS.length);
  for (const loc of LOCATIONS) {
    assert.ok(loc.map.x >= 0 && loc.map.x <= 100, `${loc.id} x`);
    assert.ok(loc.map.y >= 0 && loc.map.y <= 100, `${loc.id} y`);
  }
  assert.ok(HOME_BASE_MAP.x >= 0 && HOME_BASE_MAP.x <= 100);
  assert.ok(HOME_BASE_MAP.y >= 0 && HOME_BASE_MAP.y <= 100);
  for (const r of REGULARS) {
    assert.ok(
      LOCATIONS.some((l) => l.id === r.homeLocationId),
      `${r.id} home ${r.homeLocationId}`,
    );
  }
});

test('Northsbury contains exactly one node for each user-directed role', () => {
  const northsbury = LOCATIONS.filter((location) => location.area === 'northsbury');
  assert.equal(northsbury.length, 5);
  assert.deepEqual(
    northsbury.map((location) => location.category).sort(),
    ['daily-harvest', 'hard-rubbish', 'landmark', 'passive-resource', 'hiring'].sort(),
  );
});

test('map territory framing centers the expanded territory and keeps overview fit available', () => {
  const scrollWidth = 900;
  const clientWidth = 390;
  const west = mapAreaInitialScrollLeft('west', scrollWidth, clientWidth);
  const south = mapAreaInitialScrollLeft('south', scrollWidth, clientWidth);
  const northsbury = mapAreaInitialScrollLeft('northsbury', scrollWidth, clientWidth);
  assert.ok(west >= 0 && west <= scrollWidth - clientWidth);
  assert.ok(south >= 0 && south <= scrollWidth - clientWidth);
  assert.ok(northsbury >= 0 && northsbury <= scrollWidth - clientWidth);
  assert.ok(west < south);
  assert.ok(south < northsbury);
  assert.equal(mapAreaInitialScrollLeft('west', 390, 390), 0);
});

test('checklist progress counts scouted, stationed, resolved and AP spent', () => {
  let game = fresh();
  game = apply(game, scoutLocation(game, 'leopolds-bakery'));
  game = apply(game, scoutLocation(game, 'hard-rubbish-01'));
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  game = apply(game, settleOrder(game, order.id, order.targetWeight, noProc));
  const p = checklistProgress(game);
  assert.equal(p.scouted, 2);
  assert.equal(p.scoutedGoal, 8);
  assert.equal(p.resolvedToday, 1); // Wesley's order was at Leopold's
  assert.equal(p.stationed, 0);
  assert.equal(p.apSpent, 5); // 2 + 2 scout, 1 serve
  // standing = mean of (5/40, 2/8, 0/3, 1/3) = 18%
  assert.equal(p.standing, 18);
  assert.equal(p.scoutedGoal, 8); // Northsbury cannot increase its own gate target
});

test('Northsbury unlocks only after the original eight-node checklist is full', () => {
  const start = fresh();
  assert.equal(isNeighborhoodUnlocked(start, 'northsbury'), false);
  assert.equal(scoutLocation(start, 'northsbury-bakery').ok, false);
  const lockedWorkerState: GameState = {
    ...start,
    scouted: ['northsbury-recruit'],
    workers: [{ id: 99, name: 'Locked worker', skill: 1, rate: 25, stationedAt: null }],
  };
  const lockedStation = stationWorker(lockedWorkerState, 99, 'northsbury-recruit');
  assert.equal(lockedStation.ok, false);
  assert.match(lockedStation.ok ? '' : lockedStation.reason, /locked/i);

  const originalLocations = LOCATIONS.filter((location) =>
    CHECKLIST_NEIGHBORHOODS.includes(location.area as (typeof CHECKLIST_NEIGHBORHOODS)[number]),
  );
  const fullBoard: GameState = {
    ...fresh(),
    apSpentTotal: 40,
    scouted: originalLocations.map((location) => location.id),
    workers: [
      { id: 101, name: 'One', skill: 1, rate: 25, stationedAt: 'leopolds-bakery' },
      { id: 102, name: 'Two', skill: 1, rate: 25, stationedAt: 'hard-rubbish-01' },
      { id: 103, name: 'Three', skill: 1, rate: 25, stationedAt: 'auto-farm' },
    ],
    orders: fresh().orders.map((order) => ({ ...order, status: 'settled' })),
  };
  assert.equal(originalLocations.length, 8);
  assert.equal(checklistProgress(fullBoard).standing, 100);
  assert.equal(checklistProgress(fullBoard).scoutedGoal, 8);
  assert.equal(isNeighborhoodUnlocked(fullBoard, 'northsbury'), true);

  const baseline: GameState = { ...fullBoard, speakerFound: true, rubbishFinds: ['speaker'] };
  const baselineEnd = apply(baseline, endDay(baseline, () => 0));
  let game: GameState = baseline;
  for (const id of ['northsbury-bakery', 'northsbury-resource', 'northsbury-hard-rubbish']) {
    game = apply(game, scoutLocation(game, id));
  }
  assert.deepEqual(game.rubbishFinds, ['speaker', 'scale']);
  assert.equal(game.speakerFound, true);
  const beforeEnd = game.money;
  const afterEnd = apply(game, endDay(game, () => 0));
  // Northsbury's draft bakery ($12) and passive resource ($3) reuse
  // current rates; the full board's existing income is unchanged.
  assert.equal(afterEnd.money - beforeEnd, baselineEnd.money - baseline.money + 15);
  assert.ok(afterEnd.daySummary?.some((line) => line.includes('Northsbury Bakery supplied $12')));
  assert.ok(afterEnd.daySummary?.some((line) => line.includes('Northsbury Resource Site supplied $3')));
});

test('endDay reports where each regular ended up', () => {
  // Cycling rng: Wesley -> spot 0, Tony -> spot 1, Nigel -> spot 2.
  const seq = [0, 0.5, 0.99];
  let i = 0;
  const game = apply(fresh(), endDay(fresh(), () => seq[i++ % seq.length]));
  assert.ok(game.daySummary?.some((l) => l.includes("Wesley is at Leopold's Bakery")));
  assert.ok(game.daySummary?.some((l) => l.includes('Tony is at Hard Rubbish 01')));
  assert.ok(game.daySummary?.some((l) => l.includes('Nigel is at Auto Farm')));
});

test('setBakeryName trims and stores the name', () => {
  const game = fresh();
  const after = apply(game, setBakeryName(game, '  The Crusty Loaf  '));
  assert.equal(after.bakeryName, 'The Crusty Loaf');
  assert.equal(setBakeryName(game, '   ').ok, false);
});

test('hiring reserves the next wage and stationing needs a scouted node', () => {
  const resume: KeptRecruit = {
    id: 7,
    name: 'Marlene K.',
    role: 'Line cook',
    summary: 'Ex-chemistry teacher. Precise, if a bit intense.',
    skill: 3,
    rate: 20,
    fair: 22,
    verdict: 'bargain',
    score: 80,
  };
  let game = apply(fresh(), keepResumes(fresh(), [resume]));
  assert.equal(game.keptResumes.length, 1);
  game = apply(game, hireWorker(game, 7));
  assert.equal(game.money, 50);
  assert.equal(game.workers.length, 1);
  assert.equal(game.keptResumes.length, 0);
  // Cannot station at an unscouted location.
  assert.equal(stationWorker(game, 7, 'leopolds-bakery').ok, false);
  game = apply(game, scoutLocation(game, 'leopolds-bakery'));
  const stationed = apply(game, stationWorker(game, 7, 'leopolds-bakery'));
  assert.equal(stationed.workers[0].stationedAt, 'leopolds-bakery');
  // Overnight: Leopold's supply +$12, worker output $120,
  // wage $20, with the worker net capped at +$30.
  const next = apply(stationed, endDay(stationed, () => 0));
  assert.equal(next.money, 50 + 12 + 30);
});

test('worker net output is bounded so gems do not dominate and duds do not ruin a day', () => {
  const gem: GameState['workers'][number] = {
    id: 8,
    name: 'Cheap Gem',
    skill: 5,
    rate: 15,
    stationedAt: 'leopolds-bakery',
  };
  const dud: GameState['workers'][number] = {
    id: 9,
    name: 'Expensive Dud',
    skill: 1,
    rate: 200,
    stationedAt: 'leopolds-bakery',
  };
  const gemDay = apply(
    { ...fresh(), workers: [gem], scouted: ['leopolds-bakery'] },
    endDay({ ...fresh(), workers: [gem], scouted: ['leopolds-bakery'] }, () => 0.99),
  );
  const dudDay = apply(
    { ...fresh(), workers: [dud], scouted: ['leopolds-bakery'] },
    endDay({ ...fresh(), workers: [dud], scouted: ['leopolds-bakery'] }, () => 0.99),
  );
  assert.equal(gemDay.money, 50 + 12 + 30);
  assert.equal(dudDay.money, 50 + 12 - 30);
});

test('hiring cannot exceed the cash reserved for the next wage boundary', () => {
  const first: KeptRecruit = { ...fakeResume(10, 30), verdict: 'bargain', score: 80 };
  const second: KeptRecruit = { ...fakeResume(11, 30), verdict: 'bargain', score: 80 };
  let game = apply(fresh(), keepResumes(fresh(), [first, second]));
  game = apply(game, hireWorker(game, first.id));
  assert.equal(game.workers.length, 1);
  const refused = hireWorker(game, second.id);
  assert.equal(refused.ok, false);
  if (refused.ok) assert.fail('unfunded second hire should be refused');
  assert.match(refused.reason, /\$30 committed/);
});

// --- Hiring shift economy (8 Dec 2026, Hiring Pile v2 merge) ---

function fakeResume(id: number, rate = 30): Resume {
  return {
    id,
    name: `Test ${id}`,
    role: 'Night baker',
    summary: 'Can lift half a bag before needing a smoke break.',
    skill: 3,
    rate,
    fair: 120,
  };
}

function fakeReport(pool: KeptRecruit[], remainingPile: Resume[]): ShiftReport {
  return {
    day: 1,
    seen: pool.length,
    remaining: remainingPile.length,
    pool,
    rating: 50,
    title: 'Reliable crew',
    remainingPile,
  };
}

test('day 1 starts with a 7-resume hiring folder and no shift used', () => {
  const game = fresh();
  assert.equal(game.resumePile.length, PILE_START);
  assert.equal(game.shiftsToday, 0);
  assert.ok(game.nextResumeId > PILE_START);
  assert.equal(new Set(game.resumePile.map((r) => r.id)).size, PILE_START);
});

test('a hiring shift costs 2 AP and can run once a day', () => {
  const game = fresh();
  const started = startShift(game);
  assert.equal(started.ok, true);
  const after = apply(game, started);
  assert.equal(after.ap, 6 - SHIFT_AP_COST);
  assert.equal(after.shiftsToday, 1);
  // Second shift the same day is refused — the allowance is spent.
  const again = startShift(after);
  assert.equal(again.ok, false);
  if (again.ok) assert.fail('second shift should be refused');
  assert.match(again.reason, /already run today/);
  assert.equal(apply(after, again).ap, after.ap);
  assert.equal(canStartShift(after).ok, false);
});

test('a shift is refused when AP is short or the folder is empty', () => {
  const broke = { ...fresh(), ap: 1 };
  const brokeResult = startShift(broke);
  assert.equal(brokeResult.ok, false);
  if (brokeResult.ok) assert.fail('shift with 1 AP should be refused');
  assert.match(brokeResult.reason, /AP/);
  const empty = { ...fresh(), resumePile: [] };
  const emptyResult = startShift(empty);
  assert.equal(emptyResult.ok, false);
  if (emptyResult.ok) assert.fail('shift with an empty folder should be refused');
  assert.match(emptyResult.reason, /empty/);
});

test('settleShift keeps resumes on the Desk and the remainder in the folder, deduped across shifts', () => {
  const game = fresh();
  const kept: KeptRecruit = { ...fakeResume(101, 40), verdict: 'bargain', score: 80 };
  const rest = [fakeResume(102), fakeResume(103)];
  const report = fakeReport([kept], rest);
  let after = apply(game, settleShift(game, report));
  assert.equal(after.keptResumes.length, 1);
  assert.equal(after.keptResumes[0].id, 101);
  assert.deepEqual(after.resumePile.map((r) => r.id), [102, 103]);
  // Settling the same report again (double delivery, re-mount) adds
  // nothing and writes back the same pile.
  after = apply(after, settleShift(after, report));
  assert.equal(after.keptResumes.length, 1);
  assert.deepEqual(after.resumePile.map((r) => r.id), [102, 103]);
});

test('endDay resets the shift allowance and tops up the folder by 3–5 with fresh ids', () => {
  let game = apply(fresh(), startShift(fresh()));
  assert.equal(game.shiftsToday, 1);
  const beforeIds = new Set(game.resumePile.map((r) => r.id));
  const beforeNext = game.nextResumeId;
  // rng () => 0 adds the minimum batch (3).
  const next = apply(game, endDay(game, () => 0));
  assert.equal(next.shiftsToday, 0);
  assert.equal(next.resumePile.length, PILE_START + PILE_DAILY_MIN);
  assert.equal(next.nextResumeId, beforeNext + PILE_DAILY_MIN);
  // New ids are fresh: unique, above the old counter, never colliding
  // with the pile that was already there.
  const added = next.resumePile.slice(PILE_START);
  assert.equal(new Set(added.map((r) => r.id)).size, added.length);
  assert.ok(added.every((r) => r.id >= beforeNext));
  assert.ok(added.every((r) => !beforeIds.has(r.id)));
  // The top-up is bounded: rng () => 0.999 adds the maximum (5).
  const maxed = apply(fresh(), endDay(fresh(), () => 0.999));
  assert.equal(maxed.resumePile.length, PILE_START + PILE_DAILY_MAX);
});

test('end to end: shift → kept pool → hire → station at the Recruit Location → produce at endDay', () => {
  let game = fresh();
  // Run the day's shift (2 AP) and scout the Recruit Location (2 AP).
  game = apply(game, startShift(game));
  game = apply(game, scoutLocation(game, 'recruit-location'));
  assert.equal(game.ap, 6 - SHIFT_AP_COST - 2);
  // The shift kept one resume; the rest stays in the folder.
  const kept: KeptRecruit = { ...fakeResume(201, 30), verdict: 'bargain', score: 80 };
  game = apply(game, settleShift(game, fakeReport([kept], [fakeResume(202)])));
  assert.equal(game.keptResumes.length, 1);
  assert.deepEqual(game.resumePile.map((r) => r.id), [202]);
  // Hire without a duplicate upfront wage; the first wage settles at End Day.
  game = apply(game, hireWorker(game, 201));
  assert.equal(game.money, 50);
  assert.equal(game.workers.length, 1);
  // Station at the Recruit Location — the node the shift ran from.
  game = apply(game, stationWorker(game, 201, 'recruit-location'));
  assert.equal(game.workers[0].stationedAt, 'recruit-location');
  // Overnight the worker's raw result is $120 against a $30 wage,
  // with the worker net capped at +$30.
  const next = apply(game, endDay(game, () => 0.99));
  assert.equal(next.money, 50 + 30);
  // ...and tomorrow's shift is available again, with a topped-up folder.
  assert.equal(canStartShift(next).ok, true);
  assert.equal(next.shiftsToday, 0);
});

// --- Save unification, launch skip, corrupt-save safety (8 Dec 2026,
// slice tightening) ---
// These touch the store singleton, unlike the pure engine tests
// above — the import test resets it afterwards.

test('isValidGameState accepts a fresh day-1 state', () => {
  assert.equal(isValidGameState(fresh()), true);
});

test('isValidGameState rejects wrong-shaped saves', () => {
  const bad: unknown[] = [
    null,
    'nope',
    42,
    [],
    {},
    { ...fresh(), day: '3' },
    { ...fresh(), day: 0 },
    { ...fresh(), money: Number.NaN },
    { ...fresh(), orders: 'nope' },
    { ...fresh(), orders: [{ id: 1 }] },
    { ...fresh(), loyalty: [] },
    { ...fresh(), daySummary: 'x' },
    { ...fresh(), speakerFound: 'yes' },
    { ...fresh(), rubbishFinds: ['unknown-find'] },
    { ...fresh(), resumePile: null },
    { ...fresh(), workers: [{ name: 'No id' }] },
  ];
  for (const b of bad) assert.equal(isValidGameState(b), false);
});

test('parseStoredSave round-trips a valid save and returns null for corrupt ones', () => {
  const round = parseStoredSave(JSON.stringify(fresh()));
  assert.ok(round);
  assert.equal(round.day, 1);
  assert.equal(round.money, 50);
  assert.equal(parseStoredSave(null), null);
  assert.equal(parseStoredSave(''), null);
  assert.equal(parseStoredSave('not json {'), null);
  assert.equal(parseStoredSave(JSON.stringify({ ...fresh(), orders: 'nope' })), null);
  assert.equal(parseStoredSave(JSON.stringify({ app: 'baked' })), null);
});

test('old saves without optional ledger metadata still load', () => {
  const legacy = {
    ...fresh(),
    ledger: fresh().ledger.map(({ orderId: _orderId, locationId: _locationId, workerId: _workerId, ...entry }) => entry),
  };
  const loaded = parseStoredSave(JSON.stringify(legacy));
  assert.ok(loaded);
  assert.equal(loaded.ledger[0].orderId, undefined);
  assert.equal(loaded.ledger[0].locationId, undefined);
  assert.equal(loaded.ledger[0].workerId, undefined);
});

test('legacy saves without customer reveal history load with an empty list', () => {
  const { seenCustomerReveals: _seen, ...legacy } = fresh();
  const loaded = parseStoredSave(JSON.stringify(legacy));
  assert.ok(loaded);
  assert.deepEqual(loaded.seenCustomerReveals, []);
  assert.equal(isValidGameState({ ...fresh(), seenCustomerReveals: ['wesley', 3] }), false);
  const discovered = parseStoredSave(JSON.stringify({ ...fresh(), seenCustomerReveals: ['wesley', 'tony'] }));
  assert.deepEqual(discovered?.seenCustomerReveals, ['wesley', 'tony']);
});

test('legacy saves migrate the speaker flag into the rubbish-find collection', () => {
  const { rubbishFinds: _finds, ...legacy } = { ...fresh(), speakerFound: true };
  const loaded = parseStoredSave(JSON.stringify(legacy));
  assert.ok(loaded);
  assert.deepEqual(loaded.rubbishFinds, ['speaker']);
  assert.equal(loaded.speakerFound, true);
  const freshLegacy = { ...fresh() };
  delete (freshLegacy as Partial<GameState>).rubbishFinds;
  const empty = parseStoredSave(JSON.stringify(freshLegacy));
  assert.deepEqual(empty?.rubbishFinds, []);
});

test('hasProgress is false on a fresh bake and true once anything happens', () => {
  assert.equal(hasProgress(fresh()), false);
  assert.equal(hasProgress(apply(fresh(), buySalt(fresh()))), true);
  assert.equal(hasProgress(apply(fresh(), scoutLocation(fresh(), 'leopolds-bakery'))), true);
  assert.equal(hasProgress(apply(fresh(), endDay(fresh(), () => 0))), true);
  assert.equal(hasProgress({ ...fresh(), money: 60 }), true);
});

test('a .baked.json file round-trips through export and parse', () => {
  const file = exportSaveFile(fresh(), DEFAULT_SETTINGS);
  assert.equal(file.app, 'baked');
  assert.equal(file.version, 2);
  assert.equal(file.name, 'My Bakery');
  const back = parseSaveFile(JSON.stringify(file));
  assert.equal(back.data.game.day, 1);
  assert.equal(back.data.game.money, 50);
  assert.equal(back.data.settings.sfx, 70);
});

test('parseSaveFile refuses v1 files, wrong apps, corrupt JSON and damaged game data', () => {
  const v1 = {
    app: 'baked',
    version: 1,
    name: 'Old',
    createdAt: new Date().toISOString(),
    data: { settings: DEFAULT_SETTINGS },
  };
  assert.throws(() => parseSaveFile(JSON.stringify(v1)), /older version/);
  const wrongApp = exportSaveFile(fresh(), DEFAULT_SETTINGS);
  (wrongApp as unknown as Record<string, unknown>).app = 'other';
  assert.throws(() => parseSaveFile(JSON.stringify(wrongApp)), /isn't a Baked save/);
  assert.throws(() => parseSaveFile('not json {'), /isn't a Baked save/);
  const damaged = exportSaveFile(fresh(), DEFAULT_SETTINGS);
  (damaged.data as unknown as Record<string, unknown>).game = {
    ...fresh(),
    orders: 'nope',
  };
  assert.throws(() => parseSaveFile(JSON.stringify(damaged)), /damaged/);
});

test('a file with wrong-shaped settings still loads, with default settings', () => {
  const file = exportSaveFile(fresh(), DEFAULT_SETTINGS);
  (file.data as unknown as Record<string, unknown>).settings = { music: 'loud' };
  const back = parseSaveFile(JSON.stringify(file));
  assert.deepEqual(back.data.settings, DEFAULT_SETTINGS);
});

test('importGameState applies a valid save to the store and refuses a bad one', () => {
  const imported = { ...fresh(), money: 123, bakeryName: 'Imported Loaf' };
  const result = store.importGameState(imported);
  assert.equal(result.ok, true);
  assert.equal(store.getState().money, 123);
  assert.equal(store.getState().bakeryName, 'Imported Loaf');
  const bad = store.importGameState({ ...fresh(), money: 'lots' });
  assert.equal(bad.ok, false);
  // The live state is untouched by the refused import.
  assert.equal(store.getState().money, 123);
  store.reset();
  assert.equal(store.getState().money, 50);
});

test('Wesley Tell 3 unlock says plainly it waits on the Instinct meter', () => {
  const game: GameState = {
    ...fresh(),
    day: 10,
    orders: generateOrders(10),
    loyalty: { wesley: 85, tony: 0, nigel: 0 },
    tells: { wesley: 2, tony: 0, nigel: 0 },
  };
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  const result = settleOrder(game, order.id, order.targetWeight, noProc);
  assert.equal(result.ok, true);
  const after = apply(game, result);
  assert.equal(after.tells.wesley, 3);
  assert.match(result.message ?? '', /Tell 3 unlocked for Wesley/);
  assert.match(result.message ?? '', /Instinct boost/);
  assert.match(result.message ?? '', /meter/);
});

// --- Vertical-slice handover audit, 9 Dec 2026 ---
// New/changed rules from HANDOVER-VERTICAL-SLICE-v1.0: the
// accuracy bands, settlement safeguards, heat system, rest,
// day-transition safeguards and the ledger.

test('accuracy bands on a 500 g order: 470 undercut, 530 in-band, 450 under-green, 425 major-under', () => {
  const wesley = (g: GameState) => g.orders.find((o) => o.regularId === 'wesley');

  // 470 g: 94% — inside the ±7.5% band, under target: an undercut.
  const undercut = apply(fresh(), settleOrder(fresh(), wesley(fresh())!.id, 470, noProc));
  assert.equal(undercut.orders.find((o) => o.regularId === 'wesley')?.outcome, 'undercut');
  assert.equal(undercut.loyalty.wesley, 8);
  assert.equal(undercut.money, 68);

  // 530 g: 106% — inside the band, over target: in-band, no
  // loyalty either way (handover §12.3).
  const inBand = apply(fresh(), settleOrder(fresh(), wesley(fresh())!.id, 530, noProc));
  assert.equal(inBand.orders.find((o) => o.regularId === 'wesley')?.outcome, 'in-band');
  assert.equal(inBand.loyalty.wesley, 0);
  assert.equal(inBand.money, 68);

  // 450 g: 90% — below the band, above the 85% major line:
  // under-green. Accepted with the handover formula.
  const accepted = apply(fresh(), settleOrder(fresh(), wesley(fresh())!.id, 450, alwaysProc));
  assert.equal(accepted.orders.find((o) => o.regularId === 'wesley')?.outcome, 'under-accepted');
  assert.equal(accepted.money, 50 + 17); // round(18 * (0.5 + 0.5 * 0.9)) = round(17.1)
  assert.equal(accepted.flourGrams, 12_500 - 450);
  assert.equal(accepted.loyalty.wesley, 0); // −5, clamped at 0

  // 450 g rejected: no sale, and nothing consumed.
  const rejected = apply(fresh(), settleOrder(fresh(), wesley(fresh())!.id, 450, noProc));
  assert.equal(rejected.orders.find((o) => o.regularId === 'wesley')?.outcome, 'under-rejected');
  assert.equal(rejected.money, 50);
  assert.equal(rejected.flourGrams, 12_500);

  // 425 g: exactly 85% — the major-under boundary is inclusive,
  // so it auto-rejects even with a proc roll.
  const major = apply(fresh(), settleOrder(fresh(), wesley(fresh())!.id, 425, alwaysProc));
  assert.equal(major.orders.find((o) => o.regularId === 'wesley')?.outcome, 'under-rejected');
  assert.equal(major.money, 50);
  assert.equal(major.flourGrams, 12_500);
  assert.equal(major.heat, 0);
});

test('under-green payout beats pro-rata but never reaches full price', () => {
  // Pro-rata on 450/500 at $18 would be $16.20; full price $18.
  // The handover formula lands between: $17.
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, 450, alwaysProc));
  const revenue = after.orders.find((o) => o.id === order.id)?.revenue;
  assert.ok(revenue !== null && revenue !== undefined);
  assert.ok(revenue > 16 && revenue < 18);
  assert.equal(revenue, 17);
});

test("Tony under-green accepted loses $2 of the payout once Tell 2 is unlocked (handover §13.2)", () => {
  const game = { ...fresh(), tells: { wesley: 0, tony: 2, nigel: 0 } };
  const order = game.orders.find((o) => o.regularId === 'tony');
  assert.ok(order);
  assert.equal(order.targetWeight, 750);
  // 660 g is 88% — under-green, accepted with the formula.
  const after = apply(game, settleOrder(game, order.id, 660, alwaysProc));
  // round(26 * (0.5 + 0.5 * 0.88)) = round(24.44) = 24, minus $2 = 22.
  assert.equal(after.orders.find((o) => o.id === order.id)?.revenue, 22);
  assert.equal(after.money, 72);
  assert.equal(after.flourGrams, 12_500 - 660);
});

test('heat: sales build it, scouting adds, a second sale is warmer than the first', () => {
  let game = fresh();
  const wesley = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(wesley);
  game = apply(game, settleOrder(game, wesley.id, 500, noProc));
  assert.equal(game.heat, 1); // +2 sale, −1 first sale of the day
  const tony = game.orders.find((o) => o.regularId === 'tony');
  assert.ok(tony);
  game = apply(game, settleOrder(game, tony.id, 750, noProc));
  assert.equal(game.heat, 3); // +2, no first-sale discount the second time
  game = apply(game, scoutLocation(game, 'leopolds-bakery'));
  assert.equal(game.heat, 4); // +1 per scout
});

test('heat: an accepted under-green sale runs hotter than a clean one', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, 450, alwaysProc));
  assert.equal(after.heat, 5); // +2 sale +4 under-green −1 first sale
});

test('rest bleeds 3 heat for 1 AP, floors at 0, and refuses with no heat or no AP', () => {
  let game = { ...fresh(), heat: 10 };
  const after = apply(game, rest(game));
  assert.equal(after.heat, 7);
  assert.equal(after.ap, 5);

  const low = apply({ ...fresh(), heat: 2 }, rest({ ...fresh(), heat: 2 }));
  assert.equal(low.heat, 0); // floored, not negative

  assert.equal(rest(fresh()).ok, false); // heat 0 — nothing to cool
  assert.equal(rest({ ...fresh(), heat: 10, ap: 0 }).ok, false); // AP 0
});

test('inspection fires at the day transition when heat is high — and the fine never drives cash negative', () => {
  const settledAll = (heat: number, money = 50): GameState => ({
    ...fresh(),
    heat,
    money,
    orders: fresh().orders.map((o) => ({ ...o, status: 'settled' as const })),
  });
  // 45 heat, rng 0.01 < 0.45: inspected.
  const hit = apply(settledAll(45), endDay(settledAll(45), () => 0.01));
  assert.equal(hit.money, 40);
  assert.equal(hit.heat, 0);
  assert.ok(hit.daySummary?.some((l) => l.includes('Inspection')));
  // Same heat, rng 0.99 > 0.45: no inspection, heat decays by 1.
  const miss = apply(settledAll(45), endDay(settledAll(45), () => 0.99));
  assert.equal(miss.money, 50);
  assert.equal(miss.heat, 44);
  // 90 heat is guaranteed — even a 0.99 roll is inspected.
  const guaranteed = apply(settledAll(90), endDay(settledAll(90), () => 0.99));
  assert.equal(guaranteed.money, 40);
  assert.equal(guaranteed.heat, 0);
  // Broke baker: the fine is capped at the cash on hand.
  const broke = apply(settledAll(45, 6), endDay(settledAll(45, 6), () => 0.01));
  assert.equal(broke.money, 0);
  assert.ok(broke.money >= 0);
});

test('missed regulars lose loyalty and build heat at the day transition (handover §12.3/§17.1)', () => {
  const game = {
    ...fresh(),
    loyalty: { wesley: 20, tony: 0, nigel: 0 },
  };
  const after = apply(game, endDay(game, () => 0));
  assert.equal(after.day, 2);
  assert.equal(after.loyalty.wesley, 15); // −5 for the missed order
  assert.equal(after.heat, 8); // 3 missed orders × +3, then −1 decay
  assert.ok(after.daySummary?.some((l) => l.includes('went unserved')));
});

test("Nigel Tell 2 exempts him from the missed-day loyalty loss — but not the heat", () => {
  const game = {
    ...fresh(),
    loyalty: { wesley: 0, tony: 0, nigel: 50 },
    tells: { wesley: 0, tony: 0, nigel: 2 },
  };
  const after = apply(game, endDay(game, () => 0));
  assert.equal(after.loyalty.nigel, 50); // Nigel shrugs it off
  assert.equal(after.loyalty.wesley, 0); // everyone else still loses
  assert.equal(after.heat, 8); // the heat still builds, then −1 decay
});

test('the ledger records every economic change with before/after pairs', () => {
  const game = fresh();
  assert.equal(game.ledger.length, 1); // the day-start entry
  const bought = apply(game, buySalt(game));
  assert.equal(bought.ledger.length, 2);
  const buy = bought.ledger[1];
  assert.equal(buy.type, 'buy');
  assert.equal(buy.moneyBefore, 50);
  assert.equal(buy.moneyAfter, 45);
  assert.equal(buy.saltBefore, 30);
  assert.equal(buy.saltAfter, 60);

  const order = bought.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  const settled = apply(bought, settleOrder(bought, order.id, 500, noProc));
  const settle = settled.ledger[settled.ledger.length - 1];
  assert.equal(settle.type, 'settle');
  assert.equal(settle.customerId, 'wesley');
  assert.equal(settle.orderId, order.id);
  assert.equal(settle.locationId, order.locationId);
  assert.equal(settle.outcome, 'perfect');
  assert.equal(settle.moneyBefore, 45);
  assert.equal(settle.moneyAfter, 63);
  assert.equal(settle.flourBefore, 12_500);
  assert.equal(settle.flourAfter, 12_000);
  assert.equal(settle.apBefore, 6);
  assert.equal(settle.apAfter, 5);
  assert.equal(settle.loyaltyBefore, 0);
  assert.equal(settle.loyaltyAfter, 12);
  assert.equal(settle.heatBefore, 0);
  assert.equal(settle.heatAfter, 1);

  // A scout and a day-end land entries too.
  const scouted = apply(settled, scoutLocation(settled, 'leopolds-bakery'));
  const scout = scouted.ledger[scouted.ledger.length - 1];
  assert.equal(scout.type, 'scout');
  assert.equal(scout.locationId, 'leopolds-bakery');
  const next = apply(scouted, endDay(scouted, () => 0));
  const types = next.ledger.map((e) => e.type);
  assert.ok(types.includes('day-end'));
  assert.ok(types.includes('missed-regular')); // Tony and Nigel went unserved
  const missed = next.ledger.filter((entry) => entry.type === 'missed-regular');
  assert.equal(missed.length, 2);
  for (const entry of missed) {
    assert.ok(entry.orderId);
    assert.ok(entry.locationId);
  }
  // Every entry carries the required fields.
  for (const e of next.ledger) {
    assert.equal(typeof e.id, 'string');
    assert.equal(typeof e.day, 'number');
    assert.equal(typeof e.seq, 'number');
    assert.equal(typeof e.type, 'string');
    assert.equal(typeof e.note, 'string');
    assert.ok(e.moneyAfter >= 0);
  }
});

test('a hiring shift and a hire land ledger entries', () => {
  const shifted = apply(fresh(), startShift(fresh()));
  const shift = shifted.ledger[shifted.ledger.length - 1];
  assert.equal(shift.type, 'shift');
  assert.equal(shift.apBefore, 6);
  assert.equal(shift.apAfter, 4);

  const kept: KeptRecruit = { ...fakeResume(301, 30), verdict: 'bargain', score: 80 };
  let game = apply(shifted, settleShift(shifted, fakeReport([kept], [])));
  game = apply(game, hireWorker(game, 301));
  const hire = game.ledger[game.ledger.length - 1];
  assert.equal(hire.type, 'hire');
  assert.equal(hire.workerId, 301);
  assert.equal(hire.moneyBefore, 50);
  assert.equal(hire.moneyAfter, 50);
});

test('an unaffordable hire explains the exact wage reserve shortfall', () => {
  const game = fresh();
  const kept: KeptRecruit = { ...fakeResume(302, 5), rate: 125, verdict: 'bargain', score: 80 };
  const shifted = apply(game, startShift(game));
  const withResume = apply(shifted, settleShift(shifted, fakeReport([kept], [])));
  const result = hireWorker(withResume, kept.id);

  assert.equal(result.ok, false);
  assert.equal(result.reason, 'Hiring Test 302 needs $125 reserved for wages. Cash $50; $0 committed; $75 short.');
});

test('loyalty status bands are display-only labels (handover §12.2)', () => {
  assert.equal(loyaltyStatus(0), 'Customer');
  assert.equal(loyaltyStatus(49), 'Customer');
  assert.equal(loyaltyStatus(50), 'Regular');
  assert.equal(loyaltyStatus(79), 'Regular');
  assert.equal(loyaltyStatus(80), 'Loyal');
  assert.equal(loyaltyStatus(99), 'Loyal');
  assert.equal(loyaltyStatus(100), 'Devoted');
});

test('heat labels name the threshold the meter is in (handover §14.1)', () => {
  assert.equal(heatLabel(0), 'Safe');
  assert.equal(heatLabel(29), 'Safe');
  assert.equal(heatLabel(30), 'Inspection possible');
  assert.equal(heatLabel(59), 'Inspection possible');
  assert.equal(heatLabel(60), 'Inspection likely');
  assert.equal(heatLabel(89), 'Inspection likely');
  assert.equal(heatLabel(90), 'Inspection guaranteed');
  assert.equal(heatLabel(120), 'Inspection guaranteed');
});

test('buying refuses when the till is short or the stock is at the cap', () => {
  const broke = { ...fresh(), money: 3 }; // salt $5, flour $4 — $3 buys neither
  assert.equal(buySalt(broke).ok, false);
  assert.equal(buyFlour(broke).ok, false);
  const saltFull = { ...fresh(), salt: 200 };
  assert.equal(buySalt(saltFull).ok, false);
  const flourFull = { ...fresh(), flourGrams: 25_000 };
  assert.equal(buyFlour(flourFull).ok, false);
});

test('serving refuses with no AP', () => {
  const game = { ...fresh(), ap: 0 };
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  assert.equal(settleOrder(game, order.id, 500, noProc).ok, false);
});

test('three-day loop: serve, end day, repeat — the slice runs', () => {
  let game = fresh();
  for (let day = 1; day <= 3; day++) {
    const order = game.orders.find((o) => o.regularId === 'wesley');
    assert.ok(order);
    game = apply(game, settleOrder(game, order.id, order.targetWeight, noProc));
    game = apply(game, endDay(game, () => 0.5));
  }
  assert.equal(game.day, 4);
  assert.equal(game.ap, 6); // reset each morning
  assert.ok(game.money > 50); // three sales, no buys
  assert.ok(game.ledger.length > 10); // the ledger grew every day
  assert.ok(game.orders.every((o) => o.day === 4 && o.status === 'pending'));
  // Wesley's three services made him a regular by day 3.
  assert.equal(game.services.wesley, 3);
  assert.equal(game.tells.wesley, 2);
});

test('Day 3 → Day 4 preserves daily effects, pending-order penalties, and ledger continuity', () => {
  const worker = {
    id: 401,
    name: 'Day Four Worker',
    skill: 2,
    rate: 5,
    stationedAt: 'leopolds-bakery',
  };
  let game: GameState = {
    ...fresh(),
    day: 3,
    orders: generateOrders(3),
    money: 50,
    ap: 6,
    heat: 20,
    scouted: ['leopolds-bakery'],
    speakerFound: true,
    workers: [worker],
    resumePile: [],
    ledger: [{
      ...initialGameState.ledger[0],
      id: 'd3-1',
      day: 3,
      moneyBefore: 50,
      moneyAfter: 50,
      heatBefore: 20,
      heatAfter: 20,
    }],
  };

  const wesley = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(wesley);
  game = apply(game, settleOrder(game, wesley.id, wesley.targetWeight, noProc));
  assert.equal(game.money, 60);
  assert.equal(game.heat, 21); // first sale: +2, then −1

  const result = endDay(game, () => 0);
  assert.equal(result.ok, true);
  game = apply(game, result);

  assert.equal(game.day, 4);
  assert.equal(game.money, 105); // sale $10 + Leopold $12 + speaker $3 + worker net capped at $30
  assert.equal(game.flourGrams, 12_250); // Day 3 Wesley order is 250 g
  assert.equal(game.ap, 6);
  assert.equal(game.heat, 26); // two missed orders (+6), then end-of-day decay (−1)
  assert.equal(game.resumePile.length, 3); // deterministic minimum daily batch
  assert.equal(game.shiftsToday, 0);
  assert.ok(game.orders.every((o) => o.day === 4 && o.status === 'pending'));
  assert.deepEqual(
    game.orders.map((o) => o.id),
    ['d4-wesley', 'd4-tony', 'd4-nigel'],
  );
  assert.ok(game.daySummary?.some((line) => line.includes("Leopold's Bakery supplied $12")));
  assert.ok(game.daySummary?.some((line) => line.includes('Day 4 begins')));

  assert.deepEqual(
    game.ledger.map((entry) => entry.type),
    ['day-start', 'settle', 'missed-regular', 'missed-regular', 'day-end'],
  );
  assertLedgerChain(game);
});

test('Day 4 transition keeps the inspection branch deterministic and auditable', () => {
  const game: GameState = {
    ...fresh(),
    day: 3,
    orders: fresh().orders.map((order) => ({ ...order, status: 'settled' as const })),
    money: 6,
    heat: 90,
    ledger: [{
      ...initialGameState.ledger[0],
      id: 'd3-1',
      day: 3,
      moneyBefore: 6,
      moneyAfter: 6,
      heatBefore: 90,
      heatAfter: 90,
    }],
  };

  const result = endDay(game, () => 0.99);
  assert.equal(result.ok, true);
  const after = apply(game, result);

  assert.equal(after.day, 4);
  assert.equal(after.money, 0); // the $10 fine is capped at cash on hand
  assert.equal(after.heat, 0); // 90+ heat guarantees the inspection
  assert.equal(after.ledger.filter((entry) => entry.type === 'inspection').length, 1);
  assert.ok(after.daySummary?.some((line) => line.includes('Inspection')));
  assertLedgerChain(after);
});
