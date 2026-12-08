import type { RefObject } from 'react';
import {
  FLOUR_PACK_PRICE,
  GARAGE_ZONE_RECTS,
  SALT_PACK_PRICE,
  SPEAKER_DAILY_BONUS,
  type GarageZoneId,
} from '../game/config.ts';
import { canStartShift, todaysOrders } from '../game/engine.ts';
import type { OnboardingTarget } from '../game/onboarding.ts';
import type { GameState } from '../game/store.ts';

/**
 * The garage as one room — Gaz's Home Base hub, drawn in code.
 *
 * Back wall at the top, floor toward the viewer: a slightly angled
 * top-down read, not a literal isometric projection, so it stays
 * legible at 360 px. Six fixed zone footprints (rects in
 * GARAGE_ZONE_RECTS, config.ts) — a zone's own screen can evolve
 * without the room being redesigned.
 *
 * ZERO new raster files: the scene is inline SVG + CSS. The two
 * unused garage renders (garage-interior-oven.webp,
 * garage-interior-lounge.webp) were the look references for the
 * oven zone and the room's materials — warm browns, amber, neon
 * pink, cash green — not the scene itself. The old eye-level photo
 * backdrop (garage-interior.webp) is gone from the Garage: it
 * clashed with a top-down room, and the file still lives in the
 * repo for the door transition. See docs/ARCHITECTURE.md.
 *
 * Zones: Dispatch navigates to /map; Desk switches to the Desk
 * tab; Wholesaler / Oven / Hard Rubbish open panels
 * (GarageScreen owns the panel state). The Aquarium Wall is a
 * placeholder — the bible shelves the Glass Palace, so it is
 * visibly inactive: no tap handler, no fish drawn, nothing
 * invented about it.
 *
 * Look (8 Dec 2026, garage tabs pass): anime-isometric finish —
 * cel shading, drop shadows, lamp glow — over the same zone
 * rects; zone chips carry a border so they read as buttons.
 */

// Small stroke icons in the NodeGlyph style (currentColor, stroke
// only, readable at 16 px) — one per zone.
function ZoneGlyph({ glyph, className }: { glyph: GarageZoneId; className?: string }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };
  switch (glyph) {
    case 'aquarium':
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="13" rx="2" />
          <path d="M6 10h12" />
          <path d="M7 21v-3M17 21v-3" />
        </svg>
      );
    case 'dispatch':
      return (
        <svg {...common}>
          <path d="M12 21s-6.5-5.4-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.6 12 21 12 21Z" />
          <circle cx="12" cy="10.5" r="2.3" />
        </svg>
      );
    case 'rubbish':
      return (
        <svg {...common}>
          <rect x="3.5" y="9" width="4" height="6" rx="1" />
          <path d="M7.5 9.5 13 5.5v13l-5.5-4" />
          <path d="M15.5 9.2c1.3 1 1.3 4.6 0 5.6M18 7.2c2 1.8 2 7.8 0 9.6" />
        </svg>
      );
    case 'desk':
      return (
        <svg {...common}>
          <rect x="6" y="4.5" width="12" height="16.5" rx="2" />
          <path d="M9 4.5V3h6v1.5M9 10h6M9 13.5h6M9 17h4" />
        </svg>
      );
    case 'wholesaler':
      return (
        <svg {...common}>
          <path d="M8 7.5h8l1.5 4v6.5a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-6.5L8 7.5Z" />
          <path d="M10 7.5V5.5h4v2" />
        </svg>
      );
    case 'oven':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M7 7.5h10" />
          <rect x="7.5" y="11" width="9" height="6" rx="1" />
        </svg>
      );
  }
}

