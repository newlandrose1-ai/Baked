import { useCallback, useEffect, useRef, useState } from 'react';
import { uiSfx } from '../lib/ui-sfx.ts';

/** A short analog-TV tuning beat between the app shell and the anime intro. */
export default function LaunchStatic({ onDone }: { onDone: () => void }) {
  const [exiting, setExiting] = useState(false);
  const finishedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    finishTimerRef.current = window.setTimeout(onDone, 140);
  }, [onDone]);

  useEffect(() => {
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      uiSfx.tvStatic();
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(finish, 280);
    return () => {
      window.clearTimeout(timer);
      if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
      window.removeEventListener('keydown', onKey);
    };
  }, [finish]);

  return (
    <button
      type="button"
      className={`launch-static-screen${exiting ? ' is-exiting' : ''}`}
      onClick={finish}
      aria-label="TV static transition — tap to continue"
    >
      <span className="launch-static-noise" aria-hidden="true" />
      <span className="launch-static-scanlines" aria-hidden="true" />
      <span className="launch-static-label" aria-hidden="true">TUNING IN…</span>
      <span className="launch-skip-prompt" aria-hidden="true">Tap to skip</span>
    </button>
  );
}
