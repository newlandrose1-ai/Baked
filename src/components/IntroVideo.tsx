import { useEffect, useRef } from 'react';
import { asset } from '../lib/asset.ts';

/**
 * The two-second, 1280×720 Baked title clip at the start of
 * LaunchSequence. The video and poster share the same 16:9 frame;
 * on narrow screens the surrounding stage letterboxes instead of
 * cropping the title. Tap/click or Enter/Space skips, Escape also
 * skips, and reduced-motion users advance immediately. A safety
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
    const fallback = window.setTimeout(onDone, 7000);
    // Autoplay with sound is blocked in most browsers; the video has
    // no audio track, but muted + playsInline keeps playback reliable.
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
          src={asset('/video/intro/grey-filter-presents.webm')}
          poster={asset('/video/intro/grey-filter-presents-poster.webp')}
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
