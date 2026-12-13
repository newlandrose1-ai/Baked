import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HOME_BASE_MAP, LOCATION_CATEGORY_META, LOCATIONS, MAP_SURFACE_MIN_WIDTH_PX, REGULARS, mapAreaInitialScrollLeft, type LocationDef } from '../../game/config.ts';
import { asset } from '../../lib/asset.ts';
import { uiSfx } from '../../lib/ui-sfx.ts';
import type { GameState } from '../../game/store.ts';
import { portraitUrls } from '../../lib/map/portraits.ts';
import { NodeGlyph } from './NodeGlyph.tsx';

/**
 * DrawnMap — the supplied hand-drawn map as the actual map surface.
 *
 * The art (public/art/map.webp, 1280×853) is a parchment town with a
 * river, houses and a bakery with a bread icon at bottom-centre.
 * Nodes sit on it as pins at the % coordinates in config
 * (`LocationDef.map`, TUNABLE). Red string (SVG) runs from Home
 * Base to each claimed node, echoing the art's red pins and string.
 *
 * Mobile-first: the first view is the whole patch, fitted to the
 * viewport so players understand the territory layout immediately.
 * Tapping The West or South-Land then expands that territory into a
 * readable, horizontally pannable view; the page never scrolls sideways.
 * The card list in TerritoryMap stays as the accessible fallback:
 * every action on a pin is also on its card, and pins are real
 * buttons with labels. Unscouted nodes show as dimmed "?" pins —
 * no free reveal beyond what the board already lists.
 */

const REGULAR_META: Record<string, { name: string; initial: string }> = {
  wesley: { name: 'Wesley', initial: 'W' },
  tony: { name: 'Tony', initial: 'T' },
  nigel: { name: 'Nigel', initial: 'N' },
};

function RegularMarker({ regularId, onOpen }: { regularId: string; onOpen: () => void }) {
  const meta = REGULAR_META[regularId] ?? { name: regularId, initial: '?' };
  const portrait = portraitUrls[regularId];
  return (
    <button
      type="button"
      className="flex h-10 min-w-10 items-center justify-center gap-1 rounded-full border-2 border-[#f6ead5] bg-[#241a12] px-1 text-[11px] font-bold text-[#f6ead5] shadow transition-transform hover:scale-110 focus-visible:scale-110 active:scale-95"
      title={`${meta.name} is here — tap to open this node`}
      aria-label={`${meta.name} is here — tap to open this node`}
      onClick={onOpen}
    >
      {portrait ? (
        <img src={portrait} alt="" className="h-7 w-7 rounded-full object-cover" />
      ) : (
        meta.initial
      )}
      <span className="sr-only">Regular token</span>
    </button>
  );
}

