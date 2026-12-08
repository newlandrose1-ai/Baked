/**
 * Gaz's garage: the home hub after the intro.
 *
 * War-room table (8 Dec 2026 — replaces the Room | Today | Desk
 * tabs and the code-drawn SVG room, per Hamish's direction):
 * the supplied war-room art is the menu surface, and every
 * feature on the table is a hotspot that navigates or opens a
 * bottom sheet (see src/components/WarRoomGarage.tsx). One
 * screen, one viewport, no scrolling: the table, Gaz's line,
 * a compact orders strip, the "Last night" summary, and End Day
 * pinned at the bottom. The Hud is the single source for
 * day/cash/salt/flour/AP. First visit runs Gaz's short
 * walkthrough (src/game/onboarding.ts); the cat stays quiet
 * until it's done.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { DeskPanel, OvenPanel, RubbishPanel, WholesalerPanel } from '../components/GaragePanels.tsx';
import { GarageZoneSheet } from '../components/GarageZoneSheet.tsx';
import { Hud } from '../components/Hud.tsx';
import WarRoomGarage from '../components/WarRoomGarage.tsx';
import { asset } from '../lib/asset.ts';
import { WAR_ROOM_HOTSPOTS, type WarRoomHotspotId } from '../game/config.ts';
import * as C from '../game/config.ts';
import { buyFlour, buySalt, canStartShift, endDay, hireWorker, rest, todaysOrders } from '../game/engine.ts';
import {
  advanceOnboarding,
  CAT_TIPS,
  currentStep,
  nextTipIndex,
  ONBOARDING_STEPS,
  setOnboarding,
  skipOnboarding,
  useOnboarding,
} from '../game/onboarding.ts';
import { store, useStore } from '../game/store.ts';

/** Crop a rectangle (source pixels) out of a character sheet, as a CSS background. */
function SheetCrop({ src, sheet, rect, className, label }: {
  src: string;
  sheet: { w: number; h: number };
  rect: { x: number; y: number; w: number; h: number };
  className?: string;
  label: string;
}) {
  const style: React.CSSProperties = {
    backgroundImage: `url(${src})`,
    backgroundSize: `${(sheet.w / rect.w) * 100}% ${(sheet.h / rect.h) * 100}%`,
    backgroundPosition: `${(rect.x / (sheet.w - rect.w)) * 100}% ${(rect.y / (sheet.h - rect.h)) * 100}%`,
    backgroundRepeat: 'no-repeat',
  };
  return <span role="img" aria-label={label} className={`block bg-[#2a1a0e] ${className ?? ''}`} style={style} />;
}

// Gaz "Default" portrait (bottom-left of the sheet).
// UPDATED 8 Dec 2026: the supplied Gaz.png is 1536×1024, not the
// 960×640 the original constants assumed. The Default portrait was
// located by measurement (bbox 8,540–203,942 in 0–1000 coords) and
// the 300×300 square crop at (12,553) was checked visually — it is
// the Default face, not cut off. See docs/art/ART.md.
// NOTE: the sheet spells him "Gav"; the bible and this screen say
// "Gaz". Spelling is unresolved — see docs/OPEN-QUESTIONS.md.
const GAZ = { src: asset('/art/gaz.webp'), sheet: { w: 1536, h: 1024 }, rect: { x: 12, y: 553, w: 300, h: 300 } };
// The cat's smug face. STILL MISSING 8 Dec 2026: /art/cat.webp
// does not exist — Cat_lock.jpg is Cat the character (a woman,
// full-body), not the garage cat animal, so it was NOT wired in
// here (see docs/art/ART.md). Until the art decision lands
// (docs/OPEN-QUESTIONS.md #14), the tip button is a simple drawn
// cat silhouette — a UI glyph, not art — instead of a broken image.
const CatGlyph = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#2a1a0e" />
    <path
      d="M20 44c0-9 5-15 12-15s12 6 12 15c0 3-2 5-5 5H25c-3 0-5-2-5-5Z"
      fill="#e8c27a"
    />
    <path d="M22 30l-3-8 8 3M42 30l3-8-8 3" fill="#e8c27a" />
    <circle cx="27" cy="38" r="1.8" fill="#2a1a0e" />
    <circle cx="37" cy="38" r="1.8" fill="#2a1a0e" />
    <path d="M29 43h6" stroke="#2a1a0e" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const GazAvatar = ({ className }: { className?: string }) => (
  <SheetCrop {...GAZ} label="Gaz" className={`shrink-0 rounded-lg border-2 border-[#b88a4a]/70 ${className ?? ''}`} />
);

