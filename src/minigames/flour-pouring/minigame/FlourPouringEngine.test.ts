import assert from 'node:assert/strict';
import test from 'node:test';
import {
  POUR_MAX_RATE_G_PER_S,
  POUR_RAMP_DOUBLING_MS,
  POUR_START_RATE_G_PER_S,
} from '../../../game/config.ts';
import { FlourPouringEngine } from './FlourPouringEngine.ts';
import type { OrderInput } from './types.ts';

/**
 * Flour pour speed (8 Dec 2026, Hamish: "way too fucking slow —
 * quick, gone too fast, gotta slow down"). The pour starts at
 * POUR_START_RATE and doubles every POUR_RAMP_DOUBLING_MS of
 * continuous hold, capped at POUR_MAX_RATE — so a full hold runs
 * away and overshoots fast, while a short tap pours only a few
 * grams and feathering stays precise. These tests pin that feel
 * with a simulated clock (16 ms ticks, like a 60 fps frame).
 */

const ORDER_500: OrderInput = {
  targetWeight: 500,
  tolerancePercentage: 0.075,
  fixedSalePrice: 18,
  ingredientPerGram: 1.0,
};
const ORDER_250: OrderInput = {
  targetWeight: 250,
  tolerancePercentage: 0.075,
  fixedSalePrice: 10,
  ingredientPerGram: 1.0,
};

// Bible band for a 500 g order: 462.5–537.5 g. For 250 g: 231.25–268.75 g.
const BAND_500 = { min: 462.5, max: 537.5 };
const BAND_250 = { min: 231.25, max: 268.75 };

function makeEngine(order: OrderInput = ORDER_500): FlourPouringEngine {
  return new FlourPouringEngine(
    order,
    [],
    {
      startRateGPerSec: POUR_START_RATE_G_PER_S,
      rampDoublingMs: POUR_RAMP_DOUBLING_MS,
      maxRateGPerSec: POUR_MAX_RATE_G_PER_S,
    },
    {},
    0,
  );
}

/** Hold for `ms` in 16 ms ticks; returns the snapshot of the last tick. */
function holdFor(engine: FlourPouringEngine, ms: number, pressure = 0.5) {
  let snap = null;
  engine.startPour(pressure);
  for (let t = 16; t <= ms; t += 16) {
    snap = engine.tick(0.016, t);
  }
  return snap;
}

test('pour: defaults match the game config (one source of truth)', () => {
  const engine = new FlourPouringEngine(ORDER_500, [], {}, {}, 0);
  assert.equal(engine.baselineFlowRate, POUR_START_RATE_G_PER_S);
  assert.equal(engine.rampDoublingMs, POUR_RAMP_DOUBLING_MS);
  assert.equal(engine.maxRate, POUR_MAX_RATE_G_PER_S);
});

test('pour: starts at the start rate and doubles every ramp interval', () => {
  const engine = makeEngine();
  engine.startPour();
  let snap = engine.tick(0.016, 16);
  assert.ok(
    snap.instantRate >= 55 && snap.instantRate <= 66,
    `rate at the start is ${snap.instantRate} g/s, expected ~${POUR_START_RATE_G_PER_S}`,
  );
  for (let t = 32; t <= 800; t += 16) snap = engine.tick(0.016, t);
  assert.ok(
    snap.instantRate >= 110 && snap.instantRate <= 132,
    `rate after 800 ms is ${snap.instantRate} g/s, expected ~2× the start rate`,
  );
  for (let t = 816; t <= 1600; t += 16) snap = engine.tick(0.016, t);
  assert.ok(
    snap.instantRate >= 225 && snap.instantRate <= 260,
    `rate after 1600 ms is ${snap.instantRate} g/s, expected ~4× the start rate`,
  );
});

test('pour: firmer pressure produces a much faster stream than a feather-light press', () => {
  const soft = makeEngine();
  const firm = makeEngine();
  soft.startPour(0.12);
  firm.startPour(0.92);
  const softSnap = soft.tick(0.1, 100);
  const firmSnap = firm.tick(0.1, 100);
  assert.ok(
    firmSnap.actualWeight > softSnap.actualWeight * 2,
    `firm press poured ${firmSnap.actualWeight.toFixed(1)} g versus ${softSnap.actualWeight.toFixed(1)} g for a soft press`,
  );
  assert.ok(firmSnap.instantRate > softSnap.instantRate * 2);
});

test('pour: a longer hold keeps accelerating even at the same pressure', () => {
  const shortHold = makeEngine();
  const longHold = makeEngine();
  const shortSnap = holdFor(shortHold, 120, 0.5);
  const longSnap = holdFor(longHold, 1100, 0.5);
  assert.ok(shortSnap && longSnap);
  assert.ok(longSnap.actualWeight > shortSnap.actualWeight * 4);
  assert.ok(longSnap.instantRate > shortSnap.instantRate * 2);
});

