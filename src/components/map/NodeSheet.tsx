import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LEOPOLD_DAILY_SUPPLY, SHIFT_AP_COST, SHIFTS_PER_DAY, SPEAKER_DAILY_BONUS, type LocationDef } from '../../game/config.ts';
import { canStartShift, scoutLocation, stationWorker } from '../../game/engine.ts';
import { loyaltyStatus } from '../../game/rules.ts';
import { store, type GameState } from '../../game/store.ts';
import { portraitUrls } from '../../lib/map/portraits.ts';
import { NodeGlyph } from './NodeGlyph.tsx';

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

function RegularChip({ id, name, epithet, loyalty, tells }: {
  id: string;
  name: string;
  epithet: string;
  loyalty: number;
  tells: number;
}) {
  const portrait = portraitUrls[id];
  return (
    <span className="chip-pop inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#4c3420] bg-black/40 py-1 pl-1 pr-3 text-sm">
      {portrait ? (
        <img src={portrait} alt="" className="h-8 w-8 rounded-full object-cover" />
      ) : (
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#3b2a1c] font-serif-baked text-base font-bold">
          {name.charAt(0)}
        </span>
      )}
      <span>
        <strong>{name}</strong> <span className="text-[#cbb79b]">· {epithet}</span>
        <span className="block text-xs text-[#cbb79b]">loyalty {loyalty} · {loyaltyStatus(loyalty)} · tells {tells}/3</span>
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
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [stationOpen, setStationOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const scouted = game.scouted.includes(loc.id);
  const regularsHere = Object.entries(game.regularLocations)
    .filter(([, locId]) => locId === loc.id)
    .map(([regularId]) => regularId);
  const workersHere = game.workers.filter((w) => w.stationedAt === loc.id);
  const unstationed = game.workers.filter((w) => !w.stationedAt);
  const orderHere = game.orders.find((o) => o.locationId === loc.id && o.status === 'pending');
  const settledHere = game.orders.find((o) => o.locationId === loc.id && o.status !== 'pending');

  const onScout = () => {
    const r = store.dispatch((g) => scoutLocation(g, loc.id));
    setFlash(r.ok ? { ok: true, text: r.message ?? 'Scouted.' } : { ok: false, text: r.reason });
  };

  const onStation = (workerId: number) => {
    const r = store.dispatch((g) => stationWorker(g, workerId, loc.id));
    setFlash(r.ok ? { ok: true, text: r.message ?? 'Stationed.' } : { ok: false, text: r.reason });
    if (r.ok) setStationOpen(false);
  };

  const onBake = () => {
    if (!orderHere) return;
    nav(orderHere.kind === 'flour' ? `/minigames/flour?order=${orderHere.id}` : `/minigames/salt?order=${orderHere.id}`);
  };

  // Recruit Location (8 Dec 2026, Hiring Pile v2 merge): the hiring
  // shift lives here. Same engine gate as the Desk — the sheet asks
  // before navigating, and the minigame charges the shift itself.
  const shiftGate = canStartShift(game);
  const onHireShift = () => {
    if (!shiftGate.ok) {
      setFlash({ ok: false, text: shiftGate.reason });
      return;
    }
    nav('/minigames/hiring');
  };

  // Live "what this place does" state, under the plain description.
  let liveLine: string | null = null;
  if (loc.id === 'leopolds-bakery' && scouted) liveLine = `Supplying $${LEOPOLD_DAILY_SUPPLY} a day.`;
  if (loc.id === 'hard-rubbish-01') {
    liveLine = game.speakerFound
      ? `Speaker found — rigged on the garage, +$${SPEAKER_DAILY_BONUS} a day.`
      : 'Something is buried in the pile. Scout it to find out.';
  }
  if (loc.id === 'landmark') {
    liveLine = scouted ? 'The board is open — see the Landmark Board above.' : 'Scout it to read the Landmark Board.';
  }
  if (loc.id === 'auto-farm') liveLine = 'The farm is quiet for now.';
  if (loc.id === 'recruit-location') {
    liveLine = scouted
      ? `Hiring here: ${game.shiftsToday >= SHIFTS_PER_DAY ? "today's shift is done" : `${SHIFTS_PER_DAY - game.shiftsToday} shift left today · ${SHIFT_AP_COST} AP`} · ${game.resumePile.length} resumes in the folder.`
      : 'Scout it to run hiring shifts here.';
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={loc.name}>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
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
              <p className="text-xs uppercase tracking-[0.2em] text-[#cbb79b]">
                {loc.area === 'west' ? "The West" : 'South-Land'} · {scouted ? 'Claimed turf' : 'Uncased turf'}
              </p>
            </div>
            {(scouted || justClaimed) && (
              <span
                className={`shrink-0 rounded border-2 px-2 py-1 font-serif-baked text-sm font-bold uppercase tracking-wide text-[#c0452f] ${justClaimed ? 'stamp-in' : ''}`}
                style={{ borderColor: '#c0452f', transform: 'rotate(-6deg)' }}
              >
                Claimed
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[#4c3420] text-xl leading-none"
            >
              ×
            </button>
          </div>

          <p className="mt-3 text-[15px] italic leading-snug text-[#efdcbf]">“{loc.flavour}”</p>

          {loc.image && (
            <img
              src={loc.image}
              alt={`${loc.name} — a pile of hard rubbish on the nature strip at sunset`}
              className="mt-3 w-full rounded-xl border-2 border-[#4c3420] object-cover"
              loading="lazy"
            />
          )}

          <div className="mt-4 space-y-4">
            <section>
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#cbb79b]">Here now</h3>
              {regularsHere.length === 0 ? (
                <p className="text-sm text-[#d9c4a6]">Nobody here right now.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {regularsHere.map((id) => {
                    const def = { wesley: { name: 'Wesley', epithet: 'The Third Eye' }, tony: { name: 'Tony', epithet: 'The Tapemeasurer' }, nigel: { name: 'Nigel', epithet: 'The Crackhead' } }[id];
                    if (!def) return null;
                    return (
                      <RegularChip
                        key={id}
                        id={id}
                        name={def.name}
                        epithet={def.epithet}
                        loyalty={game.loyalty[id] ?? 0}
                        tells={game.tells[id] ?? 0}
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

            <section>
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#cbb79b]">What this place does</h3>
              <p className="text-sm leading-snug text-[#d9c4a6]">{loc.does}</p>
              {liveLine && <p className="mt-1 text-sm font-semibold text-[#f6ead5]">{liveLine}</p>}
            </section>

            {orderHere && (
              <section className="rounded-lg border border-[#4c3420] bg-black/35 p-3">
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#cbb79b]">Order here today</h3>
                <p className="text-sm">
                  <strong>{orderHere.customerName}</strong> wants {orderHere.targetWeight} g{' '}
                  {orderHere.kind === 'flour' ? 'loaf' : 'salt bag'} · ${orderHere.price}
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

          <div className="mt-4 space-y-2 pb-2">
            {!scouted && (
              <button
                type="button"
                onClick={onScout}
                disabled={game.ap < loc.scoutAp}
                className="btn-primary flex min-h-[52px] w-full items-center justify-center gap-2 text-base disabled:opacity-50"
              >
                Scout this place · {loc.scoutAp} AP {game.ap < loc.scoutAp ? `(only ${game.ap} left)` : ''}
              </button>
            )}
            {scouted && orderHere && (
              <button type="button" onClick={onBake} className="btn-primary flex min-h-[52px] w-full items-center justify-center gap-2 text-base">
                Bake it — {orderHere.kind === 'flour' ? 'Flour Pouring' : 'Salt Bagging'} · {orderHere.targetWeight} g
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
                  ? `Run a hiring shift here · ${SHIFT_AP_COST} AP`
                  : shiftGate.reason}
              </button>
            )}
            {scouted && unstationed.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setStationOpen((v) => !v)}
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
              <p className="text-center text-sm text-[#cbb79b]">No workers waiting — hire from the Desk in the Garage.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
