import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  FLOUR_PACK_PRICE,
  SALT_PACK_PRICE,
  WAR_ROOM_HOTSPOTS,
  WAR_ROOM_SURFACE_MIN_WIDTH_PX,
  WAR_ROOM_ZOOM_SCALE,
  warRoomHotspotCenter,
  type WarRoomHotspotId,
} from '../game/config.ts';
import { canStartShift, todaysOrders } from '../game/engine.ts';
import type { OnboardingTarget } from '../game/onboarding.ts';
import type { GameState } from '../game/store.ts';
import { asset } from '../lib/asset.ts';
import { uiSfx } from '../lib/ui-sfx.ts';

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
 * HERO FRAMING (8 Dec 2026): the table is the star, not a tiny
 * postcard. The surface renders at least WAR_ROOM_SURFACE_MIN_WIDTH_PX
 * wide (600 px) inside a horizontally pannable window, so on a
 * phone the table is ~1.7× the size it was at full width — and
 * the window opens on the middle of the table. Drag sideways to
 * look around; the desk and the door are one drag away.
 *
 * HOVER-ZOOM (8 Dec 2026): hovering the tabletop zooms slightly
 * into it (WAR_ROOM_ZOOM_SCALE, 1.12×) — a lean over the
 * battlefield, on a slightly bird's-eye feel. The zoom is a CSS
 * scale on the surface element that carries BOTH the image and
 * the hotspots, so the markers never drift off their table
 * features; the zoom leans toward the thing being pointed at
 * (the active hotspot's centre, else the mouse position).
 *
 * INTERACTION (mobile-first, designed for a real finger):
 * - Hover (pointer: fine): the marker highlights and the label
 *   chip appears, and the table zooms toward the pointer.
 *   No haptic, no navigation.
 * - Touch: press-and-hold (~250 ms) highlights the hotspot,
 *   zooms toward it, and fires a short haptic pulse; a plain
 *   tap navigates with a brief highlight + the same pulse.
 *   Every hotspot responds to a plain tap — a hold is never
 *   required to go somewhere.
 * - Drag: a pointer that moves ~10 px from where it went down
 *   is a pan, not a press — dragging across a hotspot never
 *   navigates (and the browser’s own scroll takeover fires
 *   pointercancel, which clears the press too).
 * - Keyboard: focus shows the label, Enter/Space activates.
 * Hit areas are the whole % rect (≥44 px at 360 px wide, enforced
 * by src/game/warRoom.test.ts) even though the visible marker is
 * smaller. `touch-action: pan-x pan-y` on the surface lets a drag
 * pan the table or scroll the page (9 Dec 2026 mobile-format
 * pass — pan-x alone left vertical drags dead where a thumb
 * landed on the table); `touch-action: none` would have killed
 * panning. A suppressed context menu keeps a long press from
 * opening the browser menu.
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

const WAR_ROOM_EMBERS = [
  { x: 17, y: 64, delay: '0s', duration: '4.8s', size: 2 },
  { x: 24, y: 72, delay: '1.4s', duration: '5.6s', size: 3 },
  { x: 31, y: 55, delay: '2.1s', duration: '4.2s', size: 2 },
  { x: 40, y: 78, delay: '0.8s', duration: '6.2s', size: 2 },
  { x: 48, y: 67, delay: '3.2s', duration: '5.2s', size: 3 },
  { x: 57, y: 58, delay: '1.8s', duration: '4.7s', size: 2 },
  { x: 64, y: 76, delay: '3.8s', duration: '5.9s', size: 2 },
  { x: 73, y: 62, delay: '0.4s', duration: '4.5s', size: 3 },
  { x: 80, y: 47, delay: '2.7s', duration: '5.4s', size: 2 },
  { x: 87, y: 69, delay: '1.1s', duration: '6.4s', size: 2 },
  { x: 92, y: 34, delay: '4.1s', duration: '5.1s', size: 2 },
  { x: 13, y: 39, delay: '2.4s', duration: '5.8s', size: 2 },
] as const;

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
  // Hero pan + hover-zoom (8 Dec 2026): the surface is wider than
  // a phone, so the window pans; the mouse position over the table
  // is where the zoom leans when no hotspot is active.
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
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

  // Pointer position as % of the surface — the zoom transform
  // lives on the surface, so the origin must be in surface
  // coordinates (the surface is wider than the window).
  const surfacePoint = (clientX: number, clientY: number) => {
    const el = surfaceRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null;
    return {
      x: Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)),
      y: Math.max(0, Math.min(100, ((clientY - r.top) / r.height) * 100)),
    };
  };

  // The zoom leans toward the thing being pointed at: the active
  // hotspot's centre wins; otherwise the mouse position over the
  // table; otherwise the middle of the table. Off entirely under
  // reduced motion.
  const zoomOrigin = activeId
    ? warRoomHotspotCenter(activeId)
    : (mousePos ?? { x: 50, y: 62 });
  const zoomed = !reducedMotion() && (activeId !== null || mousePos !== null);

  // Edge-fade state for the pannable table (9 Dec 2026
  // mobile-format pass — the table extends past the window with
  // no visual cue), and the last scrollLeft we set ourselves so
  // a resize/rotation only re-centres when the player hasn't
  // panned away themselves.
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const lastAppliedRef = useRef<number | null>(null);
  const userPannedRef = useRef(false);

  const updateEdges = () => {
    const el = scrollRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  };

  // The window opens on the middle of the table.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
    lastAppliedRef.current = el.scrollLeft;
    updateEdges();
    const onResize = () => {
      if (userPannedRef.current) {
        updateEdges();
        return;
      }
      el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
      lastAppliedRef.current = el.scrollLeft;
      updateEdges();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Onboarding: bring the focused hotspot into view — the table
  // pans, so a target can sit off-screen.
  useEffect(() => {
    if (!onboardingFocus) return;
    const ref =
      onboardingFocus === 'inventory'
        ? shopHotspotRef
        : onboardingFocus === 'map'
          ? mapHotspotRef
          : null;
    ref?.current?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [onboardingFocus, shopHotspotRef, mapHotspotRef]);

  const activate = (id: WarRoomHotspotId) => {
    if (activatedRef.current) return;
    activatedRef.current = true;
    uiSfx.select();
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
    aquarium: '8 tanks',
    shop: `Salt $${SALT_PACK_PRICE} · flour $${FLOUR_PACK_PRICE}`,
    menu: '',
    collectibles: game.rubbishFinds.length > 0
      ? `${game.rubbishFinds.length} useful find${game.rubbishFinds.length === 1 ? '' : 's'} in the shed`
      : 'Dig',
    desk:
      game.keptResumes.length > 0
        ? `${game.keptResumes.length} resume${game.keptResumes.length === 1 ? '' : 's'} kept`
        : shiftGate.ok
          ? 'Hiring shift ready'
          : 'No shift left today',
  };

  const sectionNotes: Record<WarRoomHotspotId, string> = {
    oven: 'FORGE LINE',
    map: 'OUTER MARCHES',
    aquarium: 'GLASS RELIQUARY',
    shop: 'SUPPLY DEPOT',
    menu: 'ROLL-UP GATE',
    collectibles: 'RECOVERY ZONE',
    desk: 'COMMAND DESK',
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
      {/* 9 Dec 2026 mobile-format pass: the window is 340 px tall
          at base width now — the 337.5 px surface used to crop
          ~19 px top and bottom, clipping the Menu and
          Collectibles hotspots' edges. */}
      <div className="relative" data-testid="garage-war-table">
        <div className="mb-2 flex items-center justify-between gap-3 border-y border-[#6d5437]/60 bg-[#171416]/90 px-3 py-2 text-[10px] uppercase tracking-[0.18em] text-[#c9ae82]">
          <span className="font-semibold text-[#e8c27a]">GARAGE WAR TABLE</span>
          <span className="truncate text-right text-[#8f8170]">SECTOR 01 · NIGHT SHIFT · DAY {game.day}</span>
        </div>
      <div
        ref={scrollRef}
        // 9 Dec 2026 mobile-format pass: touch-pan-x alone meant a
        // vertical drag starting on the table did nothing — the
        // table is the largest element on the screen, so page
        // scrolling was dead where a thumb lands on it. Both axes
        // now; the >10 px drag-cancels-press logic still protects
        // taps.
        className="relative flex h-[340px] touch-pan-x touch-pan-y select-none items-center overflow-x-auto overflow-y-hidden rounded-xl border-2 border-[#4c3420] bg-[#2a1a0e] sm:h-[340px] lg:h-[440px]"
        role="group"
        aria-label="Gaz's garage — war table"
        onContextMenu={(e) => e.preventDefault()}
        onScroll={() => {
          const el = scrollRef.current;
          if (!el) return;
          if (lastAppliedRef.current !== null && Math.abs(el.scrollLeft - lastAppliedRef.current) > 4) {
            userPannedRef.current = true;
          }
          updateEdges();
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse') return;
          const p = surfacePoint(e.clientX, e.clientY);
          if (p) setMousePos(p);
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return;
          const p = surfacePoint(e.clientX, e.clientY);
          if (p) setMousePos(p);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') setMousePos(null);
        }}
      >
        <div
          ref={surfaceRef}
          className="war-room-surface relative aspect-video w-full shrink-0"
          style={{
            minWidth: WAR_ROOM_SURFACE_MIN_WIDTH_PX,
            transform: `scale(${zoomed ? WAR_ROOM_ZOOM_SCALE : 1})`,
            transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
            transition: reducedMotion() ? 'none' : 'transform 300ms ease-out',
          }}
        >
        <img
          src={asset('/art/garage-war-room.webp')}
          alt="Gaz's garage: a war-game table with a brick oven, a radio hill, a fish tank, market stalls, a couch corner, papers and dice"
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />
        <div className="war-room-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="war-room-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="war-room-ambient-light pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="war-room-embers pointer-events-none absolute inset-0" aria-hidden="true">
          {WAR_ROOM_EMBERS.map((ember, index) => (
            <span
              key={index}
              className="war-room-ember"
              style={{
                left: `${ember.x}%`,
                top: `${ember.y}%`,
                width: `${ember.size}px`,
                height: `${ember.size}px`,
                animationDelay: ember.delay,
                animationDuration: ember.duration,
              }}
            />
          ))}
        </div>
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
          // 9 Dec 2026 mobile-format pass: the chip is centred on
          // the hotspot, so the Menu chip (centre x 93%) ran ~13 px
          // past the surface's right edge. Edge hotspots pin their
          // chip to the surface edge instead.
          const chipAlign =
            hot.x > 70
              ? 'left-auto right-0 translate-x-0'
              : hot.x < 15
                ? 'left-0 translate-x-0'
                : 'left-1/2 -translate-x-1/2';
          const sectionNumber = String(hotspotIds.indexOf(id) + 1).padStart(2, '0');
          return (
            <button
              key={id}
              type="button"
              ref={id === 'shop' ? shopHotspotRef : id === 'map' ? mapHotspotRef : undefined}
              style={style}
              aria-label={captions[id] ? `${hot.label} — ${captions[id]}` : hot.label}
              data-testid={testids[id]}
              className={`absolute flex items-center justify-center focus-visible:outline-2 focus-visible:outline-[#e8a33d] ${
                focus ? 'onboard-focus pointer-events-none' : ''
              }`}
              onPointerDown={(e) => {
                if (focus) return;
                pressRef.current = id;
                downPosRef.current = { x: e.clientX, y: e.clientY };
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
              onPointerMove={(e) => {
                // A drag is a pan, not a press: once the pointer
                // has moved ~10 px from where it went down, cancel
                // the press so dragging across a hotspot never
                // navigates.
                const down = downPosRef.current;
                if (down && pressRef.current === id) {
                  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) {
                    clearHold();
                    pressRef.current = null;
                    downPosRef.current = null;
                    setActiveId(null);
                  }
                }
              }}
              onPointerUp={(e) => {
                if (e.pointerType === 'mouse' && pressRef.current !== id) return;
                clearHold();
                if (pressRef.current === id) {
                  pressRef.current = null;
                  downPosRef.current = null;
                  activate(id);
                }
                setActiveId(null);
              }}
              onPointerCancel={() => {
                clearHold();
                pressRef.current = null;
                downPosRef.current = null;
                setActiveId(null);
              }}
              onPointerLeave={(e) => {
                // A finger sliding off mid-press cancels the press
                // (no navigation); a mouse leaving just clears the
                // hover highlight.
                if (pressRef.current === id) {
                  clearHold();
                  pressRef.current = null;
                  downPosRef.current = null;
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
              <span className={`war-section-label pointer-events-none absolute z-[2] flex flex-col ${chipBelow ? 'top-full mt-1' : 'bottom-full mb-1'} ${chipAlign}`} aria-hidden="true">
                <span className="war-section-label__name">{sectionNumber} // {hot.label}</span>
                <span className="war-section-label__note">{sectionNotes[id]}</span>
              </span>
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
                  className={`chip-pop pointer-events-none absolute z-10 flex flex-col items-center gap-0.5 whitespace-nowrap rounded border border-[#e8c27a]/60 bg-black/85 px-2 py-1 text-center shadow-[0_2px_8px_rgba(0,0,0,0.55)] ${chipAlign} ${
                    chipBelow ? 'top-full mt-1' : 'bottom-full mb-1'
                  }`}
                >
                  <span className="text-xs font-bold leading-none text-[#fbe6cc]">{hot.label}</span>
                  {captions[id] && (<span className="text-[11px] leading-tight text-[#cbb79b]">{captions[id]}</span>)}
                </span>
              )}
            </button>
          );
        })}
        </div>
      </div>
        <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-8 rounded-l-xl bg-gradient-to-r from-[#17100a] to-transparent transition-opacity ${atStart ? 'opacity-0' : 'opacity-100'}`} />
        <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-8 rounded-r-xl bg-gradient-to-l from-[#17100a] to-transparent transition-opacity ${atEnd ? 'opacity-0' : 'opacity-100'}`} />
      </div>
      <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-[#bda889]" id="garage-destination-hint">
        Swipe the table · or choose a destination
      </p>
      <div className="mt-1 flex gap-1.5 overflow-x-auto pb-1" aria-label="Garage destinations" aria-describedby="garage-destination-hint">
        {hotspotIds.map((id, index) => (
          <button
            key={id}
            type="button"
            onClick={() => activate(id)}
            className="min-h-[44px] shrink-0 rounded-full border border-[#8b6334]/70 bg-[#24170d]/90 px-2.5 text-[11px] font-semibold text-[#fbe6cc]"
            aria-label={`Open ${WAR_ROOM_HOTSPOTS[id].label}`}
          >
            {String(index + 1).padStart(2, '0')} · {WAR_ROOM_HOTSPOTS[id].label}
          </button>
        ))}
      </div>
    </div>
  );
}
