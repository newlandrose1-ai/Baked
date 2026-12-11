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
    // Try the authored mix first. If autoplay with sound is blocked, fall
    // back to muted playback instead of skipping the visual intro.
    videoRef.current?.play().catch(() => {
      const video = videoRef.current;
      if (!video) {
        onDone();
        return;
      }
      video.muted = true;
      video.play().catch(onDone);
    });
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
      className="launch-video-screen launch-anime-screen"
    >
      <span className="launch-media-frame" aria-hidden="true">
        <video
          ref={videoRef}
          src={asset('/video/intro/anime-launch-intro.mp4')}
          poster={asset('/video/intro/anime-launch-intro-poster.webp')}
          autoPlay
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
