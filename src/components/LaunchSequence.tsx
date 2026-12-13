import { useCallback, useEffect, useState } from 'react';
import LaunchStatic from './LaunchStatic.tsx';
import IntroVideo from './IntroVideo.tsx';
import { asset } from '../lib/asset.ts';

/**
 * App launch sequence — the opening flow, before the Menu.
 *
 * Order:
 *   1. TV static tuning beat — short, skippable
 *   2. Launch film — supplied portrait clip, skippable
 *   3. Garage ext — closed roller door, no title (`garage-hero.webp`)
 *   4. Garage ext logo — closed door with BAKED painted on it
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
 * Every step is tap-to-skip and auto-advances; the supplied launch film
 * runs for about 64 seconds before the still handoff. Users who prefer reduced motion skip the
 * sequence entirely. Returning players skip it too: App.tsx only runs it
 * when the save has no real progress (docs/OPEN-QUESTIONS.md #19,
 * resolved 8 Dec 2026) — a player with a bakery going lands
 * straight on the Menu.
 */
const STEPS = ['static', 'video', 'ext', 'logo'] as const;
type Step = (typeof STEPS)[number];

// Auto-advance time per still step (ms). The static and video steps run
// on their own media. Still cards are deliberately brief so launch
// hands control to the player quickly.
const STEP_MS: Record<Exclude<Step, 'static' | 'video'>, number> = {
  ext: 900,
  logo: 1000,
};

const STILL_SRC: Record<Exclude<Step, 'static' | 'video'>, { src: string; alt: string }> = {
  ext: { src: asset('/art/garage-hero.webp'), alt: 'Gaz’s garage, roller door closed' },
  logo: { src: asset('/art/garage-title.webp'), alt: 'Gaz’s garage with BAKED painted across the roller door' },
};

export default function LaunchSequence({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<Step>('video');

  const next = useCallback(() => {
    const i = STEPS.indexOf(step);
    if (i >= STEPS.length - 1) onDone();
    else setStep(STEPS[i + 1]);
  }, [onDone, step]);

  useEffect(() => {
    if (step === 'static' || step === 'video') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      next();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [next, step]);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    if (step === 'static' || step === 'video') return; // Media drives itself.
    const t = window.setTimeout(next, STEP_MS[step]);
    return () => window.clearTimeout(t);
  }, [next, step]);

  if (step === 'static') {
    return <LaunchStatic onDone={next} />;
  }

  if (step === 'video') {
    return <IntroVideo onDone={next} />;
  }

  const still = STILL_SRC[step];
  return (
    <button
      type="button"
      aria-label={`Skip: ${still.alt}`}
      onClick={next}
      className="launch-still-screen"
    >
      <img
        src={still.src}
        alt=""
        className="launch-media-frame launch-still-image fade-in"
      />
      <span className="launch-skip-prompt" aria-hidden="true">Tap to skip</span>
    </button>
  );
}
