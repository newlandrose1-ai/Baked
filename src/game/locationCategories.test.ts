import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCATION_CATEGORY_META, LOCATIONS } from './config.ts';

test('every map location has a defined category language', () => {
  assert.equal(LOCATIONS.length, 13);
  for (const location of LOCATIONS) {
    assert.ok(LOCATION_CATEGORY_META[location.category], `${location.id} has no category metadata`);
  }
});

test('hard rubbish and daily harvest use distinct categories', () => {
  assert.equal(LOCATIONS.find((location) => location.id === 'hard-rubbish-01')?.category, 'hard-rubbish');
  assert.equal(LOCATIONS.find((location) => location.id === 'leopolds-bakery')?.category, 'daily-harvest');
});

test('Northsbury registers one node for each requested gameplay role', () => {
  const northsbury = LOCATIONS.filter((location) => location.area === 'northsbury');
  assert.equal(northsbury.length, 5);
  assert.deepEqual(
    northsbury.map((location) => location.category).sort(),
    ['daily-harvest', 'hard-rubbish', 'landmark', 'passive-resource', 'hiring'].sort(),
  );
});
