import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as C from '../game/config.ts';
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
      <p className="text-sm leading-snug text-[#d9c4a6]">
        The wholesaler — bible §9&apos;s Home Base tab, finally with a
        place of its own. Ingredients only; no cosmetic shop.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
          <p className="text-xs uppercase tracking-wide text-[#cbb79b]">Salt</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#f6ead5]">
            {game.salt}<span className="text-sm"> g</span>
          </p>
          <p className="mt-1 text-[11px] text-[#cbb79b]">tub <span className="font-mono tabular-nums">{C.SALT_CAP_GRAMS} g</span></p>
        </div>
        <div className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
          <p className="text-xs uppercase tracking-wide text-[#cbb79b]">Flour</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#f6ead5]">
            {(game.flourGrams / 1000).toFixed(1)}<span className="text-sm"> kg</span>
          </p>
          <p className="mt-1 text-[11px] text-[#cbb79b]">cap <span className="font-mono tabular-nums">{C.FLOUR_CAP_GRAMS / 1000} kg</span></p>
        </div>
        <div className="col-span-2 rounded-lg border border-[#4c3420] bg-black/35 p-2.5">
          <p className="text-xs uppercase tracking-wide text-[#cbb79b]">Cash</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#bfe8b8]">${game.money}</p>
        </div>
      </div>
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
      <PanelFlash flash={flash} />
    </div>
  );
}

export function OvenPanel({ orders }: { orders: Order[] }) {
  const nav = useNavigate();
  const pending = orders.filter((o) => o.status === 'pending');
  return (
    <div>
      <p className="text-sm leading-snug text-[#d9c4a6]">
        Today&apos;s baking, from the oven bench. Pick an order and it
        takes you to the minigame that settles it — nothing is baked
        in the panel itself.
      </p>
      {pending.length === 0 && (
        <p className="mt-3 text-sm text-[#d9c4a6]">No orders waiting — today&apos;s orders are done, or none came in.</p>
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
              Bake it — {o.kind === 'flour' ? 'Flour Pouring' : 'Salt Bagging'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RubbishPanel({ speakerFound }: { speakerFound: boolean }) {
  return (
    <div>
      <p className="text-sm leading-snug text-[#d9c4a6]">
        Selected finds, on display. Only what has actually been
        found goes on the shelves — nothing is invented here.
      </p>
      <ul className="mt-3 space-y-2">
        {speakerFound ? (
          <li className="rounded-lg border border-[#4c3420] bg-black/35 p-2.5 text-sm">
            <strong>Speaker</strong> · rigged on the garage · +${C.SPEAKER_DAILY_BONUS}/day
            <span className="block text-xs text-[#cbb79b]">Found at Hard Rubbish 01. One-time find.</span>
          </li>
        ) : (
          <li className="rounded-lg border border-dashed border-[#4c3420] p-2.5 text-sm text-[#cbb79b]">
            Nothing on display yet.
          </li>
        )}
      </ul>
      {!speakerFound && (
        <p className="mt-3 text-sm text-[#d9c4a6]">
          Scout Hard Rubbish 01 on the map — something&apos;s buried in the pile.
        </p>
      )}
      {speakerFound && (
        <p className="mt-3 text-sm text-[#d9c4a6]">No other finds exist yet.</p>
      )}
    </div>
  );
}
