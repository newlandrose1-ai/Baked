import { useEffect, useMemo, useRef, useState } from 'react';
import type { RubbishFindId } from '../../game/config.ts';
import { uiSfx } from '../../lib/ui-sfx.ts';

export type RubbishItem = {
  id: string;
  name: string;
  detail: string;
  glyph: string;
  useful?: boolean;
};

/** A fixed, authored rummage run: the useful find is always discoverable. */
const RUBBISH_TRASH: RubbishItem[] = [
  { id: 'paint-tin', name: 'Empty paint tin', detail: 'Still smells like a decision made in 1998.', glyph: '🪣' },
  { id: 'garden-chair', name: 'One-legged garden chair', detail: 'The other three legs are probably in South Markets.', glyph: '🪑' },
  { id: 'oven-tray', name: 'Bent oven tray', detail: 'Could be flattened. Could be a hat.', glyph: '▱' },
  { id: 'mystery-cable', name: 'Mystery cable', detail: 'It connects to nothing you own. Yet.', glyph: '〰' },
];

const USEFUL_FINDS: Record<RubbishFindId, RubbishItem> = {
  speaker: { id: 'speaker', name: 'Old radio speaker', detail: 'Heavy, dusty, and wired for a better night.', glyph: '📻', useful: true },
  scale: { id: 'scale', name: 'More accurate scale', detail: 'A little battered, but better than guessing.', glyph: '⚖️', useful: true },
};

export function rubbishItemsForFind(findId: RubbishFindId): RubbishItem[] {
  return [RUBBISH_TRASH[0], RUBBISH_TRASH[1], USEFUL_FINDS[findId], RUBBISH_TRASH[2], RUBBISH_TRASH[3]];
}

export const RUBBISH_ITEMS = rubbishItemsForFind('speaker');

export function nextRubbishIndex(index: number, itemCount = RUBBISH_ITEMS.length): number {
  return Math.min(index + 1, itemCount);
}

export function RubbishRummage({ onFound, onClose, findId }: { onFound: () => void; onClose: () => void; findId: RubbishFindId }) {
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [locked, setLocked] = useState(false);
  const [burst, setBurst] = useState<{ id: number; kind: 'toss' | 'keep' | 'find' } | null>(null);
  const startRef = useRef<{ id: number; x: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const items = useMemo(() => rubbishItemsForFind(findId), [findId]);
  const item = items[index];
  const remaining = items.length - index;
  const progress = Math.round((index / items.length) * 100);

  const spawnBurst = (kind: 'toss' | 'keep' | 'find') => {
    setBurst({ id: Date.now(), kind });
    if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setBurst(null), kind === 'find' ? 720 : 420);
  };

  const decide = (keep: boolean) => {
    if (!item || locked) return;
    setDragging(false);
    setDragX(0);
    if (keep && item.useful) {
      setLocked(true);
      spawnBurst('find');
      uiSfx.rummageFind();
      timerRef.current = window.setTimeout(onFound, 320);
      return;
    }
    if (keep) {
      spawnBurst('keep');
      uiSfx.rummageKeep();
    } else {
      spawnBurst('toss');
      uiSfx.rummageToss();
    }
    setIndex((current) => nextRubbishIndex(current, items.length));
  };

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 't') {
        event.preventDefault();
        decide(false);
      }
      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'k') {
        event.preventDefault();
        decide(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!item || dragging || locked) return;
    startRef.current = { id: event.pointerId, x: event.clientX };
    setDragging(true);
    stageRef.current?.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!startRef.current || startRef.current.id !== event.pointerId) return;
    setDragX(event.clientX - startRef.current.x);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!startRef.current || startRef.current.id !== event.pointerId) return;
    const distance = event.clientX - startRef.current.x;
    startRef.current = null;
    if (Math.abs(distance) >= 72) {
      decide(distance > 0);
    } else {
      setDragging(false);
      setDragX(0);
    }
  };

  const cardStyle = useMemo(() => ({
    transform: `translateX(${dragX}px) rotate(${dragX / 20}deg)`,
    opacity: Math.max(0.45, 1 - Math.abs(dragX) / 300),
  }), [dragX]);

  return (
    <section className="rummage-panel mt-4 rounded-xl border border-[#6d432c] p-3" aria-label="Rummage through Hard Rubbish">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#e8a04a]">Stockpile search</p>
          <h3 className="font-serif-baked text-xl font-bold">Find the useful bit</h3>
        </div>
        <span className="rounded-full border border-[#6d432c] px-2 py-1 text-xs text-[#cbb79b]">{remaining} left</span>
      </div>
      <p className="mt-1 text-sm text-[#d9c4a6]">Swipe trash left to toss it. Swipe right, or tap Keep, when something looks garage-worthy.</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/50" aria-label={`${progress}% searched`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <div className="h-full rounded-full bg-[#c0452f] transition-[width] duration-300" style={{ width: `${progress}%` }} />
      </div>

      <div
        ref={stageRef}
        className="rummage-stage mt-3"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={() => item && !locked && uiSfx.select()}
        style={{ touchAction: 'pan-y' }}
      >
        {burst && (
          <div className={`rummage-burst rummage-burst--${burst.kind}`} aria-hidden="true">
            {Array.from({ length: burst.kind === 'find' ? 12 : 8 }, (_, particle) => (
              <span key={`${burst.id}-${particle}`} style={{ '--i': particle } as React.CSSProperties} />
            ))}
          </div>
        )}
        {item ? (
          <article className={`rummage-card ${dragging ? 'dragging' : ''} ${dragX > 16 ? 'swiping-right' : ''} ${dragX < -16 ? 'swiping-left' : ''}`} style={cardStyle}>
            <span className="rummage-card__toss" aria-hidden="true">TOSS</span>
            <span className="rummage-card__keep" aria-hidden="true">KEEP</span>
            <div className="rummage-card__glyph" aria-hidden="true">{item.glyph}</div>
            <h4 className="font-serif-baked text-2xl font-bold">{item.name}</h4>
            <p className="mt-1 text-sm text-[#d9c4a6]">{item.detail}</p>
            <p className="mt-4 text-xs uppercase tracking-[0.12em] text-[#a8a6a3]">card {index + 1} / {items.length}</p>
          </article>
        ) : (
          <div className="rummage-empty">
            <span className="text-3xl" aria-hidden="true">✦</span>
            <strong>The pile is picked clean.</strong>
            <span>The useful thing should have been kept.</span>
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" className="btn-ghost min-h-[48px]" onClick={() => decide(false)} disabled={!item || locked}>← Toss</button>
        <button type="button" className="btn-primary min-h-[48px]" onClick={() => decide(true)} disabled={!item || locked}>Keep →</button>
      </div>
      <button type="button" className="mt-2 min-h-[44px] w-full text-sm text-[#cbb79b] underline decoration-[#6d432c] underline-offset-4" onClick={onClose}>Pause rummage</button>
      <p className="mt-2 text-center text-[11px] text-[#a8a6a3]">Keyboard: ← / T toss · → / K keep</p>
    </section>
  );
}
