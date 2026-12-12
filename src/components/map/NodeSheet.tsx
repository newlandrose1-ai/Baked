import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCustomerDiscovery } from '../CustomerReveal.tsx';
import { LEOPOLD_DAILY_SUPPLY, LOCATION_CATEGORY_META, REGULAR_STAT_META, regularById, SHIFT_AP_COST, SHIFTS_PER_DAY, SPEAKER_DAILY_BONUS, type LocationDef, type RegularDef } from '../../game/config.ts';
import { canStartShift, scoutLocation, serveApCost, stationWorker } from '../../game/engine.ts';
import { loyaltyStatus } from '../../game/rules.ts';
import { store, type GameState } from '../../game/store.ts';
import { portraitUrls } from '../../lib/map/portraits.ts';
import { uiSfx } from '../../lib/ui-sfx.ts';
import { NodeGlyph } from './NodeGlyph.tsx';
import { RubbishRummage } from './RubbishRummage.tsx';

/**
 * Node detail sheet — the mobile bottom sheet for one place on the
 * turf board.
 *
 * Tapping a node opens it: who is here now, what the place does,
 * and its actions (Scout / Station a worker / Bake the order here).
 * Actions dispatch through the engine — the sheet is a view, not a
 * second settlement path. Serving an order just navigates to the
 * minigame that already settles it.
 *
 * Mobile-first: bottom-anchored, safe-area padding, min 44 px
 * targets, backdrop + X + Escape to close. The sheet stays open
 * after an action so the state change is visible in place.
 */

function RegularChip({ id, name, epithet, loyalty, tells, stats }: {
  id: string;
  name: string;
  epithet: string;
  loyalty: number;
  tells: number;
  stats: RegularDef['stats'];
}) {
  const portrait = portraitUrls[id];
  const statSummary = REGULAR_STAT_META.map(({ key, shortLabel }) => `${shortLabel} ${stats[key]}`).join(' · ');
  return (
    <span title={`${name} profile stats: ${statSummary}`} aria-label={`${name}, ${epithet}, loyalty ${loyalty}, ${loyaltyStatus(loyalty)}, tells ${tells} of 3, profile stats ${statSummary}`} className="chip-pop inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#4c3420] bg-black/40 py-1 pl-1 pr-3 text-sm">
      {portrait ? (
        <img src={portrait} alt="" className="h-8 w-8 rounded-full object-cover" />
      ) : (
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#3b2a1c] font-serif-baked text-base font-bold">
          {name.charAt(0)}
        </span>
      )}
      <span>
        <strong>{name}</strong> <span className="text-[#cbb79b]">· {epithet}</span>
        <span className="block text-[13px] text-[#cbb79b]">loyalty {loyalty} · {loyaltyStatus(loyalty)} · tells {tells}/3</span>
        <span className="block text-[10px] text-[#a99479]">{statSummary}</span>
      </span>
    </span>
  );
}

