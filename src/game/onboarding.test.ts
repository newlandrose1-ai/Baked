import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceOnboarding, currentStep, ONBOARDING_STEPS } from './onboarding.ts';

test('onboarding keeps the first-order step after the map step advances', () => {
  const afterInventory = advanceOnboarding({ step: 0, done: false });
  const afterMap = advanceOnboarding(afterInventory);

  assert.equal(afterMap.done, false);
  assert.equal(afterMap.step, 2);
  assert.equal(currentStep(afterMap)?.id, 'first-order');
  assert.equal(currentStep(afterMap)?.target, 'oven');
});

test('onboarding completes only after the first-order step', () => {
  const final = advanceOnboarding({ step: ONBOARDING_STEPS.length - 1, done: false });

  assert.equal(final.done, true);
  assert.equal(currentStep(final), null);
});
