import { useEffect, useState } from 'react';
import IntroVideo from './IntroVideo.tsx';
import { asset } from '../lib/asset.ts';

/**
 * App launch sequence — the opening flow, before the Menu.
 *
 * Order (Hamish, 8 Dec 2026), matching bible §11:
 *   1. Intro video (Grey.Filter) — IntroVideo, 6 s, skippable
 *   2. Garage ext — closed roller door, no title (`garage-hero.webp`)
 *   3. Garage ext logo — closed door with BAKED painted on it
 *      (`garage-title.webp`)
 *   → then the Menu, which IS the closed-garage title scene: the
 *     garage exterior is the way in, and tapping it plays the
 *     garage-door-open transition (GarageDoorTransition) into the
 *     Garage interior. See docs/ARCHITECTURE.md ("Opening flow").
 *
 * The door lift used to play here as step 4 (with the interior as
 * step 5), auto-played on every launch. That was cut 8 Dec 2026:
 * the door opening is the player's own move now, on the Menu —
 * the launch shows the closed door and hands over, instead of
 * opening it and then dropping the player back at a closed door.
 * The lift itself lives in GarageDoorTransition.tsx, reused by
 * the Menu — there is still no supplied door-opening clip; if one
 * arrives, swap that component for it.
 *
 * Every step is tap-to-skip and auto-advances; the whole thing is
 * at most ~11 s. Users who prefer reduced motion skip the sequence
 * entirely. Returning players skip it too: App.tsx only runs it
 * when the save has no real progress (docs/OPEN-QUESTIONS.md #19,
 * resolved 8 Dec 2026) — a player with a bakery going lands
 * straight on the Menu.
 */
const STEPS = ['video', 'ext', 'logo'] as const;
type Step = (typeof STEPS)[number];

// Auto-advance time per still step (ms). The video step runs on the
// video itself (6 s). Still cards are deliberately brief so launch
// hands control to the player quickly.
const STEP_MS: Record<Exclude<Step, 'video'>, number> = {
  ext: 900,
  logo: 1000,
};

const STILL_SRC: Record<Exclude<Step, 'video'>, { src: string; alt: string }> = {
  ext: { src: asset('/art/garage-hero.webp'), alt: 'Gaz’s garage, roller door closed' },
  logo: { src: asset('/art/garage-title.webp'), alt: 'Gaz’s garage with BAKED painted across the roller door' },
};

export default function LaunchSequence({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<Step>('video');

  const next = () => {
    const i = STEPS.indexOf(step);
    if (i >= STEPS.length - 1) onDone();
    else setStep(STEPS[i + 1]);
  };

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    if (step === 'video') return; // IntroVideo drives itself.
    const t = window.setTimeout(next, STEP_MS[step]);
    return () => window.clearTimeout(t);
    // `next` changes identity every render; depending on `step` only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  if (step === 'video') {
    return <IntroVideo onDone={next} />;
  }

  const still = STILL_SRC[step];
  return (
    <div
      role="button"
      aria-label={`Skip: ${still.alt}`}
      onClick={next}
      style={{ position: 'fixed', inset: 0, zIndex: 200, background: '#000', cursor: 'pointer' }}
    >
      <img
        src={still.src}
        alt={still.alt}
        className="fade-in"
        // 9 Dec 2026 mobile-format pass: the logo step is the
        // closed door with BAKED painted on it — `cover` cropped
        // it to "AK" on phones, the same bug the Menu just fixed
        // (index.css .menu-door-img). The logo letterboxes
        // (contain) on the black background; the plain `ext`
        // step has no painted text, so it keeps `cover`.
        style={{ width: '100%', height: '100%', objectFit: step === 'logo' ? 'contain' : 'cover' }}
      />
      {/* 9 Dec 2026 mobile-format pass: the skip label sat in the
          home-indicator zone (16 px offset vs a ~34 px inset). */}
      <p style={{ position: 'absolute', bottom: 'max(1rem, env(safe-area-inset-bottom))', right: 'max(1.25rem, env(safe-area-inset-right))', margin: 0, color: '#f4efe6', opacity: 0.85, fontSize: '0.85rem' }}>
        Tap to skip
      </p>
    </div>
  );
}
