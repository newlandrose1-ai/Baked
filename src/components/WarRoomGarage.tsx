import { useRef, useState, type RefObject } from 'react';
import {
  FLOUR_PACK_PRICE,
  SALT_PACK_PRICE,
  SPEAKER_DAILY_BONUS,
  WAR_ROOM_HOTSPOTS,
  type WarRoomHotspotId,
} from '../game/config.ts';
import { canStartShift, todaysOrders } from '../game/engine.ts';
import type { OnboardingTarget } from '../game/onboarding.ts';
import type { GameState } from '../game/store.ts';
import { asset } from '../lib/asset.ts';

/**
 * The garage as Hamish's war-room table (8 Dec 2026 — replaces
 * the code-drawn SVG room and the Room | Today | Desk tabs).
 *
 * The surface is the supplied art (public/art/garage-war-room.webp,
 * original docs/incoming/art/war-room-garage.jpg): a garage
 * interior with a tabletop campaign diorama — brick oven, radio-mast
 * hill, glass fish tank, market stalls, couch corner, papers and
 * dice. Each feature on the table is a menu: a hotspot at a fixed
 * % rect in WAR_ROOM_HOTSPOTS (config.ts, TUNABLE) navigates to a
 * page or opens a bottom sheet. The day-loop essentials that lived
 * on the old tabs — today's orders, End Day, the Desk — are the
 * orders strip + End Day below the table and the Desk sheet.
 *
 * INTERACTION (mobile-first, designed for a real finger):
 * - Hover (pointer: fine): the marker highlights and the label
 *   chip appears. No haptic, no navigation.
 * - Touch: press-and-hold (~250 ms) highlights the hotspot and
 *   fires a short haptic pulse; a plain tap navigates with a brief
 *   highlight + the same pulse. Every hotspot responds to a plain
 *   tap — a hold is never required to go somewhere.
 * - Keyboard: focus shows the label; Enter/Space activates.
 * Hit areas are the whole % rect (≥44 px at 360 px wide, enforced
 * by src/game/warRoom.test.ts) even though the visible marker is
 * smaller. `touch-action: none` + a suppressed context menu keep
 * a long press from scrolling or opening the browser menu.
 *
 * HAPTICS: navigator.vibrate (~12 ms), off under
 * prefers-reduced-motion. NOTE: the Menu's SFX setting lives only
 * in Menu state (src/lib/menu-config.ts) and is not reachable from
 * the garage without new state plumbing, so the pulse cannot
 * currently be silenced by the sound toggle — recorded in
 * docs/OPEN-QUESTIONS.md.
 */

// Hold time before a press counts as a hold (highlight + pulse).
const HOLD_MS = 250;

// Small stroke icons in the NodeGlyph style (currentColor, stroke
// only, readable at 16 px) — one per hotspot.
function HotspotGlyph({ glyph, className }: { glyph: WarRoomHotspotId; className?: string }) {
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
    case 'oven':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M7 7.5h10" />
          <rect x="7.5" y="11" width="9" height="6" rx="1" />
        </svg>
      );
    case 'map':
      return (
        <svg {...common}>
          <path d="M12 21s-6.5-5.4-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.6 12 21 12 21Z" />
          <circle cx="12" cy="10.5" r="2.3" />
        </svg>
      );
    case 'aquarium':
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="13" rx="2" />
          <path d="M6 10h12" />
          <path d="M7 21v-3M17 21v-3" />
        </svg>
      );
    case 'shop':
      return (
        <svg {...common}>
          <path d="M8 7.5h8l1.5 4v6.5a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-6.5L8 7.5Z" />
          <path d="M10 7.5V5.5h4v2" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 5h16M4 12h16M4 19h10" />
        </svg>
      );
    case 'collectibles':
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
  }
}

