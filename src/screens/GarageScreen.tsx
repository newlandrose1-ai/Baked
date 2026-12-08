/**
 * Gaz's garage: the home hub after the intro. Stock and cash up front, the road out to the
 * map, a salt top-up, and the cat in the corner with tips. First visit runs Gaz's short
 * walkthrough (src/game/onboarding.ts); the cat stays quiet until it's done.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Map as MapIcon, ShoppingBag, X } from 'lucide-react';
import { Hud } from '../components/Hud.tsx';
import { asset } from '../lib/asset.ts';
import * as C from '../game/config.ts';
import { buyFlour, buySalt, canStartShift, endDay, hireWorker, todaysOrders } from '../game/engine.ts';
import {
  advanceOnboarding,
  CAT_TIPS,
  currentStep,
  nextTipIndex,
  ONBOARDING_STEPS,
  OnboardingTarget,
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
  const inventoryRef = useRef<HTMLElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);

  // Bring the highlighted part into view above Gaz's dialogue panel; focus the CTA.
  useEffect(() => {
    if (!step) return;
    const el = step.target === 'inventory' ? inventoryRef.current : step.target === 'map' ? mapRef.current : null;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView?.({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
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
  const focusClass = (t: OnboardingTarget) => (step && step.target === t ? 'onboard-focus pointer-events-none' : '');

  const pokeCat = () => {
    if (onboardingActive) return; // tips are off while Gaz is talking
    const next = nextTipIndex(tip);
    setTip(next);
    setTipOpen(true);
  };

  const onBuySalt = () => {
    const r = store.dispatch(buySalt);
    setFlash(r.ok ? { ok: true, text: r.message ?? 'Bought salt.' } : { ok: false, text: r.reason });
  };

  const onBuyFlour = () => {
    const r = store.dispatch(buyFlour);
    setFlash(r.ok ? { ok: true, text: r.message ?? 'Bought flour.' } : { ok: false, text: r.reason });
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
  const saltPct = Math.min(100, Math.round((game.salt / C.SALT_CAP_GRAMS) * 100));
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

  return (
    <div className="relative min-h-dvh overflow-x-clip text-[#f6ead5]" data-testid="garage">
      {/* Backdrop: the workshop itself, darkened for reading.
          /art/garage-interior.webp is Garage_Ext.jpg (8 Dec 2026):
          the open garage viewed from outside, per bible §9. */}
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <img src={asset('/art/garage-interior.webp')} alt="" className="h-full w-full object-cover object-[30%_50%]" fetchPriority="high" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#120a05]/70 via-[#140b06]/60 to-[#0d0704]/90" />
      </div>

      <Hud game={game} />

      <main className={`relative mx-auto w-full max-w-md px-3 pt-4 lg:max-w-4xl ${onboardingActive ? 'pb-64' : 'pb-28'}`}>
        <header className="mb-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#ff9aa6] neon-text">Open · Day {game.day}</p>
          <h1 className="font-serif-baked text-3xl font-bold leading-tight text-[#fbe6cc]">Gaz's Garage</h1>
          <p className="text-sm text-[#d9c4a6]">{game.bakeryName} — run out of a roller-door workshop.</p>
        </header>

        <div className="grid gap-3 lg:grid-cols-2">
          {/* Gaz */}
          <section className="neon-card flex items-start gap-3 rounded-xl p-3" aria-label="Gaz" data-testid="gaz-card">
            <GazAvatar className="h-16 w-16" />
            <div className="min-w-0">
              <h2 className="font-serif-baked text-lg font-bold text-[#fbe6cc]">Gaz <span className="text-xs font-normal text-[#cbb79b]">· runs the front counter</span></h2>
              <p className="text-sm italic text-[#efdcbf]" data-testid="gaz-line">“{onboardingActive ? 'Hang on, let me show you round.' : idleLine}”</p>
            </div>
          </section>

          {/* Inventory */}
          <section ref={inventoryRef} className={`neon-card rounded-xl p-3 ${focusClass('inventory')}`} aria-label="Inventory" data-testid="garage-inventory">
            <h2 className="mb-2 font-serif-baked text-lg font-bold text-[#fbe6cc]">Stock & cash</h2>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
                <p className="text-xs uppercase tracking-wide text-[#cbb79b]">Salt</p>
                <p className="font-mono text-3xl font-bold tabular-nums text-[#f6ead5] neon-text-amber" data-testid="garage-salt">{game.salt}<span className="text-base"> g</span></p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded bg-[#3b2a1c]" aria-hidden="true">
                  <div className="h-full rounded bg-[#e8c27a]" style={{ width: `${saltPct}%` }} />
                </div>
                <p className="mt-1 font-mono text-[11px] text-[#cbb79b]">tub {C.SALT_CAP_GRAMS} g</p>
              </div>
              <div className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
                <p className="text-xs uppercase tracking-wide text-[#cbb79b]">Flour</p>
                <p className="font-mono text-3xl font-bold tabular-nums text-[#f6ead5]" data-testid="garage-flour">{(game.flourGrams / 1000).toFixed(1)}<span className="text-base"> kg</span></p>
                <p className="mt-3 font-mono text-[11px] text-[#cbb79b]">{game.flourGrams.toLocaleString()} g in store</p>
              </div>
              <div className="col-span-2 rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
                <p className="text-xs uppercase tracking-wide text-[#cbb79b]">Cash</p>
                <p className="font-mono text-3xl font-bold tabular-nums text-[#bfe8b8]" data-testid="garage-money">${game.money}</p>
                <p className="mt-1 font-mono text-[11px] text-[#cbb79b]">{game.ap}/{C.MAX_AP} AP left today</p>
                {game.speakerFound && (
                  <p className="mt-1 font-mono text-[11px] text-[#cbb79b]">Speaker rigged · +${C.SPEAKER_DAILY_BONUS}/day</p>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Actions */}
        <div className="mt-3 grid gap-2 lg:grid-cols-2">
          <div ref={mapRef} className={`rounded-xl ${focusClass('map')}`}>
            <button type="button" onClick={() => nav('/map')} className="btn-primary flex min-h-[56px] w-full items-center justify-center gap-2 text-lg" data-testid="garage-map">
              <MapIcon className="h-5 w-5" /> Head to the Map
            </button>
          </div>
          <button type="button" onClick={onBuySalt} className="btn-ghost flex min-h-[56px] w-full items-center justify-center gap-2" data-testid="garage-buy-salt">
            <ShoppingBag className="h-5 w-5" /> Buy {C.SALT_PACK_GRAMS} g salt — ${C.SALT_PACK_PRICE} <span className="text-xs opacity-70">(0 AP)</span>
          </button>
          <button type="button" onClick={onBuyFlour} className="btn-ghost flex min-h-[56px] w-full items-center justify-center gap-2" data-testid="garage-buy-flour">
            <ShoppingBag className="h-5 w-5" /> Buy {C.FLOUR_PACK_GRAMS / 1000} kg flour — ${C.FLOUR_PACK_PRICE} <span className="text-xs opacity-70">(0 AP)</span>
          </button>
          <button type="button" onClick={onEndDay} className="btn-ghost flex min-h-[56px] w-full items-center justify-center gap-2" data-testid="garage-end-day">
            End Day {game.day} → Day {game.day + 1}
          </button>
        </div>
        {flash && (
          <p role="status" className={`mt-2 rounded px-3 py-2 text-sm ${flash.ok ? 'bg-[#2f4a2c]/85 text-[#e3f5dd]' : 'bg-[#5e1b17]/85 text-[#ffd9d4]'}`} data-testid="garage-flash">
            {flash.text}
          </p>
        )}

        {/* Today's orders — the day loop, wired to the minigames. */}
        <section className="neon-card mt-3 rounded-xl p-3" aria-label="Today's orders" data-testid="garage-orders">
          <h2 className="mb-2 font-serif-baked text-lg font-bold text-[#fbe6cc]">Today&apos;s orders</h2>
          {orders.length === 0 && <p className="text-sm text-[#d9c4a6]">No orders today.</p>}
          <ul className="space-y-2">
            {orders.map((o) => (
              <li key={o.id} className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#fbe6cc]">
                    {o.customerName} · {o.targetWeight} g {o.kind === 'flour' ? 'loaf' : 'salt bag'} · ${o.price}
                  </span>
                  <span className="font-mono text-[11px] text-[#cbb79b]">{o.status}</span>
                </div>
                <p className="text-xs text-[#cbb79b]">
                  <button
                    type="button"
                    onClick={() => nav(`/map?node=${o.locationId}`)}
                    className="inline-flex min-h-[44px] items-center py-1 font-semibold text-[#e8a33d] underline decoration-dotted underline-offset-2"
                  >
                    {o.locationName}
                  </button>
                  {' '}· loyalty {game.loyalty[o.regularId] ?? 0} · tells {game.tells[o.regularId] ?? 0}/3
                  {o.status !== 'pending' && o.deliveredGrams !== null && (
                    <> · delivered {o.deliveredGrams} g · {o.outcome?.replace('-', ' ')} · earned ${o.revenue ?? 0}</>
                  )}
                </p>
                {o.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => nav(o.kind === 'flour' ? `/minigames/flour?order=${o.id}` : `/minigames/salt?order=${o.id}`)}
                    className="btn-primary mt-2 min-h-[44px] px-4"
                  >
                    Bake it — {o.kind === 'flour' ? 'Flour Pouring' : 'Salt Bagging'}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {game.daySummary && (
            <div className="mt-3 border-t border-[#4c3420] pt-2 text-sm text-[#d9c4a6]" data-testid="day-summary">
              <p className="font-semibold text-[#fbe6cc]">Last night:</p>
              <ul className="list-disc pl-5">
                {game.daySummary.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* The Desk — kept resumes from the Hiring Pile, and workers. */}
        <section className="neon-card mt-3 rounded-xl p-3" aria-label="The Desk" data-testid="garage-desk">
          <h2 className="mb-2 font-serif-baked text-lg font-bold text-[#fbe6cc]">The Desk</h2>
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
            <ul className="space-y-2">
              {game.keptResumes.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
                  <span className="text-sm">
                    <strong>{r.name}</strong> · {r.role} · skill {r.skill}/5 · ${r.rate}/day · {r.verdict}
                  </span>
                  <button type="button" onClick={() => onHire(r.id)} className="btn-primary min-h-[44px] px-3">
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
                    {w.name} · skill {w.skill}/5 · ${w.rate}/day ·{' '}
                    {w.stationedAt ? `stationed at ${w.stationedAt}` : 'unstationed — station them from the Map'}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button
            type="button"
            onClick={() => nav('/minigames/hiring')}
            disabled={!shiftGate.ok}
            className="btn-ghost mt-3 min-h-[44px] px-4 disabled:opacity-50"
          >
            {shiftGate.ok
              ? `Run the Hiring Pile · ${C.SHIFT_AP_COST} AP`
              : 'No hiring shift left today'}
          </button>
        </section>
      </main>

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
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ff9aa6]">
                    Gaz · {onboarding.step + 1}/{ONBOARDING_STEPS.length}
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
                  className="rounded px-2 py-2 text-sm text-[#cbb79b] underline-offset-2 hover:underline"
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
