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