export default function WarRoomGarage({
  game,
  onHotspot,
  onboardingFocus,
  shopHotspotRef,
  mapHotspotRef,
}: {
  game: GameState;
  onHotspot: (id: WarRoomHotspotId) => void;
  onboardingFocus: OnboardingTarget | null;
  /** Onboarding re-point (8 Dec 2026, war-room pass): 'inventory' → the shop hotspot, 'map' → the map hotspot. */
  shopHotspotRef: RefObject<HTMLButtonElement | null>;
  mapHotspotRef: RefObject<HTMLButtonElement | null>;
}) {
  const orders = todaysOrders(game);
  const pending = orders.filter((o) => o.status === 'pending').length;
  const shiftGate = canStartShift(game);

  // The highlighted hotspot — hovered, held, pressed, or focused.
  // Its label chip is the only one shown, so the table stays clean
  // until the player points at something.
  const [activeId, setActiveId] = useState<WarRoomHotspotId | null>(null);
  const holdTimer = useRef<number | null>(null);
  const pressRef = useRef<WarRoomHotspotId | null>(null);
  const holdBuzzedRef = useRef(false);
  // Set by the pointer path when it activates, so the click that
  // follows a tap/press does not fire twice. Keyboard activation
  // fires click with no pointer events, so it still goes through.
  const activatedRef = useRef(false);

  const reducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const buzz = (ms: number) => {
    if (reducedMotion()) return;
    try {
      navigator.vibrate?.(ms);
    } catch {
      // vibrate is best-effort — a missing API must never break a tap.
    }
  };

  const clearHold = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  const activate = (id: WarRoomHotspotId) => {
    if (activatedRef.current) return;
    activatedRef.current = true;
    // A hold already buzzed at the 250 ms mark; a quick tap buzzes
    // here instead, so every activation pulses exactly once.
    if (!holdBuzzedRef.current) buzz(12);
    onHotspot(id);
  };

  // Live captions — each hotspot says what it is and what is
  // waiting there, so no destination needs exploring to
  // understand it.
  const captions: Record<WarRoomHotspotId, string> = {
    oven: pending > 0 ? `${pending} order${pending === 1 ? '' : 's'} to bake` : 'Nothing to bake',
    map: pending > 0 ? `${pending} order${pending === 1 ? '' : 's'} out there` : 'No orders today',
    aquarium: '8 tanks · tap to visit',
    shop: `Salt $${SALT_PACK_PRICE} · flour $${FLOUR_PACK_PRICE}`,
    menu: 'Back to the title',
    collectibles: game.speakerFound
      ? `Speaker rigged · +$${SPEAKER_DAILY_BONUS}/day`
      : 'Finds go here',
    desk:
      game.keptResumes.length > 0
        ? `${game.keptResumes.length} resume${game.keptResumes.length === 1 ? '' : 's'} kept`
        : shiftGate.ok
          ? 'Hiring shift ready'
          : 'No shift left today',
  };

  // The map hotspot keeps the old garage-map anchor (manual-check
  // anchor, see docs/AUDIT.md); the rest take war-room-hotspot-*.
  const testids: Record<WarRoomHotspotId, string> = {
    oven: 'war-room-hotspot-oven',
    map: 'garage-map',
    aquarium: 'war-room-hotspot-aquarium',
    shop: 'war-room-hotspot-shop',
    menu: 'war-room-hotspot-menu',
    collectibles: 'war-room-hotspot-collectibles',
    desk: 'war-room-hotspot-desk',
  };

  const hotspotIds: WarRoomHotspotId[] = ['oven', 'map', 'aquarium', 'shop', 'menu', 'collectibles', 'desk'];

  return (
    <div>
      <div
        className="relative aspect-video w-full touch-none select-none overflow-hidden rounded-xl border-2 border-[#4c3420] bg-[#2a1a0e]"
        role="group"
        aria-label="Gaz's garage — press and hold a spot on the war table to see where it goes, tap to go there"
        onContextMenu={(e) => e.preventDefault()}
      >
        <img
          src={asset('/art/garage-war-room.webp')}
          alt="Gaz's garage: a war-game table with a brick oven, a radio hill, a fish tank, market stalls, a couch corner, papers and dice"
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />
        {hotspotIds.map((id) => {
          const hot = WAR_ROOM_HOTSPOTS[id];
          const style: React.CSSProperties = {
            left: `${hot.x}%`,
            top: `${hot.y}%`,
            width: `${hot.w}%`,
            height: `${hot.h}%`,
          };
          const focus =
            (id === 'shop' && onboardingFocus === 'inventory') ||
            (id === 'map' && onboardingFocus === 'map');
          const highlighted = activeId === id || focus;
          // The label chip sits above the marker, except on the
          // top row (menu, map) where it would clip out of the
          // image — there it hangs below instead.
          const chipBelow = hot.y < 30;
          return (
            <button
              key={id}
              type="button"
              ref={id === 'shop' ? shopHotspotRef : id === 'map' ? mapHotspotRef : undefined}
              style={style}
              aria-label={`${hot.label} — ${captions[id]}`}
              data-testid={testids[id]}
              className={`absolute flex touch-none items-center justify-center focus-visible:outline-2 focus-visible:outline-[#e8a33d] ${
                focus ? 'onboard-focus pointer-events-none' : ''
              }`}
              onPointerDown={(e) => {
                if (focus) return;
                pressRef.current = id;
                activatedRef.current = false;
                holdBuzzedRef.current = false;
                setActiveId(id);
                clearHold();
                holdTimer.current = window.setTimeout(() => {
                  if (pressRef.current === id) {
                    holdBuzzedRef.current = true;
                    setActiveId(id);
                    buzz(12);
                  }
                }, HOLD_MS);
              }}
              onPointerUp={(e) => {
                if (e.pointerType === 'mouse' && pressRef.current !== id) return;
                clearHold();
                if (pressRef.current === id) {
                  pressRef.current = null;
                  activate(id);
                }
                setActiveId(null);
              }}
              onPointerCancel={() => {
                clearHold();
                pressRef.current = null;
                setActiveId(null);
              }}
              onPointerLeave={(e) => {
                // A finger sliding off mid-press cancels the press
                // (no navigation); a mouse leaving just clears the
                // hover highlight.
                if (pressRef.current === id) {
                  clearHold();
                  pressRef.current = null;
                }
                if (e.pointerType === 'mouse') setActiveId(null);
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && !focus && pressRef.current === null) setActiveId(id);
              }}
              onFocus={() => {
                if (!focus) setActiveId(id);
              }}
              onBlur={() => setActiveId(null)}
              onClick={() => {
                // Keyboard path: Enter/Space fire click with no
                // pointer events. The pointer path already set
                // activatedRef, so a tap's trailing click is a
                // no-op — and the flag is reset here, so a later
                // keyboard Enter is not swallowed by an old tap.
                if (activatedRef.current) {
                  activatedRef.current = false;
                  return;
                }
                if (!focus) activate(id);
              }}
            >
              {/* Marker: a small pulsing dot with the glyph. The
                  hit area is the whole % rect; the marker is only
                  the visual anchor. */}
              <span
                className={`relative flex h-7 w-7 items-center justify-center rounded-full border-2 shadow-[0_2px_8px_rgba(0,0,0,0.6)] transition-transform ${
                  highlighted
                    ? 'scale-110 border-[#e8a33d] bg-[#e8a33d] text-[#241914]'
                    : 'border-[#e8c27a]/80 bg-black/70 text-[#fbe6cc]'
                }`}
              >
                <span className="hotspot-ping pointer-events-none absolute inset-0 rounded-full border-2 border-[#e8c27a]/60" aria-hidden="true" />
                <HotspotGlyph glyph={id} className="h-4 w-4" />
              </span>
              {highlighted && (
                <span
                  className={`chip-pop pointer-events-none absolute left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-0.5 whitespace-nowrap rounded border border-[#e8c27a]/60 bg-black/85 px-2 py-1 text-center shadow-[0_2px_8px_rgba(0,0,0,0.55)] ${
                    chipBelow ? 'top-full mt-1' : 'bottom-full mb-1'
                  }`}
                >
                  <span className="text-[11px] font-bold leading-none text-[#fbe6cc]">{hot.label}</span>
                  <span className="text-[10px] leading-tight text-[#cbb79b]">{captions[id]}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-center text-xs text-[#cbb79b]">Press and hold a spot on the table — tap to go there.</p>
    </div>
  );
}
