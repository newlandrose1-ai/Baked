import { useEffect, useRef, useState } from 'react';
import { LOCATION_CATEGORY_META, LOCATIONS, MAX_AP, NORTH_SCOUT_AP, SCOUT_AP, type LocationDef } from '../../game/config.ts';
import { checklistProgress, serveApCost } from '../../game/engine.ts';
import { useStore } from '../../game/store.ts';
import { portraitUrls } from '../../lib/map/portraits.ts';
import { uiSfx } from '../../lib/ui-sfx.ts';
import { ChecklistPanel } from './ChecklistPanel.tsx';
import { DrawnMap } from './DrawnMap.tsx';
import { NodeGlyph } from './NodeGlyph.tsx';
import { NodeSheet } from './NodeSheet.tsx';

/**
 * TerritoryMap — Gaz's turf board (redesigned 8 Dec 2026).
 *
 * Was a flat list of names with a Scout button. Now it is a
 * corkboard ledger of the patch: each node is a destination with
 * its own glyph, accent colour, flavour line and "what it does",
 * and its state is visible at a glance — unscouted turf is dim
 * and dashed, claimed turf carries a red CLAIMED stamp and a pin.
 * Tapping a node opens its bottom sheet (NodeSheet), where all
 * actions live. Scouting a node feels like claiming turf: the
 * card flashes and the stamp slams on.
 *
 * The drawn map (DrawnMap, supplied art 8 Dec 2026) is the surface
 * above the cards: pins at the % coordinates in config, red string
 * from Home Base to claimed nodes, regulars and workers on the
 * pins. The cards below stay as the accessible list — every pin
 * action is also on its card.
 *
 * All state is live from the store — no duplicated state. The
 * checklist panel reads the same game the Garage reads.
 */

const REGULAR_NAMES: Record<string, string> = {
  wesley: 'Wesley',
  tony: 'Tony',
  nigel: 'Nigel',
};

function NodeCard({
  loc,
  game,
  justClaimed,
  onOpen,
}: {
  loc: LocationDef;
  game: ReturnType<typeof useStore>['game'];
  justClaimed: boolean;
  onOpen: (id: string) => void;
}) {
  const scouted = game.scouted.includes(loc.id);
  const regularsHere = Object.entries(game.regularLocations)
    .filter(([, locId]) => locId === loc.id)
    .map(([regularId]) => regularId);
  const workersHere = game.workers.filter((w) => w.stationedAt === loc.id);
  const orderHere = game.orders.find((o) => o.locationId === loc.id && o.status === 'pending');

  return (
    <li className={justClaimed ? 'node-flash' : ''}>
      <button
        type="button"
        onClick={() => {
          uiSfx.select();
          onOpen(loc.id);
        }}
        aria-label={`${loc.name} — ${LOCATION_CATEGORY_META[loc.category].label} — ${scouted ? 'claimed turf' : 'unscouted turf'}`}
        className={`relative flex min-h-[96px] w-full items-stretch gap-3 overflow-hidden rounded-xl border-2 bg-[#1d130c]/90 p-3 text-left shadow-md transition-colors ${
          scouted ? 'border-[#4c3420]' : 'border-dashed border-[#6b5236] opacity-80'
        }`}
      >
        {/* Accent bar — the node's colour on the board. */}
        <span
          className="w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: scouted ? loc.accent : '#6b5236' }}
          aria-hidden="true"
        />
        <span
          className="flex h-14 w-14 shrink-0 items-center justify-center self-center rounded-xl border-2"
          style={{
            color: scouted ? loc.accent : '#8a7a63',
            borderColor: scouted ? loc.accent : '#6b5236',
            backgroundColor: scouted ? `${loc.accent}1e` : 'transparent',
          }}
        >
          <NodeGlyph glyph={scouted ? loc.glyph : 'unknown'} className="h-8 w-8" />
        </span>
        <span className="min-w-0 flex-1 self-center">
          {/* 9 Dec 2026 mobile-format pass: the name wraps cleanly
              (min-w-0 + break-words) and the flavour gets two
              lines instead of one truncated line. */}
          <span className="flex items-baseline gap-2">
            <strong className="min-w-0 break-words font-serif-baked text-lg leading-tight text-[#fbe6cc]">{loc.name}</strong>
            {scouted && (
              <span
                className={`shrink-0 rounded border px-1.5 py-0.5 font-serif-baked text-xs font-bold uppercase tracking-wide text-[#c0452f] ${justClaimed ? 'stamp-in' : ''}`}
                style={{ borderColor: '#c0452f', transform: 'rotate(-4deg)' }}
              >
                CONTROLLED
              </span>
            )}
          </span>
          <span className="mt-0.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-[#cbb79b]">{LOCATION_CATEGORY_META[loc.category].shortLabel}</span>
          <span className="mt-0.5 block text-sm italic text-[#d9c4a6] line-clamp-2">
            {scouted ? (loc.flavour ? `“${loc.flavour}”` : loc.category === 'hard-rubbish' ? 'Recover useful material from the stockpile.' : 'Sector surveyed.') : 'Sector unconfirmed.'}
          </span>
          <span className="mt-1.5 flex flex-wrap gap-1.5">
            {regularsHere.map((id) => (
              <span key={id} className="chip-pop inline-flex min-h-[28px] items-center gap-1 rounded-full bg-[#3b2a1c] py-0.5 pl-0.5 pr-2 text-xs">
                {portraitUrls[id] ? (
                  <img src={portraitUrls[id]} alt="" className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#241a12] font-bold">
                    {REGULAR_NAMES[id]?.charAt(0) ?? '?'}
                  </span>
                )}
                {REGULAR_NAMES[id] ?? id} here
              </span>
            ))}
            {workersHere.length > 0 && (
              <span className="inline-flex min-h-[28px] items-center rounded-full bg-[#2f4a2c] px-2 text-xs">
                {workersHere.length} working
              </span>
            )}
            {orderHere && (
              <span className="inline-flex min-h-[28px] items-center rounded-full bg-[#e8a33d] px-2 text-xs font-semibold text-[#241914]">
                Order: {orderHere.targetWeight} g · ${orderHere.price} · {serveApCost(game, orderHere)} AP serve
              </span>
            )}
            {!scouted && (
              <span className="inline-flex min-h-[28px] items-center rounded-full border border-dashed border-[#6b5236] px-2 text-xs text-[#cbb79b]">
                LOCKED · unlock {loc.scoutAp} AP
              </span>
            )}
          </span>
        </span>
        <span className="self-center text-xl text-[#cbb79b]" aria-hidden="true">›</span>
      </button>
    </li>
  );
}

