import assert from 'node:assert/strict';
import test from 'node:test';
import { portraitUrls } from '../lib/map/portraits.ts';

/**
 * Map portraits: every starting regular (Wesley, Tony, Nigel)
 * must have a portrait entry keyed by regular id. The map renders
 * initials when a portrait is missing, so a missing entry fails
 * silently — this test makes it loud. Tony and Nigel were wired
 * 9 Dec 2026 from their supplied sheets; see
 * src/lib/map/portraits.ts for the measured crops.
 */
test('every starting regular has a portrait', () => {
  for (const id of ['wesley', 'tony', 'nigel']) {
    assert.ok(portraitUrls[id], `missing portrait for ${id}`);
    assert.match(portraitUrls[id], /^\/art\/characters\/[a-z]+-default\.webp$/);
  }
});
