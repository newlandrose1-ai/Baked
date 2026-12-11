import { useCallback, useEffect, useRef, useState } from 'react';
import { asset } from '../lib/asset.ts';

/**
 * New-player launch preview before the Menu.
 *
 * The Menu already owns Baked's closed-garage title scene. A single,
 * short garage exterior preview avoids the unrelated legacy Grey.Filter
 * clip and the duplicate logo frame. The preview advances after its art
 * loads, fails forward to the Menu if the asset stalls or breaks, and is
 * skipped for reduced motion. Returning players and deep links bypass it
 * in App.tsx. The player's own door-opening action remains on the Menu.
 */
const STILL_MS = 900;
const IMAGE_LOAD_FALLBACK_MS = 4000;

export default function LaunchSequence({ onDone }: { onDone: () => void }) {
  const [imageReady, setImageReady] = useState(false);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    const timer = window.setTimeout(
      finish,
      imageReady ? STILL_MS : IMAGE_LOAD_FALLBACK_MS,
    );
    return () => window.clearTimeout(timer);
  }, [finish, imageReady]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      finish();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finish]);

  return (
    <button
      type="button"
      aria-label="Skip the garage preview and continue to the menu"
      onClick={finish}
      className="launch-still-screen"
    >
      {!imageReady && <span className="launch-brand-wordmark" aria-hidden="true">BAKED</span>}
      <img
        src={asset('/art/garage-hero.webp')}
        alt=""
        fetchPriority="high"
        onLoad={() => setImageReady(true)}
        onError={finish}
        className={`launch-media-frame launch-still-image${imageReady ? ' fade-in' : ''}`}
        style={{ opacity: imageReady ? 1 : 0 }}
      />
      <span className="launch-skip-prompt" aria-hidden="true">Tap to skip</span>
    </button>
  );
}