test('pour: increasing pressure during a hold immediately accelerates the stream', () => {
  const engine = makeEngine();
  engine.startPour(0.12);
  const feathered = engine.tick(0.2, 200);
  engine.setPourPressure(0.95);
  const pressed = engine.tick(0.1, 300);
  assert.ok(pressed.instantRate > feathered.instantRate * 2);
  assert.ok(pressed.actualWeight > feathered.actualWeight);
});

test('pour: releasing resets the acceleration for the next careful tap', () => {
  const engine = makeEngine();
  engine.startPour(1);
  engine.tick(0.6, 600);
  engine.stopPour();
  engine.startPour(0.5);
  const nextTap = engine.tick(0.016, 616);
  assert.ok(
    nextTap.instantRate >= 55 && nextTap.instantRate <= 66,
    `next tap restarted at ${nextTap.instantRate} g/s instead of the slow start rate`,
  );
});

test('pour: a full hold on a 500 g order blows past the band top in ~2–3 s', () => {
  const engine = makeEngine();
  engine.startPour();
  let crossedAt: number | null = null;
  for (let t = 16; t <= 4000; t += 16) {
    const snap = engine.tick(0.016, t);
    if (crossedAt === null && snap.actualWeight > BAND_500.max) crossedAt = t / 1000;
  }
  assert.ok(crossedAt !== null, 'a 4 s hold never crossed the band top');
  assert.ok(
    crossedAt >= 2.0 && crossedAt <= 3.0,
    `a full hold crossed the band top at ${crossedAt} s — it must run away in ~2–3 s`,
  );
});

test('pour: a ~100 ms tap pours only a few grams', () => {
  const engine = makeEngine();
  engine.startPour();
  engine.tick(0.1, 100);
  engine.stopPour();
  const poured = engine.getActualWeight();
  assert.ok(poured > 0, 'a tap poured nothing');
  assert.ok(poured < 15, `a 100 ms tap poured ${poured.toFixed(1)} g — feathering needs small taps`);
});

test('pour: feathering with short taps can land in the band', () => {
  const engine = makeEngine();
  let now = 0;
  let taps = 0;
  // ~100 ms taps with a short gap — each starts back at the slow
  // start rate, so the weight walks up in ~6 g steps.
  while (engine.getActualWeight() < BAND_500.min && taps < 200) {
    engine.startPour();
    now += 100;
    engine.tick(0.1, now);
    engine.stopPour();
    now += 50;
    taps++;
  }
  const poured = engine.getActualWeight();
  assert.ok(
    poured >= BAND_500.min && poured <= BAND_500.max,
    `feathering landed at ${poured.toFixed(1)} g after ${taps} taps — it must be able to stop inside the band`,
  );
});

test('pour: the rate is capped at the max, however long the hold', () => {
  const engine = makeEngine();
  const snap = holdFor(engine, 5000, 1);
  assert.ok(snap !== null);
  assert.ok(snap.instantRate <= POUR_MAX_RATE_G_PER_S, `rate ${snap.instantRate} g/s exceeds the cap`);
  assert.ok(
    snap.instantRate >= POUR_MAX_RATE_G_PER_S - 10,
    `rate ${snap.instantRate} g/s never reached the cap on a 5 s hold`,
  );
});

test('pour: Shaky Hands cannot exceed the hard flow-rate cap', () => {
  const engine = new FlourPouringEngine(
    ORDER_500,
    ['ShakyHands'],
    {
      startRateGPerSec: POUR_START_RATE_G_PER_S,
      rampDoublingMs: POUR_RAMP_DOUBLING_MS,
      maxRateGPerSec: POUR_MAX_RATE_G_PER_S,
    },
    {},
    0,
  );
  const snap = holdFor(engine, 5000, 1);
  assert.ok(snap !== null);
  assert.ok(snap.instantRate <= POUR_MAX_RATE_G_PER_S, `noisy rate ${snap.instantRate} g/s exceeds the cap`);
});

test('pour: a hold on a 250 g order enters the band in under 2 s', () => {
  const engine = makeEngine(ORDER_250);
  engine.startPour();
  let enteredAt: number | null = null;
  for (let t = 16; t <= 4000; t += 16) {
    const snap = engine.tick(0.016, t);
    if (enteredAt === null && snap.actualWeight >= BAND_250.min) enteredAt = t / 1000;
  }
  assert.ok(enteredAt !== null, 'a 4 s hold never reached the 250 g band');
  assert.ok(
    enteredAt >= 1.5 && enteredAt <= 2.0,
    `a hold entered the 250 g band at ${enteredAt} s`,
  );
});
