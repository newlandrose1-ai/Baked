/**
 * Gaz's garage: the home hub after the intro.
 *
 * War-room table (8 Dec 2026 — replaces the Room | Today | Desk
 * tabs and the code-drawn SVG room, per Hamish's direction):
 * the supplied war-room art is the menu surface, and every
 * feature on the table is a hotspot that navigates or opens a
 * bottom sheet (see src/components/WarRoomGarage.tsx). One
 * screen: the table, Gaz's line, a compact orders strip, the
 * "Last night" summary, and End Day in a sticky bar at the
 * bottom — the day's main action is always reachable even when
 * the page scrolls on short phones (9 Dec 2026 mobile-format
 * pass; the old "one viewport, no scrolling" claim didn't hold
 * at 360 px). The Hud is the single source for day/cash/salt/
 * flour/AP. First visit runs Gaz's short walkthrough
 * (src/game/onboarding.ts).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import DayOneIntro from '../components/DayOneIntro.tsx';
import { DeskPanel, OvenPanel, RubbishPanel, WholesalerPanel } from '../components/GaragePanels.tsx';
import { useCustomerDiscovery } from '../components/CustomerReveal.tsx';
import { GarageZoneSheet } from '../components/GarageZoneSheet.tsx';
import { Hud } from '../components/Hud.tsx';
import WarRoomGarage from '../components/WarRoomGarage.tsx';
import { asset } from '../lib/asset.ts';
import { WAR_ROOM_HOTSPOTS, type WarRoomHotspotId } from '../game/config.ts';
import * as C from '../game/config.ts';
import { buyFlour, buySalt, canStartShift, endDay, hireWorker, rest, todaysOrders } from '../game/engine.ts';
import {
  advanceOnboarding,
  currentStep,
  ONBOARDING_STEPS,
  setOnboarding,
  skipOnboarding,
  type FirstBakeGuidePhase,
  useOnboarding,
} from '../game/onboarding.ts';
import { hasProgress, store, useStore } from '../game/store.ts';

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
// NOTE: the sheet's title art spells him "Gav"; the bible and this
// screen say "Gaz" (confirmed 9 Dec 2026). Only the Default portrait
// crop is ever shown in-game, so no "Gav" text reaches the player.
// See docs/OPEN-QUESTIONS.md #13.
const GAZ = { src: asset('/art/gaz.webp'), sheet: { w: 1536, h: 1024 }, rect: { x: 12, y: 553, w: 300, h: 300 } };
// 9 Dec 2026: the tip-giving cat widget that sat at the end of Gaz's
// line row was removed at Hamish's direction, ahead of Cat the
// character replacing it. See docs/OPEN-QUESTIONS.md #14.

const GazAvatar = ({ className }: { className?: string }) => (
  <SheetCrop {...GAZ} label="Gaz" className={`shrink-0 rounded-lg border-2 border-[#b88a4a]/70 ${className ?? ''}`} />
);

export default function GarageScreen() {
  const nav = useNavigate();
  const { startOrder } = useCustomerDiscovery();
  const location = useLocation();
  const routeState = (location.state as { initialStation?: string; firstDayIntro?: boolean } | null) ?? null;
  const { game } = useStore();
  const onboarding = useOnboarding();
  const initialStationHandoffRef = useRef(
    routeState?.initialStation === 'oven',
  );
  const [firstDayIntroOpen, setFirstDayIntroOpen] = useState(
    () => routeState?.firstDayIntro === true && !hasProgress(store.getState()),
  );
  const dismissDayOneIntro = useCallback(() => setFirstDayIntroOpen(false), []);
  const step = initialStationHandoffRef.current ? null : currentStep(onboarding);
  const onboardingActive = step !== null;

  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [dayBeat, setDayBeat] = useState<{ day: number; money: number; ap: number; heat: number } | null>(null);
  const [panel, setPanel] = useState<'wholesaler' | 'oven' | 'rubbish' | 'desk' | null>(null);
  const [firstBakeGuidePhase, setFirstBakeGuidePhase] = useState<FirstBakeGuidePhase | null>(null);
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
  const onboardingRef = useRef<HTMLElement>(null);

  // Consume the one-shot garage-entry state immediately so refresh/back
  // cannot replay the first-day scene or the New Bake station handoff.
  useEffect(() => {
    const state = location.state as { initialStation?: string; firstDayIntro?: boolean } | null;
    if (state?.initialStation !== 'oven' && state?.firstDayIntro !== true) return;
    if (state?.initialStation === 'oven') {
      setPanel('oven');
      setFirstBakeGuidePhase('start');
      skipOnboarding();
    }
    nav(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, nav]);

  // The walkthrough's target is always visible (the table does
  // not scroll), so there is nothing to scroll into view — just
  // focus the CTA.
  useEffect(() => {
    if (!step || firstDayIntroOpen) return;
    const dialog = onboardingRef.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ctaRef.current?.focus({ preventScroll: true });
    if (!dialog) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        .filter((element) => !element.hasAttribute('disabled') && element.getAttribute('aria-hidden') !== 'true');
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener('keydown', onKeyDown);
    return () => {
      dialog.removeEventListener('keydown', onKeyDown);
      previous?.focus({ preventScroll: true });
    };
  }, [step, firstDayIntroOpen]);

  useEffect(() => {
    if (!dayBeat) return;
    const timer = window.setTimeout(() => setDayBeat(null), 2200);
    return () => window.clearTimeout(timer);
  }, [dayBeat]);

  if (!game) return null;

  const advance = () => {
    if (!step) return;
    if (step.target === 'inventory') {
      setPanel('wholesaler');
      setOnboarding(advanceOnboarding(onboarding));
    } else if (step.target === 'map') {
      setOnboarding(advanceOnboarding(onboarding));
      nav('/map', { state: { firstMapTip: true } });
    } else {
      setOnboarding(skipOnboarding());
      setFirstBakeGuidePhase('start');
      setPanel('oven');
    }
  };
  const skip = () => setOnboarding(skipOnboarding());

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
    const before = game;
    const r = store.dispatch(endDay);
    if (r.ok) {
      const after = store.getState();
      setSummaryOpen(true);
      setDayBeat({
        day: after.day,
        money: after.money - before.money,
        ap: after.ap - before.ap,
        heat: after.heat - before.heat,
      });
      setFlash({ ok: true, text: r.message ?? 'Morning shift ready.' });
    } else {
      setFlash({ ok: false, text: r.reason });
    }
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
  const pendingOrders = orders.filter((o) => o.status === 'pending');
  // The hiring shift gate (8 Dec 2026, v2 merge): the Desk button
  // asks the engine before offering the shift — same rule as the
  // Recruit Location sheet and the minigame itself.
  const shiftGate = canStartShift(game);
  const shiftsLeft = C.SHIFTS_PER_DAY - game.shiftsToday;
  const idleLine = pendingOrder
    ? `${pendingOrder.customerName} is at ${pendingOrder.locationName}.`
    : 'Easy, mate.';

  const flashEl = flash ? (
    <p role="status" className={`mt-2 rounded px-3 py-2 text-sm ${flash.ok ? 'bg-[#2f4a2c]/85 text-[#e3f5dd]' : 'bg-[#5e1b17]/85 text-[#ffd9d4]'}`} data-testid="garage-flash">
      {flash.text}
    </p>
  ) : null;

  return (
    <div className="pixel-bg screen-frame relative flex flex-col overflow-x-clip text-[#e8e6e3]" data-testid="garage">
      {/* The old "Gaz's Garage" header is gone (8 Dec 2026, garage
          tabs pass): it duplicated the Hud (Day + bakery name) and
          cost ~100 px on every tab. The Hud is the header now. */}
      <Hud game={game} />

      {/* 9 Dec 2026 mobile-format pass: px-3 had no left/right
          safe-area insets (landscape / side cutouts). */}
      <main className="relative mx-auto min-h-0 w-full max-w-md flex-1 overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-3 lg:max-w-4xl">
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

        {/* Gaz's line. (9 Dec 2026: the tip-giving cat widget that
            sat at the end of this row was removed at Hamish's
            direction, ahead of Cat the character replacing it.) */}
        <div className="mt-3 flex items-center gap-2" aria-label="Gaz" data-testid="gaz-card">
          <GazAvatar className="h-10 w-10 sm:h-12 sm:w-12" />
          <p className="min-w-0 flex-1 text-[15px] italic leading-snug text-[#efdcbf]" data-testid="gaz-line">“{onboardingActive ? 'Hang on, let me show you round.' : idleLine}”</p>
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
                    // 9 Dec 2026 mobile-format pass: the button was
                    // only ~20 px tall (its text) inside a 44 px
                    // row. Now the full row height is tappable;
                    // the inner span carries the truncation.
                    className="flex min-h-[44px] min-w-0 flex-1 items-center py-1 text-left text-sm font-semibold text-[#fbe6cc]"
                    aria-label={`${o.customerName}'s order at ${o.locationName} — show on map`}
                  >
                    <span className="min-w-0 flex-1 truncate">{o.customerName} · {o.targetWeight} g {o.kind === 'flour' ? 'loaf' : 'salt bag'} · <span className="font-mono">${o.price}</span> · <span className="font-mono text-[#cbb79b]">{o.regularId === 'tony' ? 2 : 1} AP</span></span>
                  </button>
                  {o.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => startOrder(o)}
                      className="btn-primary min-h-[44px] shrink-0 px-3"
                      aria-label={`Bake ${o.customerName}'s order`}
                    >
                      Bake it
                    </button>
                  ) : (
                    <span className="shrink-0 text-xs text-[#cbb79b]">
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

      </main>

      {/* End Day bar — sticky at the bottom of the screen
          (9 Dec 2026 mobile-format pass: it used to sit below the
          fold on a standard phone — ~770 px of content in a 740 px
          viewport. The bar is opaque so content scrolls under it;
          the flash reads above Rest so it's seen, not missed
          below the fold). */}
      <div className="sticky bottom-0 z-10 mx-auto w-full max-w-md border-t border-[#4c3420] bg-[#17100a] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 lg:max-w-4xl">
        {flashEl}
        {pendingOrders.length > 0 && (
          <p
            className="mb-2 rounded-lg border border-[#8c4c32]/70 bg-[#3a2119]/85 px-3 py-2 text-xs leading-snug text-[#f3c4a8]"
            data-testid="garage-pending-warning"
          >
            {pendingOrders.length} pending order{pendingOrders.length === 1 ? '' : 's'} — End Day will cost {pendingOrders.length * Math.abs(C.MISSED_DAY_LOYALTY)} loyalty and add {pendingOrders.length * C.HEAT_MISSED_REGULAR} heat.
          </p>
        )}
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
      </div>

      {dayBeat && (
        <section className="day-beat fixed inset-x-3 top-1/2 z-[35] mx-auto max-w-md -translate-y-1/2 rounded-2xl border border-[#e8a04a]/70 bg-[#21150d]/95 p-5 text-center shadow-2xl" role="status" aria-live="polite" data-testid="day-beat">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e8a04a]">Morning shift ready</p>
          <h2 className="mt-1 font-serif-baked text-3xl font-bold text-[#fbe6cc]">Day {dayBeat.day}</h2>
          <div className="mt-4 grid grid-cols-3 gap-2 text-sm text-[#d9c4a6]">
            <span><strong className="block font-mono text-lg text-[#e3f5dd]">{dayBeat.money >= 0 ? '+' : ''}${dayBeat.money}</strong>cash</span>
            <span><strong className="block font-mono text-lg text-[#e3f5dd]">{dayBeat.ap >= 0 ? '+' : ''}{dayBeat.ap}</strong>AP reset</span>
            <span><strong className="block font-mono text-lg text-[#ffd9d4]">{dayBeat.heat >= 0 ? '+' : ''}{dayBeat.heat}</strong>heat</span>
          </div>
          <p className="mt-4 text-sm text-[#d9c4a6]">New orders are on the table. Your last-night summary is open below.</p>
        </section>
      )}

      {/* Hotspot panels — Wholesaler, Oven, Hard Rubbish, Desk.
          The sheet pattern is the map's NodeSheet; every panel
          returns to the garage with "← Back to the garage". */}
      {panel === 'wholesaler' && (
        <GarageZoneSheet title="Wholesaler" accent="#e8a33d" onClose={() => setPanel(null)}>
          <WholesalerPanel game={game} onBuySalt={onBuySalt} onBuyFlour={onBuyFlour} />
        </GarageZoneSheet>
      )}
      {panel === 'oven' && (
        <GarageZoneSheet title="Oven / Workbench" accent="#e8a33d" onClose={() => setPanel(null)}>
          <OvenPanel orders={orders} guidePhase={firstBakeGuidePhase} onGuidePhaseChange={setFirstBakeGuidePhase} />
        </GarageZoneSheet>
      )}
      {panel === 'rubbish' && (
        <GarageZoneSheet title="Hard Rubbish" accent="#c0452f" onClose={() => setPanel(null)}>
          <RubbishPanel speakerFound={game.speakerFound} />
        </GarageZoneSheet>
      )}
      {panel === 'desk' && (
        <GarageZoneSheet title="The Desk" accent="#e8a33d" onClose={() => setPanel(null)}>
          <DeskPanel game={game} shiftGate={shiftGate} shiftsLeft={shiftsLeft} onHire={onHire} onRunShift={() => nav('/minigames/hiring')} flash={flash} />
        </GarageZoneSheet>
      )}

      {/* Onboarding */}
      {step && !firstDayIntroOpen && (
        <>
          <div className="fade-in fixed inset-0 z-[45] bg-black/65" onClick={advance} data-testid="onboarding-scrim" aria-hidden="true" />
          <section
            ref={onboardingRef}
            role="dialog"
            aria-modal="true"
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
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff9aa6]">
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
                  Skip tour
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
      {firstDayIntroOpen && <DayOneIntro onDone={dismissDayOneIntro} />}
    </div>
  );
}