export function NodeSheet({
  location: loc,
  game,
  justClaimed,
  onClose,
}: {
  location: LocationDef;
  game: GameState;
  justClaimed: boolean;
  onClose: () => void;
}) {
  const nav = useNavigate();
  const { startOrder } = useCustomerDiscovery();
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [stationOpen, setStationOpen] = useState(false);
  const [rummageOpen, setRummageOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeSheet = () => {
    uiSfx.close();
    onClose();
  };

  useEffect(() => {
    const previousActiveElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;

      const focusable = sheetRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.requestAnimationFrame(() => {
        if (previousActiveElement?.isConnected) previousActiveElement.focus();
      });
    };
  }, [onClose]);

  // 9 Dec 2026 mobile-format pass: dragging on the backdrop area
  // could scroll the page behind the sheet (notably iOS Safari),
  // so the map shifted under it. Lock the page while open.
  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, []);

  const scouted = game.scouted.includes(loc.id);
  const regularsHere = Object.entries(game.regularLocations)
    .filter(([, locId]) => locId === loc.id)
    .map(([regularId]) => regularId);
  const workersHere = game.workers.filter((w) => w.stationedAt === loc.id);
  const unstationed = game.workers.filter((w) => !w.stationedAt);
  const orderHere = game.orders.find((o) => o.locationId === loc.id && o.status === 'pending');
  const settledHere = game.orders.find((o) => o.locationId === loc.id && o.status !== 'pending');
  const orderApCost = orderHere ? serveApCost(game, orderHere) : null;

  const onScout = () => {
    if (loc.category === 'hard-rubbish' && !rummageOpen) {
      uiSfx.rummageOpen();
      setRummageOpen(true);
      return;
    }
    const r = store.dispatch((g) => scoutLocation(g, loc.id));
    if (r.ok) uiSfx.confirm();
    else uiSfx.error();
    setFlash(r.ok ? { ok: true, text: r.message ?? 'Scouted.' } : { ok: false, text: r.reason });
  };

  const onStation = (workerId: number) => {
    const r = store.dispatch((g) => stationWorker(g, workerId, loc.id));
    if (r.ok) uiSfx.confirm();
    else uiSfx.error();
    setFlash(r.ok ? { ok: true, text: r.message ?? 'Stationed.' } : { ok: false, text: r.reason });
    if (r.ok) setStationOpen(false);
  };

  const onBake = () => {
    if (!orderHere) return;
    if (orderApCost !== null && game.ap < orderApCost) {
      uiSfx.error();
      setFlash({ ok: false, text: `Serving ${orderHere.customerName} needs ${orderApCost} AP — only ${game.ap} left today.` });
      return;
    }
    uiSfx.select();
    startOrder(orderHere);
  };

  // Recruit Location (8 Dec 2026, Hiring Pile v2 merge): the hiring
  // shift lives here. Same engine gate as the Desk — the sheet asks
  // before navigating, and the minigame charges the shift itself.
  const shiftGate = canStartShift(game);
  const onHireShift = () => {
    if (!shiftGate.ok) {
      uiSfx.error();
      setFlash({ ok: false, text: shiftGate.reason });
      return;
    }
    uiSfx.confirm();
    nav('/minigames/hiring');
  };

  // Live "what this place does" state, under the plain description.
  let liveLine: string | null = null;
  if (loc.category === 'daily-harvest' && scouted) liveLine = `Supplying $${LEOPOLD_DAILY_SUPPLY} a day.`;
  if (loc.category === 'hard-rubbish' && game.speakerFound) {
    liveLine = `Speaker · +$${SPEAKER_DAILY_BONUS}/day.`;
  }
  if (loc.id === 'recruit-location' && scouted) {
    liveLine = `${game.shiftsToday >= SHIFTS_PER_DAY ? 'Shift done today' : `${SHIFTS_PER_DAY - game.shiftsToday} shift left · ${SHIFT_AP_COST} AP`} · ${game.resumePile.length} resumes`;
  }

  const scoutPreview =
    loc.id === 'leopolds-bakery'
      ? `Next day: +$${LEOPOLD_DAILY_SUPPLY} daily supply.`
      : loc.id === 'hard-rubbish-01'
        ? `Rummage here to find the speaker · +$${SPEAKER_DAILY_BONUS}/day after discovery.`
        : loc.id === 'recruit-location'
          ? `Unlocks one hiring shift per day · ${SHIFT_AP_COST} AP per shift.`
          : loc.id === 'landmark'
            ? 'Unlocks the Landmark Board and neighbourhood progress.'
            : loc.category === 'customer'
              ? 'Reveals customer turf and any order waiting here.'
              : 'Reveals this location and its current local effect.';

  return (
    <div
      ref={sheetRef}
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={loc.name}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={closeSheet}
        className="fade-in absolute inset-0 cursor-default bg-black/70"
      />
      <section className="sheet-up absolute inset-x-0 bottom-0 mx-auto max-h-[86dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border-t-2 bg-[#1d130c] pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 text-[#f6ead5] shadow-2xl"
        style={{ borderTopColor: loc.accent }}
      >
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-[#4c3420]" aria-hidden="true" />
        <div className="px-4">
          <div className="flex items-start gap-3">
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2"
              style={{ color: loc.accent, borderColor: loc.accent, backgroundColor: `${loc.accent}22` }}
            >
              <NodeGlyph glyph={scouted ? loc.glyph : 'unknown'} className="h-8 w-8" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-serif-baked text-2xl font-bold leading-tight">{loc.name}</h2>
              <span className="mt-1 inline-flex rounded-full border border-[#6d432c] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbb79b]">{LOCATION_CATEGORY_META[loc.category].label}</span>
            </div>
            {/* 9 Dec 2026 mobile-format pass: the stamp crowded
                the name to ~62 px at 320 px when scouted — it
                shrinks below sm so the header stays short. */}
            {(scouted || justClaimed) && (
              <span
                className={`shrink-0 rounded border-2 px-2 py-1 font-serif-baked text-sm font-bold uppercase tracking-wide text-[#c0452f] max-sm:px-1.5 max-sm:text-xs ${justClaimed ? 'stamp-in' : ''}`}
                style={{ borderColor: '#c0452f', transform: 'rotate(-6deg)' }}
              >
                Claimed
              </span>
            )}
            <button
              ref={closeRef}
              type="button"
              onClick={closeSheet}
              aria-label="Close"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[#4c3420] text-xl leading-none"
            >
              ×
            </button>
          </div>

          {loc.flavour && loc.category !== 'hard-rubbish' && (
            <p className="mt-3 text-[15px] italic leading-snug text-[#efdcbf]">“{loc.flavour}”</p>
          )}

          {loc.image && (
            <img
              src={loc.image}
              alt={`${loc.name} — a pile of hard rubbish on the nature strip at sunset`}
              className="mt-3 w-full rounded-xl border-2 border-[#4c3420] object-cover"
              loading="lazy"
            />
          )}

          <div className="mt-4 space-y-4">
            {loc.category === 'hard-rubbish' && !scouted && rummageOpen && (
              <RubbishRummage
                onClose={() => setRummageOpen(false)}
                onFound={() => {
                  const r = store.dispatch((g) => scoutLocation(g, loc.id));
                  if (r.ok) {
                    setRummageOpen(false);
                    setFlash({ ok: true, text: r.message ?? 'Useful find secured.' });
                  } else {
                    setFlash({ ok: false, text: r.reason });
                  }
                }}
              />
            )}

            {(regularsHere.length > 0 || workersHere.length > 0) && (
              <section>
                {regularsHere.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {regularsHere.map((id) => {
                      const def = regularById(id);
                      if (!def) return null;
                      return (
                        <RegularChip
                          key={id}
                          id={id}
                          name={def.name}
                          epithet={def.epithet}
                          loyalty={game.loyalty[id] ?? 0}
                          tells={game.tells[id] ?? 0}
                          stats={def.stats}
                        />
                      );
                    })}
                  </div>
                )}
                {workersHere.length > 0 && (
                  <p className="mt-2 text-sm text-[#d9c4a6]">
                    Working: {workersHere.map((w) => `${w.name} (skill ${w.skill})`).join(', ')}
                  </p>
                )}
              </section>
            )}

            {(loc.does || liveLine) && (
              <section>
                {loc.does && <p className="text-sm leading-snug text-[#d9c4a6]">{loc.does}</p>}
                {liveLine && <p className="mt-1 text-sm font-semibold text-[#f6ead5]">{liveLine}</p>}
              </section>
            )}

            {!scouted && (
              <section className="rounded-lg border border-[#e8a33d]/60 bg-[#4a2b12]/45 p-3">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#f4c979]">Locked turf</p>
                <p className="mt-1 text-sm leading-snug text-[#f6ead5]">
                  Unlocking this node costs <strong className="font-mono">{loc.scoutAp} AP</strong>. That comes from the same daily budget used to serve regulars.
                </p>
                <p className="mt-1 text-xs leading-snug text-[#f4c979]">{scoutPreview}</p>
              </section>
            )}

            {orderHere && (
              <section className="rounded-lg border border-[#4c3420] bg-black/35 p-3">
                <p className="text-sm">
                  <strong>{orderHere.customerName}</strong> wants {orderHere.targetWeight} g{' '}
                  {orderHere.kind === 'flour' ? 'loaf' : 'salt bag'} · ${orderHere.price}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#f4c979]">
                  Serve cost: <span className="font-mono">{orderApCost === 0 ? 'FREE' : `${orderApCost} AP`}</span> · you have <span className="font-mono">{game.ap} AP</span>
                </p>
              </section>
            )}
            {!orderHere && settledHere && (
              <p className="text-sm text-[#cbb79b]">
                Today's order here is done — {settledHere.customerName} took {settledHere.deliveredGrams} g, earned ${settledHere.revenue ?? 0}.
              </p>
            )}
          </div>

          {flash && (
            <p role="status" className={`mt-4 rounded px-3 py-2 text-sm ${flash.ok ? 'bg-[#2f4a2c]/85 text-[#e3f5dd]' : 'bg-[#5e1b17]/85 text-[#ffd9d4]'}`}>
              {flash.text}
            </p>
          )}

          {/* 9 Dec 2026 mobile-format pass: the Scout / Bake
              button sat below the fold for long nodes (Hard
              Rubbish, Recruit). The action bar is sticky now, so
              the game's main action is always visible while the
              rest of the sheet scrolls. */}
          <div className="sticky bottom-0 -mx-4 mt-4 bg-[#1d130c] px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
            <div className="space-y-2">
            {!scouted && (
              <button
                type="button"
                onClick={onScout}
                disabled={game.ap < loc.scoutAp || (loc.category === 'hard-rubbish' && rummageOpen)}
                className="btn-primary flex min-h-[52px] w-full items-center justify-center gap-2 text-base disabled:opacity-50"
              >
                {loc.category === 'hard-rubbish' ? (rummageOpen ? `Rummage complete · ${loc.scoutAp} AP` : `Unlock by rummaging · ${loc.scoutAp} AP`) : `Unlock turf · ${loc.scoutAp} AP`} {game.ap < loc.scoutAp ? `(only ${game.ap} left)` : ''}
              </button>
            )}
            {scouted && orderHere && (
              <button type="button" onClick={onBake} disabled={orderApCost !== null && game.ap < orderApCost} className="btn-primary flex min-h-[52px] w-full items-center justify-center gap-2 text-base disabled:cursor-not-allowed disabled:opacity-45">
                {orderApCost !== null && game.ap < orderApCost ? `Need ${orderApCost} AP to serve` : `Serve order · ${orderApCost === 0 ? 'FREE' : `${orderApCost} AP`} · ${orderHere.targetWeight} g`}
              </button>
            )}
            {scouted && loc.id === 'recruit-location' && (
              <button
                type="button"
                onClick={onHireShift}
                disabled={!shiftGate.ok}
                className="btn-primary flex min-h-[52px] w-full items-center justify-center gap-2 text-base disabled:opacity-50"
              >
                {shiftGate.ok
                  ? `Hiring shift · ${SHIFT_AP_COST} AP`
                  : shiftGate.reason}
              </button>
            )}
            {scouted && unstationed.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    uiSfx.toggle(!stationOpen);
                    setStationOpen((v) => !v);
                  }}
                  className="btn-ghost flex min-h-[52px] w-full items-center justify-center gap-2"
                >
                  Station a worker here
                </button>
                {stationOpen && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {unstationed.map((w) => (
                      <button key={w.id} type="button" onClick={() => onStation(w.id)} className="btn-ghost min-h-[44px] px-4">
                        {w.name} · skill {w.skill} · ${w.rate}/day
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {scouted && unstationed.length === 0 && workersHere.length === 0 && (
              <p className="text-center text-sm text-[#cbb79b]">No workers waiting.</p>
            )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
