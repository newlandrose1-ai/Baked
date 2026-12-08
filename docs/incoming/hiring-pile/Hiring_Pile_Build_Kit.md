# Hiring Pile build kit

Everything to rebuild the minigame in Google AI Studio Build: one prompt, starter files for the fiddly parts, and the working prototype as a visual reference.

1. Open AI Studio, choose Build, and paste the prompt.
2. Add the starter files (upload them, or paste each into the prompt below the text).
3. Add the reference file as `reference.html`, then run the build.

## 1. The prompt

Paste this into the Build prompt box.

Prompt

```
Build a mobile-first mini-game called "Hiring Pile" as a React + TypeScript + Tailwind app (Vite). No backend, no API keys, no image or audio files: draw everything with CSS and SVG, and synthesise every sound with the Web Audio API.

WHAT IT IS
A hiring minigame inside my bigger game "Baked" (baking meets Breaking Bad). In Baked I run a busy small-time flour wholesale business and expand a map of nodes. Each node is activated by a recruit who earns me money for the day. This minigame is how I build my pool of recruits. Recruits are never shown, only their resumes.

GAME LOOP
1. Start screen: title "Hiring Pile", a one-line rule, a Start button, and a small Sound on/off toggle. Tapping Start unlocks audio.
2. The shift lasts exactly 10 seconds. No speed or difficulty options.
3. A tall stack of paper resumes fills the screen. Swipe the top resume right to KEEP or left to TOSS. Also support the arrow keys (and A / D), and two small round buttons under the stack (red cross, green tick).
4. When the 10 seconds end, the shift ends and I'm left with exactly the people I kept.
5. Report screen: a pool rating (0 to 100) with a title, then the list of kept recruits. Each row shows name, five skill sacks, day rate and a value-verdict chip (Steal / Bargain / Fair / Pricey / Rip-off). One button: "Run another shift".
6. The root component takes an onShiftEnd(report) prop so the parent game can receive the recruit pool.

THE RESUME (minimal UI, everything readable at a glance)
Large alias name, one-line past job, SKILL as five flour-sack SVG icons (filled = skill 1 to 5), and DAY RATE as a big yellow price sticker like "$145 /day". Nothing else. The resume fills most of the screen. The only chrome is a big seconds countdown, an "N kept" counter and a hairline progress bar above the stack.

PRICING (deliberately loose, so every card is a gut call)
Skill and day rate are only loosely linked. Roughly 8% are rare gems (skill 4 to 5, $15 to $45), 8% are duds (skill 1 to 2, $150 to $200), 18% are wildcards (random skill, random rate), and the rest are priced near their skill with lots of noise. Use resumes.ts exactly as provided.

LOOK
Dark ledger-green desk (#1a2b27), off-white paper sheets with subtle grain, hazard-yellow (#efc21a) price sticker, stamp green (#2f8f5b) and stamp red (#bf3f2b). Fonts: Special Elite for names and titles, IBM Plex Mono for numbers, IBM Plex Sans for body text. Square-ish 3px corners. One dark theme only. Max width 440px, centred. Respect prefers-reduced-motion and safe-area insets.

STACK OF PAPER
Show five sheets. Each sheet under the top one sits 7px lower, slightly smaller and tilted up to 1.3 degrees either way, with paper-edge lines and a slightly darker tone. Only the top sheet's content is visible. When the top sheet leaves, the next one squares up with a short transition.

EFFECTS (use effects.ts and the CSS provided)
- While dragging, the card tilts and a KEEP stamp (top left, green) or TOSS stamp (top right, red) fades in.
- TOSS: the sheet crumples (light creases, clip-path polygon morph, shrinks) and drops down-left into a bin. About 420ms.
- KEEP: a big green "KEPT" stamp slams onto the sheet (scale 2.6 to 1 in 110ms) with an expanding ink ring, the sheet jolts, then it is swiped off to the right like a sheet of paper. About 520ms.
- The next card is interactive immediately. Effects play on a clone and never block input.

SOUND (use audio.ts, all synthesised)
- TOSS: a scrunch crackle, then a thunk and a tinny clank like paper landing in a metal waste bin.
- KEEP: a rubber stamp thud, then a paper swipe that sweeps up in pitch.
- The audio context is created on the Start tap.

CODE STRUCTURE
Use the starter files I've provided as they are: types.ts, resumes.ts, audio.ts, effects.ts, swipe.ts, useShift.ts, ResumeCard.tsx and hiring-pile.css. Build App.tsx (phases: start, play, report) plus a Start screen, a Play screen (HUD, stage, buttons) and a Report screen around them. Do not rewrite the game logic.

Wire decisions like this, so the effect clones the card before React removes it:
  handleDecide(dir) {
    const top = topCardEl; // the depth-0 card element
    if (dir === 'keep') { playStamp(top, stageEl); sfx.keep(); } else { playCrumple(top, stageEl); sfx.toss(); }
    decide(dir);
  }
Use attachSwipe for pointer dragging and attachKeys for the keyboard, both calling handleDecide. Key the cards by resume.id. Card depth and tilt must stay as CSS variables (--d, --r) on the card, because the top card's inline transform is reserved for dragging and the effects clone the element.

Also include a reference.html file I'll paste in: it is a working single-file version of this exact game. Match its look, spacing and feel.
```

## 2. Starter files

Game logic, sounds, effects, swiping and styles, already working. The prompt tells the build to use them as they are. If you paste them into the prompt instead of uploading, "Copy all" labels each file.

types.ts

Shared types.

```
export type Skill = 1 | 2 | 3 | 4 | 5;
export type Verdict = 'steal' | 'bargain' | 'fair' | 'pricey' | 'ripoff';
export type Decision = 'keep' | 'toss';
export type Phase = 'start' | 'play' | 'ending' | 'report';

export interface Resume {
  id: number;
  name: string; // alias, e.g. "Marlene K."
  role: string; // past job, one line
  skill: Skill; // 1 to 5
  rate: number; // day rate in dollars
  fair: number; // hidden market rate for that skill, only used for the verdict
}

export interface KeptRecruit extends Resume {
  verdict: Verdict;
  score: number;
}

export interface ShiftReport {
  seen: number;
  pool: KeptRecruit[]; // exactly the people the player kept
  rating: number; // 0 to 100
  title: string;
}
```

resumes.ts

Resume generator with the loose pricing rules, verdicts and scoring.

