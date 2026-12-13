import { useEffect, useRef } from 'react';
import { asset } from '../lib/asset.ts';

/**
 * The supplied portrait launch film at the start of LaunchSequence.
 * Tap/click or Escape skips, and reduced-motion users advance immediately.
 * A safety timeout advances if the full clip stalls before it can end.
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
    // The supplied launch film is about 64 seconds. Keep a generous
    // fallback so a slow device cannot strand the player, but never cut
    // the authored film off after the old 8-second intro limit.
    const fallback = window.setTimeout(onDone, 75_000);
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
          src={asset('/video/intro/baked-launch-intro.mp4')}
          poster={asset('/video/intro/baked-launch-intro-poster.jpg')}
          autoPlay
          preload="auto"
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
