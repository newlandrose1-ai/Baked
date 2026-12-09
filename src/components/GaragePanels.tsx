import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as C from '../game/config.ts';
import { loyaltyStatus } from '../game/rules.ts';
import type { GameState, Order } from '../game/store.ts';

/**
 * The zone panels' bodies — Wholesaler, Oven, Hard Rubbish.
 *
 * Each one is a view over state and engine calls that already
 * exist: buying reuses engine.buySalt / buyFlour (0 AP, caps and
 * prices are TUNABLEs in config.ts — nothing is re-implemented
 * here), and baking navigates to the minigame that already
 * settles the order. No panel invents a system: the Rubbish panel
 * lists only the speaker, the one find that exists.
 */

type BuyResult = { ok: boolean; text: string };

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

export function OvenPanel({ orders }: { orders: Order[] }) {
  const nav = useNavigate();
  const pending = orders.filter((o) => o.status === 'pending');
  return (
    <div>
      {pending.length === 0 && (
        <p className="mt-3 text-sm text-[#d9c4a6]">No orders waiting.</p>
      )}
      <ul className="mt-3 space-y-2">
        {pending.map((o) => (
          <li key={o.id} className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
            <p className="text-sm">
              <strong>{o.customerName}</strong> · {o.targetWeight} g {o.kind === 'flour' ? 'loaf' : 'salt bag'} · ${o.price} · {o.locationName}
            </p>
            <button
              type="button"
              onClick={() => nav(o.kind === 'flour' ? `/minigames/flour?order=${o.id}` : `/minigames/salt?order=${o.id}`)}
              className="btn-primary mt-2 min-h-[44px] px-4"
            >
              Bake it
            </button>
          </li>
        ))}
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
            <li key={regular.id} className="rounded border border-[#4c3420] bg-black/35 px-2 py-1.5 text-xs text-[#d9c4a6]">
              <div className="flex items-baseline justify-between gap-2">
                <strong className="text-sm text-[#fbe6cc]">{regular.name}</strong>
                <span className="text-[#e8a33d]">{loyaltyStatus(game.loyalty[regular.id] ?? 0)}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                <span>Loyalty <span className="font-mono">{game.loyalty[regular.id] ?? 0}/100</span></span>
                <span>Services <span className="font-mono">{game.services[regular.id] ?? 0}</span></span>
                <span>Tells <span className="font-mono">{game.tells[regular.id] ?? 0}/3</span></span>
              </div>
            </li>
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
                {w.stationedAt ? `stationed at ${w.stationedAt}` : 'unstationed'}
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
