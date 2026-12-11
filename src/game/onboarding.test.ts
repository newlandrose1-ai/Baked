import assert from 'node:assert/strict';
import test from 'node:test';
import { BAKE_TIMER_MS, SCOUT_AP } from './config.ts';
import {
  advanceOnboarding,
  currentStep,
  firstBakeGuideLine,
  ONBOARDING_STEPS,
  skipOnboarding,
} from './onboarding.ts';

test('the first-run tour points to the market, map, then Oven in order', () => {
  assert.deepEqual(ONBOARDING_STEPS.map((step) => step.target), ['inventory', 'map', 'oven']);
  assert.match(ONBOARDING_STEPS[1].line, new RegExp(`${SCOUT_AP} AP`));
  assert.match(ONBOARDING_STEPS[2].line, /Start baking/);
  assert.match(ONBOARDING_STEPS[2].line, new RegExp(`${BAKE_TIMER_MS / 1000}-second timer`));
  assert.match(ONBOARDING_STEPS[2].line, /Complete bake/);
});

test('first-bake help follows the two real Oven actions', () => {
  const start = firstBakeGuideLine('start');
  assert.match(start, /Start baking/);
  assert.match(start, new RegExp(`${BAKE_TIMER_MS / 1000}-second timer`));
  assert.match(start, /Complete bake/);

  const completion = firstBakeGuideLine('complete');
  assert.match(completion, /00:00/);
  assert.match(completion, /Complete bake/);
});

test('the walkthrough advances through all three steps and can be skipped', () => {
  let state = { step: 0, done: false };
  assert.equal(currentStep(state)?.id, 'welcome');
  state = advanceOnboarding(state);
  assert.equal(currentStep(state)?.id, 'map');
  state = advanceOnboarding(state);
  assert.equal(currentStep(state)?.id, 'first-order');
  state = advanceOnboarding(state);
  assert.equal(state.done, true);
  assert.equal(currentStep(state), null);
  assert.deepEqual(skipOnboarding(), { step: ONBOARDING_STEPS.length, done: true });
});
