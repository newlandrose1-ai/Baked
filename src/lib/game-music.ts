import { GAME_MUSIC_TRACK_IDS, nextMusicTrackIndex, type GameMusicTrackId } from '../game/music-playlist.ts';
import { getGameMusicMix } from '../game/music-mix.ts';
import { asset } from './asset.ts';

const TRACK_SOURCES: Record<GameMusicTrackId, string> = {
  industrial: asset('/audio/music/industrial-groove.mp3'),
  cathedral: asset('/audio/music/cathedral-guitar-chant.mp3'),
  romance: asset('/audio/music/haunted-house-romance.mp3'),
};
const TRACKS = GAME_MUSIC_TRACK_IDS.map((id) => ({ id, src: TRACK_SOURCES[id] }));
const RAMP_SECONDS = 0.45;

type WindowWithWebkitAudioContext = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/** One app-shell-owned player so the three-song loop survives route changes. */
class GameMusicController {
  private audio: HTMLAudioElement | null = null;
  private context: AudioContext | null = null;
  private filter: BiquadFilterNode | null = null;
  private gain: GainNode | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private preloadedTracks = new Map<GameMusicTrackId, HTMLAudioElement>();
  private currentTrackIndex = 0;
  private volumePercent = 70;
  private inGarage = false;
  private boosted = false;
  private unlockListenersAttached = false;

  private readonly onTrackEnded = () => {
    const audio = this.audio;
    if (!audio) return;

    this.currentTrackIndex = nextMusicTrackIndex(this.currentTrackIndex);
    const nextTrack = TRACKS[this.currentTrackIndex];
    if (!nextTrack) return;
    this.updateScreenFilter();

    audio.loop = false;
    audio.src = nextTrack.src;
    audio.load();
    this.applyMix(false);
    this.preloadTrack(nextMusicTrackIndex(this.currentTrackIndex));

    void audio.play().then(() => {
      if (!this.context || this.context.state === 'running') {
        this.removeUnlockListeners();
      }
    }).catch(() => {
      // If the browser re-applies its autoplay restriction at a song boundary,
      // keep the next track queued silently until user input.
      audio.muted = true;
      this.addUnlockListeners();
      void audio.play().catch(() => undefined);
    });
  };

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

    this.currentTrackIndex = 0;
    const openingTrack = TRACKS[0];
    if (!openingTrack) return () => this.dispose();
    const audio = new Audio(openingTrack.src);
    audio.loop = false;
    audio.preload = 'auto';
    audio.addEventListener('ended', this.onTrackEnded);
    this.audio = audio;
    this.updateScreenFilter();
    this.preloadTrack(nextMusicTrackIndex(this.currentTrackIndex));

    this.connectAudioGraph(audio);
    this.applyMix(false);
    this.addUnlockListeners();

    // Start the opening track on launch. If audible autoplay is blocked,
    // muted playback keeps the playlist clock moving until the first gesture.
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

  isBoosted(): boolean {
    return this.boosted;
  }

  setBoosted(boosted: boolean): void {
    this.boosted = boosted;
    this.applyMix();
    this.updateScreenFilter();
  }

  private preloadTrack(index: number): void {
    const track = TRACKS[index];
    if (!track || this.preloadedTracks.has(track.id)) return;
    const preloader = new Audio(track.src);
    preloader.preload = 'auto';
    preloader.muted = true;
    preloader.load();
    this.preloadedTracks.set(track.id, preloader);
  }

  private updateScreenFilter(): void {
    if (typeof document === 'undefined') return;
    const track = TRACKS[this.currentTrackIndex];
    document.documentElement.dataset.bakedMusicBoost = this.boosted ? 'true' : 'false';
    if (track) document.documentElement.dataset.bakedMusicTrack = track.id;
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
    const mix = getGameMusicMix(this.volumePercent, this.inGarage, this.boosted);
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
      this.audio.removeEventListener('ended', this.onTrackEnded);
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    for (const preloader of this.preloadedTracks.values()) {
      preloader.pause();
      preloader.removeAttribute('src');
      preloader.load();
    }
    this.preloadedTracks.clear();
    this.source?.disconnect();
    this.filter?.disconnect();
    this.gain?.disconnect();
    const context = this.context;
    if (context && context.state !== 'closed') {
      void context.close().catch(() => undefined);
    }
    this.audio = null;
    this.currentTrackIndex = 0;
    this.boosted = false;
    this.context = null;
    this.filter = null;
    this.gain = null;
    this.source = null;
    if (typeof document !== 'undefined') {
      delete document.documentElement.dataset.bakedMusicBoost;
      delete document.documentElement.dataset.bakedMusicTrack;
    }
  }
}

export const gameMusic = new GameMusicController();