```
import type { KeptRecruit, Resume, ShiftReport, Skill, Verdict } from './types';

const FIRST = ['Marlene', 'Dev', 'Tomasz', 'Imani', 'Callum', 'Priya', 'Ruben', 'Yuki', 'Odalys', 'Femi', 'Hana', 'Bram', 'Soledad', 'Idris', 'Nadia', 'Cormac', 'Lucia', 'Anders', 'Kwame', 'Maeve', 'Pilar', 'Joaquin', 'Sunniva', 'Teodor', 'Rosalind', 'Emeka', 'Greta', 'Mateus', 'Zainab', 'Fletcher'];
const INITIALS = 'ABCDEFGHJKLMNOPRSTVW';
const ROLES = ['Night baker', 'Warehouse picker', 'Delivery driver', 'Pastry assistant', 'Forklift operator', 'Line cook', 'Bookkeeper', 'Grain mill hand', 'Market stall hand', 'Mixer technician', 'Pharmacy tech', 'Ex-chemistry teacher', 'Dock loader', 'Bread-van driver', 'Dishwasher'];

const rnd = (a: number, b: number) => Math.floor(a + Math.random() * (b - a + 1));
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** What a person of this skill would normally cost per day. Hidden from the player. */
export const fairRate = (skill: number) => 30 + skill * 30;

const weightedSkill = (): Skill => {
  const r = Math.random();
  return r < 0.14 ? 1 : r < 0.38 ? 2 : r < 0.7 ? 3 : r < 0.9 ? 4 : 5;
};

/**
 * Skill and rate are only loosely linked, so every card is a gut call:
 * 8% gems (great and almost free), 8% duds (useless and expensive),
 * 18% wildcards (skill and price unrelated), the rest priced near skill with lots of noise.
 */
function rollSkillAndRate(): { skill: Skill; rate: number } {
  const roll = Math.random();
  let skill: Skill;
  let rate: number;
  if (roll < 0.08) {
    skill = rnd(4, 5) as Skill;
    rate = rnd(3, 9) * 5; // $15 to $45
  } else if (roll < 0.16) {
    skill = rnd(1, 2) as Skill;
    rate = rnd(30, 40) * 5; // $150 to $200
  } else if (roll < 0.34) {
    skill = rnd(1, 5) as Skill;
    rate = rnd(4, 40) * 5; // $20 to $200
  } else {
    skill = weightedSkill();
    rate = Math.round((fairRate(skill) * (0.45 + Math.random() * 1.3)) / 5) * 5;
  }
  return { skill, rate: clamp(rate, 15, 200) };
}

/** One factory per shift so names don't repeat within a pile. */
export function createResumeFactory() {
  const used = new Set<string>();
  let counter = 0;

  const uniqueName = () => {
    let name = '';
    for (let i = 0; i < 30; i++) {
      name = `${pick(FIRST)} ${INITIALS[rnd(0, INITIALS.length - 1)]}.`;
      if (!used.has(name)) break;
    }
    used.add(name);
    return name;
  };

  return {
    next(): Resume {
      counter++;
      const { skill, rate } = rollSkillAndRate();
      return { id: counter, name: uniqueName(), role: pick(ROLES), skill, rate, fair: fairRate(skill) };
    },
  };
}

export function verdictFor(r: Resume): Verdict {
  const m = r.rate / r.fair;
  return m <= 0.5 ? 'steal' : m <= 0.85 ? 'bargain' : m <= 1.15 ? 'fair' : m <= 1.5 ? 'pricey' : 'ripoff';
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  steal: 'Steal',
  bargain: 'Bargain',
  fair: 'Fair',
  pricey: 'Pricey',
  ripoff: 'Rip-off',
};

export function ratingTitle(rating: number): string {
  return rating < 20 ? 'Skeleton crew' : rating < 40 ? 'Warm bodies' : rating < 60 ? 'Reliable crew' : rating < 80 ? 'Sharp eye' : 'Golden crew';
}

export function buildReport(kept: Resume[], seen: number): ShiftReport {
  const pool: KeptRecruit[] = kept.map((r) => ({
    ...r,
    verdict: verdictFor(r),
    score: r.skill * 12 + clamp((r.fair - r.rate) / r.fair, -1, 0.7) * 50,
  }));
  const sum = pool.reduce((s, p) => s + p.score, 0);
  const rating = clamp(Math.round((sum / (4 * 80)) * 100), 0, 100);
  return { seen, pool, rating, title: ratingTitle(rating) };
}
```

audio.ts

Synthesised stamp, swipe, crumple and bin sounds.

```
/**
 * All sound is synthesised with Web Audio, so there are no audio files.
 * Call sfx.unlock() from a tap handler (the Start button): browsers block audio until a user gesture.
 */
export class Sfx {
  enabled = true;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  unlock(): void {
    const AC: typeof AudioContext | undefined = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    try {
      if (!this.ctx) {
        const ctx = new AC();
        const master = ctx.createGain();
        master.gain.value = 0.9;
        master.connect(ctx.destination);
        const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
        this.ctx = ctx;
        this.master = master;
        this.noiseBuf = buf;
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  private get ready(): boolean {
    return this.enabled && this.ctx !== null && this.ctx.state !== 'closed';
  }

  /** A short burst of filtered noise with a sharp attack and an exponential decay. */
  private noise(when: number, dur: number, type: BiquadFilterType, freq: number, q: number, peak: number, attack = 0.003): BiquadFilterNode {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak, when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    src.start(when, Math.random() * 0.5, dur + 0.05);
    return filter;
  }

  /** An oscillator that glides from f0 to f1 while fading out. */
  private tone(when: number, f0: number, f1: number, dur: number, peak: number, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, when);
    osc.frequency.exponentialRampToValueAtTime(f1, when + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain);
    gain.connect(this.master!);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  /** Scrunch, then a throw landing in a metal bin: low thunk, tinny clank, paper settling. */
  toss(): void {
    if (!this.ready) return;
    const t = this.ctx!.currentTime + 0.005;
    for (let i = 0; i < 9; i++) {
      this.noise(t + i * 0.026 + Math.random() * 0.014, 0.03 + Math.random() * 0.03, 'bandpass', 2200 + Math.random() * 3800, 1.4, 0.16 + Math.random() * 0.14, 0.002);
    }
    const b = t + 0.32;
    this.tone(b, 150, 55, 0.2, 0.55);
    this.noise(b, 0.08, 'lowpass', 700, 0.7, 0.35, 0.002);
    [330, 517, 811].forEach((f, k) => this.tone(b + 0.004, f * (1 + Math.random() * 0.04), f * 0.97, 0.28 + k * 0.04, 0.05, 'square'));
    this.noise(b + 0.1, 0.12, 'bandpass', 3200, 1.2, 0.05, 0.004);
  }

  /** Rubber stamp thud (lands at 110ms, matching the visual), then a paper swipe sweeping up in pitch. */
  keep(): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + 0.11;
    this.tone(t, 130, 42, 0.16, 0.9);
    this.noise(t, 0.07, 'lowpass', 1100, 0.7, 0.5, 0.001);
    this.noise(t, 0.025, 'bandpass', 2600, 1.5, 0.22, 0.001);
    this.tone(t, 420, 200, 0.05, 0.1, 'triangle');
    const s = ctx.currentTime + 0.23;
    const sweep = this.noise(s, 0.22, 'bandpass', 900, 0.9, 0.26, 0.05);
    sweep.frequency.setValueAtTime(900, s);
    sweep.frequency.exponentialRampToValueAtTime(5200, s + 0.2);
  }
}

export const sfx = new Sfx();
```