// The room itself: floor planks, back wall, rug, and one piece of
// furniture per zone, drawn to the same % rects the buttons use.
// viewBox 400×300 matches the container's aspect-[4/3], so the
// drawing and the hit areas stay aligned at any width.
function RoomArt({ speakerFound }: { speakerFound: boolean }) {
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {/* Anime finish (8 Dec 2026, garage tabs pass): cel shading —
          flat colour blocks with one light top edge and one dark
          bottom edge per piece, soft drop shadows under the
          furniture, and a warm lamp glow — so the room reads as
          anime-isometric rather than a flat diagram. Same zone
          rects, same interactions, zero raster files. */}
      <defs>
        <radialGradient id="ovenGlow" cx="0.5" cy="0.75" r="0.65">
          <stop offset="0%" stopColor="#f6b352" stopOpacity="0.85" />
          <stop offset="60%" stopColor="#e8a33d" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#e8a33d" stopOpacity="0.08" />
        </radialGradient>
        <radialGradient id="lampGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffd682" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffd682" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Back wall + floor */}
      <rect x="0" y="0" width="400" height="70" fill="#2a1a0e" />
      <rect x="0" y="70" width="400" height="230" fill="#4a3421" />
      <line x1="0" y1="70" x2="400" y2="70" stroke="#b88a4a" strokeWidth="2.5" />
      {/* Wall shadow band + lamp glow from above */}
      <rect x="0" y="70" width="400" height="10" fill="#000" opacity="0.18" />
      <ellipse cx="200" cy="34" rx="190" ry="46" fill="url(#lampGlow)" />
      {/* Floor planks */}
      {[98, 126, 154, 182, 210, 238, 266].map((y) => (
        <line key={y} x1="0" y1={y} x2="400" y2={y} stroke="#3a2a1a" strokeWidth="1.5" />
      ))}
      {[60, 150, 240, 330].map((x, i) => (
        <line key={x} x1={x} y1={98 + (i % 2) * 28} x2={x} y2={126 + (i % 2) * 28} stroke="#3a2a1a" strokeWidth="1.5" />
      ))}
      {/* Rug, middle floor — double border, anime flat fill */}
      <rect x="132" y="112" width="136" height="150" rx="10" fill="#5e2f2a" opacity="0.85" />
      <rect x="140" y="120" width="120" height="134" rx="8" fill="none" stroke="#e8c27a" strokeOpacity="0.35" strokeWidth="1.5" />
      <rect x="146" y="126" width="108" height="122" rx="6" fill="none" stroke="#e8c27a" strokeOpacity="0.15" strokeWidth="1" />

      {/* Aquarium Wall — empty tanks on the wall, one cloth-covered.
          Dimmed: this is a placeholder, not a system. No fish. */}
      <g opacity="0.6">
        <line x1="10" y1="60" x2="126" y2="60" stroke="#b88a4a" strokeWidth="3" />
        <rect x="16" y="20" width="28" height="36" rx="4" fill="#7fa3b0" opacity="0.45" stroke="#cbb79b" strokeWidth="1.5" />
        <line x1="20" y1="28" x2="40" y2="28" stroke="#e8f4f6" strokeOpacity="0.5" strokeWidth="1.5" />
        <rect x="50" y="14" width="30" height="42" rx="4" fill="#7fa3b0" opacity="0.45" stroke="#cbb79b" strokeWidth="1.5" />
        <rect x="50" y="14" width="30" height="12" rx="3" fill="#6b5236" />
        <line x1="54" y1="24" x2="76" y2="24" stroke="#e8f4f6" strokeOpacity="0.5" strokeWidth="1.5" />
        <rect x="86" y="22" width="26" height="34" rx="4" fill="#7fa3b0" opacity="0.45" stroke="#cbb79b" strokeWidth="1.5" />
        <line x1="90" y1="30" x2="108" y2="30" stroke="#e8f4f6" strokeOpacity="0.5" strokeWidth="1.5" />
      </g>

      {/* Dispatch — the map corkboard: red string, pins, paper. */}
      <rect x="148" y="12" width="240" height="52" rx="4" fill="#8a6b45" stroke="#4c3420" strokeWidth="3" />
      <line x1="148" y1="14" x2="388" y2="14" stroke="#e8c27a" strokeOpacity="0.35" strokeWidth="1.5" />
      <path d="M160 26 C 220 46, 300 22, 380 42" stroke="#c0452f" strokeWidth="2" fill="none" />
      <circle cx="170" cy="24" r="3.5" fill="#c0452f" stroke="#7a2418" strokeWidth="1" />
      <circle cx="240" cy="38" r="3.5" fill="#c0452f" stroke="#7a2418" strokeWidth="1" />
      <circle cx="320" cy="28" r="3.5" fill="#c0452f" stroke="#7a2418" strokeWidth="1" />
      <circle cx="370" cy="44" r="3.5" fill="#c0452f" stroke="#7a2418" strokeWidth="1" />
      <rect x="172" y="32" width="26" height="16" fill="#f6ead5" opacity="0.95" stroke="#b8a06a" transform="rotate(-3 185 40)" />
      <rect x="232" y="20" width="20" height="14" fill="#f6ead5" opacity="0.9" stroke="#b8a06a" transform="rotate(2 242 27)" />
      <rect x="302" y="36" width="24" height="14" fill="#e8c27a" opacity="0.95" stroke="#b8a06a" transform="rotate(4 314 43)" />

      {/* Hard Rubbish display — shelves, empty until a find is
          displayed. The speaker appears only once it is found. */}
      <ellipse cx="64" cy="186" rx="54" ry="5" fill="#000" opacity="0.25" />
      <rect x="12" y="88" width="104" height="94" fill="none" stroke="#4c3420" strokeWidth="2.5" />
      <line x1="12" y1="118" x2="116" y2="118" stroke="#b88a4a" strokeWidth="3.5" />
      <line x1="12" y1="118" x2="116" y2="118" stroke="#e8c27a" strokeOpacity="0.4" strokeWidth="1" transform="translate(0 -1.5)" />
      <line x1="12" y1="150" x2="116" y2="150" stroke="#b88a4a" strokeWidth="3.5" />
      <line x1="12" y1="150" x2="116" y2="150" stroke="#e8c27a" strokeOpacity="0.4" strokeWidth="1" transform="translate(0 -1.5)" />
      <rect x="20" y="94" width="40" height="18" fill="none" stroke="#cbb79b" strokeDasharray="3 3" opacity="0.5" />
      <rect x="68" y="94" width="40" height="18" fill="none" stroke="#cbb79b" strokeDasharray="3 3" opacity="0.5" />
      {speakerFound ? (
        <g>
          <rect x="24" y="126" width="34" height="20" rx="2" fill="#2a1a0e" stroke="#cbb79b" strokeWidth="1.5" />
          <line x1="26" y1="128" x2="56" y2="128" stroke="#e8c27a" strokeOpacity="0.5" strokeWidth="1.5" />
          <circle cx="41" cy="136" r="6" fill="#cbb79b" />
          <circle cx="41" cy="136" r="2.5" fill="#2a1a0e" />
        </g>
      ) : (
        <rect x="24" y="126" width="34" height="20" fill="none" stroke="#cbb79b" strokeDasharray="3 3" opacity="0.5" />
      )}
      <rect x="68" y="126" width="40" height="20" fill="none" stroke="#cbb79b" strokeDasharray="3 3" opacity="0.5" />
      <rect x="24" y="156" width="84" height="20" fill="none" stroke="#cbb79b" strokeDasharray="3 3" opacity="0.35" />

      {/* The Desk — papers, folder, mug. */}
      <ellipse cx="336" cy="186" rx="52" ry="5" fill="#000" opacity="0.25" />
      <rect x="296" y="96" width="30" height="18" fill="#f6ead5" opacity="0.95" stroke="#b8a06a" transform="rotate(-4 311 105)" />
      <rect x="330" y="100" width="28" height="16" fill="#efdcbf" opacity="0.95" stroke="#b8a06a" transform="rotate(3 344 108)" />
      <rect x="292" y="106" width="10" height="12" rx="2" fill="#c0452f" stroke="#7a2418" />
      <rect x="340" y="112" width="34" height="20" rx="2" fill="#e8a33d" stroke="#4c3420" strokeWidth="1.5" transform="rotate(2 357 122)" />
      <line x1="344" y1="118" x2="368" y2="119" stroke="#f6ead5" strokeOpacity="0.6" strokeWidth="1.5" transform="rotate(2 357 122)" />
      <rect x="286" y="120" width="100" height="10" rx="2" fill="#6b4a2f" stroke="#4c3420" strokeWidth="1.5" />
      <line x1="286" y1="121.5" x2="386" y2="121.5" stroke="#e8c27a" strokeOpacity="0.4" strokeWidth="1" />
      <rect x="290" y="130" width="6" height="52" fill="#4c3420" />
      <rect x="376" y="130" width="6" height="52" fill="#4c3420" />

      {/* Wholesaler — ingredient shelves: flour sacks, salt tub. */}
      <ellipse cx="100" cy="288" rx="88" ry="5" fill="#000" opacity="0.25" />
      <rect x="12" y="202" width="176" height="82" fill="none" stroke="#4c3420" strokeWidth="2.5" />
      <line x1="12" y1="232" x2="188" y2="232" stroke="#b88a4a" strokeWidth="3.5" />
      <line x1="12" y1="232" x2="188" y2="232" stroke="#e8c27a" strokeOpacity="0.4" strokeWidth="1" transform="translate(0 -1.5)" />
      <line x1="12" y1="262" x2="188" y2="262" stroke="#b88a4a" strokeWidth="3.5" />
      <line x1="12" y1="262" x2="188" y2="262" stroke="#e8c27a" strokeOpacity="0.4" strokeWidth="1" transform="translate(0 -1.5)" />
      <rect x="24" y="206" width="40" height="24" rx="8" fill="#e8dcc0" stroke="#b8a06a" strokeWidth="1.5" />
      <rect x="24" y="206" width="40" height="8" rx="4" fill="#f6ead5" opacity="0.7" />
      <path d="M40 206 l-4 -6 M40 206 l4 -6" stroke="#b8a06a" strokeWidth="1.5" />
      <rect x="70" y="206" width="40" height="24" rx="8" fill="#e8dcc0" stroke="#b8a06a" strokeWidth="1.5" />
      <rect x="70" y="206" width="40" height="8" rx="4" fill="#f6ead5" opacity="0.7" />
      <path d="M86 206 l-4 -6 M86 206 l4 -6" stroke="#b8a06a" strokeWidth="1.5" />
      <rect x="124" y="210" width="30" height="22" rx="3" fill="#cbb79b" stroke="#4c3420" strokeWidth="1.5" />
      <ellipse cx="139" cy="210" rx="15" ry="3" fill="#f6ead5" />
      <rect x="24" y="238" width="40" height="22" rx="8" fill="#e8dcc0" stroke="#b8a06a" strokeWidth="1.5" />
      <rect x="24" y="238" width="40" height="7" rx="3.5" fill="#f6ead5" opacity="0.7" />
      <rect x="70" y="238" width="40" height="22" rx="8" fill="#e8dcc0" stroke="#b8a06a" strokeWidth="1.5" />
      <rect x="70" y="238" width="40" height="7" rx="3.5" fill="#f6ead5" opacity="0.7" />
      <rect x="124" y="238" width="34" height="22" fill="#6b5236" stroke="#4c3420" strokeWidth="1.5" />
      <line x1="126" y1="240" x2="156" y2="240" stroke="#e8c27a" strokeOpacity="0.4" strokeWidth="1.5" />

      {/* Oven / Workbench — oven with a warm door, bench, loaf. */}
      <ellipse cx="300" cy="288" rx="90" ry="5" fill="#000" opacity="0.25" />
      <rect x="214" y="206" width="84" height="76" rx="4" fill="#2a1a0e" stroke="#4c3420" strokeWidth="2.5" />
      <line x1="214" y1="208" x2="298" y2="208" stroke="#e8c27a" strokeOpacity="0.45" strokeWidth="1.5" />
      <line x1="228" y1="220" x2="284" y2="220" stroke="#cbb79b" strokeWidth="3" />
      <rect x="222" y="226" width="68" height="44" rx="3" fill="#1d130c" stroke="#b88a4a" strokeWidth="1.5" />
      <rect x="228" y="232" width="56" height="32" rx="2" fill="url(#ovenGlow)" />
      <line x1="228" y1="234" x2="284" y2="234" stroke="#ffe1a1" strokeOpacity="0.7" strokeWidth="1.5" />
      <rect x="306" y="240" width="80" height="10" rx="2" fill="#6b4a2f" stroke="#4c3420" strokeWidth="1.5" />
      <line x1="306" y1="241.5" x2="386" y2="241.5" stroke="#e8c27a" strokeOpacity="0.4" strokeWidth="1" />
      <rect x="310" y="250" width="6" height="32" fill="#4c3420" />
      <rect x="376" y="250" width="6" height="32" fill="#4c3420" />
      <ellipse cx="346" cy="232" rx="24" ry="9" fill="#d9a05b" stroke="#8a6b45" strokeWidth="1.5" />
      <ellipse cx="346" cy="229" rx="20" ry="6" fill="#e8b877" opacity="0.8" />
      <path d="M334 230 l6 -3 M346 228 l6 -3" stroke="#8a6b45" strokeWidth="1.5" />
    </svg>
  );
}

