import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ROUTE_STINGS,
  STING_DURATION_MS,
  stingForRoute,
} from './config.ts';

/**
 * Page-transition stings (9 Dec 2026): the route → sting map is
 * the approved list (docs/OPEN-QUESTIONS.md #15). These tests
 * guard it — a typo in a route or an image path is a sting that
 * never plays (or a wrong one that does), and the mapping is the
 * one place Hamish swaps entries, so it must stay a single data
 * structure, not logic spread through screens.
 */

// Every route the app actually serves that is meant to have a
// sting. The aquarium is deliberately absent: nothing fits yet.
const APP_ROUTES = [
  '/',
 '/garage', '/map',
  '/minigames/aquarium',
  '/minigames/flour', '/minigames/salt', '/minigames/hiring',
];

test('sting duration stays under half a second for fast screen changes', () => {
  assert.equal(STING_DURATION_MS, 420);
  assert.ok(STING_DURATION_MS < 500);
});

test('route → sting mapping', () => {
  assert.equal(stingForRoute('/map')?.image, 'art/stings/dice-rattle.webp');
  assert.equal(stingForRoute('/minigames/flour')?.image, 'art/stings/gaz-welding-blast.webp');
  assert.equal(stingForRoute('/minigames/salt')?.image, 'art/stings/gaz-welding-blast.webp');
  assert.equal(stingForRoute('/minigames/hiring')?.image, 'art/stings/cat-checking-orders.webp');
  assert.equal(stingForRoute('/garage')?.image, 'art/stings/cat-on-phone.webp');
  assert.equal(stingForRoute('/')?.image, 'art/stings/gaz-cat-power-up.webp');
});

test('aquarium and unknown routes get no sting', () => {
  assert.equal(stingForRoute('/minigames/aquarium'), null);
  assert.equal(stingForRoute('/no-such-route'), null);
  assert.equal(stingForRoute(''), null);
});

test('every mapped sting is a WebP under art/stings/ with an alt', () => {
  for (const [route, sting] of Object.entries(ROUTE_STINGS)) {
    assert.ok(
      sting.image.startsWith('art/stings/') && sting.image.endsWith('.webp'),
      `${route} → ${sting.image} must be a WebP under art/stings/`,
    );
    assert.ok(sting.alt.length > 0, `${route} needs alt text`);
  }
});

test('every mapped route is a real app route', () => {
  for (const route of Object.keys(ROUTE_STINGS)) {
    assert.ok(APP_ROUTES.includes(route), `${route} is not an app route`);
  }
});