effects.ts

Crumple and stamp effects that play on a clone of the card.

```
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
```

swipe.ts

Pointer dragging and keyboard controls.

```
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
    const top = getTop();
    if (!top || !top.contains(e.target as Node)) return;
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
```

useShift.ts

The 10 second state machine as a React hook.

```
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Decision, Phase, Resume, ShiftReport } from './types';
import { buildReport, createResumeFactory } from './resumes';

interface Options {
  durationMs?: number; // default 10 seconds
  stackSize?: number; // sheets visible in the pile, default 5
  onShiftEnd?: (report: ShiftReport) => void; // hand the recruit pool to the parent game
}

/**
 * Game state machine: start -> play (10s) -> ending (600ms so exit effects finish) -> report.
 * stack[0] is the top resume. Call decide() AFTER playing the effect and sound for the top card.
 */
export function useShift({ durationMs = 10000, stackSize = 5, onShiftEnd }: Options = {}) {
  const [phase, setPhaseState] = useState<Phase>('start');
  const [stack, setStack] = useState<Resume[]>([]);
  const [kept, setKept] = useState<Resume[]>([]);
  const [msLeft, setMsLeft] = useState(durationMs);
  const [report, setReport] = useState<ShiftReport | null>(null);

  // refs mirror the state so timers and event handlers never read stale values
  const phaseRef = useRef<Phase>('start');
  const stackRef = useRef<Resume[]>([]);
  const keptRef = useRef<Resume[]>([]);
  const seenRef = useRef(0);
  const factoryRef = useRef(createResumeFactory());
  const endAtRef = useRef(0);
  const pausedLeftRef = useRef<number | null>(null);
  const onEndRef = useRef(onShiftEnd);
  onEndRef.current = onShiftEnd;

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  const start = useCallback(() => {
    factoryRef.current = createResumeFactory();
    stackRef.current = Array.from({ length: stackSize }, () => factoryRef.current.next());
    keptRef.current = [];
    seenRef.current = 0;
    pausedLeftRef.current = null;
    setStack(stackRef.current);
    setKept([]);
    setReport(null);
    setMsLeft(durationMs);
    endAtRef.current = performance.now() + durationMs;
    setPhase('play');
  }, [durationMs, stackSize, setPhase]);

  // the clock
  useEffect(() => {
    if (phase !== 'play') return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const left = Math.max(0, endAtRef.current - performance.now());
      setMsLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
        setPhase('ending');
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [phase, setPhase]);

  // short pause so the last effects can finish, then the report
  useEffect(() => {
    if (phase !== 'ending') return;
    const id = window.setTimeout(() => {
      const r = buildReport(keptRef.current, seenRef.current);
      setReport(r);
      setPhase('report');
      onEndRef.current?.(r);
    }, 600);
    return () => window.clearTimeout(id);
  }, [phase, setPhase]);

  // pause the clock while the tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      if (phaseRef.current !== 'play') return;
      if (document.hidden) {
        pausedLeftRef.current = endAtRef.current - performance.now();
      } else if (pausedLeftRef.current !== null) {
        endAtRef.current = performance.now() + pausedLeftRef.current;
        pausedLeftRef.current = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const decide = useCallback((d: Decision) => {
    if (phaseRef.current !== 'play') return;
    const top = stackRef.current[0];
    if (!top) return;
    seenRef.current += 1;
    if (d === 'keep') {
      keptRef.current = [...keptRef.current, top];
      setKept(keptRef.current);
    }
    stackRef.current = [...stackRef.current.slice(1), factoryRef.current.next()];
    setStack(stackRef.current);
  }, []);

  return { phase, stack, kept, msLeft, report, start, decide };
}
```

ResumeCard.tsx

The resume sheet and flour-sack skill icons.

```
import React, { forwardRef } from 'react';
import type { Resume } from './types';

export const Sack = ({ on }: { on: boolean }) => (
  <svg className={`hp-sack${on ? ' on' : ''}`} viewBox="0 0 20 24" aria-hidden="true">
    <path d="M6.5 1.5h7l-1.3 3.6c3.4 1.5 5.8 4.9 5.8 8.8 0 5-3.7 8.6-8 8.6s-8-3.6-8-8.6c0-3.9 2.4-7.3 5.8-8.8L6.5 1.5z" />
  </svg>
);

export const Sacks = ({ skill }: { skill: number }) => (
  <span className="hp-pips" role="img" aria-label={`Skill ${skill} of 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Sack key={i} on={i <= skill} />
    ))}
  </span>
);

interface Props {
  resume: Resume;
  depth: number; // 0 = top of the pile
  tilt: number; // resting tilt in degrees for sheets under the top one, e.g. random in +-1.3
}

/** One sheet. Depth and tilt are CSS variables so the top card's inline transform stays free for dragging. */
export const ResumeCard = forwardRef<HTMLElement, Props>(({ resume, depth, tilt }, ref) => (
  <article
    ref={ref}
    className="hp-card"
    data-depth={depth}
    style={{ '--d': depth, '--r': `${depth === 0 ? 0 : tilt}deg`, zIndex: 20 - depth } as React.CSSProperties}
    aria-label={`${resume.name}, skill ${resume.skill} of 5, $${resume.rate} a day`}
  >
    <div className="hp-stamp keep">Keep</div>
    <div className="hp-stamp toss">Toss</div>
    <div>
      <h2 className="hp-name">{resume.name}</h2>
      <p className="hp-role">{resume.role}</p>
    </div>
    <div>
      <span className="hp-label">Skill</span>
      <Sacks skill={resume.skill} />
    </div>
    <div>
      <span className="hp-label">Day rate</span>
      <span className="hp-price-wrap">
        <span className="hp-price">${resume.rate}</span>
        <span className="hp-per">/day</span>
      </span>
    </div>
  </article>
));
ResumeCard.displayName = 'ResumeCard';
```

hiring-pile.css

Stack of paper, card look, stamps and effect styles.

```
/* Hiring Pile styles. Add this to index.html <head> for the fonts:
   <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:wght@400;500&family=Special+Elite&display=swap"> */
