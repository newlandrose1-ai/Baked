import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HOME_BASE_MAP,
  LOCATIONS,
  MAP_AREA_BOUNDS,
  MAP_PIN_CLEARANCE_PX,
  MAP_PIN_HALF_WIDTH_PX,
  MAP_SURFACE_MIN_WIDTH_PX,
  NORTH_REGION_DRAFT_LAYOUT,
  NORTH_REGION_DRAFT_LOCATIONS,
  WAR_ROOM_HOTSPOTS,
  WAR_ROOM_SURFACE_MIN_WIDTH_PX,
  WAR_ROOM_ZOOM_SCALE,
  mapInitialScrollLeft,
  warRoomHotspotCenter,
  type WarRoomHotspotId,
} from './config.ts';

/**
 * War-room hotspots (8 Dec 2026): the garage menu is the
 * war-table image with % hotspots. These tests guard the
 * geometry the interaction depends on — a hotspot that is too
 * small, off the image, or overlapping another one is a dead
 * tap on a phone, and the table has no other navigation.
 */

const IDS = Object.keys(WAR_ROOM_HOTSPOTS) as WarRoomHotspotId[];

// The table image is 16:9. The surface renders at least
// WAR_ROOM_SURFACE_MIN_WIDTH_PX wide (600 px) inside a pannable
// window, so at 360 px phone width it renders 600×337.5 px — a
// 44 px tap target needs w ≥ 7.33% and h ≥ 13.04% of the
// surface. The test computes against the minimum surface size,
// so it holds whenever the surface is wider too.
const SURFACE_W = WAR_ROOM_SURFACE_MIN_WIDTH_PX;
const SURFACE_H = (SURFACE_W * 9) / 16;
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

