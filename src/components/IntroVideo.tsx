import { useEffect, useRef } from 'react';
import { asset } from '../lib/asset.ts';

/**
 * Launch intro video — step 1 of the launch sequence
 * (`LaunchSequence.tsx`), before the garage.
 *
 * Bible §11 opening flow: Grey.Filter intro → Baked intro →
 * closed-garage title scene → open garage → garage hub. This is the
 * first beat: the supplied Grey.Filter video
 * (`/video/intro/grey-filter-presents.webm`, 6 s, 640×360, VP9,
 * no audio). Hamish directed it to be used as the launch intro
 * (8 Dec 2026), knowing the card reads "THE NEW BASELINE VELOCITY"
 * rather than Baked — see docs/OPEN-QUESTIONS.md #16.
 *
 * Skippable: tap/click or Escape ends it early, and it ends on its
 * own when the video finishes. Users who prefer reduced motion
 * skip it entirely. It is NOT the Baked title card — the
 * closed-garage title scene (`/art/garage-title.webp`) is the next
 * beat in the flow and is not wired in yet.
 */
export default function IntroVideo({ onDone }: { onDone: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', onKey);
    // Autoplay with sound is blocked in most browsers; the video has
    // no audio track, but muted + playsInline keeps playback reliable.
    videoRef.current?.play().catch(() => onDone());
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);

  return (
    <div
      role="button"
      aria-label="Skip intro video"
      onClick={onDone}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        background: '#000',
        cursor: 'pointer',
      }}
    >
      <video
        ref={videoRef}
        src={asset('/video/intro/grey-filter-presents.webm')}
        poster={asset('/video/intro/grey-filter-presents-poster.webp')}
        autoPlay
        muted
        playsInline
        onEnded={onDone}
        onError={onDone}
        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
      />
      <p
        style={{
          position: 'absolute',
          // 9 Dec 2026 mobile-format pass: was 1rem/1.25rem — inside
          // the home-indicator zone on phones with a bottom inset.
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
