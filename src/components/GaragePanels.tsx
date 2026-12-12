import { useEffect, useState } from 'react';
import { useCustomerDiscovery } from './CustomerReveal.tsx';
import * as C from '../game/config.ts';
import { serveApCost, workerDailyGross, workerDailyNet } from '../game/engine.ts';
import { loyaltyStatus } from '../game/rules.ts';
import type { GameState, Order } from '../game/store.ts';

/**
 * The zone panels' bodies — Wholesaler, Oven, Hard Rubbish.
 *
 * Each one is a view over state and engine calls that already
 * exist: buying reuses engine.buySalt / buyFlour (0 AP, caps and
 * prices are TUNABLEs in config.ts — nothing is re-implemented
 * here). The Oven adds only a presentation timer before navigating
 * to the minigame; settlement still belongs to the engine.
 */

type BuyResult = { ok: boolean; text: string };

function RegularDossier({ regular, game }: { regular: C.RegularDef; game: GameState }) {
  const { replayIntroduction } = useCustomerDiscovery();
  const stats = C.REGULAR_STAT_META.map(({ key, label, shortLabel }) => ({
    key,
    label,
    shortLabel,
    value: regular.stats[key],
  }));
  return (
    <li className="rounded border border-[#4c3420] bg-black/35 px-2 py-2 text-xs text-[#d9c4a6]">
      <div className="flex items-baseline justify-between gap-2">
        <strong className="text-sm text-[#fbe6cc]">{regular.name}</strong>
        <span className="text-[#e8a33d]">{loyaltyStatus(game.loyalty[regular.id] ?? 0)}</span>
      </div>
      <p className="mt-0.5 text-[11px] text-[#cbb79b]">{regular.epithet} · {regular.kind === 'flour' ? 'flour' : 'salt'} · {regular.serveAp} AP</p>
      <p className="mt-1 leading-snug text-[#f0dcc0]">{regular.profile}</p>
      <div className="mt-1.5 grid grid-cols-5 gap-1" aria-label={`${regular.name} profile stats`}>
        {stats.map((stat) => (
          <div key={stat.key} title={`${stat.label}: ${stat.value}/5`} className="text-center">
            <span className="block text-[9px] text-[#a99479]">{stat.shortLabel}</span>
            <span className="mt-0.5 flex h-1.5 gap-px" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => (
                <span key={index} className={`min-w-0 flex-1 rounded-sm ${index < stat.value ? 'bg-[#e8a33d]' : 'bg-[#4c3420]'}`} />
              ))}
            </span>
            <span className="mt-0.5 block font-mono text-[10px] text-[#f6ead5]">{stat.value}</span>
          </div>
        ))}
      </div>
      <p className="mt-1 text-[11px] italic text-[#d9c4a6]">Signature: {regular.signature}</p>
      {game.seenCustomerReveals.includes(regular.id) && (
        <button
          type="button"
          onClick={() => replayIntroduction(regular.id)}
          className="mt-1 min-h-[36px] rounded border border-[#73502f] px-2 text-[11px] font-semibold text-[#e8a33d] hover:border-[#e8a33d]"
          data-testid={`replay-intro-${regular.id}`}
        >
          Replay introduction ↗
        </button>
      )}
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
        <span>Loyalty <span className="font-mono">{game.loyalty[regular.id] ?? 0}/100</span></span>
        <span>Services <span className="font-mono">{game.services[regular.id] ?? 0}</span></span>
        <span>Tells <span className="font-mono">{game.tells[regular.id] ?? 0}/3</span></span>
      </div>
    </li>
  );
}

function ledgerReference(entry: GameState['ledger'][number]): string | null {
  const references: string[] = [];
  if (entry.orderId) references.push(`order ${entry.orderId}`);
  if (entry.locationId) {
    const location = C.LOCATIONS.find((candidate) => candidate.id === entry.locationId);
    references.push(location?.name ?? entry.locationId);
  }
  if (entry.workerId !== undefined) references.push(`worker #${entry.workerId}`);
  return references.length > 0 ? references.join(' · ') : null;
}

function PanelFlash({ flash }: { flash: BuyResult | null }) {
  if (!flash) return null;
  return (
    <p
      role="status"
      className={`mt-3 rounded px-3 py-2 text-sm ${
        flash.ok ? 'bg-[#2f4a2c]/85 text-[#e3f5dd]' : 'bg-[#5e1b17]/85 text-[#ffd9d4]'
      }`}
    >
      {flash.text}
    </p>
  );
}

function workerEconomyLine(skill: number, rate: number): string {
  const gross = workerDailyGross(skill);
  const net = workerDailyNet(skill, rate);
  return `~$${gross}/day output · $${rate}/day wage · ${net >= 0 ? '+' : '−'}$${Math.abs(net)} net when stationed`;
}

