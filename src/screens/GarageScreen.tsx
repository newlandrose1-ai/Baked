/**
 * Gaz's garage: the home hub after the intro.
 *
 * Tabbed single viewport (8 Dec 2026, garage tabs pass — see
 * docs/AUDIT-UX-2026-12-08.md): Room | Today | Desk under the
 * sticky Hud. One tab at a time, each fitting one phone viewport
 * with no scrolling. Tabs are local UI state — the save shape
 * does not change. Relevance rule: each tab shows only what the
 * player needs for that job; no number appears twice (the Hud is
 * the single source for day/cash/salt/flour/AP — the old "Stock
 * & cash" section was deleted as pure duplication, its testids
 * moved to the Hud). First visit runs Gaz's short walkthrough
 * (src/game/onboarding.ts); the cat stays quiet until it's done.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { OvenPanel, RubbishPanel, WholesalerPanel } from '../components/GaragePanels.tsx';
import GarageRoom from '../components/GarageRoom.tsx';
import { GarageZoneSheet } from '../components/GarageZoneSheet.tsx';
import { Hud } from '../components/Hud.tsx';
import { asset } from '../lib/asset.ts';
import type { GarageZoneId } from '../game/config.ts';
import * as C from '../game/config.ts';
import { buyFlour, buySalt, canStartShift, endDay, hireWorker, todaysOrders } from '../game/engine.ts';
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

type GarageTab = 'room' | 'today' | 'desk';

const TAB_LABELS: Record<GarageTab, string> = {
  room: 'Room',
  today: 'Today',
  desk: 'Desk',
};

export default function GarageScreen() {
  const nav = useNavigate();
  const { game } = useStore();
  const onboarding = useOnboarding();
  const step = currentStep(onboarding);
  const onboardingActive = step !== null;

  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [tip, setTip] = useState<number | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const [panel, setPanel] = useState<'wholesaler' | 'oven' | 'rubbish' | null>(null);
  const [deskHighlight, setDeskHighlight] = useState(false);
  const deskTimer = useRef<number | null>(null);
  // Tabs are local UI state (useState, NOT GameState — the save
  // shape must not change). While the walkthrough is active the
  // Room tab is forced: both onboarding targets are zone buttons
  // on the Room tab, so the target must exist in the DOM.
  const [tab, setTab] = useState<GarageTab>('room');
  const visibleTab: GarageTab = onboardingActive ? 'room' : tab;
  // The day summary is a collapsible "Last night" section on the
  // Today tab — collapsed by default, directly above End Day, so
  // the feedback lands where the player is looking.
  const [summaryOpen, setSummaryOpen] = useState(false);
  // Onboarding re-point (8 Dec 2026, garage hub pass): the walkthrough's
  // 'inventory' step now targets the Wholesaler zone and 'map' the
  // Dispatch zone — the refs live on the room's zone buttons.
  const inventoryRef = useRef<HTMLButtonElement>(null);
  const mapRef = useRef<HTMLButtonElement>(null);
  const deskRef = useRef<HTMLElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);

  // Clear the Desk highlight timer on unmount.
  useEffect(() => () => {
    if (deskTimer.current !== null) window.clearTimeout(deskTimer.current);
  }, []);

  // The walkthrough's target is always visible (the Room tab is
  // forced while onboarding is active and the layout does not
  // scroll), so there is nothing to scroll into view — just focus
  // the CTA.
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

  // Zone taps: Dispatch navigates to the map, the Aquarium Wall
  // opens the Glass Palace (the Fishtank app, an optional side
  // feature — no AP, no cost, not part of the day loop), Desk
  // switches to the Desk tab, the other three open their panel.
  // While the walkthrough is active, zone taps are ignored — the
  // dialog is the interaction, and a tap that silently did
  // nothing (or left the garage mid-step) would be worse.
  const handleZone = (zone: GarageZoneId) => {
    if (onboardingActive) return;
    if (zone === 'aquarium') {
      nav('/minigames/aquarium');
      return;
    }
    if (zone === 'dispatch') {
      nav('/map');
      return;
    }
    if (zone === 'desk') {
      setTab('desk');
      setDeskHighlight(true);
      if (deskTimer.current !== null) window.clearTimeout(deskTimer.current);
      deskTimer.current = window.setTimeout(() => setDeskHighlight(false), 1600);
      return;
    }
    if (zone === 'wholesaler' || zone === 'oven' || zone === 'rubbish') setPanel(zone);
  };

  const onEndDay = () => {
    const r = store.dispatch(endDay);
    setFlash(r.ok ? { ok: true, text: r.message ?? 'Day done.' } : { ok: false, text: r.reason });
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
  const pendingCount = orders.filter((o) => o.status === 'pending').length;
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
        {/* Tabs: one tab at a time, each fitting one phone viewport.
            The dead pb-28/pb-64 bottom padding is gone with the
            scroll — the layout fits, so nothing needs pushing up.
            WARMED 8 Dec 2026 (visual-consistency sweep): the tab
            bar was black/40 — now warm dark brown, same family
            as the map and salt screens. */}
        <div role="tablist" aria-label="Garage sections" className="mb-3 grid grid-cols-3 gap-1 rounded-xl border border-[#4c3420] bg-[#1d130c]/70 p-1">
          {(['room', 'today', 'desk'] as GarageTab[]).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={visibleTab === id}
              data-testid={`garage-tab-${id}`}
              onClick={() => setTab(id)}
              className={`flex min-h-[44px] items-center justify-center gap-1 rounded-lg px-2 text-sm font-semibold ${
                visibleTab === id ? 'bg-[#e29d3e] text-[#241914]' : 'text-[#d9c4a6] hover:bg-white/5'
              }`}
            >
              {TAB_LABELS[id]}
              {id === 'today' && pendingCount > 0 && (
                <span className="font-mono text-xs" aria-label={`${pendingCount} pending orders`}>· {pendingCount}</span>
              )}
            </button>
          ))}
        </div>

        {/* Room tab: the room + Gaz's line only. Nothing else.
            On desktop the room stays a readable column (max-w-lg)
            instead of scaling to the full 4xl shell — the room is
            drawn for phone width. The tab fills the viewport
            (8 Dec 2026 sweep): Gaz's line sits at the bottom so
            the room doesn't leave a black void under it. */}
        {visibleTab === 'room' && (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col lg:max-w-lg">
            <GarageRoom
              game={game}
              onZone={handleZone}
              onboardingFocus={step?.target ?? null}
              inventoryZoneRef={inventoryRef}
              mapZoneRef={mapRef}
            />
            <div className="mt-auto flex items-center gap-2 pt-3" aria-label="Gaz" data-testid="gaz-card">
              <GazAvatar className="h-12 w-12" />
              <p className="min-w-0 text-[15px] italic leading-snug text-[#efdcbf]" data-testid="gaz-line">“{onboardingActive ? 'Hang on, let me show you round.' : idleLine}”</p>
            </div>
          </div>
        )}

        {/* Today tab: compact order rows, the "Last night" summary
            directly above End Day, End Day pinned at the bottom.
            Stock lives in the Hud and the Wholesaler panel — the
            old Stock & cash section was deleted as duplication. */}
        {visibleTab === 'today' && (
          <section aria-label="Today's orders" data-testid="garage-orders" className="flex flex-1 flex-col">
            {orders.length === 0 && <p className="text-sm text-[#d9c4a6]">No orders today.</p>}
            <ul className="space-y-2">
              {orders.map((o) => (
                <li key={o.id} className="neon-card rounded-xl p-2">
                  <div className="flex min-h-[44px] items-center gap-2">
                    <span className="min-w-0 flex-1 truncate font-semibold text-[#fbe6cc]">
                      {o.customerName} · {o.targetWeight} g {o.kind === 'flour' ? 'loaf' : 'salt bag'} · <span className="font-mono">${o.price}</span>
                    </span>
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
                      <span className="shrink-0 text-[11px] text-[#cbb79b]">{o.status}</span>
                    )}
                  </div>
                  <p className="flex min-h-[44px] flex-wrap items-center gap-x-1 text-xs text-[#cbb79b]">
                    <button
                      type="button"
                      onClick={() => nav(`/map?node=${o.locationId}`)}
                      className="inline-flex min-h-[44px] items-center font-semibold text-[#e8a33d] underline decoration-dotted underline-offset-2"
                    >
                      {o.locationName}
                    </button>
                    <span>
                      · loyalty <span className="font-mono">{game.loyalty[o.regularId] ?? 0}</span> · tells <span className="font-mono">{game.tells[o.regularId] ?? 0}/3</span>
                    </span>
                    {o.status !== 'pending' && o.deliveredGrams !== null && (
                      <span>
                        · delivered <span className="font-mono">{o.deliveredGrams} g</span> · {o.outcome?.replace('-', ' ')} · earned <span className="font-mono">${o.revenue ?? 0}</span>
                      </span>
                    )}
                  </p>
                </li>
              ))}
            </ul>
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
            <div className="mt-auto pt-2">
              <button type="button" onClick={onEndDay} className="btn-ghost flex min-h-[56px] w-full items-center justify-center gap-2" data-testid="garage-end-day">
                End Day {game.day} → Day {game.day + 1}
              </button>
              {flashEl}
            </div>
          </section>
        )}

        {/* Desk tab: the whole Desk, no scroll to reach it.
            The hiring button is pinned at the bottom (8 Dec 2026
            sweep) so a bare Desk doesn't leave a void. */}
        {visibleTab === 'desk' && (
          <section
            ref={deskRef}
            className={`neon-card flex flex-1 flex-col rounded-xl p-3 ${deskHighlight ? 'onboard-focus' : ''}`}
            aria-label="The Desk"
            data-testid="garage-desk"
          >
            <h2 className="mb-2 font-serif-baked text-lg font-bold text-[#fbe6cc]">The Desk</h2>
            <p className="mb-1 text-xs text-[#cbb79b]">Ledger — not yet. The hiring half is real; the ledger and profile stats (bible §9) are not built yet.</p>
            <p className="text-sm text-[#cbb79b]">
              {shiftGate.ok
                ? `Hiring shifts: ${shiftsLeft} left today · ${C.SHIFT_AP_COST} AP a shift · ${game.resumePile.length} resumes in the folder.`
                : shiftGate.reason}
            </p>
            {game.keptResumes.length === 0 && game.workers.length === 0 && (
              <p className="text-sm text-[#d9c4a6]">
                No resumes yet — run a hiring shift below and keep the ones worth their day rate.
              </p>
            )}
            {game.keptResumes.length > 0 && (
              <ul className="mt-2 space-y-2">
                {game.keptResumes.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#4c3420] bg-black/35 p-2">
                    <span className="min-w-0 text-sm">
                      <span className="block truncate"><strong>{r.name}</strong> · {r.role}</span>
                      <span className="block text-xs text-[#cbb79b]">skill <span className="font-mono">{r.skill}/5</span> · <span className="font-mono">${r.rate}</span>/day · {r.verdict}</span>
                    </span>
                    <button type="button" onClick={() => onHire(r.id)} className="btn-primary min-h-[44px] shrink-0 px-3">
                      Hire
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {game.workers.length > 0 && (
              <div className="mt-2">
                <p className="text-sm font-semibold text-[#fbe6cc]">On the payroll:</p>
                <ul className="mt-1 space-y-1 text-sm text-[#d9c4a6]">
                  {game.workers.map((w) => (
                    <li key={w.id}>
                      {w.name} · skill <span className="font-mono">{w.skill}/5</span> · <span className="font-mono">${w.rate}</span>/day ·{' '}
                      {w.stationedAt ? `stationed at ${w.stationedAt}` : 'unstationed — station them from the Map'}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-auto pt-3">
              <button
                type="button"
                onClick={() => nav('/minigames/hiring')}
                disabled={!shiftGate.ok}
                className="btn-ghost min-h-[44px] w-full px-4 disabled:opacity-50"
              >
                {shiftGate.ok
                  ? `Run the Hiring Pile · ${C.SHIFT_AP_COST} AP`
                  : 'No hiring shift left today'}
              </button>
              {flashEl}
            </div>
          </section>
        )}
      </main>

      {/* Zone panels — Wholesaler, Oven, Hard Rubbish. The sheet
          pattern is the map's NodeSheet; every panel returns to the
          garage with "← Back to the garage". */}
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

      {/* The cat */}
      <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-3 z-30 flex flex-col items-end">
        {tipOpen && tip !== null && !onboardingActive && (
          <div className="speech-bubble fade-in mb-2 max-w-[min(17rem,calc(100vw-2rem))] rounded-xl bg-[#f6ead5] px-3 py-2 pr-12 text-sm text-[#2a1a0e] shadow-xl" role="status" data-testid="cat-tip">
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
          <CatGlyph className={`h-14 w-14 rounded-full ${onboardingActive ? '' : 'cat-bob'}`} />
        </button>
      </div>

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
