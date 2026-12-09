import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ROUTE_STINGS,
  STING_DURATION_MS,
  stingForRoute,
} from './config.ts';

/**
 * Page-transition swipes (9 Dec 2026): the route → Cat/Gaz map is
 * the single source of transition ownership. These tests guard the
 * routes and the quick duration so a later visual change cannot
 * silently reintroduce a slow or unowned transition.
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

test('route → swipe ownership mapping', () => {
  assert.equal(stingForRoute('/map')?.tone, 'gaz');
  assert.equal(stingForRoute('/minigames/flour')?.tone, 'gaz');
  assert.equal(stingForRoute('/minigames/salt')?.tone, 'gaz');
  assert.equal(stingForRoute('/minigames/hiring')?.tone, 'cat');
  assert.equal(stingForRoute('/garage')?.tone, 'cat');
  assert.equal(stingForRoute('/')?.tone, 'gaz');
});

test('aquarium and unknown routes get no sting', () => {
  assert.equal(stingForRoute('/minigames/aquarium'), null);
  assert.equal(stingForRoute('/no-such-route'), null);
  assert.equal(stingForRoute(''), null);
});

test('every mapped swipe has valid ownership and an accessible label', () => {
  for (const [route, sting] of Object.entries(ROUTE_STINGS)) {
    assert.ok(sting.tone === 'cat' || sting.tone === 'gaz', `${route} needs Cat/Gaz ownership`);
    assert.ok(sting.alt.length > 0, `${route} needs alt text`);
  }
});

test('every mapped route is a real app route', () => {
  for (const route of Object.keys(ROUTE_STINGS)) {
    assert.ok(APP_ROUTES.includes(route), `${route} is not an app route`);
  }
});
