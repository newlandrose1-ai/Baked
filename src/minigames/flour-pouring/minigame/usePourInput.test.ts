import assert from 'node:assert/strict';
import test from 'node:test';
import { resolvePointerPressure } from './usePourInput.ts';

test('input pressure: mouse and absent pressure use the neutral fallback', () => {
  assert.equal(resolvePointerPressure('mouse', 1), 0.5);
  assert.equal(resolvePointerPressure('pen', 0), 0.5);
  assert.equal(resolvePointerPressure('touch', Number.NaN), 0.5);
});

test('input pressure: touch and pen values stay normalized to zero through one', () => {
  assert.equal(resolvePointerPressure('pen', 0.18), 0.18);
  assert.equal(resolvePointerPressure('touch', 0.8), 0.8);
  assert.equal(resolvePointerPressure('pen', -2), 0.5);
  assert.equal(resolvePointerPressure('pen', 3), 1);
});
