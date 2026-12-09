import { useEffect } from 'react';
import { uiSfx } from '../lib/ui-sfx.ts';

/**
 * Route swipe overlay.
 *
 * The old anime image stings are intentionally paused. This keeps the
 * transition language fast and grounded in Baked's physical world:
 * Cat actions cut pink, Gaz actions cut warm gold. The route mapping
 * remains in config so ownership can be changed without editing screens.
 */
export default function StingOverlay({
  tone,
  alt,
  durationMs = 1200,
  onDone,
}: {
  tone: 'cat' | 'gaz';
  alt: string;
  durationMs?: number;
  onDone: () => void;
}) {
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    uiSfx.routeSwipe(tone);
    const t = window.setTimeout(onDone, durationMs);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [durationMs, onDone, tone]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Skip: ${alt}`}
      onClick={onDone}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onDone();
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        cursor: 'pointer',
      }}
    >
      <span className={`route-swipe route-swipe--${tone}`} aria-hidden="true">
        <span className="route-swipe__trail route-swipe__trail--back" />
        <span className="route-swipe__plane" />
        <span className="route-swipe__trail route-swipe__trail--front" />
      </span>
      <span className="sr-only">{alt}</span>
      {/* 9 Dec 2026 mobile-format pass: there was no visible skip
          cue at all — a player who didn't know to tap waited the
          full 2 s. Same label + safe-area placement as Launch. */}
      <p
        style={{
          position: 'absolute',
          bottom: 'max(1rem, env(safe-area-inset-bottom))',
          right: 'max(1.25rem, env(safe-area-inset-right))',
          margin: 0,
          color: '#f4efe6',
          opacity: 0.85,
          fontSize: '0.85rem',
        }}
      >
        Tap to skip
      </p>
    </div>
  );
}
