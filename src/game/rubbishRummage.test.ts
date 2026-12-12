import test from 'node:test';
import assert from 'node:assert/strict';
import { nextRubbishIndex, rubbishItemsForFind, RUBBISH_ITEMS } from '../components/map/RubbishRummage.tsx';

test('Hard Rubbish rummage has one useful garage find in the authored run', () => {
  assert.equal(RUBBISH_ITEMS.filter((item) => item.useful).length, 1);
  assert.equal(RUBBISH_ITEMS.find((item) => item.useful)?.id, 'speaker');
});

test('Hard Rubbish rummage advances one card and clamps at the end', () => {
  assert.equal(nextRubbishIndex(0), 1);
  assert.equal(nextRubbishIndex(RUBBISH_ITEMS.length - 1), RUBBISH_ITEMS.length);
  assert.equal(nextRubbishIndex(RUBBISH_ITEMS.length + 3), RUBBISH_ITEMS.length);
});

test('Northsbury hard rubbish uses the documented scale as its useful find', () => {
  const items = rubbishItemsForFind('scale');
  assert.equal(items.filter((item) => item.useful).length, 1);
  assert.equal(items.find((item) => item.useful)?.id, 'scale');
});
