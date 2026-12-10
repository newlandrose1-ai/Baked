import assert from 'node:assert/strict';
import test from 'node:test';
import { routeTransitionForChange } from './page-transition.ts';

const route = (pathname: string, search = '') => ({ pathname, search });

test('ordinary mapped screen changes use the channel-swap transition', () => {
  assert.deepEqual(routeTransitionForChange(route('/garage'), route('/minigames/hiring')), { kind: 'channel-swap' });
  assert.deepEqual(routeTransitionForChange(route('/minigames/flour'), route('/garage')), { kind: 'channel-swap' });
  assert.deepEqual(routeTransitionForChange(route('/minigames/salt'), route('/')), { kind: 'channel-swap' });
});

test('map scouting routes retain their existing Gaz-owned sting instead of channel swapping', () => {
  assert.deepEqual(routeTransitionForChange(route('/garage'), route('/map')), {
    kind: 'route-sting',
    sting: { tone: 'gaz', alt: 'Gaz action swipe' },
  });
  assert.equal(routeTransitionForChange(route('/map'), route('/garage'))?.kind, 'route-sting');
});

test('regular order-service routes retain their existing transition instead of channel swapping', () => {
  assert.equal(routeTransitionForChange(route('/garage'), route('/minigames/flour', '?order=loaf-1'))?.kind, 'route-sting');
  assert.deepEqual(routeTransitionForChange(route('/minigames/salt', '?order=salt-2'), route('/garage')), {
    kind: 'route-sting',
    sting: { tone: 'cat', alt: 'Cat action swipe' },
  });
});

test('the first customer reveal remains unoverlaid', () => {
  assert.equal(
    routeTransitionForChange(route('/garage'), route('/minigames/flour', '?order=first'), { firstCustomerOrder: true }),
    null,
  );
});

test('the title-to-garage roller-door transition and unmapped aquarium route are untouched', () => {
  assert.equal(routeTransitionForChange(route('/'), route('/garage')), null);
  assert.equal(routeTransitionForChange(route('/garage'), route('/minigames/aquarium')), null);
});
