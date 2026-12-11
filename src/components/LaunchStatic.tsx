import { useEffect } from 'react';

/** A short analog-TV tuning beat between the app shell and the anime intro. */
export default function LaunchStatic({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onDone();
      }
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(onDone, 520);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDone]);

  return (
    <button
      type="button"
      className="launch-static-screen"
      onClick={onDone}
      aria-label="TV static transition — tap to continue"
    >
      <span className="launch-static-noise" aria-hidden="true" />
      <span className="launch-static-scanlines" aria-hidden="true" />
      <span className="launch-static-label" aria-hidden="true">TUNING IN…</span>
      <span className="launch-skip-prompt" aria-hidden="true">Tap to skip</span>
    </button>
  );
}
