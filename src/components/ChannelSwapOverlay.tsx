import { useCallback, useEffect, useRef, useState } from 'react';
import { CRTShader } from './CRTShader.ts';
import { uiSfx } from '../lib/ui-sfx.ts';

const PHASE_GAP_MS = 55;
const FIRST_HIT_MS = 130;
const SECOND_HIT_MS = 165;
const REVEAL_MS = 95;
const TOTAL_MS = FIRST_HIT_MS + PHASE_GAP_MS + SECOND_HIT_MS + REVEAL_MS;

type Phase = 'phase-1' | 'phase-gap' | 'phase-2' | 'phase-reveal';

/** Fast two-hit TV channel-swap transition for ordinary route changes. */
export default function ChannelSwapOverlay({ onDone }: { onDone: () => void }) {
  const screenRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDoneRef = useRef(onDone);
  const doneRef = useRef(false);
  const [phase, setPhase] = useState<Phase>('phase-1');
  onDoneRef.current = onDone;

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDoneRef.current();
  }, []);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    const screen = screenRef.current;
    const overlay = overlayRef.current;
    const canvas = canvasRef.current;
    if (!screen || !overlay || !canvas) {
      finish();
      return;
    }

    const shader = new CRTShader({ screen, overlay, canvas });
    uiSfx.channelSwap();
    const timers = [
      window.setTimeout(() => setPhase('phase-gap'), FIRST_HIT_MS),
      window.setTimeout(() => setPhase('phase-2'), FIRST_HIT_MS + PHASE_GAP_MS),
      window.setTimeout(() => setPhase('phase-reveal'), FIRST_HIT_MS + PHASE_GAP_MS + SECOND_HIT_MS),
      window.setTimeout(finish, TOTAL_MS),
    ];
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      timers.forEach(window.clearTimeout);
      window.removeEventListener('keydown', onKey);
      shader.destroy();
    };
  }, [finish]);

  return (
    <div
      ref={screenRef}
      className="channel-swap-stage"
      role="button"
      tabIndex={0}
      aria-label="Skip channel-swap transition"
      onClick={finish}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          finish();
        }
      }}
    >
      <div ref={overlayRef} className={`channel-swap-overlay active ${phase}`}>
        <div className="channel-swap-noise" />
        <span className="channel-swap-tear channel-swap-tear--upper" />
        <span className="channel-swap-tear channel-swap-tear--lower" />
        <div className="channel-swap-scanlines" />
        <canvas ref={canvasRef} className="channel-swap-shader" aria-hidden="true" />
      </div>
      <span className="sr-only">Channel changing</span>
    </div>
  );
}
