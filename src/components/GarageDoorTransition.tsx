import { useEffect, useRef } from 'react';
import { asset } from '../lib/asset.ts';
import { uiSfx } from '../lib/ui-sfx.ts';

/**
 * GarageDoorTransition — the roller door lifting open.
 *
 * Used by the Menu's tap-to-open. There is no supplied door-opening
 * clip, so a 16:9 stage composites the supplied closed and open stills:
 * the exterior frame and interior stay fixed while only the shutter
 * aperture is translated upward.
 *
 * What makes it feel like a door, not a screen wipe:
 * - the lift eases like a roller door (slow jolt, then it runs),
 * - a shadow travels with the door's bottom edge, so the gap
 *   underneath reads as depth, not a flat wipe,
 * - the revealed interior brightens without moving,
 * - synthesised roller rumble (Web Audio, no files): a clunk, the
 *   scrape of the door, and a soft thud as it seats at the top.
 *
 * Behaviour: plays the 2.4 s lift with short mechanical pauses, then calls onDone (~2.55 s
 * total). Tap/click, Enter/Space or Escape skips straight to
 * onDone. Under prefers-reduced-motion it calls onDone at once
 * with no animation and no sound. Pass muted when the player has
 * sound effects off.
 */
export default function GarageDoorTransition({ onDone, muted = false }: { onDone: () => void; muted?: boolean }) {
  const doneRef = useRef(false);
  const finish = (skipped = false) => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (skipped && !muted && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      uiSfx.garageDoorStop();
    }
    onDone();
  };

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    if (!muted) uiSfx.garageDoorOpen();
    const t = window.setTimeout(finish, 2550);
    return () => window.clearTimeout(t);
    // finish is stable by ref; onDone is a stable nav callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synthesised roller-door rumble. The component only mounts from
  // a player tap, so creating the AudioContext here is a user
  // gesture and browsers allow it. Everything is generated; there
  // are no audio files. Silently skip if audio is unavailable.
  useEffect(() => {
    if (muted) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let ctx: AudioContext | null = null;
    let master: GainNode | null = null;
    try {
      const AC: typeof AudioContext | undefined =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      const len = ctx.sampleRate;
      const noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

      const tone = (when: number, f0: number, f1: number, dur: number, peak: number) => {
        if (!ctx || !master) return;
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(f0, when);
        o.frequency.exponentialRampToValueAtTime(f1, when + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(peak, when);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        o.connect(g).connect(master);
        o.start(when);
        o.stop(when + dur + 0.02);
      };
      const rumble = (when: number, dur: number, freq: number, peak: number) => {
        if (!ctx || !master) return;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, when);
        g.gain.exponentialRampToValueAtTime(peak, when + 0.08);
        g.gain.setValueAtTime(peak, when + dur - 0.15);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        src.connect(f).connect(g).connect(master);
        src.start(when, Math.random() * 0.5);
        src.stop(when + dur + 0.05);
      };

      const t0 = ctx.currentTime + 0.02;
      tone(t0, 130, 48, 0.16, 0.55); // the clunk as the door breaks free
      rumble(t0 + 0.05, 2.18, 260, 0.22); // low roller rumble
      rumble(t0 + 0.05, 2.18, 950, 0.06); // the scrape of the slats
      tone(t0 + 2.32, 95, 42, 0.18, 0.4); // soft thud as it seats at the top
    } catch {
      // No audio — the visual still carries the transition.
    }
    return () => {
      try {
        void ctx?.close();
      } catch {
        // Already closed.
      }
    };
  }, [muted]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Skip: garage door opening"
      onClick={() => finish(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          finish(true);
        }
      }}
      style={{ position: 'fixed', inset: 0, zIndex: 200, background: '#000', cursor: 'pointer', overflow: 'hidden' }}
    >
      <div className="garage-door-stage" aria-hidden="true">
        {/* The full exterior remains fixed as the frame around the doorway. */}
        <img
          src={asset('/art/garage-title.webp')}
          alt=""
          className="door-scene"
        />
        {/* The interior is visible only through the fixed door opening. */}
        <img src={asset('/art/garage-interior.webp')} alt="" className="door-light" />
        <div className="door-atmosphere" />
        {/* This crop alone moves; the shadow and bottom edge travel with it. */}
        <div className="door-lift">
          <img src={asset('/art/garage-title.webp')} alt="" />
          <div className="door-panel-shadow" />
          <div className="door-panel-edge" />
        </div>
      </div>
      <span className="launch-skip-prompt" aria-hidden="true">Tap to skip</span>
    </div>
  );
}
