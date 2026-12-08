import type { Decision } from './types';

/**
 * Visual effects for a decided sheet. Both functions clone the top card into a wrapper (.hp-fx)
 * that keeps the card's dragged position, so the effect plays on its own and never blocks the next card.
 * The card element must be absolutely positioned inside `stage`, and its depth/tilt must come from
 * CSS variables (see hiring-pile.css), because the clone strips the inline style.
 */

const P0 = 'polygon(0% 0%,50% 0%,100% 0%,100% 50%,100% 100%,50% 100%,0% 100%,0% 50%)';
const P1 = 'polygon(5% 4%,48% 10%,95% 2%,90% 47%,97% 93%,52% 87%,3% 96%,9% 52%)';
const P2 = 'polygon(18% 14%,47% 22%,80% 10%,76% 46%,84% 78%,50% 72%,20% 84%,24% 50%)';

const reduced = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function makeFx(el: HTMLElement, stage: HTMLElement): HTMLDivElement {
  const wrap = document.createElement('div');
  wrap.className = 'hp-fx';
  wrap.style.transform = el.style.transform; // keep the position the player dragged it to
  stage.appendChild(wrap);
  return wrap;
}

function cloneCard(el: HTMLElement, dir: Decision): HTMLElement {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.removeAttribute('style');
  clone.removeAttribute('id');
  clone.dataset.depth = '0';
  // toss keeps the red TOSS drag stamp showing; keep hides it so the big KEPT stamp takes over
  clone.style.setProperty(dir === 'keep' ? '--k' : '--t', dir === 'keep' ? '0' : '1');
  return clone;
}

/** Light crumple: creases fade in, the clip-path morphs to a ragged shape, it shrinks and drops down-left. ~420ms */
export function playCrumple(el: HTMLElement, stage: HTMLElement): void {
  if (reduced()) return;
  const wrap = makeFx(el, stage);
  const card = cloneCard(el, 'toss');
  const creases = document.createElement('div');
  creases.className = 'hp-crease';
  card.appendChild(creases);
  wrap.appendChild(card);

  const anim = card.animate(
    [
      { transform: 'none', clipPath: P0, opacity: 1, offset: 0 },
      { transform: 'scale(.82) rotate(-7deg)', clipPath: P1, opacity: 1, offset: 0.4 },
      { transform: 'translate(-40%,10%) scale(.34) rotate(-26deg)', clipPath: P2, opacity: 1, offset: 0.72 },
      { transform: 'translate(-58%,62%) scale(.26) rotate(-48deg)', clipPath: P2, opacity: 0, offset: 1 },
    ],
    { duration: 420, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' },
  );
  creases.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], { duration: 420, fill: 'forwards' });
  anim.onfinish = () => wrap.remove();
}

/** KEPT stamp slams on (lands at 110ms), the sheet jolts, then swipes off to the right. ~520ms */
export function playStamp(el: HTMLElement, stage: HTMLElement): void {
  if (reduced()) return;
  const wrap = makeFx(el, stage);
  const card = cloneCard(el, 'keep');

  const ring = document.createElement('div');
  ring.className = 'hp-inkring';
  const stamp = document.createElement('div');
  stamp.className = 'hp-stamp-fx';
  stamp.textContent = 'Kept';
  card.appendChild(ring);
  card.appendChild(stamp);
  wrap.appendChild(card);

  stamp.animate(
    [
      { opacity: 0, transform: 'translate(-50%,-50%) rotate(-14deg) scale(2.6)' },
      { opacity: 0.92, transform: 'translate(-50%,-50%) rotate(-14deg) scale(1)' },
    ],
    { duration: 110, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' },
  );
  ring.animate(
    [
      { opacity: 0.4, transform: 'scale(.5)' },
      { opacity: 0, transform: 'scale(1.5)' },
    ],
    { duration: 300, delay: 100, easing: 'ease-out', fill: 'both' },
  );
  const anim = card.animate(
    [
      { transform: 'none', opacity: 1, offset: 0 },
      { transform: 'translateY(4px) scale(.992)', opacity: 1, offset: 0.12 }, // impact jolt
      { transform: 'none', opacity: 1, offset: 0.25 },
      { transform: 'translate(125%,-7%) rotate(9deg)', opacity: 0.9, offset: 1 }, // paper swipe
    ],
    { duration: 400, delay: 120, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'both' },
  );
  anim.onfinish = () => wrap.remove();
}
