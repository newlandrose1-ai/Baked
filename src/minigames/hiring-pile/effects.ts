import type { Decision } from './types';

/**
 * Visual effects for a decided sheet. All functions clone the top card into a wrapper (.hp-fx)
 * that keeps the card's dragged position, so effects play on their own and never block rapid swipes.
 */

const P0 = 'polygon(0% 0%,50% 0%,100% 0%,100% 50%,100% 100%,50% 100%,0% 100%,0% 50%)';
const P1 = 'polygon(4% 5%,47% 11%,94% 2%,89% 46%,96% 92%,51% 85%,4% 95%,10% 51%)';
const P2 = 'polygon(16% 14%,48% 24%,81% 11%,75% 47%,85% 79%,49% 71%,19% 83%,25% 49%)';
const P3 = 'polygon(28% 24%,50% 32%,70% 22%,66% 48%,74% 68%,50% 62%,30% 72%,34% 48%)';

const ANIME_SYMBOLS = ['斬!', 'スパッ!', '一閃!', 'ザシュッ!'] as const;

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
  clone.style.setProperty(dir === 'keep' ? '--k' : '--t', dir === 'keep' ? '0' : '1');
  return clone;
}

/** Multi-stage ferocious paper crumple: creases + facet shading + floating paper specks + drop down-left */
export function playCrumple(el: HTMLElement, stage: HTMLElement, intensity = 1): void {
  if (reduced()) return;
  const wrap = makeFx(el, stage);
  const card = cloneCard(el, 'toss');
  const speed = Math.max(0.68, 1 - (intensity - 1) * 0.12);
  const dur = Math.round(440 * speed);

  const creases = document.createElement('div');
  creases.className = 'hp-crease';
  const shade = document.createElement('div');
  shade.className = 'hp-crumple-shade';
  card.appendChild(creases);
  card.appendChild(shade);
  wrap.appendChild(card);

  // Flying paper-scrap flecks scale up with ferocious combo pace
  const speckList = [
    { x: -42, y: -30, rot: -45 },
    { x: 46, y: -24, rot: 35 },
    { x: -30, y: 36, rot: -75 },
    { x: 28, y: 30, rot: 60 },
    ...(intensity >= 2
      ? [
          { x: -58, y: 4, rot: -110 },
          { x: 54, y: 8, rot: 95 },
        ]
      : []),
  ];

  speckList.forEach((s, i) => {
    const bit = document.createElement('div');
    bit.className = 'hp-scrap-bit';
    wrap.appendChild(bit);
    bit.animate(
      [
        { opacity: 0, transform: 'translate(-50%,-50%) scale(0.4)' },
        {
          opacity: 0.96,
          transform: `translate(calc(-50% + ${s.x * 0.65}px), calc(-50% + ${s.y * 0.65}px)) rotate(${s.rot * 0.5}deg) scale(${0.95 + intensity * 0.1})`,
          offset: 0.35,
        },
        {
          opacity: 0,
          transform: `translate(calc(-50% + ${s.x * 1.15}px), calc(-50% + ${s.y + 58}px)) rotate(${s.rot}deg) scale(0.45)`,
        },
      ],
      { duration: Math.round((320 + i * 24) * speed), delay: 28, easing: 'ease-out', fill: 'forwards' },
    );
  });

  const anim = card.animate(
    [
      { transform: 'none', clipPath: P0, opacity: 1, offset: 0 },
      { transform: `scale(.85) rotate(${-5 - intensity * 1.5}deg)`, clipPath: P1, opacity: 1, offset: 0.24 },
      { transform: 'translate(-20%,4%) scale(.56) rotate(-18deg)', clipPath: P2, opacity: 1, offset: 0.5 },
      { transform: 'translate(-45%,18%) scale(.3) rotate(-34deg)', clipPath: P3, opacity: 1, offset: 0.75 },
      { transform: 'translate(-68%,72%) scale(.2) rotate(-54deg)', clipPath: P3, opacity: 0, offset: 1 },
    ],
    { duration: dur, easing: 'cubic-bezier(.42,0,.78,.58)', fill: 'forwards' },
  );
  creases.animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1 }],
    { duration: dur, fill: 'forwards' },
  );
  shade.animate(
    [{ opacity: 0 }, { opacity: 0.45, offset: 0.5 }, { opacity: 0.74 }],
    { duration: dur, fill: 'forwards' },
  );
  anim.onfinish = () => wrap.remove();
}