export default function GarageRoom({
  game,
  onZone,
  onboardingFocus,
  inventoryZoneRef,
  mapZoneRef,
}: {
  game: GameState;
  onZone: (zone: GarageZoneId) => void;
  onboardingFocus: OnboardingTarget | null;
  /** Onboarding re-point (8 Dec 2026): 'inventory' → Wholesaler zone, 'map' → Dispatch zone. */
  inventoryZoneRef: RefObject<HTMLButtonElement | null>;
  mapZoneRef: RefObject<HTMLButtonElement | null>;
}) {
  const orders = todaysOrders(game);
  const pending = orders.filter((o) => o.status === 'pending').length;
  const shiftGate = canStartShift(game);

  // Live captions — each zone says what it is and what is waiting
  // there, so no destination needs exploring to understand it.
  const captions: Record<GarageZoneId, string> = {
    aquarium: 'Not yet · shelved',
    dispatch: pending > 0 ? `${pending} order${pending === 1 ? '' : 's'} waiting` : 'No orders today',
    rubbish: game.speakerFound
      ? `Speaker rigged · +$${SPEAKER_DAILY_BONUS}/day`
      : 'Finds go here',
    desk:
      game.keptResumes.length > 0
        ? `${game.keptResumes.length} resume${game.keptResumes.length === 1 ? '' : 's'} kept`
        : shiftGate.ok
          ? 'Hiring shift ready'
          : 'No shift left today',
    wholesaler: `Salt $${SALT_PACK_PRICE} · flour $${FLOUR_PACK_PRICE}`,
    oven: pending > 0 ? `${pending} order${pending === 1 ? '' : 's'} to bake` : 'Nothing to bake',
  };

  const names: Record<GarageZoneId, string> = {
    aquarium: 'Glass Palace',
    dispatch: 'World Map / Dispatch',
    rubbish: 'Hard Rubbish',
    desk: 'The Desk',
    wholesaler: 'Wholesaler',
    oven: 'Oven / Workbench',
  };

  const testids: Record<GarageZoneId, string> = {
    aquarium: 'garage-zone-aquarium',
    // The Dispatch zone IS the map action — it keeps the old
    // garage-map anchor (manual-check anchor, see docs/AUDIT.md).
    dispatch: 'garage-map',
    rubbish: 'garage-zone-rubbish',
    desk: 'garage-zone-desk',
    wholesaler: 'garage-zone-wholesaler',
    oven: 'garage-zone-oven',
  };

  const zoneIds: GarageZoneId[] = ['aquarium', 'dispatch', 'rubbish', 'desk', 'wholesaler', 'oven'];

  return (
    <div>
      <div
        className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border-2 border-[#4c3420] bg-[#2a1a0e]"
        role="group"
        aria-label="Gaz's garage — tap a zone to go there"
      >
        <RoomArt speakerFound={game.speakerFound} />
        {zoneIds.map((id) => {
          const rect = GARAGE_ZONE_RECTS[id];
          const style: React.CSSProperties = {
            left: `${rect.x}%`,
            top: `${rect.y}%`,
            width: `${rect.w}%`,
            height: `${rect.h}%`,
          };
          const focus =
            (id === 'wholesaler' && onboardingFocus === 'inventory') ||
            (id === 'dispatch' && onboardingFocus === 'map');
          // Chips carry the button chrome — the audit found the
          // zone buttons had no visible affordance beyond the chip.
          const chip = (
            <span className="flex max-w-full flex-col items-center gap-0.5 rounded border border-[#e8c27a]/45 bg-black/65 px-1.5 py-1 text-center shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
              <span className="flex items-center gap-1 text-[11px] font-bold leading-none text-[#fbe6cc]">
                <ZoneGlyph glyph={id} className="h-4 w-4 shrink-0" />
                {names[id]}
              </span>
              <span className="text-[10px] leading-tight text-[#cbb79b]">{captions[id]}</span>
            </span>
          );
          if (id === 'aquarium') {
            // Placeholder, not a button: no tap handler, no fake
            // interaction. The bible shelves the Glass Palace.
            return (
              <div
                key={id}
                style={style}
                aria-disabled="true"
                data-testid={testids[id]}
                className="absolute flex items-end justify-center p-1 opacity-70"
              >
                <span className="flex max-w-full flex-col items-center gap-0.5 rounded bg-black/60 px-1.5 py-1 text-center">
                  <span className="flex items-center gap-1 text-[11px] font-bold leading-none text-[#fbe6cc]">
                    <ZoneGlyph glyph={id} className="h-4 w-4 shrink-0" />
                    {names[id]}
                    <span className="rounded border border-[#cbb79b]/60 px-1 py-px text-[9px] font-bold uppercase tracking-wide text-[#cbb79b]">
                      Shelved
                    </span>
                  </span>
                  <span className="text-[10px] leading-tight text-[#cbb79b]">{captions[id]}</span>
                </span>
              </div>
            );
          }
          return (
            <button
              key={id}
              type="button"
              ref={id === 'wholesaler' ? inventoryZoneRef : id === 'dispatch' ? mapZoneRef : undefined}
              style={style}
              onClick={() => onZone(id)}
              aria-label={`${names[id]} — ${captions[id]}`}
              data-testid={testids[id]}
              className={`absolute flex items-end justify-center p-1 hover:bg-[#e8c27a]/10 focus-visible:outline-2 focus-visible:outline-[#e8a33d] active:bg-[#e8c27a]/20 ${
                focus ? 'onboard-focus pointer-events-none' : ''
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-center text-xs text-[#cbb79b]">Tap a part of the garage to go there.</p>
    </div>
  );
}