:root {
  --hp-desk: #1a2b27;
  --hp-paper: #eef0e8;
  --hp-ink: #1c2420;
  --hp-ink-soft: #586360;
  --hp-hazard: #efc21a;
  --hp-hazard-ink: #2a2305;
  --hp-keep: #2f8f5b;
  --hp-toss: #bf3f2b;
  --hp-text: #e7ece3;
  --hp-text-soft: #9aa9a1;
  --hp-good: #7ad3a0;
  --hp-bad: #f08c78;
  --hp-line: rgba(231, 236, 227, 0.18);
  --hp-type: 'Special Elite', 'Courier New', monospace;
  --hp-mono: 'IBM Plex Mono', ui-monospace, Menlo, monospace;
  --hp-ui: 'IBM Plex Sans', system-ui, sans-serif;
  color-scheme: dark;
}
body { background: var(--hp-desk); color: var(--hp-text); font-family: var(--hp-ui); }

/* The stack */
.hp-stage { position: relative; height: clamp(370px, 60svh, 520px); margin-bottom: 38px; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.hp-card {
  --d: 0; --r: 0deg;
  position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: 26px;
  background-color: var(--hp-paper);
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .1 0 0 0 0 .13 0 0 0 0 .12 0 0 0 .08 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
  color: var(--hp-ink); border-radius: 3px; padding: 28px 24px;
  box-shadow: 0 1px 0 #d2d6c9, 0 2px 0 #c4c8bb, 0 10px 22px rgba(0, 0, 0, 0.38);
  cursor: grab; will-change: transform;
  transform: translateY(calc(var(--d) * 7px)) rotate(var(--r)) scale(calc(1 - var(--d) * 0.012));
  filter: brightness(calc(1 - var(--d) * 0.035));
  transition: transform 0.26s cubic-bezier(0.2, 0.8, 0.2, 1), filter 0.26s;
}
.hp-card.dragging { transition: none; cursor: grabbing; }
.hp-card:not([data-depth="0"]) > :not(.hp-stamp) { visibility: hidden; } /* only the top sheet is readable */

/* Card content */
.hp-name { font: 400 38px/1.1 var(--hp-type); margin: 0; }
.hp-role { margin: 6px 0 0; font-size: 17px; color: var(--hp-ink-soft); }
.hp-label { display: block; margin-bottom: 8px; font: 500 12px var(--hp-mono); letter-spacing: 0.16em; text-transform: uppercase; color: var(--hp-ink-soft); }
.hp-pips { display: flex; align-items: center; gap: 6px; color: var(--hp-ink); }
.hp-sack { width: 38px; height: 45px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linejoin: round; flex: none; }
.hp-sack.on { fill: currentColor; }
.hp-sack:not(.on) { opacity: 0.3; }
.hp-price-wrap { display: flex; align-items: baseline; gap: 8px; }
.hp-price { font: 600 60px/1 var(--hp-mono); font-variant-numeric: tabular-nums; background: var(--hp-hazard); color: var(--hp-hazard-ink); padding: 8px 16px; transform: rotate(-1.5deg); box-shadow: 0 1px 0 rgba(0, 0, 0, 0.28); }
.hp-per { font: 500 17px var(--hp-mono); color: var(--hp-ink-soft); }

/* Drag stamps: --k and --t are set by swipe.ts while dragging */
.hp-stamp { position: absolute; top: 22px; font: 400 38px/1 var(--hp-type); letter-spacing: 0.08em; padding: 4px 14px; border: 3px solid currentColor; border-radius: 4px; pointer-events: none; text-transform: uppercase; background: rgba(238, 240, 232, 0.88); }
.hp-stamp.keep { left: 18px; color: var(--hp-keep); transform: rotate(-12deg); opacity: var(--k, 0); }
.hp-stamp.toss { right: 18px; color: var(--hp-toss); transform: rotate(12deg); opacity: var(--t, 0); }

/* Effects: a clone of the decided sheet lives in .hp-fx while it crumples or gets stamped */
.hp-fx { position: absolute; inset: 0; z-index: 50; pointer-events: none; }
.hp-fx .hp-card { transition: none; transform: none; filter: none; cursor: default; box-shadow: 0 1px 0 #d2d6c9, 0 8px 18px rgba(0, 0, 0, 0.35); }
.hp-crease { position: absolute; inset: 0; opacity: 0; border-radius: 3px; background:
  linear-gradient(115deg, transparent 30%, rgba(0, 0, 0, 0.2) 31%, transparent 34%),
  linear-gradient(35deg, transparent 45%, rgba(255, 255, 255, 0.8) 46%, transparent 49%),
  linear-gradient(160deg, transparent 58%, rgba(0, 0, 0, 0.16) 59%, transparent 63%),
  linear-gradient(80deg, transparent 14%, rgba(0, 0, 0, 0.14) 15%, transparent 18%),
  linear-gradient(60deg, transparent 72%, rgba(255, 255, 255, 0.6) 73%, transparent 75%); }
.hp-stamp-fx { position: absolute; left: 50%; top: 48%; z-index: 3; white-space: nowrap;
  font: 400 64px/1 var(--hp-type); letter-spacing: 0.1em; text-transform: uppercase;
  color: var(--hp-keep); border: 6px solid var(--hp-keep); border-radius: 6px; padding: 6px 20px;
  box-shadow: inset 0 0 0 2px rgba(47, 143, 91, 0.45); mix-blend-mode: multiply; opacity: 0;
  transform: translate(-50%, -50%) rotate(-14deg); }
.hp-inkring { position: absolute; left: 50%; top: 48%; width: 220px; height: 220px; margin: -110px 0 0 -110px; border-radius: 50%; border: 3px solid var(--hp-keep); opacity: 0; z-index: 2; }

/* Report verdict chips */
.hp-chip { font: 600 11px var(--hp-mono); letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 8px; border-radius: 3px; border: 1px solid currentColor; }
.hp-chip.steal { color: var(--hp-good); background: rgba(122, 211, 160, 0.14); }
.hp-chip.bargain { color: var(--hp-good); }
.hp-chip.fair { color: var(--hp-text-soft); }
.hp-chip.pricey { color: var(--hp-hazard); }
.hp-chip.ripoff { color: var(--hp-bad); }

@media (prefers-reduced-motion: reduce) { .hp-card { transition: none; } }
```

## 3. Reference build

Show the working single-file prototype

reference.html

Working single-file version of the game. Paste it in as reference.html so the build can match the look and feel.

```
<title>Hiring Pile</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:wght@400;500&family=Special+Elite&display=swap">
<style>
/* Layout: a ledger-green desk with a stack of paper sheets centred. Seconds and kept count sit above, a hairline bar is the clock. Single look by choice. */
:root{
  --desk:#1a2b27;
  --paper:#eef0e8;
  --ink:#1c2420;
  --ink-soft:#586360;
  --hazard:#efc21a;
  --hazard-ink:#2a2305;
  --keep:#2f8f5b;
  --toss:#bf3f2b;
  --text:#e7ece3;
  --text-soft:#9aa9a1;
  --good:#7ad3a0;
  --bad:#f08c78;
  --line:rgba(231,236,227,.18);
  --f-type:'Special Elite','Courier New',monospace;
  --f-mono:'IBM Plex Mono',ui-monospace,Menlo,monospace;
  --f-ui:'IBM Plex Sans',system-ui,sans-serif;
  color-scheme:dark;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
html,body{min-height:100%}
body{
  margin:0;background:var(--desk);color:var(--text);overflow-x:hidden;
  font:16px/1.45 var(--f-ui);-webkit-font-smoothing:antialiased;
  padding-block:14px 24px;
  padding-left:max(16px,env(safe-area-inset-left,0px));
  padding-right:max(16px,env(safe-area-inset-right,0px));
}
button{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--hazard);outline-offset:2px}
.game{width:100%;max-width:440px;margin-inline:auto;overflow-x:clip}
.screen{display:flex;flex-direction:column;gap:16px}

/* Start */
h1{font:400 clamp(44px,14vw,60px)/1 var(--f-type);margin:12px 0 0}
.lede{margin:0;color:var(--text-soft);max-width:36ch}
.primary{height:56px;border:0;border-radius:4px;background:var(--hazard);color:var(--hazard-ink);cursor:pointer;font:600 14px var(--f-mono);letter-spacing:.12em;text-transform:uppercase}
.primary:hover{filter:brightness(1.08)}
.secondary{height:46px;border:1.5px solid var(--line);border-radius:4px;background:none;cursor:pointer;font:500 13px var(--f-mono);letter-spacing:.1em;text-transform:uppercase}
.secondary:hover{border-color:var(--hazard)}

/* Play */
.top{display:flex;align-items:baseline;justify-content:space-between;font-family:var(--f-mono);font-variant-numeric:tabular-nums}
#secs{font-size:30px;font-weight:600;line-height:1}
#kept{font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--text-soft)}
.bar{height:3px;background:var(--line);border-radius:2px;overflow:hidden}
.bar i{display:block;height:100%;width:100%;background:var(--hazard)}
.bar i.low{background:var(--bad)}
.stage{position:relative;height:460px;height:clamp(370px,60svh,520px);margin-bottom:38px;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.card{
  --d:0;--r:0deg;
  position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:26px;
  background-color:var(--paper);
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .1 0 0 0 0 .13 0 0 0 0 .12 0 0 0 .08 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
  color:var(--ink);border-radius:3px;padding:28px 24px;
  box-shadow:0 1px 0 #d2d6c9,0 2px 0 #c4c8bb,0 10px 22px rgba(0,0,0,.38);
  cursor:grab;will-change:transform;
  transform:translateY(calc(var(--d) * 7px)) rotate(var(--r)) scale(calc(1 - var(--d) * .012));
  filter:brightness(calc(1 - var(--d) * .035));
  transition:transform .26s cubic-bezier(.2,.8,.2,1),filter .26s;
}
.card.dragging{transition:none;cursor:grabbing}
.card:not([data-depth="0"])>:not(.stamp){visibility:hidden}
.name{font:400 38px/1.1 var(--f-type);margin:0}
.role{margin:6px 0 0;font-size:17px;color:var(--ink-soft)}
.label{display:block;margin-bottom:8px;font:500 12px var(--f-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--ink-soft)}
.pips{display:flex;align-items:center;gap:6px;color:var(--ink)}
.sack{width:38px;height:45px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linejoin:round;flex:none}
.sack.on{fill:currentColor}
.sack:not(.on){opacity:.3}
.price-wrap{display:flex;align-items:baseline;gap:8px}
.price{font:600 60px/1 var(--f-mono);font-variant-numeric:tabular-nums;background:var(--hazard);color:var(--hazard-ink);padding:8px 16px;transform:rotate(-1.5deg);box-shadow:0 1px 0 rgba(0,0,0,.28)}
.per{font:500 17px var(--f-mono);color:var(--ink-soft)}
.stamp{position:absolute;top:22px;font:400 38px/1 var(--f-type);letter-spacing:.08em;padding:4px 14px;border:3px solid currentColor;border-radius:4px;pointer-events:none;text-transform:uppercase;background:rgba(238,240,232,.88)}
.stamp.keep{left:18px;color:var(--keep);transform:rotate(-12deg);opacity:var(--k,0)}
.stamp.toss{right:18px;color:var(--toss);transform:rotate(12deg);opacity:var(--t,0)}
.actions{display:flex;justify-content:center;gap:40px}
.btn{width:60px;height:60px;border-radius:50%;border:2px solid;background:transparent;display:grid;place-items:center;cursor:pointer}
.btn svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.btn.toss{border-color:var(--toss);color:var(--bad)}
.btn.keep{border-color:var(--keep);color:var(--good)}
.btn.toss:hover{background:var(--toss);color:#fff}
.btn.keep:hover{background:var(--keep);color:#fff}

/* Effects: a clone of the decided sheet lives in .fx while it crumples or gets stamped */
.fx{position:absolute;inset:0;z-index:50;pointer-events:none}
.fx .card{transition:none;transform:none;filter:none;cursor:default;box-shadow:0 1px 0 #d2d6c9,0 8px 18px rgba(0,0,0,.35)}
.crease{position:absolute;inset:0;opacity:0;border-radius:3px;background:
  linear-gradient(115deg,transparent 30%,rgba(0,0,0,.2) 31%,transparent 34%),
  linear-gradient(35deg,transparent 45%,rgba(255,255,255,.8) 46%,transparent 49%),
  linear-gradient(160deg,transparent 58%,rgba(0,0,0,.16) 59%,transparent 63%),
  linear-gradient(80deg,transparent 14%,rgba(0,0,0,.14) 15%,transparent 18%),
  linear-gradient(60deg,transparent 72%,rgba(255,255,255,.6) 73%,transparent 75%)}
.stamp-fx{position:absolute;left:50%;top:48%;z-index:3;white-space:nowrap;
  font:400 64px/1 var(--f-type);letter-spacing:.1em;text-transform:uppercase;
  color:var(--keep);border:6px solid var(--keep);border-radius:6px;padding:6px 20px;
  box-shadow:inset 0 0 0 2px rgba(47,143,91,.45);mix-blend-mode:multiply;opacity:0;
  transform:translate(-50%,-50%) rotate(-14deg)}
.inkring{position:absolute;left:50%;top:48%;width:220px;height:220px;margin:-110px 0 0 -110px;border-radius:50%;border:3px solid var(--keep);opacity:0;z-index:2}

/* Report */
.rating{display:flex;align-items:baseline;gap:14px}
.rating .big{font:600 72px/1 var(--f-mono);color:var(--hazard)}
.rating .ttl{font:400 26px/1.15 var(--f-type)}
.rlist{list-style:none;margin:0;padding:0}
.rrow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;padding:12px 0;border-bottom:1px solid var(--line)}
.r-name{font:400 20px var(--f-type)}
.r-nums{grid-column:1/-1;display:flex;align-items:center;gap:12px;flex-wrap:wrap;font:500 14px var(--f-mono);font-variant-numeric:tabular-nums}
.r-nums .pips{color:var(--hazard);gap:2px}
.r-nums .sack{width:13px;height:16px}
.chip{align-self:start;font:600 11px var(--f-mono);letter-spacing:.1em;text-transform:uppercase;padding:3px 8px;border-radius:3px;border:1px solid currentColor}
.chip.steal{color:var(--good);background:rgba(122,211,160,.14)}
.chip.bargain{color:var(--good)}
.chip.fair{color:var(--text-soft)}
.chip.pricey{color:var(--hazard)}
.chip.ripoff{color:var(--bad)}
.cta{display:grid;gap:10px}

@media (prefers-reduced-motion:reduce){ .card{transition:none} }
</style>

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="sack" viewBox="0 0 20 24"><path d="M6.5 1.5h7l-1.3 3.6c3.4 1.5 5.8 4.9 5.8 8.8 0 5-3.7 8.6-8 8.6s-8-3.6-8-8.6c0-3.9 2.4-7.3 5.8-8.8L6.5 1.5z"/></symbol>
</svg>

<main class="game">

  <section id="start" class="screen">
    <h1>Hiring Pile</h1>
    <p class="lede">Ten seconds. Swipe right on people worth their day rate, left on the rest. Whoever you keep is who you're left with.</p>
    <button type="button" class="primary" id="bStart">Start</button>
    <button type="button" class="secondary" id="bSound">Sound on</button>
  </section>

  <section id="play" class="screen" hidden>
    <div class="top"><span id="secs">10</span><span id="kept">0 kept</span></div>
    <div class="bar" aria-hidden="true"><i id="barFill"></i></div>
    <div id="stage" class="stage" role="group" aria-label="Resume pile"></div>
    <div class="actions">
      <button type="button" class="btn toss" id="bToss" aria-label="Toss"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <button type="button" class="btn keep" id="bKeep" aria-label="Keep"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
    </div>
  </section>

  <section id="report" class="screen" hidden>
    <div class="rating"><span class="big" id="rRate">0</span><span class="ttl" id="rTitle"></span></div>
    <ul class="rlist" id="rList"></ul>
    <div class="cta">
      <button type="button" class="primary" id="bAgain">Run another shift</button>
    </div>
  </section>

</main>

<script>
(function () {
  'use strict';

  var SHIFT_MS = 10000, STACK = 5;
  var FIRST = ['Marlene','Dev','Tomasz','Imani','Callum','Priya','Ruben','Yuki','Odalys','Femi','Hana','Bram','Soledad','Idris','Nadia','Cormac','Lucia','Anders','Kwame','Maeve','Pilar','Joaquin','Sunniva','Teodor','Rosalind','Emeka','Greta','Mateus','Zainab','Fletcher'];
  var INITIALS = 'ABCDEFGHJKLMNOPRSTVW';
  var ROLES = ['Night baker','Warehouse picker','Delivery driver','Pastry assistant','Forklift operator','Line cook','Bookkeeper','Grain mill hand','Market stall hand','Mixer technician','Pharmacy tech','Ex-chemistry teacher','Dock loader','Bread-van driver','Dishwasher'];
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return document.getElementById(id); }
  var screens = { start: $('start'), play: $('play'), report: $('report') };
  var stage = $('stage'), barFill = $('barFill'), secsEl = $('secs'), keptEl = $('kept');

  var state = 'start';
  var pool = [], stack = [], used = {};
  var dealt = 0, seen = 0;
  var tick = null, endAt = 0, pausedLeft = null, drag = null;

  function rnd(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function money(n) { return '$' + n; }
  function fairRate(skill) { return 30 + skill * 30; }
  function weightedSkill() {
    var r = Math.random();
    return r < 0.14 ? 1 : r < 0.38 ? 2 : r < 0.70 ? 3 : r < 0.90 ? 4 : 5;
  }
  function uniqueName() {
    var n, tries = 0;
    do { n = pick(FIRST) + ' ' + INITIALS[rnd(0, INITIALS.length - 1)] + '.'; tries++; } while (used[n] && tries < 30);
    used[n] = true;
    return n;
  }

  /* Skill and rate are only loosely linked. Most people are priced roughly by skill with a lot of noise,
     but some are rare gems (great and almost free), some are duds (useless and expensive),
     and some are wildcards where skill and price have nothing to do with each other. */
  function makeResume() {
    dealt++;
    var roll = Math.random(), skill, rate;
    if (roll < 0.08)      { skill = rnd(4, 5); rate = rnd(3, 9) * 5; }
    else if (roll < 0.16) { skill = rnd(1, 2); rate = rnd(30, 40) * 5; }
    else if (roll < 0.34) { skill = rnd(1, 5); rate = rnd(4, 40) * 5; }
    else                  { skill = weightedSkill(); rate = Math.round(fairRate(skill) * (0.45 + Math.random() * 1.3) / 5) * 5; }
    rate = clamp(rate, 15, 200);
    return { id: dealt, name: uniqueName(), role: pick(ROLES), skill: skill, rate: rate, fair: fairRate(skill) };
  }
  function pips(n) {
    var s = '';
    for (var i = 0; i < 5; i++) s += '<svg class="sack' + (i < n ? ' on' : '') + '" aria-hidden="true"><use href="#sack"/></svg>';
    return '<span class="pips" role="img" aria-label="Skill ' + n + ' of 5">' + s + '</span>';
  }
  function buildCard(d) {
    var el = document.createElement('article');
    el.className = 'card';
    el.setAttribute('aria-label', d.name + ', skill ' + d.skill + ' of 5, ' + money(d.rate) + ' a day');
    el.innerHTML =
      '<div class="stamp keep">Keep</div><div class="stamp toss">Toss</div>' +
      '<div><h2 class="name">' + d.name + '</h2><p class="role">' + d.role + '</p></div>' +
      '<div><span class="label">Skill</span>' + pips(d.skill) + '</div>' +
      '<div><span class="label">Day rate</span><span class="price-wrap"><span class="price">' + money(d.rate) + '</span><span class="per">/day</span></span></div>';
    return el;
  }

  /* Sound: everything is synthesised with Web Audio, so there are no files to load.
     The audio context is created on the Start tap because browsers block sound until a tap. */
  var AC = window.AudioContext || window.webkitAudioContext;
  var actx = null, master = null, noiseBuf = null, soundOn = true;
  function unlockAudio() {
    if (!AC) return;
    try {
      if (!actx) {
        actx = new AC();
        master = actx.createGain();
        master.gain.value = 0.9;
        master.connect(actx.destination);
        var len = actx.sampleRate;
        noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
        var ch = noiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      }
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { actx = null; }
  }
  function canPlay() { return soundOn && actx && actx.state !== 'closed'; }
  function noise(when, dur, type, freq, q, peak, attack) {
    var src = actx.createBufferSource();
    src.buffer = noiseBuf;
    var f = actx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
    var g = actx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + (attack || 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(when, Math.random() * 0.5, dur + 0.05);
    return f;
  }
  function tone(when, f0, f1, dur, peak, type) {
    var o = actx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, when);
    o.frequency.exponentialRampToValueAtTime(f1, when + dur);
    var g = actx.createGain();
    g.gain.setValueAtTime(peak, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(master);
    o.start(when); o.stop(when + dur + 0.02);
  }
  /* Scrunch, then a throw landing in a metal bin: low thunk, tinny clank, paper settling */
  function sfxToss() {
    if (!canPlay()) return;
    var t = actx.currentTime + 0.005, i;
    for (i = 0; i < 9; i++) {
      noise(t + i * 0.026 + Math.random() * 0.014, 0.03 + Math.random() * 0.03, 'bandpass', 2200 + Math.random() * 3800, 1.4, 0.16 + Math.random() * 0.14, 0.002);
    }
    var b = t + 0.32;
    tone(b, 150, 55, 0.2, 0.55, 'sine');
    noise(b, 0.08, 'lowpass', 700, 0.7, 0.35, 0.002);
    [330, 517, 811].forEach(function (f, k) {
      tone(b + 0.004, f * (1 + Math.random() * 0.04), f * 0.97, 0.28 + k * 0.04, 0.05, 'square');
    });
    noise(b + 0.1, 0.12, 'bandpass', 3200, 1.2, 0.05, 0.004);
  }
  /* Rubber stamp thud, then a paper swipe sweeping up in pitch */
  function sfxKeep() {
    if (!canPlay()) return;
    var t = actx.currentTime + 0.11;
    tone(t, 130, 42, 0.16, 0.9, 'sine');
    noise(t, 0.07, 'lowpass', 1100, 0.7, 0.5, 0.001);
    noise(t, 0.025, 'bandpass', 2600, 1.5, 0.22, 0.001);
    tone(t, 420, 200, 0.05, 0.1, 'triangle');
    var s = actx.currentTime + 0.23;
    var f = noise(s, 0.22, 'bandpass', 900, 0.9, 0.26, 0.05);
    f.frequency.setValueAtTime(900, s);
    f.frequency.exponentialRampToValueAtTime(5200, s + 0.2);
  }

  /* The stack of sheets: each one under the top sheet sits a little lower and a little crooked */
  function layout() {
    stack.forEach(function (c, i) {
      c.el.dataset.depth = i;
      c.el.style.zIndex = String(20 - i);
      c.el.style.setProperty('--d', i);
      c.el.style.setProperty('--r', (i === 0 ? 0 : c.rot) + 'deg');
    });
  }
  function fillStack() {
    while (stack.length < STACK) {
      var d = makeResume(), el = buildCard(d);
      stage.appendChild(el);
      stack.push({ d: d, el: el, rot: (Math.random() * 2.6 - 1.3) });
    }
    layout();
  }
  function resetTop(el) {
    el.classList.remove('dragging');
    el.style.transform = '';
    el.style.removeProperty('--k');
    el.style.removeProperty('--t');
  }
  function moveTop(el, dx, dy) {
    el.style.transform = 'translate(' + dx + 'px,' + (dy * 0.3) + 'px) rotate(' + (dx / 18) + 'deg)';
    el.style.setProperty('--k', String(clamp(dx / 90, 0, 1)));
    el.style.setProperty('--t', String(clamp(-dx / 90, 0, 1)));
  }

  /* Effects. The decided sheet is cloned into a wrapper that keeps its dragged position. */
  function makeFx(el) {
    var w = document.createElement('div');
    w.className = 'fx';
    w.style.transform = el.style.transform;
    stage.appendChild(w);
    return w;
  }
  function cloneCard(el, dir) {
    var c = el.cloneNode(true);
    c.removeAttribute('style');
    c.className = 'card';
    c.dataset.depth = '0';
    c.style.setProperty(dir === 'keep' ? '--k' : '--t', dir === 'keep' ? '0' : '1');
    return c;
  }
  function crumple(el) {
    var w = makeFx(el), c = cloneCard(el, 'toss');
    var cr = document.createElement('div');
    cr.className = 'crease';
    c.appendChild(cr);
    w.appendChild(c);
    var P0 = 'polygon(0% 0%,50% 0%,100% 0%,100% 50%,100% 100%,50% 100%,0% 100%,0% 50%)';
    var P1 = 'polygon(5% 4%,48% 10%,95% 2%,90% 47%,97% 93%,52% 87%,3% 96%,9% 52%)';
    var P2 = 'polygon(18% 14%,47% 22%,80% 10%,76% 46%,84% 78%,50% 72%,20% 84%,24% 50%)';
    var a = c.animate([
      { transform: 'none', clipPath: P0, opacity: 1, offset: 0 },
      { transform: 'scale(.82) rotate(-7deg)', clipPath: P1, opacity: 1, offset: 0.4 },
      { transform: 'translate(-40%,10%) scale(.34) rotate(-26deg)', clipPath: P2, opacity: 1, offset: 0.72 },
      { transform: 'translate(-58%,62%) scale(.26) rotate(-48deg)', clipPath: P2, opacity: 0, offset: 1 }
    ], { duration: 420, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
    cr.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], { duration: 420, fill: 'forwards' });
    a.onfinish = function () { if (w.parentNode) w.parentNode.removeChild(w); };
  }
  /* Stamp slams onto the sheet, the sheet jolts, then it is swiped off to the right */
  function stampKeep(el) {
    var w = makeFx(el), c = cloneCard(el, 'keep');
    var ring = document.createElement('div');
    ring.className = 'inkring';
    var st = document.createElement('div');
    st.className = 'stamp-fx';
    st.textContent = 'Kept';
    c.appendChild(ring);
    c.appendChild(st);
    w.appendChild(c);
    st.animate([
      { opacity: 0, transform: 'translate(-50%,-50%) rotate(-14deg) scale(2.6)' },
      { opacity: 0.92, transform: 'translate(-50%,-50%) rotate(-14deg) scale(1)' }
    ], { duration: 110, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
    ring.animate([
      { opacity: 0.4, transform: 'scale(.5)' },
      { opacity: 0, transform: 'scale(1.5)' }
    ], { duration: 300, delay: 100, easing: 'ease-out', fill: 'both' });
    var a = c.animate([
      { transform: 'none', opacity: 1, offset: 0 },
      { transform: 'translateY(4px) scale(.992)', opacity: 1, offset: 0.12 },
      { transform: 'none', opacity: 1, offset: 0.25 },
      { transform: 'translate(125%,-7%) rotate(9deg)', opacity: 0.9, offset: 1 }
    ], { duration: 400, delay: 120, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'both' });
    a.onfinish = function () { if (w.parentNode) w.parentNode.removeChild(w); };
  }

  function decide(dir) {
    if (state !== 'play') return;
    var top = stack[0];
    if (!top) return;
    seen++;
    if (dir === 'keep') {
      pool.push(top.d);
      if (!REDUCED) stampKeep(top.el);
      sfxKeep();
    } else {
      if (!REDUCED) crumple(top.el);
      sfxToss();
    }
    stack.shift();
    top.el.parentNode.removeChild(top.el);
    fillStack();
    keptEl.textContent = pool.length + ' kept';
  }

  stage.addEventListener('pointerdown', function (e) {
    if (state !== 'play' || drag) return;
    var top = stack[0];
    if (!top || !top.el.contains(e.target)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: performance.now() };
    top.el.classList.add('dragging');
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var top = stack[0];
    if (!top) return;
    drag.dx = e.clientX - drag.x;
    drag.dy = e.clientY - drag.y;
    moveTop(top.el, drag.dx, drag.dy);
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var top = stack[0], dx = drag.dx, v = dx / Math.max(1, performance.now() - drag.t);
    drag = null;
    if (!top) return;
    var need = Math.max(80, stage.clientWidth * 0.22);
    var go = Math.abs(dx) > need || (Math.abs(v) > 0.6 && Math.abs(dx) > 36);
    if (go) { top.el.classList.remove('dragging'); decide(dx > 0 ? 'keep' : 'toss'); }
    else { resetTop(top.el); }
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  $('bToss').addEventListener('click', function () { decide('toss'); });
  $('bKeep').addEventListener('click', function () { decide('keep'); });
  document.addEventListener('keydown', function (e) {
    if (state !== 'play') return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); decide('toss'); }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); decide('keep'); }
  });

  /* Ten second clock */
  function onTick() {
    if (state !== 'play' || document.hidden) return;
    var left = Math.max(0, endAt - performance.now());
    barFill.style.width = (left / SHIFT_MS * 100) + '%';
    barFill.classList.toggle('low', left < 3000);
    secsEl.textContent = String(Math.ceil(left / 1000));
    if (left <= 0) {
      state = 'ending';
      if (drag) { var t = stack[0]; if (t) resetTop(t.el); drag = null; }
      setTimeout(endShift, 600);
    }
  }
  document.addEventListener('visibilitychange', function () {
    if (state !== 'play') return;
    if (document.hidden) { pausedLeft = endAt - performance.now(); }
    else if (pausedLeft !== null) { endAt = performance.now() + pausedLeft; pausedLeft = null; }
  });

  function show(name) {
    Object.keys(screens).forEach(function (k) { screens[k].hidden = k !== name; });
    window.scrollTo(0, 0);
  }
  function startShift() {
    unlockAudio();
    pool = []; stack = []; used = {};
    dealt = 0; seen = 0; drag = null; pausedLeft = null;
    stage.innerHTML = '';
    clearInterval(tick);
    state = 'play';
    show('play');
    fillStack();
    keptEl.textContent = '0 kept';
    secsEl.textContent = '10';
    barFill.style.width = '100%';
    barFill.classList.remove('low');
    endAt = performance.now() + SHIFT_MS;
    tick = setInterval(onTick, 50);
  }

  function ratingTitle(r) {
    return r < 20 ? 'Skeleton crew' : r < 40 ? 'Warm bodies' : r < 60 ? 'Reliable crew' : r < 80 ? 'Sharp eye' : 'Golden crew';
  }
  var VERDICT = { steal: 'Steal', bargain: 'Bargain', fair: 'Fair', pricey: 'Pricey', ripoff: 'Rip-off' };
  function buildReport() {
    var items = pool.map(function (d) {
      var m = d.rate / d.fair;
      var verdict = m <= 0.5 ? 'steal' : m <= 0.85 ? 'bargain' : m <= 1.15 ? 'fair' : m <= 1.5 ? 'pricey' : 'ripoff';
      var score = d.skill * 12 + clamp((d.fair - d.rate) / d.fair, -1, 0.7) * 50;
      return Object.assign({}, d, { verdict: verdict, score: score });
    });
    var sum = items.reduce(function (s, i) { return s + i.score; }, 0);
    var rating = clamp(Math.round(sum / (4 * 80) * 100), 0, 100);
    return { seen: seen, pool: items, rating: rating, title: ratingTitle(rating) };
  }
  function renderReport(r) {
    $('rRate').textContent = r.rating;
    $('rTitle').textContent = r.title;
    $('rList').innerHTML = r.pool.length ? r.pool.map(function (d) {
      return '<li class="rrow"><span class="r-name">' + d.name + '</span>' +
        '<span class="chip ' + d.verdict + '">' + VERDICT[d.verdict] + '</span>' +
        '<div class="r-nums">' + pips(d.skill) + '<span>' + money(d.rate) + '/day</span></div></li>';
    }).join('') : '<li class="rrow"><span class="r-name">Nobody made the cut.</span></li>';
  }

  /* Hook for the full game: runs when the ten seconds are up. report.pool is the list of
     recruits you kept: { name, role, skill (1-5), rate (day cost), fair, verdict }.
     Store it as today's recruit pool and let the map nodes draw from it. */
  function onShiftEnd(report) { /* gameState.recruitPool = report.pool; */ }

  function endShift() {
    if (state === 'report' || state === 'start') return;
    clearInterval(tick);
    state = 'report';
    var r = buildReport();
    renderReport(r);
    show('report');
    onShiftEnd(r);
  }

  $('bStart').addEventListener('click', startShift);
  $('bAgain').addEventListener('click', startShift);
  $('bSound').addEventListener('click', function () {
    soundOn = !soundOn;
    this.textContent = soundOn ? 'Sound on' : 'Sound off';
  });
  show('start');
})();
</script>
```