export default function GarageScreen() {
  const nav = useNavigate();
  const { game } = useStore();
  const onboarding = useOnboarding();
  const step = currentStep(onboarding);
  const onboardingActive = step !== null;

  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [tip, setTip] = useState<number | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const [panel, setPanel] = useState<'wholesaler' | 'oven' | 'rubbish' | 'desk' | null>(null);
  // The day summary is a collapsible "Last night" section directly
  // above End Day, so the feedback lands where the player is
  // looking.
  const [summaryOpen, setSummaryOpen] = useState(false);
  // Onboarding re-point (8 Dec 2026, war-room pass): the
  // walkthrough's 'inventory' step now targets the shop hotspot
  // and 'map' the map hotspot — the refs live on the table's
  // hotspot buttons, which are always in the DOM (no tabs to
  // force anymore).
  const shopHotspotRef = useRef<HTMLButtonElement>(null);
  const mapHotspotRef = useRef<HTMLButtonElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);

  // The walkthrough's target is always visible (the table does
  // not scroll), so there is nothing to scroll into view — just
  // focus the CTA.
  useEffect(() => {
    if (!step) return;
    ctaRef.current?.focus({ preventScroll: true });
  }, [step]);

  // Tip bubble closes itself after a while.
  useEffect(() => {
    if (!tipOpen) return;
    const t = window.setTimeout(() => setTipOpen(false), 7000);
    return () => clearTimeout(t);
  }, [tipOpen, tip]);

  if (!game) return null;

  const advance = () => setOnboarding(advanceOnboarding(onboarding));
  const skip = () => setOnboarding(skipOnboarding());

  const pokeCat = () => {
    if (onboardingActive) return; // tips are off while Gaz is talking
    const next = nextTipIndex(tip);
    setTip(next);
    setTipOpen(true);
  };

  // Buying lives in the Wholesaler panel now — the panel shows the
  // result in place, so these return the engine result instead of
  // setting the Garage flash.
  const onBuySalt = () => {
    const r = store.dispatch(buySalt);
    return { ok: r.ok, text: r.ok ? (r.message ?? 'Bought salt.') : r.reason };
  };

  const onBuyFlour = () => {
    const r = store.dispatch(buyFlour);
    return { ok: r.ok, text: r.ok ? (r.message ?? 'Bought flour.') : r.reason };
  };

  // Hotspot taps: routes navigate, panels open as bottom sheets.
  // While the walkthrough is active, hotspot taps are ignored —
  // the dialog is the interaction, and a tap that silently did
  // nothing (or left the garage mid-step) would be worse.
  const handleHotspot = (id: WarRoomHotspotId) => {
    if (onboardingActive) return;
    const dest = WAR_ROOM_HOTSPOTS[id].dest;
    if (dest.kind === 'route') {
      nav(dest.to);
      return;
    }
    setPanel(dest.panel);
  };

  const onEndDay = () => {
    const r = store.dispatch(endDay);
    setFlash(r.ok ? { ok: true, text: r.message ?? 'Day done.' } : { ok: false, text: r.reason });
  };

  // Rest (HANDOVER §11.2 / §14.2): 1 AP to cool the heat down
  // before the day transition. Useless with no heat, so the
  // button is off then — same rule as the engine.
  const onRest = () => {
    const r = store.dispatch(rest);
    setFlash(r.ok ? { ok: true, text: r.message ?? 'Rested.' } : { ok: false, text: r.reason });
  };

  const onHire = (resumeId: number) => {
    const r = store.dispatch((g) => hireWorker(g, resumeId));
    setFlash(r.ok ? { ok: true, text: r.message ?? 'Hired.' } : { ok: false, text: r.reason });
  };

  // FIXED 8 Dec 2026 (audit): the idle line used to look up a
  // "regular in the Suburbs" that does not exist in the bible and
  // assumed the customer was female. It now names the first pending
  // order's actual regular and where they are today.
  const orders = todaysOrders(game);
  const pendingOrder = orders.find((o) => o.status === 'pending');
  // The hiring shift gate (8 Dec 2026, v2 merge): the Desk button
  // asks the engine before offering the shift — same rule as the
  // Recruit Location sheet and the minigame itself.
  const shiftGate = canStartShift(game);
  const shiftsLeft = C.SHIFTS_PER_DAY - game.shiftsToday;
  const idleLine = pendingOrder
    ? `${pendingOrder.customerName}'s after ${pendingOrder.targetWeight} g today. Find them at ${pendingOrder.locationName} on the map.`
    : orders.length > 0
      ? `All of today's orders are done. Easy, mate… grab a scroll and have a yarn.`
      : 'Easy, mate… grab a scroll and have a yarn.';

  const flashEl = flash ? (
    <p role="status" className={`mt-2 rounded px-3 py-2 text-sm ${flash.ok ? 'bg-[#2f4a2c]/85 text-[#e3f5dd]' : 'bg-[#5e1b17]/85 text-[#ffd9d4]'}`} data-testid="garage-flash">
      {flash.text}
    </p>
  ) : null;

  return (
    <div className="pixel-bg relative flex min-h-dvh flex-col overflow-x-clip text-[#f6ead5]" data-testid="garage">
      {/* The old "Gaz's Garage" header is gone (8 Dec 2026, garage
          tabs pass): it duplicated the Hud (Day + bakery name) and
          cost ~100 px on every tab. The Hud is the header now. */}
      <Hud game={game} />

      <main className="relative mx-auto flex w-full max-w-md flex-1 flex-col px-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 lg:max-w-4xl">
        {/* The war-room table: the whole garage menu is one image
            with hotspots. No tabs — every destination is a feature
            on the table. */}
        <WarRoomGarage
          game={game}
          onHotspot={handleHotspot}
          onboardingFocus={step?.target ?? null}
          shopHotspotRef={shopHotspotRef}
          mapHotspotRef={mapHotspotRef}
        />

        {/* Gaz's line + the cat. The cat sits at the end of this
            row (not floating over End Day anymore) and its tip
            bubble opens upward over the table. */}
        <div className="mt-3 flex items-center gap-2" aria-label="Gaz" data-testid="gaz-card">
          <GazAvatar className="h-10 w-10 sm:h-12 sm:w-12" />
          <p className="min-w-0 flex-1 text-[15px] italic leading-snug text-[#efdcbf]" data-testid="gaz-line">“{onboardingActive ? 'Hang on, let me show you round.' : idleLine}”</p>
          <div className="relative shrink-0">
            {tipOpen && tip !== null && !onboardingActive && (
              <div className="speech-bubble fade-in absolute bottom-full right-0 mb-2 w-[min(17rem,calc(100vw-2rem))] rounded-xl bg-[#f6ead5] px-3 py-2 pr-12 text-sm text-[#2a1a0e] shadow-xl" role="status" data-testid="cat-tip">
                <button type="button" onClick={() => setTipOpen(false)} className="absolute right-0.5 top-0.5 flex min-h-[44px] min-w-[44px] items-center justify-center rounded text-[#6b5236]" aria-label="Close tip">
                  <X className="h-3.5 w-3.5" />
                </button>
                {CAT_TIPS[tip]}
              </div>
            )}
            <button
              type="button"
              onClick={pokeCat}
              aria-disabled={onboardingActive}
              aria-label={onboardingActive ? 'The cat is listening to Gaz' : 'Poke the cat for a tip'}
              title={onboardingActive ? 'Busy listening to Gaz' : 'Tap for a tip'}
              className={`rounded-full border-2 border-[#b88a4a] shadow-lg ${onboardingActive ? 'opacity-60' : ''}`}
              data-testid="garage-cat"
            >
              <CatGlyph className={`h-12 w-12 rounded-full ${onboardingActive ? '' : 'cat-bob'}`} />
            </button>
          </div>
        </div>

        {/* Today's orders, as a compact strip — one line per order.
            The order's name is the map link (tap it to see where
            the customer is today); Bake it goes straight to the
            minigame. Full detail (location, loyalty, tells) lives
            in the Oven panel, one tap on the oven away. */}
        <section aria-label="Today's orders" data-testid="garage-orders" className="mt-3">
          {orders.length === 0 && <p className="text-sm text-[#d9c4a6]">No orders today.</p>}
          <ul className="space-y-2">
            {orders.map((o) => (
              <li key={o.id} className="neon-card rounded-xl px-2 py-1">
                <div className="flex min-h-[44px] items-center gap-2">
                  <button
                    type="button"
                    onClick={() => nav(`/map?node=${o.locationId}`)}
                    className="min-w-0 flex-1 truncate text-left text-sm font-semibold text-[#fbe6cc]"
                    aria-label={`${o.customerName}'s order at ${o.locationName} — show on map`}
                  >
                    {o.customerName} · {o.targetWeight} g {o.kind === 'flour' ? 'loaf' : 'salt bag'} · <span className="font-mono">${o.price}</span>
                  </button>
                  {o.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => nav(o.kind === 'flour' ? `/minigames/flour?order=${o.id}` : `/minigames/salt?order=${o.id}`)}
                      className="btn-primary min-h-[44px] shrink-0 px-3"
                      aria-label={`Bake ${o.customerName}'s order`}
                    >
                      Bake it
                    </button>
                  ) : (
                    <span className="shrink-0 text-[11px] text-[#cbb79b]">
                      {o.status}{o.deliveredGrams !== null ? ` · ${o.deliveredGrams} g · $${o.revenue ?? 0}` : ''}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* "Last night" — collapsed by default, directly above End
            Day, so the feedback lands where the player is looking. */}
        {game.daySummary && (
          <div className="neon-card mt-2 rounded-xl" data-testid="day-summary">
            <button
              type="button"
              onClick={() => setSummaryOpen((v) => !v)}
              aria-expanded={summaryOpen}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 text-left"
            >
              <span className="font-serif-baked text-base font-bold text-[#fbe6cc]">Last night</span>
              <span className="text-xs text-[#cbb79b]">{summaryOpen ? '▾ hide' : '▸ show'}</span>
            </button>
            {summaryOpen && (
              <ul className="list-disc border-t border-[#4c3420] px-3 py-2 pl-8 text-sm text-[#d9c4a6]">
                {game.daySummary.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* End Day, pinned at the bottom of the screen. Rest sits
            above it: the heat release valve, 1 AP for −3 heat. */}
        <div className="mt-auto pt-2">
          <button
            type="button"
            onClick={onRest}
            disabled={game.ap < C.REST_AP_COST || game.heat <= 0}
            className="btn-ghost mb-2 flex min-h-[44px] w-full items-center justify-center gap-2 disabled:opacity-50"
            data-testid="garage-rest"
          >
            Rest — {C.REST_AP_COST} AP · −{Math.abs(C.HEAT_REST)} heat
          </button>
          <button type="button" onClick={onEndDay} className="btn-ghost flex min-h-[56px] w-full items-center justify-center gap-2" data-testid="garage-end-day">
            End Day {game.day} → Day {game.day + 1}
          </button>
          {flashEl}
        </div>
      </main>

      {/* Hotspot panels — Wholesaler, Oven, Hard Rubbish, Desk.
          The sheet pattern is the map's NodeSheet; every panel
          returns to the garage with "← Back to the garage". */}
      {panel === 'wholesaler' && (
        <GarageZoneSheet title="Wholesaler" tagline="Home Base tab · ingredients only" accent="#e8a33d" onClose={() => setPanel(null)}>
          <WholesalerPanel game={game} onBuySalt={onBuySalt} onBuyFlour={onBuyFlour} />
        </GarageZoneSheet>
      )}
      {panel === 'oven' && (
        <GarageZoneSheet title="Oven / Workbench" tagline="Today's baking" accent="#e8a33d" onClose={() => setPanel(null)}>
          <OvenPanel orders={orders} />
        </GarageZoneSheet>
      )}
      {panel === 'rubbish' && (
        <GarageZoneSheet title="Hard Rubbish" tagline="Selected finds, on display" accent="#c0452f" onClose={() => setPanel(null)}>
          <RubbishPanel speakerFound={game.speakerFound} />
        </GarageZoneSheet>
      )}
      {panel === 'desk' && (
        <GarageZoneSheet title="The Desk" tagline="Resumes · payroll · hiring" accent="#e8a33d" onClose={() => setPanel(null)}>
          <DeskPanel game={game} shiftGate={shiftGate} shiftsLeft={shiftsLeft} onHire={onHire} onRunShift={() => nav('/minigames/hiring')} flash={flash} />
        </GarageZoneSheet>
      )}

      {/* Onboarding */}
      {step && (
        <>
          <div className="fade-in fixed inset-0 z-[45] bg-black/65" onClick={advance} data-testid="onboarding-scrim" aria-hidden="true" />
          <section
            role="dialog"
            aria-label={`Gaz: ${step.title}`}
            onClick={advance}
            className="fade-in fixed inset-x-0 bottom-0 z-[55] mx-auto w-full max-w-md cursor-pointer px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:max-w-xl"
            data-testid="onboarding"
            data-step={step.id}
          >
            <div className="neon-card rounded-xl p-3">
              <div className="flex items-start gap-3">
                <GazAvatar className="h-14 w-14" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#ff9aa6]">
                    Gaz · <span className="font-mono tabular-nums">{onboarding.step + 1}/{ONBOARDING_STEPS.length}</span>
                  </p>
                  <p className="mt-0.5 rounded-lg bg-[#f6ead5] px-3 py-2 text-[15px] leading-snug text-[#2a1a0e]" data-testid="onboarding-line">
                    {step.line}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); skip(); }}
                  className="min-h-[44px] rounded px-3 text-sm text-[#cbb79b] underline-offset-2 hover:underline"
                  data-testid="onboarding-skip"
                >
                  Skip Intro
                </button>
                <button
                  ref={ctaRef}
                  type="button"
                  onClick={(e) => { e.stopPropagation(); advance(); }}
                  className="btn-primary min-h-[44px] px-5"
                  data-testid="onboarding-next"
                >
                  {step.cta}
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
