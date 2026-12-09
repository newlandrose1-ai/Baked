import { useEffect } from 'react';

/**
 * Transition sting overlay — NEW, not wired into navigation yet.
 *
 * Bible §12: anime-style transition stings are part of the intended
 * vertical-slice tone. Keep them short, skippable, context-specific,
 * and out of the way of core map/minigame interaction.
 *
 * This component is the player for a single sting image (e.g.
 * `/art/stings/gaz-motorbike-start.webp`). It shows the image
 * full-screen, dismisses itself after `durationMs` (default 1200 ms),
 * and dismisses immediately on tap/click or Escape. If the user
 * prefers reduced motion it does not play at all — it calls `onDone`
 * on mount.
 *
 * It is deliberately NOT wired into App.tsx yet: which sting plays
 * on which transition, and the final approved scene list, are open
 * decisions (docs/OPEN-QUESTIONS.md #15). When that list lands,
 * wire it in one place — e.g. in App.tsx around route changes —
 * rather than scattering sting logic through the screens.
 *
 * Update 9 Dec 2026: the list landed and it IS wired in — App.tsx
 * shows the mapped sting (ROUTE_STINGS in src/game/config.ts) on
 * route change, for STING_DURATION_MS. The mapping is the single
 * source of truth; swap entries there, not here.
 */
export default function StingOverlay({
  image,
  alt,
  durationMs = 1200,
  onDone,
}: {
  image: string;
  alt: string;
  durationMs?: number;
  onDone: () => void;
}) {
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    const t = window.setTimeout(onDone, durationMs);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [durationMs, onDone]);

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
        background: '#e6005c',
        cursor: 'pointer',
      }}
    >
      <img
        src={image}
        alt={alt}
        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
      />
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
