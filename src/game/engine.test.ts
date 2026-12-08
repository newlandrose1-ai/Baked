import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buyFlour,
  buySalt,
  endDay,
  hireWorker,
  keepResumes,
  settleOrder,
  scoutLocation,
  stationWorker,
} from './engine.ts';
import { generateOrders, initialGameState } from './store.ts';
import type { ActionResult, GameState } from './store.ts';
import type { KeptRecruit } from '../minigames/hiring-pile/types.ts';

// The engine is pure over GameState: actions take a state and return
// a patch. These tests drive it without the store or a browser.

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

const noProc = () => 0.99; // never triggers Wesley's 30% or the 50% under-green accept
const alwaysProc = () => 0.01; // always triggers them

test('day 1 starts with the bible kit and one order per starting regular', () => {
  const game = fresh();
  assert.equal(game.money, 50);
  assert.equal(game.salt, 30);
  assert.equal(game.flourGrams, 12_500);
  assert.equal(game.ap, 10);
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
  assert.equal(after.ap, 9);
  assert.equal(after.loyalty.wesley, 12);
  assert.equal(after.services.wesley, 1);
  assert.equal(after.tells.wesley, 1);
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
  assert.equal(after.ap, 8); // Tony costs 2 AP
  assert.equal(after.loyalty.tony, 2);
  assert.equal(after.orders.find((o) => o.id === order.id)?.outcome, 'overfilled');
});

test('in-band undercut pays full price for Wesley, loyalty less than a perfect pour', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'wesley');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, 480, noProc));
  assert.equal(after.money, 68);
  assert.equal(after.loyalty.wesley, 4);
  assert.equal(after.orders.find((o) => o.id === order.id)?.outcome, 'undercut');
});

test('Nigel underpays for an in-band undercut', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'nigel');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, 28, noProc));
  assert.equal(after.money, 50 + 11); // round(12 * 28/30)
  assert.equal(after.salt, 2);
  assert.equal(after.orders.find((o) => o.id === order.id)?.outcome, 'undercut');
});

test('below the green band the customer may reject: no sale, loyalty hit, stock still consumed', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'nigel');
  assert.ok(order);
  const result = settleOrder(game, order.id, 20, noProc);
  assert.equal(result.ok, true);
  const after = apply(game, result);
  assert.equal(after.money, 50);
  assert.equal(after.salt, 10);
  assert.equal(after.loyalty.nigel, 0); // clamped at 0
  const settled = after.orders.find((o) => o.id === order.id);
  assert.equal(settled?.status, 'rejected');
  assert.equal(settled?.outcome, 'under-rejected');
});

test('below the green band the customer may accept, underpaying by weight', () => {
  const game = fresh();
  const order = game.orders.find((o) => o.regularId === 'nigel');
  assert.ok(order);
  const after = apply(game, settleOrder(game, order.id, 20, alwaysProc));
  assert.equal(after.money, 50 + 8); // round(12 * 20/30)
  assert.equal(after.orders.find((o) => o.id === order.id)?.outcome, 'under-accepted');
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
  assert.equal(after.ap, 8);
  assert.deepEqual(after.scouted, ['leopolds-bakery']);
  assert.equal(scoutLocation(after, 'leopolds-bakery').ok, false);
  const broke = { ...fresh(), ap: 1 };
  assert.equal(scoutLocation(broke, 'leopolds-bakery').ok, false);
});

test('endDay collects Leopold supply, refreshes AP and orders, and moves regulars', () => {
  let game = apply(fresh(), scoutLocation(fresh(), 'leopolds-bakery'));
  assert.equal(game.money, 50);
  game = apply(game, endDay(game, () => 0));
  assert.equal(game.day, 2);
  assert.equal(game.money, 62); // 50 + 12 supply
  assert.equal(game.ap, 10);
  assert.equal(game.orders.length, 3);
  assert.ok(game.orders.every((o) => o.day === 2));
  assert.ok(game.daySummary?.some((l) => l.includes("Leopold's Bakery")));
});

test('hiring costs the first day wage and stationing needs a scouted node', () => {
  const resume: KeptRecruit = {
    id: 7,
    name: 'Marlene K.',
    role: 'Line cook',
    skill: 3,
    rate: 20,
    fair: 22,
    verdict: 'bargain',
    score: 80,
  };
  let game = apply(fresh(), keepResumes(fresh(), [resume]));
  assert.equal(game.keptResumes.length, 1);
  game = apply(game, hireWorker(game, 7));
  assert.equal(game.money, 30);
  assert.equal(game.workers.length, 1);
  assert.equal(game.keptResumes.length, 0);
  // Cannot station at an unscouted location.
  assert.equal(stationWorker(game, 7, 'leopolds-bakery').ok, false);
  game = apply(game, scoutLocation(game, 'leopolds-bakery'));
  const stationed = apply(game, stationWorker(game, 7, 'leopolds-bakery'));
  assert.equal(stationed.workers[0].stationedAt, 'leopolds-bakery');
  // Overnight: Leopold's supply +$12, worker output 3 * $6 = $18,
  // wage $20 — net -$2 from the worker.
  const next = apply(stationed, endDay(stationed, () => 0));
  assert.equal(next.money, 30 + 12 - 2);
});
