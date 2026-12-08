import type { Decision } from './types';

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** Move the top card with the pointer. The inline transform is reserved for dragging. */
export function moveTop(el: HTMLElement, dx: number, dy: number): void {
  el.style.transform = `translate(${dx}px,${dy * 0.3}px) rotate(${dx / 18}deg)`;
  el.style.setProperty('--k', String(clamp(dx / 90, 0, 1))); // KEEP stamp opacity
  el.style.setProperty('--t', String(clamp(-dx / 90, 0, 1))); // TOSS stamp opacity
}

export function resetTop(el: HTMLElement): void {
  el.classList.remove('dragging');
  el.style.transform = '';
  el.style.removeProperty('--k');
  el.style.removeProperty('--t');
}

/**
 * Pointer dragging on the stage. Release past ~22% of the stage width (or with a quick flick) to decide.
 * The stage should have `touch-action: pan-y` so vertical scrolling still works. Returns a cleanup function.
 */
export function attachSwipe(opts: {
  stage: HTMLElement;
  getTop: () => HTMLElement | null;
  isActive: () => boolean;
  onDecide: (d: Decision) => void;
}): () => void {
  const { stage, getTop, isActive, onDecide } = opts;
  let drag: { id: number; x: number; y: number; dx: number; dy: number; t: number } | null = null;

  const down = (e: PointerEvent) => {
    if (!isActive() || drag) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-no-swipe="true"]')) return;
    const top = getTop();
    if (!top || !target || !top.contains(target)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: performance.now() };
    top.classList.add('dragging');
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      /* some browsers refuse capture; dragging still works while the pointer is over the stage */
    }
  };

  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const top = getTop();
    if (!top) return;
    drag.dx = e.clientX - drag.x;
    drag.dy = e.clientY - drag.y;
    moveTop(top, drag.dx, drag.dy);
  };

  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const top = getTop();
    const { dx, t } = drag;
    const velocity = dx / Math.max(1, performance.now() - t);
    drag = null;
    if (!top) return;
    const need = Math.max(80, stage.clientWidth * 0.22);
    const go = Math.abs(dx) > need || (Math.abs(velocity) > 0.6 && Math.abs(dx) > 36);
    if (go) {
      top.classList.remove('dragging');
      onDecide(dx > 0 ? 'keep' : 'toss'); // the effect clones the card while it still holds the dragged transform
    } else {
      resetTop(top);
    }
  };

  stage.addEventListener('pointerdown', down);
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  return () => {
    stage.removeEventListener('pointerdown', down);
    stage.removeEventListener('pointermove', move);
    stage.removeEventListener('pointerup', up);
    stage.removeEventListener('pointercancel', up);
  };
}

/** Left arrow / A = toss, right arrow / D = keep. Returns a cleanup function. */
export function attachKeys(isActive: () => boolean, onDecide: (d: Decision) => void): () => void {
  const handler = (e: KeyboardEvent) => {
    if (!isActive()) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      onDecide('toss');
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      onDecide('keep');
    }
  };
  document.addEventListener('keydown', handler);
  return () => document.removeEventListener('keydown', handler);
}