export function WholesalerPanel({
  game,
  onBuySalt,
  onBuyFlour,
}: {
  game: GameState;
  onBuySalt: () => BuyResult;
  onBuyFlour: () => BuyResult;
}) {
  const [flash, setFlash] = useState<BuyResult | null>(null);
  return (
    <div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
          <p className="text-xs uppercase tracking-wide text-[#cbb79b]">Salt</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#f6ead5]">
            {game.salt}<span className="text-sm"> g</span>
          </p>
          <p className="mt-1 text-xs text-[#cbb79b]">tub <span className="font-mono tabular-nums">{C.SALT_CAP_GRAMS} g</span></p>
        </div>
        <div className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
          <p className="text-xs uppercase tracking-wide text-[#cbb79b]">Flour</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#f6ead5]">
            {(game.flourGrams / 1000).toFixed(1)}<span className="text-sm"> kg</span>
          </p>
          <p className="mt-1 text-xs text-[#cbb79b]">cap <span className="font-mono tabular-nums">{C.FLOUR_CAP_GRAMS / 1000} kg</span></p>
        </div>
        <div className="col-span-2 rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
          <p className="text-xs uppercase tracking-wide text-[#cbb79b]">Cash</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#bfe8b8]">${game.money}</p>
        </div>
      </div>
      {/* 9 Dec 2026 mobile-format pass: the result flash sat
          below the buttons — it reads first now, above the thing
          tapped, so it can't hide below the fold. */}
      <PanelFlash flash={flash} />
      <div className="mt-3 space-y-2">
        <button
          type="button"
          onClick={() => setFlash(onBuySalt())}
          className="btn-primary flex min-h-[52px] w-full items-center justify-center gap-2"
          data-testid="garage-buy-salt"
        >
          Buy {C.SALT_PACK_GRAMS} g salt — ${C.SALT_PACK_PRICE} · 0 AP
        </button>
        <button
          type="button"
          onClick={() => setFlash(onBuyFlour())}
          className="btn-primary flex min-h-[52px] w-full items-center justify-center gap-2"
          data-testid="garage-buy-flour"
        >
          Buy {C.FLOUR_PACK_GRAMS / 1000} kg flour — ${C.FLOUR_PACK_PRICE} · 0 AP
        </button>
      </div>
    </div>
  );
}

