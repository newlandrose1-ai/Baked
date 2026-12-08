import { useState } from 'react';
import { LOCATIONS, locationById } from '../../game/config.ts';
import { scoutLocation, stationWorker } from '../../game/engine.ts';
import { store, useStore } from '../../game/store.ts';

/**
 * TerritoryMap — interactive since the 8 Dec 2026 vertical-slice audit.
 *
 * Was a stub list of the bible's five West locations. Now: each
 * location can be scouted for 2 AP (bible §8), scouted locations
 * show which regular is currently there and which workers are
 * stationed there, and unstationed workers can be stationed at a
 * scouted node. South-Land's three nodes are provisional
 * (config.ts) — the bible leaves South-Land's node set open.
 *
 * What is still NOT here: a drawn map. This is a list of nodes, not
 * a connected network — the map art / layout is still missing.
 * See docs/AUDIT.md.
 */
export function TerritoryMap() {
  const { game } = useStore();
  const [flash, setFlash] = useState<string | null>(null);
  const [stationFor, setStationFor] = useState<string | null>(null);

  const onScout = (locationId: string) => {
    const r = store.dispatch((g) => scoutLocation(g, locationId));
    setFlash(r.ok ? (r.message ?? 'Scouted.') : r.reason);
  };

  const onStation = (workerId: number, locationId: string) => {
    const r = store.dispatch((g) => stationWorker(g, workerId, locationId));
    setFlash(r.ok ? (r.message ?? 'Stationed.') : r.reason);
    if (r.ok) setStationFor(null);
  };

  const unstationed = game.workers.filter((w) => !w.stationedAt);

  return (
    <section data-testid="territory-map">
      <p style={{ color: '#b8a88f' }}>
        {game.ap} AP left today · {game.scouted.length} of {LOCATIONS.length} locations scouted.
        Scouting costs 2 AP. Regulars move among scouted locations each night.
      </p>
      {flash && (
        <p role="status" style={{ background: '#2f4a2c', color: '#e3f5dd', padding: '0.5rem 0.75rem', borderRadius: 6 }}>
          {flash}
        </p>
      )}

      {(['west', 'south'] as const).map((area) => (
        <div key={area}>
          <h2 style={{ marginTop: '1rem' }}>
            {area === 'west' ? 'The West' : 'South-Land'}
            {area === 'south' ? ' (provisional nodes)' : ''}
          </h2>
          <ul>
            {LOCATIONS.filter((l) => l.area === area).map((loc) => {
              const scouted = game.scouted.includes(loc.id);
              const regularsHere = Object.entries(game.regularLocations)
                .filter(([, locId]) => locId === loc.id)
                .map(([regularId]) => regularId);
              const workersHere = game.workers.filter((w) => w.stationedAt === loc.id);
              return (
                <li key={loc.id} style={{ marginBottom: '1rem', border: '1px solid #4c3420', borderRadius: 8, padding: '0.75rem' }}>
                  <strong>{loc.name}</strong>{' '}
                  <span style={{ color: '#b8a88f' }}>{scouted ? '· scouted' : '· unscouted'}</span>
                  <br />
                  <span style={{ color: '#b8a88f' }}>{loc.note}</span>
                  {regularsHere.length > 0 && (
                    <div style={{ marginTop: '0.25rem' }}>
                      Here now: {regularsHere.map((id) => id.charAt(0).toUpperCase() + id.slice(1)).join(', ')}
                    </div>
                  )}
                  {workersHere.length > 0 && (
                    <div style={{ marginTop: '0.25rem' }}>
                      Working: {workersHere.map((w) => `${w.name} (skill ${w.skill})`).join(', ')}
                    </div>
                  )}
                  <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {!scouted && (
                      <button type="button" onClick={() => onScout(loc.id)} disabled={game.ap < loc.scoutAp}>
                        Scout · {loc.scoutAp} AP
                      </button>
                    )}
                    {scouted && unstationed.length > 0 && (
                      <span>
                        <button type="button" onClick={() => setStationFor(stationFor === loc.id ? null : loc.id)}>
                          Station a worker here
                        </button>
                        {stationFor === loc.id && (
                          <span style={{ marginLeft: '0.5rem' }}>
                            {unstationed.map((w) => (
                              <button key={w.id} type="button" onClick={() => onStation(w.id, loc.id)} style={{ marginRight: '0.5rem' }}>
                                {w.name}
                              </button>
                            ))}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p style={{ color: '#b8a88f' }}>
        Northsbury and The Eastern Fields are locked until the neighbourhood checklist opens them — not in this slice.
      </p>
      <p style={{ color: '#b8a88f' }}>Scouted today: {game.scouted.map((id) => locationById(id)?.name ?? id).join(', ') || 'none yet'}.</p>
    </section>
  );
}
