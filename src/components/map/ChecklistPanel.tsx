import { CHECKLIST_AP_GOAL, CHECKLIST_RESOLVED_GOAL, CHECKLIST_STATIONED_GOAL } from '../../game/config.ts';
import { checklistProgress } from '../../game/engine.ts';
import type { GameState } from '../../game/store.ts';

/**
 * The Landmark Board — the neighbourhood checklist (bible §8).
 *
 * Tracks AP spent, locations scouted, locations stationed, and
 * locations resolved daily, with a standing score toward the next
 * neighbourhood. The board is shown, never unlocked: a full board
 * only reports that Northsbury is next — the area is not in this
 * slice.
 *
 * Bible-grounded gating: the Landmark "displays neighbourhood
 * progress, discovered regulars, and the checklist", so until the
 * Landmark is scouted the board is locked — the goals are visible,
 * the numbers are not.
 */

function Row({ label, value, goal, locked }: { label: string; value: number; goal: number; locked: boolean }) {
  const pct = locked ? 0 : Math.min(100, Math.round((value / goal) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-[#d9c4a6]">{label}</span>
        <span className="font-mono text-xs tabular-nums text-[#cbb79b]">{locked ? `? / ${goal}` : `${value} / ${goal}`}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded bg-[#3b2a1c]" aria-hidden="true">
        <div
          className="h-full rounded bg-[#c0452f] transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function ChecklistPanel({ game }: { game: GameState }) {
  const landmarkScouted = game.scouted.includes('landmark');
  const p = checklistProgress(game);
  const full = p.standing >= 100;

  return (
    <section
      className="neon-card rounded-xl p-3"
      aria-label="Landmark Board — neighbourhood checklist"
      data-testid="checklist-panel"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-serif-baked text-lg font-bold text-[#fbe6cc]">The Landmark Board</h2>
        <span className="font-mono text-sm tabular-nums text-[#e8a33d]">
          {landmarkScouted ? `${p.standing}% standing` : 'locked'}
        </span>
      </div>
      <p className="mt-0.5 text-sm italic text-[#d9c4a6]">
        {landmarkScouted
          ? full
            ? 'The board is full. Northsbury is next — not in this slice.'
            : 'Northsbury opens when the board is full.'
          : 'The board hangs at the Landmark. Scout it to read the patch.'}
      </p>
      <div className="mt-3 space-y-2.5">
        <Row label="AP spent" value={p.apSpent} goal={CHECKLIST_AP_GOAL} locked={!landmarkScouted} />
        <Row label="Locations scouted" value={p.scouted} goal={p.scoutedGoal} locked={!landmarkScouted} />
        <Row label="Locations stationed" value={p.stationed} goal={CHECKLIST_STATIONED_GOAL} locked={!landmarkScouted} />
        <Row label="Locations resolved today" value={p.resolvedToday} goal={CHECKLIST_RESOLVED_GOAL} locked={!landmarkScouted} />
      </div>
    </section>
  );
}