export function OvenPanel({ orders, game }: { orders: Order[]; game: GameState }) {
  const { startOrder } = useCustomerDiscovery();
  const pending = orders.filter((o) => o.status === 'pending');
  const [activeBakes, setActiveBakes] = useState<Record<string, { startedAt: number; durationMs: number }>>(() => {
    try {
      const raw = window.sessionStorage.getItem('baked-active-bakes-v1');
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<string, { startedAt?: unknown; durationMs?: unknown }>;
      return Object.fromEntries(
        Object.entries(parsed).filter(([, value]) =>
          typeof value?.startedAt === 'number' && Number.isFinite(value.startedAt) &&
          typeof value?.durationMs === 'number' && Number.isFinite(value.durationMs) && value.durationMs > 0
        ),
      ) as Record<string, { startedAt: number; durationMs: number }>;
    } catch {
      return {};
    }
  });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    try {
      window.sessionStorage.setItem('baked-active-bakes-v1', JSON.stringify(activeBakes));
    } catch {
      // A storage failure must not interrupt baking.
    }
  }, [activeBakes]);

  useEffect(() => {
    if (Object.keys(activeBakes).length === 0) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [activeBakes]);

  // Settled/rejected orders are no longer active, so remove any stale timer
  // when the panel receives the updated store after a minigame return.
  useEffect(() => {
    const pendingIds = new Set(pending.map((order) => order.id));
    setActiveBakes((current) => {
      const next = Object.fromEntries(Object.entries(current).filter(([id]) => pendingIds.has(id)));
      return Object.keys(next).length === Object.keys(current).length ? current : next;
    });
  }, [pending]);

  const startBake = (orderId: string) => {
    setActiveBakes((current) => ({
      ...current,
      [orderId]: { startedAt: Date.now(), durationMs: C.BAKE_TIMER_MS },
    }));
    setNow(Date.now());
  };

  const cancelBake = (orderId: string) => {
    setActiveBakes((current) => {
      const next = { ...current };
      delete next[orderId];
      return next;
    });
  };

  const openMinigame = (order: Order) => {
    startOrder(order);
  };

  return (
    <div>
      {pending.length === 0 && (
        <p className="mt-3 text-sm text-[#d9c4a6]">No orders waiting.</p>
      )}
      <ul className="mt-3 space-y-2">
        {pending.map((o) => {
          const active = activeBakes[o.id];
          const apCost = serveApCost(game, o);
          const canAfford = game.ap >= apCost;
          const elapsed = active ? Math.max(0, now - active.startedAt) : 0;
          const remaining = active ? Math.max(0, active.durationMs - elapsed) : 0;
          const ready = Boolean(active && remaining === 0);
          const progress = active
            ? Math.min(100, Math.round((elapsed / active.durationMs) * 100))
            : 0;
          return (
          <li key={o.id} className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5" data-testid={`workbench-order-${o.id}`}>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 text-sm leading-snug">
                <strong className="block break-words text-[#fbe6cc]">{o.customerName} · {o.targetWeight} g {o.kind === 'flour' ? 'loaf' : 'salt bag'}</strong>
                <span className="mt-0.5 block text-xs text-[#cbb79b]">${o.price} · {o.locationName}</span>
                <span className={`mt-1 block text-xs ${canAfford ? 'text-[#f4c979]' : 'text-[#ff9aa6]'}`}>
                  {apCost === 0 ? 'Free service opportunity' : `Serving uses ${apCost} AP`} · {game.ap}/{C.MAX_AP} AP left
                </span>
              </div>
              {!active && (
                <button type="button" onClick={() => startBake(o.id)} disabled={!canAfford} className="btn-primary min-h-[44px] shrink-0 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-45" data-testid={`workbench-start-${o.id}`}>
                  {canAfford ? 'Serve' : `Need ${apCost} AP`}
                </button>
              )}
            </div>
            {active && (
              <div className="mt-2" data-testid={`workbench-timer-${o.id}`}>
                <div className="flex items-center justify-between text-xs text-[#a8a6a3]" role="timer" aria-live="polite" aria-atomic="true">
                  <span>{ready ? 'Bake ready' : 'Baking…'}</span>
                  <span className="font-mono tabular-nums">{ready ? '00:00' : `${Math.ceil(remaining / 1000)}s`}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full border border-[#4a4a4c] bg-[#202023]" aria-label={`${progress}% baked`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                  <div className="h-full rounded-full bg-[#e8a04a] transition-[width] duration-200" style={{ width: `${progress}%` }} />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button type="button" onClick={() => openMinigame(o)} disabled={!ready} className="btn-primary min-h-[48px] flex-1 px-4 disabled:cursor-not-allowed disabled:opacity-45" data-testid={`workbench-complete-${o.id}`}>
                    {ready ? 'Complete bake' : 'In the oven'}
                  </button>
                  <button type="button" onClick={() => cancelBake(o.id)} className="btn-ghost min-h-[48px] px-3 text-sm" data-testid={`workbench-cancel-${o.id}`}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RubbishPanel({ speakerFound }: { speakerFound: boolean }) {
  // 9 Dec 2026 text sweep: the shelf holds what was found and
  // nothing else. No intro, no empty-state sentence, no pointer
  // back to the map — the pile is on the map, the Collectibles
  // hotspot says "Dig", and the found speaker is the only row.
  return (
    <div>
      <ul className="space-y-2">
        {speakerFound ? (
          <li className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5 text-sm">
            <strong>Speaker</strong> · rigged on the garage · +${C.SPEAKER_DAILY_BONUS}/day
            <span className="block text-xs text-[#cbb79b]">Found at Hard Rubbish 01.</span>
          </li>
        ) : (
          <li className="rounded-lg border border-dashed border-[#4c3420] p-2.5" aria-hidden="true" />
        )}
      </ul>
    </div>
  );
}

/**
 * The Desk, as a bottom sheet (8 Dec 2026, war-room pass — it
 * used to be a whole tab). Same content as the old Desk tab: kept
 * resumes with Hire buttons, the payroll, and the hiring-shift
 * launcher gated by the engine. The ledger (bible §9, HANDOVER
 * §18) is real now — the last entries, most recent first, with
 * the cash change on each — replacing the old "Ledger — not yet"
 * line (9 Dec 2026 vertical-slice audit).
 */
export function DeskPanel({
  game,
  shiftGate,
  shiftsLeft,
  onHire,
  onRunShift,
  flash,
}: {
  game: GameState;
  shiftGate: { ok: boolean; reason: string };
  shiftsLeft: number;
  onHire: (resumeId: number) => void;
  onRunShift: () => void;
  flash: BuyResult | null;
}) {
  return (
    <div data-testid="garage-desk">
      <section aria-labelledby="desk-profile-heading">
        <p id="desk-profile-heading" className="text-sm font-semibold text-[#fbe6cc]">Profile</p>
        <div className="mt-1 grid grid-cols-2 gap-2 text-xs text-[#d9c4a6]">
          <div className="rounded border border-[#4c3420] bg-black/35 px-2 py-1.5">
            <span className="block text-[#cbb79b]">AP spent</span>
            <span className="font-mono text-sm text-[#f6ead5]">{game.apSpentTotal}</span>
          </div>
          <div className="rounded border border-[#4c3420] bg-black/35 px-2 py-1.5">
            <span className="block text-[#cbb79b]">Patch claimed</span>
            <span className="font-mono text-sm text-[#f6ead5]">{game.scouted.length}/{C.LOCATIONS.length}</span>
          </div>
        </div>
        <ul className="mt-2 space-y-1.5" data-testid="garage-customer-profile">
          {C.REGULARS.map((regular) => (
            <RegularDossier key={regular.id} regular={regular} game={game} />
          ))}
        </ul>
      </section>
      <p className="text-sm font-semibold text-[#fbe6cc]">Ledger</p>
      {game.ledger.length === 0 ? (
        <p className="mt-1 text-sm text-[#d9c4a6]">Nothing yet.</p>
      ) : (
        <ul className="mt-1 max-h-44 space-y-1 overflow-y-auto text-sm text-[#d9c4a6]" data-testid="garage-ledger">
          {[...game.ledger].slice(-8).reverse().map((e) => {
            const cash = e.moneyAfter - e.moneyBefore;
            const reference = ledgerReference(e);
            return (
              <li key={e.id} className="rounded border border-[#4c3420] bg-black/35 px-2 py-1">
                <span className="text-xs text-[#cbb79b]">Day {e.day} · {e.type}</span>{' '}
                {e.note}
                {cash !== 0 && (
                  <span className={`font-mono ${cash > 0 ? 'text-[#bfe8b8]' : 'text-[#ff9aa6]'}`}>
                    {' '}({cash > 0 ? `+$${cash}` : `−$${-cash}`})
                  </span>
                )}
                {reference && (
                  <span className="mt-0.5 block truncate text-[11px] text-[#e8a33d]" title={reference}>
                    {reference}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-sm text-[#cbb79b]">
        {shiftGate.ok
          ? `Hiring shifts: ${shiftsLeft} left today · ${C.SHIFT_AP_COST} AP a shift · ${game.resumePile.length} resumes in the folder.`
          : shiftGate.reason}
      </p>
      {(game.keptResumes.length > 0 || game.workers.length > 0) && (
        <p className="mt-2 rounded border border-[#e8a33d]/45 bg-[#4a2b12]/35 px-2 py-1.5 text-xs leading-snug text-[#f6ead5]">
          Next worker step:{' '}
          {game.keptResumes.length > 0
            ? 'hire a kept resume, then station them at a scouted location.'
            : game.workers.some((worker) => !worker.stationedAt)
              ? 'station an unstationed hire at a scouted location.'
              : 'workers are stationed; their net output is paid at End Day.'}
        </p>
      )}
      {game.keptResumes.length === 0 && game.workers.length === 0 && (
        <p className="mt-2 text-sm text-[#d9c4a6]">
          No resumes yet.
        </p>
      )}
      {game.keptResumes.length > 0 && (
        <ul className="mt-2 space-y-2">
          {game.keptResumes.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#4c3420] bg-black/35 p-2">
              <span className="min-w-0 text-sm">
                <span className="block truncate"><strong>{r.name}</strong> · {r.role}</span>
                <span className="block text-xs text-[#cbb79b]">skill <span className="font-mono">{r.skill}/5</span> · <span className="font-mono">${r.rate}</span>/day · {r.verdict}</span>
                <span className="mt-0.5 block text-[11px] text-[#f4c979]">{workerEconomyLine(r.skill, r.rate)}</span>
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
                {w.stationedAt
                  ? `stationed at ${C.locationById(w.stationedAt)?.name ?? w.stationedAt} · ${workerEconomyLine(w.skill, w.rate)}`
                  : 'unstationed — produces nothing until assigned'}
              </li>
            ))}
          </ul>
        </div>
      )}
      {/* 9 Dec 2026 mobile-format pass: the hire flash sat at the
          sheet's very bottom, below the fold when resumes filled
          the list — it reads above the action now. */}
      <PanelFlash flash={flash} />
      <button
        type="button"
        onClick={onRunShift}
        disabled={!shiftGate.ok}
        className="btn-ghost mt-3 min-h-[44px] w-full px-4 disabled:opacity-50"
      >
        {shiftGate.ok
          ? `Run the Hiring Pile · ${C.SHIFT_AP_COST} AP`
          : 'No hiring shift left today'}
      </button>
    </div>
  );
}