export function TerritoryMap({ initialNodeId }: { initialNodeId?: string | null }) {
  const { game } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(initialNodeId ?? null);
  const [focusArea, setFocusArea] = useState<LocationDef['area'] | null>(() =>
    LOCATIONS.find((location) => location.id === initialNodeId)?.area ?? null,
  );
  const [justClaimed, setJustClaimed] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(Boolean(initialNodeId));
  const claimTimer = useRef<number | null>(null);

  // The claimed-stamp animation plays once, then settles.
  useEffect(() => {
    if (!justClaimed) return;
    claimTimer.current = window.setTimeout(() => setJustClaimed(null), 1400);
    return () => {
      if (claimTimer.current !== null) window.clearTimeout(claimTimer.current);
    };
  }, [justClaimed]);

  const selected = selectedId ? LOCATIONS.find((l) => l.id === selectedId) ?? null : null;
  const standing = checklistProgress(game).standing;
  const pendingOrders = game.orders.filter((order) => order.status === 'pending');
  const regularServeCost = pendingOrders.reduce((total, order) => total + serveApCost(game, order), 0);
  const cheapestUnlockAp = Math.min(...LOCATIONS.filter((location) => !game.scouted.includes(location.id)).map((location) => location.scoutAp), SCOUT_AP);
  const planLine =
    game.ap >= regularServeCost + cheapestUnlockAp
      ? 'You can serve every regular and unlock one node today.'
      : game.ap >= regularServeCost
        ? `Serving every regular costs ${regularServeCost} AP — not enough remains for the cheapest ${cheapestUnlockAp} AP unlock.`
        : game.ap >= cheapestUnlockAp
          ? 'You cannot do everything: unlock turf now, or keep AP for the regulars.'
          : 'No AP left — End Day resets the budget, but unfinished regulars take a loyalty hit.';

  const onSheetScouted = (id: string) => {
    // The sheet dispatches the scout itself; this just plays the
    // claiming feedback on the card underneath.
    setJustClaimed(id);
  };

  return (
    <section data-testid="territory-map">
      <DrawnMap game={game} selectedId={selectedId} onOpen={setSelectedId} focusArea={focusArea} onFocusArea={setFocusArea} />
      <section className="ap-strategy-card mt-2 rounded-xl border border-[#e8a33d]/70 bg-[#3b2110]/85 px-3 py-3" data-testid="ap-strategy">
        <div className="flex items-center justify-between gap-2">
        <strong className="font-serif-baked text-lg text-[#fff0c9]">AP allocation / daily decision</strong>
          <span className="font-mono text-sm font-bold text-[#f4c979]">{game.ap}/{MAX_AP} AP left</span>
        </div>
        <p className="mt-1 text-sm leading-snug text-[#f0dcc0]">
          West and South-Land unlocks cost <strong className="font-mono">{SCOUT_AP} AP</strong>; North expansion costs <strong className="font-mono">{NORTH_SCOUT_AP} AP</strong>. Serving today&apos;s regulars costs <strong className="font-mono">{regularServeCost} AP</strong> in total.
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-[#6d432c] bg-black/25 px-2 py-1.5">
            <span className="block text-[#cbb79b]">All regulars</span>
            <strong className="font-mono text-base text-[#f6ead5]">{regularServeCost} AP</strong>
          </div>
          <div className="rounded-lg border border-[#6d432c] bg-black/25 px-2 py-1.5">
            <span className="block text-[#cbb79b]">One turf unlock</span>
            <strong className="font-mono text-base text-[#f6ead5]">{cheapestUnlockAp} AP</strong>
          </div>
        </div>
        <p className="mt-2 text-xs font-semibold text-[#f4c979]">{planLine}</p>
      </section>
      <p className="mt-2 rounded-lg border border-[#4c3420] bg-[#1d130c]/75 px-3 py-2 text-xs text-[#d9c4a6]">
        <span className="font-mono text-[#f6ead5]">{game.ap} AP</span> remaining · <span className="font-mono text-[#f6ead5]">{game.scouted.length}/{LOCATIONS.length}</span> nodes unlocked · standing <span className="font-mono text-[#e8a33d]">{standing}%</span>
      </p>

      <details className="map-register mt-2" open={registerOpen} onToggle={(event) => setRegisterOpen(event.currentTarget.open)}>
        <summary className="map-register__summary">
          <span>
            <strong>TACTICAL REGISTER</strong>
            <span className="map-register__hint">sectors, checklist, and node actions</span>
          </span>
          <span className="map-register__count">{LOCATIONS.length} nodes</span>
        </summary>
        <div className="mt-2">
          <ChecklistPanel game={game} />
        </div>

        {(focusArea ? [focusArea] : (['north', 'west', 'south'] as const)).map((area) => (
          <div key={area} className="mt-4">
            <h2 className="mb-2 flex items-center justify-between font-serif-baked text-lg font-bold text-[#fbe6cc]">
              <span>{focusArea ? `${area === 'north' ? 'North' : area === 'west' ? 'The West' : 'South-Land'} · all locations` : area === 'north' ? 'North' : area === 'west' ? 'The West' : 'South-Land'}</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#a8a6a3]">{LOCATIONS.filter((l) => l.area === area).length} nodes</span>
            </h2>
            <ul className="space-y-2.5">
              {LOCATIONS.filter((l) => l.area === area).map((loc) => (
                <NodeCard
                  key={loc.id}
                  loc={loc}
                  game={game}
                  justClaimed={justClaimed === loc.id}
                  onOpen={setSelectedId}
                />
              ))}
            </ul>
          </div>
        ))}
      </details>


      {selected && (
        <NodeSheet
          location={selected}
          game={game}
          justClaimed={justClaimed === selected.id}
          onClose={() => setSelectedId(null)}
        />
      )}
      {/* The sheet reports a successful scout through the store
          change itself: when a node's scouted state flips while its
          sheet is open, the stamp plays. The card flash is driven
          by watching the scouted list. */}
      <ClaimWatcher game={game} onClaimed={onSheetScouted} />
    </section>
  );
}

/** Watches the scouted list and fires once per newly claimed node. */
function ClaimWatcher({
  game,
  onClaimed,
}: {
  game: ReturnType<typeof useStore>['game'];
  onClaimed: (id: string) => void;
}) {
  const prev = useRef<string[]>(game.scouted);
  useEffect(() => {
    const added = game.scouted.filter((id) => !prev.current.includes(id));
    prev.current = game.scouted;
    added.forEach(onClaimed);
  }, [game.scouted, onClaimed]);
  return null;
}
