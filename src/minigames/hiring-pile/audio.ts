/**
 * All sound is synthesised with Web Audio, so there are no audio files.
 * Call sfx.unlock() from a tap handler: browsers block audio until a user gesture.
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
        master.gain.value = 0.92;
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
  private noise(
    when: number,
    dur: number,
    type: BiquadFilterType,
    freq: number,
    q: number,
    peak: number,
    attack = 0.003,
  ): BiquadFilterNode {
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
  private tone(
    when: number,
    f0: number,
    f1: number,
    dur: number,
    peak: number,
    type: OscillatorType = 'sine',
  ): void {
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

  /** Multi-layered paper scrunch, air drop, hollow bin thunk, and metallic clank. Scales with combo fury! */
  toss(intensity = 1): void {
    if (!this.ready) return;
    const t = this.ctx!.currentTime + 0.004;
    const punch = Math.min(1.55, 0.92 + intensity * 0.14);
    const speed = Math.max(0.65, 1 - (intensity - 1) * 0.11);

    // 1. Crisp multi-grain paper crumple crackles + ferocious body tear
    this.noise(t, 0.19 * speed, 'bandpass', 520 + intensity * 65, 0.9, 0.15 * punch, 0.008);
    const grains = intensity >= 2 ? 14 : 12;
    for (let i = 0; i < grains; i++) {
      const offset = (i * 0.019 + Math.random() * 0.01) * speed;
      const dur = (0.02 + Math.random() * 0.03) * speed;
      const freq = 1850 + Math.random() * 4400 + intensity * 220;
      const peak = (0.14 + Math.random() * 0.16) * (1 - i * 0.028) * punch;
      this.noise(t + offset, dur, 'bandpass', freq, 1.5, peak, 0.0015);
    }

    // 2. Quick downward air whoosh into waste bin
    const wStart = t + 0.19 * speed;
    const whoosh = this.noise(wStart, 0.11 * speed, 'bandpass', 980, 1.1, 0.17 * punch, 0.009);
    whoosh.frequency.setValueAtTime(980, wStart);
    whoosh.frequency.exponentialRampToValueAtTime(320, wStart + 0.11 * speed);

    // 3. Bin impact thunk + tinny metal waste-bin ring + settling rustle
    const b = t + 0.29 * speed;
    this.tone(b, 165, 42, 0.2, 0.62 * punch, 'sine');
    this.noise(b, 0.07, 'lowpass', 780, 0.8, 0.38 * punch, 0.002);
    [310, 495, 768, 1140].forEach((f, k) =>
      this.tone(b + 0.005, f * (1 + Math.random() * 0.04), f * 0.96, 0.24 + k * 0.03, (0.045 * punch) / (1 + k * 0.2), 'square'),
    );
    this.noise(b + 0.08, 0.1, 'bandpass', 3000, 1.3, 0.06, 0.004);
  }

  /** Razor katana draw + steel shimmer + anime air cleave + paper bisect snap. */
  katanaSlice(): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + 0.003;

    // 1. High steel blade "shing!" sweep
    const ring = this.noise(t, 0.14, 'bandpass', 4200, 6.5, 0.22, 0.002);
    ring.frequency.setValueAtTime(2800, t);
    ring.frequency.exponentialRampToValueAtTime(7600, t + 0.12);

    [1980, 3140, 4720].forEach((f, idx) => {
      this.tone(t + idx * 0.004, f, f * 1.16, 0.22 - idx * 0.03, 0.075 / (idx + 1), 'triangle');
    });

    // 2. Whipping air cleave ("ZAP / SUPA!")
    const slash = this.noise(t + 0.02, 0.11, 'bandpass', 1800, 1.2, 0.34, 0.002);
    slash.frequency.setValueAtTime(5800, t + 0.02);
    slash.frequency.exponentialRampToValueAtTime(420, t + 0.13);

    // 3. Crisp anime beat hit + severed paper flutter
    this.tone(t + 0.065, 220, 56, 0.12, 0.42, 'sine');
    this.noise(t + 0.09, 0.14, 'highpass', 2400, 0.9, 0.11, 0.01);
  }

  /** Heavy rubber stamp slam on wood desk, desk rattle, then snappy upward paper swipe. */
  keep(intensity = 1): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const punch = Math.min(1.4, 0.94 + intensity * 0.12);
    const t = ctx.currentTime + 0.095;

    // 1. Heavy stamp thud + rubber-ink slap + wooden desk resonance
    this.tone(t, 148 + intensity * 8, 38, 0.17, 0.92 * punch, 'sine');
    this.tone(t, 88, 34, 0.12, 0.44 * punch, 'triangle');
    this.noise(t, 0.065, 'lowpass', 1250, 0.8, 0.54 * punch, 0.001);
    this.noise(t, 0.022, 'bandpass', 2750, 1.6, 0.28 * punch, 0.001);
    this.tone(t + 0.005, 440, 185, 0.055, 0.12, 'triangle');

    // 2. Paper lift & crisp upward pitch-sweeping swipe
    const s = ctx.currentTime + 0.2;
    const sweep = this.noise(s, 0.2, 'bandpass', 780, 0.95, 0.29 * punch, 0.035);
    sweep.frequency.setValueAtTime(780, s);
    sweep.frequency.exponentialRampToValueAtTime(5600, s + 0.18);
    const edge = this.noise(s + 0.02, 0.14, 'highpass', 2600, 0.8, 0.12, 0.02);
    edge.frequency.setValueAtTime(2600, s + 0.02);
    edge.frequency.exponentialRampToValueAtTime(5800, s + 0.16);
  }

  /** Angelic cathedral choir chord ("Aaaah" vowel formants + golden chime) for keeping expensive resumes. */
  holyChoir(): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + 0.01;
    const dur = 1.18;

    // Vowel formant bus ("Ah" ~ 720Hz & 1220Hz) for realistic warm choir timbre
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, t);
    bus.gain.exponentialRampToValueAtTime(0.24, t + 0.14);
    bus.gain.exponentialRampToValueAtTime(0.16, t + 0.55);
    bus.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = 720;
    f1.Q.value = 2.4;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.value = 1280;
    f2.Q.value = 3.2;

    const air = ctx.createBiquadFilter();
    air.type = 'lowpass';
    air.frequency.value = 2100;

    bus.connect(f1);
    bus.connect(f2);
    bus.connect(air);
    f1.connect(this.master!);
    f2.connect(this.master!);
    air.connect(this.master!);

    // Subtle vocal vibrato LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 5.2;
    lfoGain.gain.value = 3.2;
    lfo.connect(lfoGain);
    lfo.start(t);
    lfo.stop(t + dur + 0.05);

    // Celestial major-9 chord voices (C4, G4, E5, B5, D6) with slight chorusing detune
    const notes = [261.63, 392.0, 523.25, 659.25, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      [-4.5, 4.5].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = idx < 3 ? 'sawtooth' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = detune;
        lfoGain.connect(osc.detune);

        const voiceGain = ctx.createGain();
        voiceGain.gain.value = idx < 2 ? 0.18 : idx < 4 ? 0.13 : 0.075;
        osc.connect(voiceGain);
        voiceGain.connect(bus);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      });
    });

    // Subtle angelic halo shimmer bell
    this.tone(t + 0.03, 1567.98, 1567.98, 0.55, 0.06, 'sine');
    this.tone(t + 0.09, 2093.0, 2093.0, 0.5, 0.045, 'sine');
  }

  /** Silky paper-into-clear-A4-plastic-sleeve glide + clean archival chime for top 10% efficiency keeps. */
  sleeveSlide(): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + 0.01;

    // 1. Crisp smooth polypropylene sleeve slide ("shhhhh-thip")
    const glide = this.noise(t, 0.28, 'bandpass', 2200, 1.4, 0.19, 0.05);
    glide.frequency.setValueAtTime(1400, t);
    glide.frequency.exponentialRampToValueAtTime(3400, t + 0.24);

    // 2. Soft plastic pocket seat ("thip")
    this.tone(t + 0.23, 310, 190, 0.06, 0.14, 'sine');
    this.noise(t + 0.22, 0.04, 'highpass', 3600, 1.0, 0.08, 0.002);

    // 3. Clean crystalline archival confirmation chime (E5 -> B5)
    this.tone(t + 0.14, 659.25, 659.25, 0.28, 0.09, 'sine');
    this.tone(t + 0.21, 987.77, 987.77, 0.42, 0.1, 'sine');
  }

  /** String-pull snap + heavy cover flap flip for sealed rare resumes. */
  unseal(): void {
    if (!this.ready) return;
    const t = this.ctx!.currentTime + 0.004;
    // Taut twine pluck/snap
    this.tone(t, 520, 220, 0.075, 0.26, 'triangle');
    this.noise(t, 0.025, 'bandpass', 3200, 1.8, 0.22, 0.001);
    // Cardstock cover flip
    const flip = this.noise(t + 0.06, 0.14, 'bandpass', 1100, 1.0, 0.24, 0.015);
    flip.frequency.setValueAtTime(1100, t + 0.06);
    flip.frequency.exponentialRampToValueAtTime(2900, t + 0.19);
  }
}

export const sfx = new Sfx();
