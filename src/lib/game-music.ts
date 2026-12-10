import { getGameMusicMix } from '../game/music-mix.ts';
import { asset } from './asset.ts';

const TRACK_SRC = asset('/audio/music/industrial-groove.mp3');
const RAMP_SECONDS = 0.45;

type WindowWithWebkitAudioContext = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/** One app-shell-owned player so the launch track survives route changes. */
class GameMusicController {
  private audio: HTMLAudioElement | null = null;
  private context: AudioContext | null = null;
  private filter: BiquadFilterNode | null = null;
  private gain: GainNode | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private volumePercent = 70;
  private inGarage = false;
  private unlockListenersAttached = false;

  private readonly unlockFromGesture = () => {
    const audio = this.audio;
    if (!audio) return;

    // Call both APIs inside the input event so browsers that block
    // autoplay can resume the same track without restarting it.
    const resume = this.context?.state === 'suspended'
      ? this.context.resume().catch(() => undefined)
      : Promise.resolve();
    audio.muted = false;
    const play = audio.play().catch(() => undefined);

    void Promise.all([resume, play]).then(() => {
      if (!this.context || this.context.state === 'running') {
        this.removeUnlockListeners();
      }
    });
  };

  mount(): () => void {
    if (typeof window === 'undefined' || this.audio) return () => this.dispose();

    const audio = new Audio(TRACK_SRC);
    audio.loop = true;
    audio.preload = 'auto';
    this.audio = audio;
    this.connectAudioGraph(audio);
    this.applyMix(false);
    this.addUnlockListeners();

    // Browsers that allow media autoplay start the audible track now.
    // If sound autoplay is blocked, muted playback keeps the song clock
    // moving until the first tap, touch, or keyboard input unlocks audio.
    void audio.play().then(() => {
      if (!this.context || this.context.state === 'running') {
        this.removeUnlockListeners();
      }
    }).catch(() => {
      audio.muted = true;
      void audio.play().catch(() => undefined);
    });

    return () => this.dispose();
  }

  setVolume(volumePercent: number): void {
    this.volumePercent = Number.isFinite(volumePercent)
      ? Math.max(0, Math.min(100, volumePercent))
      : 0;
    this.applyMix();
  }

  setGarageMode(inGarage: boolean): void {
    if (this.inGarage === inGarage) return;
    this.inGarage = inGarage;
    this.applyMix();
  }

  private connectAudioGraph(audio: HTMLAudioElement): void {
    const AudioContextClass = window.AudioContext
      ?? (window as WindowWithWebkitAudioContext).webkitAudioContext;
    if (!AudioContextClass) return;

    let context: AudioContext | null = null;
    let source: MediaElementAudioSourceNode | null = null;
    try {
      context = new AudioContextClass();
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.7;
      const gain = context.createGain();
      source = context.createMediaElementSource(audio);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(context.destination);

      this.context = context;
      this.filter = filter;
      this.gain = gain;
      this.source = source;
      audio.volume = 1;
    } catch (error) {
      // Keep audio working on browsers that expose only part of Web Audio.
      if (source && context) {
        try {
          source.connect(context.destination);
          this.context = context;
          this.source = source;
        } catch {
          void context.close().catch(() => undefined);
        }
      } else if (context) {
        void context.close().catch(() => undefined);
      }
      console.warn('Baked music effects unavailable; using direct audio playback.', error);
    }
  }

  private applyMix(smooth = true): void {
    const audio = this.audio;
    if (!audio) return;
    const mix = getGameMusicMix(this.volumePercent, this.inGarage);
    const context = this.context;

    if (context && this.gain && this.filter) {
      const now = context.currentTime;
      const timeConstant = smooth ? RAMP_SECONDS : 0.001;
      this.gain.gain.setTargetAtTime(mix.gain, now, timeConstant);
      this.filter.frequency.setTargetAtTime(mix.lowpassHz, now, timeConstant);
      return;
    }

    audio.volume = mix.gain;
  }

  private addUnlockListeners(): void {
    if (this.unlockListenersAttached) return;
    window.addEventListener('pointerdown', this.unlockFromGesture, true);
    window.addEventListener('touchstart', this.unlockFromGesture, true);
    window.addEventListener('keydown', this.unlockFromGesture, true);
    this.unlockListenersAttached = true;
  }

  private removeUnlockListeners(): void {
    if (!this.unlockListenersAttached) return;
    window.removeEventListener('pointerdown', this.unlockFromGesture, true);
    window.removeEventListener('touchstart', this.unlockFromGesture, true);
    window.removeEventListener('keydown', this.unlockFromGesture, true);
    this.unlockListenersAttached = false;
  }

  private dispose(): void {
    this.removeUnlockListeners();
    this.audio?.pause();
    if (this.audio) {
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    this.source?.disconnect();
    this.filter?.disconnect();
    this.gain?.disconnect();
    const context = this.context;
    if (context && context.state !== 'closed') {
      void context.close().catch(() => undefined);
    }
    this.audio = null;
    this.context = null;
    this.filter = null;
    this.gain = null;
    this.source = null;
  }
}

export const gameMusic = new GameMusicController();