export function DrawnMap({
  game,
  selectedId,
  onOpen,
  focusArea,
  onFocusArea,
}: {
  game: GameState;
  selectedId: string | null;
  onOpen: (id: string) => void;
  focusArea: LocationDef['area'] | null;
  onFocusArea: (area: LocationDef['area'] | null) => void;
}) {
  const nav = useNavigate();
  const claimed = LOCATIONS.filter((l) => game.scouted.includes(l.id));
  const activeContacts = game.orders.filter((order) => order.status === 'pending').length;
  const controlled = focusArea
    ? claimed.filter((location) => location.area === focusArea).length
    : claimed.length;
  const visibleLocations = focusArea
    ? LOCATIONS.filter((location) => location.area === focusArea).length
    : LOCATIONS.length;
  const [hoverArea, setHoverArea] = useState<LocationDef['area'] | null>(null);

  // The overview fits the full patch. An expanded territory opens
  // centred on its own locations, or on a deep-linked node when one
  // is selected (?node=<id> from the Garage's order links).
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // Last scrollLeft we set ourselves, so a resize/rotation only
  // re-frames when the player hasn't panned away themselves.
  const lastAppliedRef = useRef<number | null>(null);
  const userPannedRef = useRef(false);
  // Edge-fade state: the fades mark the pannable window and hide
  // at each end (9 Dec 2026 mobile-format pass — 4 of 8 pins sit
  // off-screen at open with no cue to pan).
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const frameFor = (el: HTMLDivElement): number => {
    if (!focusArea) return 0;
    const target = selectedId ? LOCATIONS.find((l) => l.id === selectedId) : null;
    if (target) {
      const x = (target.map.x / 100) * el.scrollWidth;
      return Math.max(0, Math.min(el.scrollWidth - el.clientWidth, x - el.clientWidth / 2));
    }
    return mapAreaInitialScrollLeft(focusArea, el.scrollWidth, el.clientWidth);
  };

  const updateEdges = () => {
    const el = scrollRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = frameFor(el);
    lastAppliedRef.current = el.scrollLeft;
    updateEdges();
    const onResize = () => {
      if (userPannedRef.current) {
        updateEdges();
        return;
      }
      el.scrollLeft = frameFor(el);
      lastAppliedRef.current = el.scrollLeft;
      updateEdges();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // Mount-only framing: selectedId is the arrival deep link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusArea]);

  const focusLabel = focusArea === 'north' ? 'North' : focusArea === 'west' ? 'The West' : focusArea === 'south' ? 'South-Land' : null;

  return (
    <figure className={`mt-3 ${focusArea ? 'map-is-focused' : 'map-is-overview'}`} data-testid="drawn-map">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p className="field-map-title font-serif-baked text-lg font-bold text-[#fbe6cc]">{focusLabel ? `SECTOR / ${focusLabel}` : 'ALL SECTORS'}</p>
          <p className="field-map-subtitle text-xs text-[#b8aa95]">{focusLabel ? 'Operational view · all known locations' : 'Recon overview · select a sector to expand it'}</p>
        </div>
        {focusArea && (
          <button
            type="button"
            onClick={() => {
              uiSfx.mapZoom('out');
              onFocusArea(null);
            }}
            className="btn-ghost min-h-[44px] shrink-0 px-3 text-sm"
          >
            ← Whole map
          </button>
        )}
      </div>
      <div className="field-map-readout" aria-label="Tactical map intelligence">
        <span><b>CONTROL</b> {String(controlled).padStart(2, '0')}/{String(visibleLocations).padStart(2, '0')}</span>
        <span><b>CONTACTS</b> {String(activeContacts).padStart(2, '0')}</span>
        <span><b>ROUTES</b> {String(claimed.length).padStart(2, '0')} ACTIVE</span>
      </div>
      {/* 9 Dec 2026 mobile-format pass: the -mx-3 bleed moved to
          this wrapper so the edge fades can sit on the window
          itself, inside the scroll area's box. */}
      <div className="relative -mx-3 sm:mx-0">
      <div
        ref={scrollRef}
        className={`relative overflow-y-hidden rounded-none border-y-2 border-[#4c3420] sm:rounded-xl ${focusArea ? 'map-scroll-window overflow-x-auto' : 'map-overview-window overflow-x-hidden'}`}
        // Focused neighbourhoods have a deliberate horizontal pan.
        // The whole-map overview fills its window, so vertical swipes
        // must reach the register below instead of being intercepted.
        style={{ scrollbarWidth: 'thin', touchAction: focusArea ? 'pan-x' : 'pan-y', overscrollBehaviorX: focusArea ? 'contain' : 'auto' }}
        tabIndex={0}
        aria-label={focusArea ? `Map of Pane De-Casey — ${focusLabel} section — drag sideways to pan` : 'Map overview of Pane De-Casey — tap a neighbourhood or swipe vertically to browse the register'}
        onScroll={() => {
          const el = scrollRef.current;
          if (!el) return;
          if (lastAppliedRef.current !== null && Math.abs(el.scrollLeft - lastAppliedRef.current) > 4) {
            userPannedRef.current = true;
          }
          updateEdges();
        }}
      >
        <div
          className={`map-surface relative aspect-[1280/853] ${focusArea ? `map-surface--${focusArea}` : 'map-surface--overview'}`}
          style={{
            width: focusArea ? `${MAP_SURFACE_MIN_WIDTH_PX}px` : '100%',
            minWidth: focusArea ? MAP_SURFACE_MIN_WIDTH_PX : undefined,
          }}
        >
          <img
            src={asset('/art/map.webp')}
            alt="Hand-drawn map of Pane De-Casey: a parchment town with a river running through it and the bakery at the bottom"
            className="absolute inset-0 h-full w-full object-contain"
            draggable={false}
          />
          {/* Red string: Home Base to every claimed node. Keep the overview
              clean; the route network appears when a territory is expanded. Coordinates
              are % of the surface in both axes, so the SVG uses a
              100×100 viewBox stretched to fit — straight lines only,
              so the stretch cannot bend them. */}
          {focusArea && <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {claimed.map((loc) => (
              <g key={loc.id}>
                <line
                  x1={HOME_BASE_MAP.x}
                  y1={HOME_BASE_MAP.y}
                  x2={loc.map.x}
                  y2={loc.map.y}
                  stroke="#c0452f"
                  strokeOpacity="0.3"
                  strokeWidth="1.1"
                />
                <line
                  x1={HOME_BASE_MAP.x}
                  y1={HOME_BASE_MAP.y}
                  x2={loc.map.x}
                  y2={loc.map.y}
                  stroke="#c0452f"
                  strokeWidth="0.45"
                />
              </g>
            ))}
          </svg>}

          {/* Home Base — the bakery. Tapping it heads to the Garage. */}
          <button
            type="button"
            onClick={() => {
              uiSfx.select();
              nav('/garage');
            }}
            aria-label="Home Base — Gaz's garage"
            className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5"
            style={{ left: `${HOME_BASE_MAP.x}%`, top: `${HOME_BASE_MAP.y}%` }}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#e8a33d] bg-[#241a12]/90 text-[#e8a33d] shadow-lg transition-transform group-hover:scale-110">
              <NodeGlyph glyph="loaf" className="h-6 w-6" />
            </span>
          </button>

          {/* Node pins are intentionally absent from the overview. They are
              revealed only after the player enters a territory transition. */}
          {focusArea && LOCATIONS.filter((loc) => loc.area === focusArea).map((loc, index) => {
            const scouted = game.scouted.includes(loc.id);
            const regularsHere = REGULARS.filter(
              (r) => game.regularLocations[r.id] === loc.id,
            ).map((r) => r.id);
            const workersHere = game.workers.filter((w) => w.stationedAt === loc.id);
            const orderHere = game.orders.find(
              (o) => o.locationId === loc.id && o.status === 'pending',
            );
            const dailyResource = loc.category === 'daily-harvest' && scouted
              ? `+$12 daily`
              : loc.category === 'hard-rubbish' && game.speakerFound
                ? `+$3 daily`
                : null;
            const regularNames = regularsHere.map((id) => REGULAR_META[id]?.name ?? id);
            const selected = selectedId === loc.id;
            const areaDimmed = Boolean(hoverArea && hoverArea !== loc.area);
            const focusDimmed = Boolean(focusArea && focusArea !== loc.area);
            return (
              <div
                key={loc.id}
                className={`absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 ${areaDimmed || focusDimmed ? 'opacity-20' : 'opacity-100'}`}
                style={{ left: `${loc.map.x}%`, top: `${loc.map.y}%` }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (dailyResource) uiSfx.harvestTap();
                    else uiSfx.select();
                    onOpen(loc.id);
                  }}
                  aria-label={`${loc.name} — ${LOCATION_CATEGORY_META[loc.category].label} — ${scouted ? 'claimed turf' : 'uncased turf'}${dailyResource ? `, ${dailyResource} at daily refresh` : ''}${regularNames.length ? `, regulars here: ${regularNames.join(', ')}` : ''}`}
                  className={`map-node map-node--${loc.category} relative flex h-14 w-14 items-center justify-center rounded-full border-2 shadow-lg transition-transform hover:scale-110 active:scale-95 ${
                    selected ? 'ring-2 ring-white ring-offset-2 ring-offset-black/50' : ''
                  }`}
                  style={{
                    color: scouted ? loc.accent : '#8a7a63',
                    borderColor: scouted ? loc.accent : '#6b5236',
                    backgroundColor: scouted ? '#241a12ee' : '#241a12cc',
                  }}
                >
                  <span className="font-mono text-sm font-bold">{index + 1}</span>
                  {orderHere && (
                    <span
                      className="absolute -right-2 -top-2 flex min-h-6 min-w-6 items-center justify-center rounded-full border border-[#241914] bg-[#e8a33d] px-1 text-[11px] font-bold text-[#241914]"
                      aria-label={`Order here: ${orderHere.targetWeight} grams`}
                    >
                      !
                    </span>
                  )}
                  {workersHere.length > 0 && (
                    <span
                      className="absolute -bottom-2 -left-2 flex min-h-6 min-w-6 items-center justify-center rounded-full border border-[#241914] bg-[#2f4a2c] px-1 text-[11px] font-bold text-[#e3f5dd]"
                      aria-label={`${workersHere.length} worker${workersHere.length === 1 ? '' : 's'} stationed here`}
                    >
                      {workersHere.length}W
                    </span>
                  )}
                </button>
                {(selected && (scouted || regularsHere.length > 0 || dailyResource)) && (
                  <span className="absolute left-1/2 top-full z-10 mt-1 flex -translate-x-1/2 flex-col items-center gap-1">
                    {(scouted || focusArea) && (
                      <span className="whitespace-nowrap rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-bold text-[#f6ead5]">
                        {loc.name}
                      </span>
                    )}
                    {dailyResource && (
                      <span className="whitespace-nowrap rounded-full border border-[#e8a33d]/70 bg-[#241a12]/95 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#f6d18c]">
                        Tap node · {dailyResource}
                      </span>
                    )}
                    {regularsHere.length > 0 && (
                      <span className="pointer-events-auto flex flex-wrap justify-center gap-1 rounded-full bg-black/55 p-0.5">
                        {regularsHere.map((id) => (
                          <RegularMarker
                            key={id}
                            regularId={id}
                            onOpen={() => {
                              uiSfx.select();
                              onOpen(loc.id);
                            }}
                          />
                        ))}
                      </span>
                    )}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
        <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#17100a] to-transparent transition-opacity ${atStart ? 'opacity-0' : 'opacity-100'}`} />
        <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#17100a] to-transparent transition-opacity ${atEnd ? 'opacity-0' : 'opacity-100'}`} />
      </div>
      <div className="map-neighbourhood-chips" aria-label="Patch neighbourhoods">
        {(['north', 'west', 'south'] as const).map((area) => (
          <button
            key={area}
            type="button"
            onClick={() => {
              uiSfx.neighbourhoodExpand();
              uiSfx.mapZoom('in');
              onFocusArea(area);
            }}
            onPointerEnter={() => setHoverArea(area)}
            onPointerLeave={() => setHoverArea(null)}
            onFocus={() => setHoverArea(area)}
            onBlur={() => setHoverArea(null)}
            aria-label={`Expand ${area === 'north' ? 'North' : area === 'west' ? 'The West' : 'South-Land'} neighbourhood`}
            className={`map-neighbourhood-control ${hoverArea === area ? 'is-hovered' : ''}`}
          >
            <span>{area === 'north' ? 'SEC-03 / NORTH' : area === 'west' ? 'SEC-01 / THE WEST' : 'SEC-02 / SOUTH-LAND'}</span>
            <small>{area === 'north' ? 'estates + gardens' : area === 'west' ? 'people + supply' : 'river + industry'} · {LOCATIONS.filter((loc) => loc.area === area).length} locations</small>
          </button>
        ))}
      </div>
      <div className="map-pin-legend" aria-label="Map pin legend">
        <span>H · Home Base</span>
        {LOCATIONS.map((loc, index) => <span key={loc.id}>{index + 1} · {loc.name}</span>)}
      </div>
    </figure>
  );
}