/**
 * Rare katana-slice toss VFX (~15-24% chance on toss):
 * Splits the sheet cleanly along a diagonal blade arc, flashes anime katakana/kanji symbols & glint sparks,
 * holds a sharp ~65ms impact beat, then lets the severed halves drift apart.
 */
export function playKatanaSlice(el: HTMLElement, stage: HTMLElement): void {
  if (reduced()) return;
  const wrap = makeFx(el, stage);

  const topHalf = cloneCard(el, 'toss');
  topHalf.classList.add('hp-slice-half', 'top');
  const bottomHalf = cloneCard(el, 'toss');
  bottomHalf.classList.add('hp-slice-half', 'bottom');
  bottomHalf.style.setProperty('--t', '0');

  wrap.appendChild(topHalf);
  wrap.appendChild(bottomHalf);

  // Diagonal anime katana slash arc SVG
  const slash = document.createElement('div');
  slash.className = 'hp-katana-slash';
  slash.innerHTML = `
    <svg viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M6 102 Q 160 44 314 14" class="hp-slash-glow" />
      <path d="M4 104 Q 160 46 316 12" class="hp-slash-core" />
    </svg>
  `;
  wrap.appendChild(slash);

  // Anime katakana / kanji pop-up callout + crisp comic sparkles
  const sym = document.createElement('div');
  sym.className = 'hp-anime-symbol';
  sym.textContent = ANIME_SYMBOLS[Math.floor(Math.random() * ANIME_SYMBOLS.length)];
  wrap.appendChild(sym);

  const sparks = [
    { x: -78, y: 42, s: 1.15 },
    { x: 84, y: -38, s: 1.25 },
    { x: 14, y: -6, s: 0.9 },
    { x: -34, y: 18, s: 0.85 },
  ];
  sparks.forEach((sp, i) => {
    const star = document.createElement('div');
    star.className = 'hp-anime-spark';
    wrap.appendChild(star);
    star.animate(
      [
        { opacity: 0, transform: `translate(calc(-50% + ${sp.x}px), calc(-50% + ${sp.y}px)) scale(0.2) rotate(0deg)` },
        { opacity: 1, transform: `translate(calc(-50% + ${sp.x}px), calc(-50% + ${sp.y}px)) scale(${sp.s}) rotate(22deg)`, offset: 0.35 },
        { opacity: 0, transform: `translate(calc(-50% + ${sp.x * 1.18}px), calc(-50% + ${sp.y * 1.18}px)) scale(0.2) rotate(45deg)` },
      ],
      { duration: 320, delay: i * 22, easing: 'ease-out', fill: 'forwards' },
    );
  });

  slash.animate(
    [
      { opacity: 0, transform: 'translate(-50%, -50%) rotate(-18deg) scaleX(0.15) scaleY(1.8)' },
      { opacity: 1, transform: 'translate(-50%, -50%) rotate(-18deg) scaleX(1.06) scaleY(1)', offset: 0.28 },
      { opacity: 0, transform: 'translate(-50%, -50%) rotate(-18deg) scaleX(1.14) scaleY(0.25)' },
    ],
    { duration: 290, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' },
  );

  sym.animate(
    [
      { opacity: 0, transform: 'translate(-15%, -40%) scale(1.9) rotate(-14deg)' },
      { opacity: 1, transform: 'translate(0%, -60%) scale(1) rotate(-10deg)', offset: 0.25 },
      { opacity: 1, transform: 'translate(8%, -72%) scale(1.04) rotate(-8deg)', offset: 0.72 },
      { opacity: 0, transform: 'translate(18%, -92%) scale(0.92) rotate(-6deg)' },
    ],
    { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
  );

  // Brief ~65ms razor impact pause, then halves slide & tumble away
  topHalf.animate(
    [
      { transform: 'none', opacity: 1, offset: 0 },
      { transform: 'translate(-6px, -6px) rotate(-1deg)', opacity: 1, offset: 0.16 },
      { transform: 'translate(-52%, -26%) rotate(-18deg)', opacity: 0, offset: 1 },
    ],
    { duration: 480, easing: 'cubic-bezier(.35,0,.75,.55)', fill: 'forwards' },
  );

  const anim = bottomHalf.animate(
    [
      { transform: 'none', opacity: 1, offset: 0 },
      { transform: 'translate(7px, 7px) rotate(1.2deg)', opacity: 1, offset: 0.16 },
      { transform: 'translate(-22%, 68%) rotate(16deg)', opacity: 0, offset: 1 },
    ],
    { duration: 490, easing: 'cubic-bezier(.35,0,.75,.55)', fill: 'forwards' },
  );

  anim.onfinish = () => wrap.remove();
}

export interface StampOptions {
  expensive?: boolean;
  intensity?: number;
}

/**
 * Heavy KEPT stamp slam with double ink shockwave & flecks, optional golden Halo rays for expensive hires,
 * desk jolt, and snappy paper swipe right.
 */
export function playStamp(el: HTMLElement, stage: HTMLElement, options: StampOptions = {}): void {
  if (reduced()) return;
  const { expensive = false, intensity = 1 } = options;
  const speed = Math.max(0.74, 1 - (intensity - 1) * 0.1);
  const wrap = makeFx(el, stage);
  const card = cloneCard(el, 'keep');

  if (expensive) {
    const halo = document.createElement('div');
    halo.className = 'hp-holy-halo';
    card.appendChild(halo);
    halo.animate(
      [
        { opacity: 0, transform: 'translate(-50%, -50%) scale(0.45) rotate(0deg)' },
        { opacity: 0.92, transform: 'translate(-50%, -50%) scale(1.08) rotate(16deg)', offset: 0.35 },
        { opacity: 0, transform: 'translate(-50%, -50%) scale(1.38) rotate(32deg)' },
      ],
      { duration: 640, easing: 'ease-out', fill: 'forwards' },
    );

    const sparkles = [
      { x: -86, y: -58, label: '✦' },
      { x: 84, y: -52, label: '$$$' },
      { x: -70, y: 48, label: '✦' },
      { x: 76, y: 42, label: '✦' },
    ];
    sparkles.forEach((sp, i) => {
      const mote = document.createElement('div');
      mote.className = 'hp-holy-mote';
      mote.textContent = sp.label;
      wrap.appendChild(mote);
      mote.animate(
        [
          { opacity: 0, transform: `translate(calc(-50% + ${sp.x * 0.7}px), calc(-50% + ${sp.y}px)) scale(0.5)` },
          { opacity: 1, transform: `translate(calc(-50% + ${sp.x}px), calc(-50% + ${sp.y - 24}px)) scale(1.08)`, offset: 0.45 },
          { opacity: 0, transform: `translate(calc(-50% + ${sp.x * 1.1}px), calc(-50% + ${sp.y - 52}px)) scale(0.85)` },
        ],
        { duration: 540 + i * 35, delay: 40, easing: 'ease-out', fill: 'forwards' },
      );
    });
  }

  const ring = document.createElement('div');
  ring.className = `hp-inkring${expensive ? ' holy' : ''}`;
  const ringOuter = document.createElement('div');
  ringOuter.className = `hp-inkring outer${expensive ? ' holy' : ''}`;
  const stamp = document.createElement('div');
  stamp.className = `hp-stamp-fx${expensive ? ' holy' : ''}`;
  stamp.textContent = expensive ? 'Pricey!' : 'Kept';

  card.appendChild(ring);
  card.appendChild(ringOuter);
  card.appendChild(stamp);

  // Tiny ink flecks bursting from stamp corners
  const flecks = [
    { x: -72, y: -32 },
    { x: 74, y: -26 },
    { x: -66, y: 28 },
    { x: 70, y: 30 },
  ];
  flecks.forEach((f) => {
    const dot = document.createElement('div');
    dot.className = `hp-ink-dot${expensive ? ' holy' : ''}`;
    card.appendChild(dot);
    dot.animate(
      [
        { opacity: 0, transform: 'translate(-50%,-50%) scale(0.4)' },
        { opacity: 0.9, transform: `translate(calc(-50% + ${f.x}px), calc(-50% + ${f.y}px)) scale(1.2)`, offset: 0.4 },
        { opacity: 0, transform: `translate(calc(-50% + ${f.x * 1.25}px), calc(-50% + ${f.y * 1.25}px)) scale(0.6)` },
      ],
      { duration: Math.round(240 * speed), delay: 85, easing: 'ease-out', fill: 'both' },
    );
  });

  wrap.appendChild(card);

  stamp.animate(
    [
      { opacity: 0, transform: 'translate(-50%,-50%) rotate(-16deg) scale(2.8)' },
      { opacity: 0.96, transform: 'translate(-50%,-50%) rotate(-13deg) scale(0.93)', offset: 0.78 },
      { opacity: 0.93, transform: 'translate(-50%,-50%) rotate(-14deg) scale(1)' },
    ],
    { duration: Math.round(115 * speed), easing: 'cubic-bezier(.45,0,.9,.55)', fill: 'forwards' },
  );

  ring.animate(
    [
      { opacity: 0.52, transform: 'scale(.45)' },
      { opacity: 0, transform: 'scale(1.55)' },
    ],
    { duration: Math.round(280 * speed), delay: 95, easing: 'ease-out', fill: 'both' },
  );

  ringOuter.animate(
    [
      { opacity: 0.32, transform: 'scale(.5)' },
      { opacity: 0, transform: 'scale(1.95)' },
    ],
    { duration: Math.round(340 * speed), delay: 110, easing: 'ease-out', fill: 'both' },
  );

  const anim = card.animate(
    [
      { transform: 'none', opacity: 1, offset: 0 },
      { transform: 'translateY(5px) scale(.986)', opacity: 1, offset: 0.14 },
      { transform: 'translate(4px,-2px) rotate(-1.2deg)', opacity: 1, offset: 0.28 },
      { transform: 'translate(135%,-8%) rotate(11deg)', opacity: 0.85, offset: 1 },
    ],
    { duration: Math.round(410 * speed), delay: Math.round(110 * speed), easing: 'cubic-bezier(.48,0,.82,.45)', fill: 'both' },
  );

  anim.onfinish = () => wrap.remove();
}

/**
 * Statistical Top-10% Efficiency / Cost Ratio keep VFX:
 * Calm, tactile precision: opens a translucent frosted Clear A4 Plastic Sleeve,
 * gently slides the resume straight inside the pocket with a glossy sheen sweep,
 * then smoothly tucks the sleeved A4 pocket right toward the A4 archive folder.
 */
export function playClearFolderSlide(el: HTMLElement, stage: HTMLElement): void {
  if (reduced()) return;
  const wrap = makeFx(el, stage);
  const card = cloneCard(el, 'keep');

  const sleeve = document.createElement('div');
  sleeve.className = 'hp-a4-sleeve';
  sleeve.innerHTML = `
    <div class="hp-a4-spine" aria-hidden="true">
      <span /><span /><span />
    </div>
    <div class="hp-a4-pocket" aria-hidden="true">
      <div class="hp-a4-sheen"></div>
      <div class="hp-a4-tab">TOP 10% · A4</div>
    </div>
  `;

  // Pocket shell sits around the card so the card visibly slides inside the plastic sleeve
  const pocketSlot = document.createElement('div');
  pocketSlot.className = 'hp-a4-card-slot';
  pocketSlot.appendChild(card);
  sleeve.insertBefore(pocketSlot, sleeve.querySelector('.hp-a4-pocket'));

  wrap.appendChild(sleeve);

  const sheen = sleeve.querySelector('.hp-a4-sheen') as HTMLElement | null;
  const tab = sleeve.querySelector('.hp-a4-tab') as HTMLElement | null;

  // 1. Sleeve slides in from right to meet the card
  sleeve.animate(
    [
      { opacity: 0, transform: 'translateX(44%) scale(0.96) rotate(4deg)' },
      { opacity: 1, transform: 'translateX(0%) scale(1.01) rotate(0deg)', offset: 0.34 },
      { opacity: 1, transform: 'translateX(0%) scale(1) rotate(0deg)', offset: 0.62 },
      { opacity: 0, transform: 'translateX(128%) translateY(-4%) scale(0.84) rotate(6deg)', offset: 1 },
    ],
    { duration: 680, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
  );

  // 2. Resume gently glides left-to-center into the sleeve pocket
  const cardAnim = card.animate(
    [
      { transform: 'translateX(-22%) rotate(-2deg) scale(0.95)', opacity: 0.96, offset: 0 },
      { transform: 'translateX(-4%) rotate(-0.4deg) scale(0.96)', opacity: 1, offset: 0.35 },
      { transform: 'translateX(0%) rotate(0deg) scale(0.955)', opacity: 1, offset: 1 },
    ],
    { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
  );

  // 3. Plastic sheen sweeps diagonally as the card seats into the A4 pocket
  sheen?.animate(
    [
      { opacity: 0, transform: 'translateX(-110%) skewX(-18deg)' },
      { opacity: 0.68, transform: 'translateX(20%) skewX(-18deg)', offset: 0.55 },
      { opacity: 0, transform: 'translateX(140%) skewX(-18deg)' },
    ],
    { duration: 360, delay: 160, easing: 'ease-out', fill: 'both' },
  );

  tab?.animate(
    [
      { opacity: 0, transform: 'translateY(6px) scale(0.9)' },
      { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.4 },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ],
    { duration: 380, delay: 140, easing: 'ease-out', fill: 'both' },
  );

  cardAnim.onfinish = () => {
    window.setTimeout(() => wrap.remove(), 300);
  };
}
