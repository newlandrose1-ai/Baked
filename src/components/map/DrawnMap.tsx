import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { HOME_BASE_MAP, LOCATIONS, MAP_SURFACE_MIN_WIDTH_PX, REGULARS, mapInitialScrollLeft } from '../../game/config.ts';
import { asset } from '../../lib/asset.ts';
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
 * Mobile-first: at phone widths the art is too small to read at
 * full width, so the surface renders at least
 * MAP_SURFACE_MIN_WIDTH_PX (900 px) inside a horizontally
 * pannable clipped container — you drag the map, the page never
 * scrolls sideways — and the window opens centred on Home Base,
 * so the nodes and pins read at first glance instead of showing
 * the whole town as a tiny postcard (8 Dec 2026, Hamish: the map
 * opened "too zoomed out / far back"). The surface fits the
 * container only on very wide screens; everywhere else it pans.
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

function RegularMarker({ regularId }: { regularId: string }) {
  const meta = REGULAR_META[regularId] ?? { name: regularId, initial: '?' };
  const portrait = portraitUrls[regularId];
  return (
    <span
      className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#f6ead5] bg-[#241a12] text-[11px] font-bold text-[#f6ead5] shadow"
      title={`${meta.name} is here`}
      aria-label={`${meta.name} is here`}
    >
      {portrait ? (
        <img src={portrait} alt="" className="h-full w-full rounded-full object-cover" />
      ) : (
        meta.initial
      )}
    </span>
  );
}

export function DrawnMap({
  game,
  selectedId,
  onOpen,
}: {
  game: GameState;
  selectedId: string | null;
  onOpen: (id: string) => void;
}) {
  const nav = useNavigate();
  const claimed = LOCATIONS.filter((l) => game.scouted.includes(l.id));

  // The window opens centred on Home Base (see config:
  // mapInitialScrollLeft), not on the left edge.
  const scrollRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = mapInitialScrollLeft(el.scrollWidth, el.clientWidth);
  }, []);

  return (
    <figure className="mt-3" data-testid="drawn-map">
      <div
        ref={scrollRef}
        className="relative -mx-3 overflow-x-auto overflow-y-hidden rounded-none border-y-2 border-[#4c3420] sm:mx-0 sm:rounded-xl"
        style={{ scrollbarWidth: 'thin' }}
        aria-label="Map of Pane De-Casey — drag sideways to pan"
      >
        <div className="relative aspect-[1280/853]" style={{ minWidth: MAP_SURFACE_MIN_WIDTH_PX }}>
          <img
            src={asset('/art/map.webp')}
            alt="Hand-drawn map of Pane De-Casey: a parchment town with a river running through it and the bakery at the bottom"
            className="absolute inset-0 h-full w-full object-cover"
            draggable={false}
          />
          {/* Red string: Home Base to every claimed node. Coordinates
              are % of the surface in both axes, so the SVG uses a
              100×100 viewBox stretched to fit — straight lines only,
              so the stretch cannot bend them. */}
          <svg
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
          </svg>

          {/* Home Base — the bakery. Tapping it heads to the Garage. */}
          <button
            type="button"
            onClick={() => nav('/garage')}
            aria-label="Home Base — Gaz's garage. Tap to go to the Garage."
            className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5"
            style={{ left: `${HOME_BASE_MAP.x}%`, top: `${HOME_BASE_MAP.y}%` }}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#e8a33d] bg-[#241a12]/90 text-[#e8a33d] shadow-lg transition-transform group-hover:scale-110">
              <NodeGlyph glyph="loaf" className="h-6 w-6" />
            </span>
            <span className="whitespace-nowrap rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#f6ead5]">
              Home Base
            </span>
          </button>

          {/* Node pins. */}
          {LOCATIONS.map((loc) => {
            const scouted = game.scouted.includes(loc.id);
            const regularsHere = REGULARS.filter(
              (r) => game.regularLocations[r.id] === loc.id,
            ).map((r) => r.id);
            const workersHere = game.workers.filter((w) => w.stationedAt === loc.id);
            const orderHere = game.orders.find(
              (o) => o.locationId === loc.id && o.status === 'pending',
            );
            const selected = selectedId === loc.id;
            return (
              <div
                key={loc.id}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${loc.map.x}%`, top: `${loc.map.y}%` }}
              >
                <button
                  type="button"
                  onClick={() => onOpen(loc.id)}
                  aria-label={`${loc.name} — ${scouted ? 'claimed turf' : 'uncased turf, tap to case it'}`}
                  className={`relative flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-lg transition-transform hover:scale-110 ${
                    selected ? 'ring-2 ring-white ring-offset-2 ring-offset-black/50' : ''
                  }`}
                  style={{
                    color: scouted ? loc.accent : '#8a7a63',
                    borderColor: scouted ? loc.accent : '#6b5236',
                    backgroundColor: scouted ? '#241a12ee' : '#241a12cc',
                  }}
                >
                  <NodeGlyph glyph={scouted ? loc.glyph : 'unknown'} className="h-6 w-6" />
                  {orderHere && (
                    <span
                      className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e8a33d] px-1 text-[10px] font-bold text-[#241914]"
                      aria-label={`Order here: ${orderHere.targetWeight} grams`}
                    >
                      !
                    </span>
                  )}
                  {workersHere.length > 0 && (
                    <span
                      className="absolute -bottom-1 -left-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2f4a2c] px-1 text-[10px] font-bold text-[#e3f5dd]"
                      aria-label={`${workersHere.length} worker${workersHere.length === 1 ? '' : 's'} stationed here`}
                    >
                      {workersHere.length}W
                    </span>
                  )}
                </button>
                {(scouted || regularsHere.length > 0) && (
                  <span className="pointer-events-none absolute left-1/2 top-full mt-1 flex -translate-x-1/2 flex-col items-center gap-0.5">
                    {scouted && (
                      <span className="whitespace-nowrap rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-[#f6ead5]">
                        {loc.name}
                      </span>
                    )}
                    {regularsHere.length > 0 && (
                      <span className="flex -space-x-1.5">
                        {regularsHere.map((id) => (
                          <RegularMarker key={id} regularId={id} />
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
      <figcaption className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#cbb79b]">
        <span>Tap a pin to case the joint. Red string runs from Home Base to claimed turf.</span>
        <span>Drag sideways to pan the map.</span>
      </figcaption>
    </figure>
  );
}
