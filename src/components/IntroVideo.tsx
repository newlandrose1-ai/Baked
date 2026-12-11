import { useEffect, useRef } from 'react';
import { asset } from '../lib/asset.ts';

/**
 * The generated portrait anime launch clip at the start of
 * LaunchSequence. Tap/click or Escape skips, and reduced-motion users
 * advance immediately. A safety
 * timeout advances if a started video stalls before it can end.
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
    const fallback = window.setTimeout(onDone, 8000);
    // Browsers may block autoplay with sound. Start muted for reliability;
    // the clip remains visually complete even when audio is unavailable.
    videoRef.current?.play().catch(() => onDone());
    return () => {
      window.clearTimeout(fallback);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDone]);

  return (
    <button
      type="button"
      aria-label="Skip intro video and continue"
      onClick={onDone}
      className="launch-video-screen"
    >
      <span className="launch-media-frame" aria-hidden="true">
        <video
          ref={videoRef}
          src={asset('/video/intro/anime-launch-intro.mp4')}
          poster={asset('/video/intro/anime-launch-intro-poster.webp')}
          autoPlay
          muted
          playsInline
          onEnded={onDone}
          onError={onDone}
          className="launch-video"
        />
      </span>
      <span className="launch-skip-prompt" aria-hidden="true">Tap to skip</span>
    </button>
  );
}
