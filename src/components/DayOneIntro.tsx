import { useCallback, useEffect, useRef, useState } from 'react';
import { asset } from '../lib/asset.ts';

const SHOT_MS = 1700;
const ASSET_COUNT = 4;

export default function DayOneIntro({ onDone }: { onDone: () => void }) {
  const doneRef = useRef(false);
  const continueRef = useRef<HTMLButtonElement>(null);
  const [assetsReady, setAssetsReady] = useState(0);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);

  const markAssetReady = useCallback(() => {
    setAssetsReady((ready) => Math.min(ASSET_COUNT, ready + 1));
  }, []);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    if (assetsReady < ASSET_COUNT) return;
    const timer = window.setTimeout(finish, SHOT_MS);
    return () => window.clearTimeout(timer);
  }, [assetsReady, finish]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKeyDown);
    continueRef.current?.focus({ preventScroll: true });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finish]);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Day one: Gaz and Cat in the garage"
      className="day-one-intro"
      onClick={finish}
      onKeyDown={(event) => {
        if (event.key === 'Tab') {
          event.preventDefault();
          continueRef.current?.focus();
        }
      }}
      data-testid="day-one-intro"
    >
      <img
        src={asset('/art/garage-interior.webp')}
        alt=""
        aria-hidden="true"
        className="day-one-intro__backdrop"
        onLoad={markAssetReady}
        onError={markAssetReady}
      />
      <div className="day-one-intro__shade" aria-hidden="true" />
      <div className="day-one-intro__shot" aria-hidden="true">
        <img
          src={asset('/art/garage-interior.webp')}
          alt=""
          className="day-one-intro__plate"
          onLoad={markAssetReady}
          onError={markAssetReady}
        />
        <div className="day-one-intro__vignette" />
        <div className="day-one-intro__characters">
          <img
            src={asset('/art/characters/day-one-gaz.webp')}
            alt=""
            className="day-one-intro__character day-one-intro__gaz"
            onLoad={markAssetReady}
            onError={markAssetReady}
          />
          <img
            src={asset('/art/characters/day-one-cat.webp')}
            alt=""
            className="day-one-intro__character day-one-intro__cat"
            onLoad={markAssetReady}
            onError={markAssetReady}
          />
        </div>
        <p className="day-one-intro__day">DAY ONE</p>
        <p className="day-one-intro__names">GAZ <span aria-hidden="true">+</span> CAT</p>
      </div>
      <button
        ref={continueRef}
        type="button"
        className="day-one-intro__continue"
        onClick={(event) => {
          event.stopPropagation();
          finish();
        }}
      >
        Tap to continue
      </button>
    </section>
  );
}
