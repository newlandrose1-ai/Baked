import assert from 'node:assert/strict';
import test from 'node:test';
import { WAR_ROOM_HOTSPOTS, type WarRoomHotspotId } from './config.ts';

/**
 * War-room hotspots (8 Dec 2026): the garage menu is the
 * war-table image with % hotspots. These tests guard the
 * geometry the interaction depends on — a hotspot that is too
 * small, off the image, or overlapping another one is a dead
 * tap on a phone, and the table has no other navigation.
 */

const IDS = Object.keys(WAR_ROOM_HOTSPOTS) as WarRoomHotspotId[];

// The table image is 16:9. At 360 px phone width it renders
// 360×202.5 px, so a 44 px tap target needs w ≥ 12.22% and
// h ≥ 21.73% of the surface.
const PHONE_W = 360;
const PHONE_H = (PHONE_W * 9) / 16;
const MIN_PX = 44;

test('war room: all seven hotspots exist with a label and a destination', () => {
  assert.deepEqual([...IDS].sort(), [
    'aquarium',
    'collectibles',
    'desk',
    'map',
    'menu',
    'oven',
    'shop',
  ]);
  for (const id of IDS) {
    const hot = WAR_ROOM_HOTSPOTS[id];
    assert.ok(hot.label.length > 0, `${id} needs a label`);
    if (hot.dest.kind === 'route') {
      assert.ok(hot.dest.to.startsWith('/'), `${id} route must start with /`);
    } else {
      assert.ok(
        ['oven', 'wholesaler', 'rubbish', 'desk'].includes(hot.dest.panel),
        `${id} panel must be a known sheet`,
      );
    }
  }
});

test('war room: every hotspot covers the required destinations', () => {
  const routes = IDS.filter((id) => WAR_ROOM_HOTSPOTS[id].dest.kind === 'route').map(
    (id) => (WAR_ROOM_HOTSPOTS[id].dest as { to: string }).to,
  );
  const panels = IDS.filter((id) => WAR_ROOM_HOTSPOTS[id].dest.kind === 'panel').map(
    (id) => (WAR_ROOM_HOTSPOTS[id].dest as { panel: string }).panel,
  );
  // Hamish's named destinations: oven, map, fish tanks, shop,
  // main menu, collectibles — plus the Desk sheet.
  assert.ok(routes.includes('/map'), 'map route missing');
  assert.ok(routes.includes('/minigames/aquarium'), 'aquarium route missing');
  assert.ok(routes.includes('/'), 'main menu route missing');
  assert.ok(panels.includes('oven'), 'oven panel missing');
  assert.ok(panels.includes('wholesaler'), 'shop panel missing');
  assert.ok(panels.includes('rubbish'), 'collectibles panel missing');
  assert.ok(panels.includes('desk'), 'desk panel missing');
});

test('war room: every hotspot rect is at least a 44 px tap target at 360 px wide', () => {
  for (const id of IDS) {
    const r = WAR_ROOM_HOTSPOTS[id];
    const wPx = (r.w / 100) * PHONE_W;
    const hPx = (r.h / 100) * PHONE_H;
    assert.ok(wPx >= MIN_PX, `${id} is ${wPx.toFixed(1)} px wide — under 44 px`);
    assert.ok(hPx >= MIN_PX, `${id} is ${hPx.toFixed(1)} px tall — under 44 px`);
  }
});

test('war room: every hotspot rect sits inside the image', () => {
  for (const id of IDS) {
    const r = WAR_ROOM_HOTSPOTS[id];
    assert.ok(r.x >= 0 && r.y >= 0, `${id} starts off the image`);
    assert.ok(r.x + r.w <= 100, `${id} runs past the right edge`);
    assert.ok(r.y + r.h <= 100, `${id} runs past the bottom edge`);
  }
});

test('war room: no two hotspot rects overlap', () => {
  const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (let i = 0; i < IDS.length; i++) {
    for (let j = i + 1; j < IDS.length; j++) {
      assert.ok(
        !overlap(WAR_ROOM_HOTSPOTS[IDS[i]], WAR_ROOM_HOTSPOTS[IDS[j]]),
        `${IDS[i]} overlaps ${IDS[j]} — a tap there would be ambiguous`,
      );
    }
  }
});
