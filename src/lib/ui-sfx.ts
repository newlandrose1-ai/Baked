/**
 * Small, file-free UI sound palette for navigation moments.
 *
 * Sounds are created only from an intentional pointer or keyboard action,
 * which keeps them compatible with browser autoplay rules. Every method is
 * deliberately best-effort: if Web Audio is unavailable, navigation still
 * works normally.
 */

import { loadSettings } from './menu-config.ts';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function ensureAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!ctx) {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.28;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function haptic(pattern: number | number[]): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  if (!loadSettings().haptics) return;
  if (typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Haptics are optional and must never block a tap or route change.
  }
}

function tone(context: AudioContext, when: number, start: number, end: number, duration: number, gain: number, type: OscillatorType = 'sine') {
  if (!master) return;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(start, when);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, end), when + duration);
  envelope.gain.setValueAtTime(0.0001, when);
  envelope.gain.exponentialRampToValueAtTime(gain * (loadSettings().sfx / 100), when + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  oscillator.connect(envelope).connect(master);
  oscillator.start(when);
  oscillator.stop(when + duration + 0.02);
}

function sweep(
  context: AudioContext,
  when: number,
  start: number,
  end: number,
  duration: number,
  gain: number,
): BiquadFilterNode | null {
  if (!master) return null;
  const oscillator = context.createOscillator();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(start, when);
  oscillator.frequency.exponentialRampToValueAtTime(end, when + duration);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1800, when);
  filter.frequency.exponentialRampToValueAtTime(420, when + duration);
  envelope.gain.setValueAtTime(0.0001, when);
  envelope.gain.exponentialRampToValueAtTime(gain, when + 0.025);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  oscillator.connect(filter).connect(envelope).connect(master);
  oscillator.start(when);
  oscillator.stop(when + duration + 0.02);
  return filter;
}