test('war room: every hotspot rect is at least a 44 px tap target on the hero surface', () => {
  for (const id of IDS) {
    const r = WAR_ROOM_HOTSPOTS[id];
    const wPx = (r.w / 100) * SURFACE_W;
    const hPx = (r.h / 100) * SURFACE_H;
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

test('war room: the surface is a hero — at least 1.5× the old full-width render', () => {
  // The old garage showed the whole image at 360 px wide (a tiny
  // postcard). The hero surface must be meaningfully bigger.
  assert.ok(
    WAR_ROOM_SURFACE_MIN_WIDTH_PX >= 540,
    `surface ${WAR_ROOM_SURFACE_MIN_WIDTH_PX} px is barely bigger than the 360 px postcard`,
  );
});

test('war room: the hover zoom is slight — a lean in, not a jump', () => {
  assert.ok(WAR_ROOM_ZOOM_SCALE > 1, 'the zoom must actually zoom');
  assert.ok(
    WAR_ROOM_ZOOM_SCALE <= 1.25,
    `zoom ${WAR_ROOM_ZOOM_SCALE}× is too much for a slight lean-in`,
  );
});

test('war room: every hotspot centre is inside the image (the zoom leans toward it)', () => {
  for (const id of IDS) {
    const c = warRoomHotspotCenter(id);
    assert.ok(c.x > 0 && c.x < 100, `${id} centre x=${c.x} is off the image`);
    assert.ok(c.y > 0 && c.y < 100, `${id} centre y=${c.y} is off the image`);
    // The centre is the rect's middle by definition — but check
    // the helper against the rect, not just the range.
    const r = WAR_ROOM_HOTSPOTS[id];
    assert.equal(c.x, r.x + r.w / 2, `${id} centre x is not the rect middle`);
    assert.equal(c.y, r.y + r.h / 2, `${id} centre y is not the rect middle`);
  }
});

test('map: the surface opens zoomed in, centred on Home Base', () => {
  assert.ok(
    MAP_SURFACE_MIN_WIDTH_PX >= 800,
    `map surface ${MAP_SURFACE_MIN_WIDTH_PX} px is still a postcard`,
  );
  // 900 px surface, Home Base (x 50%) at 450 px. The framing
  // picks the offset nearest true centre that leaves Recruit
  // fully inside with clearance and no pin half-cut by either
  // edge. The tighter West/South-Land clusters change the
  // nearest valid offsets at narrow widths.
  assert.equal(mapInitialScrollLeft(900, 320), 231);
  assert.equal(mapInitialScrollLeft(900, 360), 231);
  assert.equal(mapInitialScrollLeft(900, 390), 218);
  assert.equal(mapInitialScrollLeft(900, 430), 150);
  assert.equal(mapInitialScrollLeft(900, 540), 150);
  assert.equal(mapInitialScrollLeft(900, 768), 66);
  const homeBasePx = (HOME_BASE_MAP.x / 100) * 900;
  const scrollLeft = mapInitialScrollLeft(900, 360);
  assert.ok(
    homeBasePx >= scrollLeft && homeBasePx <= scrollLeft + 360,
    'Home Base is not in the initial window',
  );
  // A window wider than the surface can never scroll negative.
  assert.equal(mapInitialScrollLeft(900, 1200), 0);
});

test('map: initial framing never half-cuts a pin, at any width', () => {
  // The surface is min-width 900 px, so its scroll width is
  // max(900, window) — the same geometry the map renders.
  for (const width of [320, 360, 390, 430, 480, 540, 640, 768, 900, 1024, 1200]) {
    const scrollWidth = Math.max(MAP_SURFACE_MIN_WIDTH_PX, width);
    const scroll = mapInitialScrollLeft(scrollWidth, width);
    const homePx = (HOME_BASE_MAP.x / 100) * scrollWidth;
    assert.ok(
      scroll <= homePx && homePx <= scroll + width,
      `Home Base is not in the initial window at ${width} px`,
    );
    for (const loc of LOCATIONS) {
      const centre = (loc.map.x / 100) * scrollWidth;
      const left = centre - MAP_PIN_HALF_WIDTH_PX;
      const right = centre + MAP_PIN_HALF_WIDTH_PX;
      const fullyIn =
        left >= scroll + MAP_PIN_CLEARANCE_PX && right <= scroll + width - MAP_PIN_CLEARANCE_PX;
      const fullyOut = right <= scroll || left >= scroll + width;
      assert.ok(
        fullyIn || fullyOut,
        `${loc.id} is half-cut at ${width} px (scroll ${scroll}, pin ${left}–${right})`,
      );
      if (loc.id === 'recruit-location') {
        assert.ok(
          fullyIn,
          `Recruit is not fully visible at ${width} px (scroll ${scroll})`,
        );
      }
    }
  }
});

test('map: every node stays inside its documented neighbourhood bounds', () => {
  for (const loc of LOCATIONS) {
    const bounds = MAP_AREA_BOUNDS[loc.area];
    assert.ok(loc.map.x >= bounds.left && loc.map.x <= bounds.right, `${loc.id} x=${loc.map.x} is outside ${loc.area} bounds ${bounds.left}–${bounds.right}`);
    assert.ok(loc.map.y >= bounds.top && loc.map.y <= bounds.bottom, `${loc.id} y=${loc.map.y} is outside ${loc.area} bounds ${bounds.top}–${bounds.bottom}`);
  }

  assert.ok(MAP_AREA_BOUNDS.west.right < MAP_AREA_BOUNDS.south.left, 'West and South-Land placement fields must stay separated');
});

test('map: all planned neighbourhood boundaries are valid and non-overlapping', () => {
  const entries = Object.entries(MAP_AREA_BOUNDS);
  for (const [area, bounds] of entries) {
    assert.ok(bounds.left >= 0 && bounds.right <= 100, `${area} x bounds must stay inside the map`);
    assert.ok(bounds.top >= 0 && bounds.bottom <= 100, `${area} y bounds must stay inside the map`);
    assert.ok(bounds.left < bounds.right, `${area} must have positive width`);
    assert.ok(bounds.top < bounds.bottom, `${area} must have positive height`);
  }

  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      const [leftName, left] = entries[i];
      const [rightName, right] = entries[j];
      const overlaps = left.left < right.right && left.right > right.left && left.top < right.bottom && left.bottom > right.top;
      assert.equal(overlaps, false, `${leftName} and ${rightName} neighbourhood bounds overlap`);
    }
  }
});

test('map: North draft nodes follow their layout order and stay inactive', () => {
  const draftIds = NORTH_REGION_DRAFT_LOCATIONS.map((location) => location.id);
  assert.deepEqual(draftIds, [...NORTH_REGION_DRAFT_LAYOUT.nodeOrder]);
  assert.equal(new Set(draftIds).size, draftIds.length, 'North draft node ids must be unique');
  assert.equal(NORTH_REGION_DRAFT_LAYOUT.area, 'north');
  assert.deepEqual(NORTH_REGION_DRAFT_LAYOUT.bounds, MAP_AREA_BOUNDS.north);

  for (const node of NORTH_REGION_DRAFT_LOCATIONS) {
    const bounds = MAP_AREA_BOUNDS.north;
    assert.equal(node.area, 'north');
    assert.ok(node.map.x >= bounds.left && node.map.x <= bounds.right, `${node.id} is outside North x bounds`);
    assert.ok(node.map.y >= bounds.top && node.map.y <= bounds.bottom, `${node.id} is outside North y bounds`);
    assert.equal(LOCATIONS.some((location) => location.id === node.id), false, `${node.id} must remain draft-only`);
  }
});