export const uiSfx = {
  /** A brief CRT hiss and tuner sweep for the app launch handoff. */
  tvStatic(): void {
    const context = ensureAudio();
    if (!context || !master) return;
    const when = context.currentTime + 0.004;
    const length = Math.max(1, Math.ceil(context.sampleRate * 0.28));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const fade = Math.min(1, i / (context.sampleRate * 0.018), (length - i) / (context.sampleRate * 0.045));
      samples[i] = (Math.random() * 2 - 1) * Math.max(0, fade);
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, when);
    filter.frequency.exponentialRampToValueAtTime(620, when + 0.26);
    filter.Q.value = 0.7;
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.exponentialRampToValueAtTime(0.18 * (loadSettings().sfx / 100), when + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
    source.connect(filter).connect(envelope).connect(master);
    source.start(when);
    source.stop(when + 0.3);
    sweep(context, when, 2200, 340, 0.24, 0.1);
  },

  /** A compact mechanical clunk and rising rail scrape as the garage door starts. */
  garageDoorOpen(): void {
    const context = ensureAudio();
    haptic([10, 20, 12]);
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, 118, 54, 0.16, 0.28, 'sine');
    sweep(context, when + 0.045, 170, 720, 0.34, 0.16);
    tone(context, when + 0.1, 620, 980, 0.22, 0.08, 'triangle');
  },

  /** A crisp, low-volume UI sound for selecting a destination or item. */
  select(): void {
    const context = ensureAudio();
    haptic(8);
    if (!context) return;
    tone(context, context.currentTime + 0.004, 440, 520, 0.07, 0.12, 'triangle');
  },

  /** A slightly longer pickup pulse for a node with a daily refresh reward. */
  harvestTap(): void {
    const context = ensureAudio();
    haptic([8, 18, 12]);
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, 330, 510, 0.14, 0.14, 'triangle');
    tone(context, when + 0.08, 510, 720, 0.18, 0.1, 'sine');
  },

  /** Starts with the swipe's leading edge for synchronized tactile/audio alignment. */
  routeSwipe(toneKind: 'cat' | 'gaz'): void {
    const context = ensureAudio();
    haptic([10, 18, 10]);
    if (!context) return;
    const when = context.currentTime + 0.004;
    if (toneKind === 'cat') {
      // Cat: a light, sharp air-cut with a bright phone-like chime.
      const cut = sweep(context, when, 980, 2600, 0.18, 0.17);
      if (cut) {
        cut.type = 'highpass';
        cut.frequency.setValueAtTime(1250, when);
        cut.frequency.exponentialRampToValueAtTime(3600, when + 0.16);
      }
      tone(context, when + 0.12, 880, 1320, 0.18, 0.1, 'sine');
    } else {
      // Gaz: a warm, lower rail-whoosh with a compact gold-bar thud.
      sweep(context, when, 300, 1050, 0.23, 0.2);
      tone(context, when + 0.16, 180, 72, 0.16, 0.2, 'triangle');
      tone(context, when + 0.17, 520, 320, 0.1, 0.08, 'square');
    }
  },

  /** Two compact tuner hits with a short filtered static burst for CRT page swaps. */
  channelSwap(): void {
    const context = ensureAudio();
    haptic([10, 18, 10, 18, 12]);
    if (!context || !master) return;
    const when = context.currentTime + 0.004;
    sweep(context, when, 1480, 360, 0.11, 0.16);
    tone(context, when + 0.23, 1480, 360, 0.11, 0.15, 'triangle');

    const burst = (at: number, level: number) => {
      const length = Math.max(1, Math.ceil(context.sampleRate * 0.055));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();
      source.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1850, at);
      filter.frequency.exponentialRampToValueAtTime(720, at + 0.05);
      filter.Q.value = 0.75;
      envelope.gain.setValueAtTime(0.0001, at);
      envelope.gain.exponentialRampToValueAtTime(level * (loadSettings().sfx / 100), at + 0.006);
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      source.connect(filter).connect(envelope).connect(master!);
      source.start(at);
      source.stop(at + 0.055);
    };

    burst(when + 0.01, 0.12);
    burst(when + 0.24, 0.11);
  },

  /** A dusty low rustle that establishes the Hard Rubbish search space. */
  rummageOpen(): void {
    const context = ensureAudio();
    haptic([8, 16, 8]);
    if (!context) return;
    const when = context.currentTime + 0.004;
    sweep(context, when, 190, 80, 0.3, 0.12);
    tone(context, when + 0.08, 96, 64, 0.26, 0.08, 'triangle');
  },

  /** A short cardboard/plastic scrape for throwing an item aside. */
  rummageToss(): void {
    const context = ensureAudio();
    haptic([6, 14, 6]);
    if (!context) return;
    const when = context.currentTime + 0.004;
    sweep(context, when, 680, 180, 0.16, 0.16);
    tone(context, when + 0.05, 210, 90, 0.11, 0.1, 'square');
  },

  /** A small metal-on-wood clunk for testing a keeper. */
  rummageKeep(): void {
    const context = ensureAudio();
    haptic([10, 20, 10]);
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, 240, 120, 0.13, 0.16, 'triangle');
    tone(context, when + 0.035, 760, 390, 0.1, 0.08, 'square');
  },

  /** Bright discovery sting for the useful garage find. */
  rummageFind(): void {
    const context = ensureAudio();
    haptic([12, 24, 16, 24, 42]);
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, 392, 523.25, 0.16, 0.14, 'triangle');
    tone(context, when + 0.1, 659.25, 987.77, 0.26, 0.16, 'sine');
    sweep(context, when + 0.04, 240, 840, 0.3, 0.1);
  },

  /** A short rising cue for opening a panel or committing a valid action. */
  open(): void {
    const context = ensureAudio();
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, 280, 420, 0.12, 0.13, 'triangle');
  },

  /** A soft falling cue for closing a panel or returning to the prior view. */
  close(): void {
    const context = ensureAudio();
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, 420, 260, 0.12, 0.11, 'triangle');
  },

  /** A warm confirmation used after an engine action succeeds. */
  confirm(): void {
    const context = ensureAudio();
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, 392, 392, 0.12, 0.13, 'triangle');
    tone(context, when + 0.065, 523.25, 659.25, 0.2, 0.12, 'sine');
  },

  /** A restrained low double-pulse for an unavailable or rejected action. */
  error(): void {
    const context = ensureAudio();
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, 180, 130, 0.1, 0.15, 'square');
    tone(context, when + 0.09, 150, 105, 0.1, 0.11, 'square');
  },

  /** A tiny two-step cue for switches and disclosure controls. */
  toggle(enabled: boolean): void {
    const context = ensureAudio();
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, enabled ? 460 : 300, enabled ? 680 : 220, 0.1, 0.1, 'triangle');
  },

  /** A soft lens-like whoosh for camera movement between map scales. */
  mapZoom(direction: 'in' | 'out'): void {
    const context = ensureAudio();
    if (!context) return;
    const when = context.currentTime + 0.004;
    if (direction === 'in') {
      sweep(context, when, 240, 720, 0.24, 0.22);
      tone(context, when + 0.13, 420, 760, 0.18, 0.12, 'sine');
    } else {
      sweep(context, when, 720, 220, 0.24, 0.18);
      tone(context, when + 0.05, 520, 290, 0.2, 0.1, 'sine');
    }
  },

  /** A warm two-note confirmation for expanding a neighbourhood. */
  neighbourhoodExpand(): void {
    const context = ensureAudio();
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, 392, 392, 0.16, 0.16, 'triangle');
    tone(context, when + 0.075, 523.25, 659.25, 0.28, 0.14, 'sine');
  },

  /** A short metal-on-rail clunk when the player skips the door lift. */
  garageDoorStop(): void {
    const context = ensureAudio();
    if (!context) return;
    const when = context.currentTime + 0.004;
    tone(context, when, 150, 58, 0.16, 0.38, 'sine');
    tone(context, when + 0.012, 720, 230, 0.08, 0.12, 'triangle');
  },
};
