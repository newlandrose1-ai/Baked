import { useEffect, useState } from 'react';
import IntroVideo from './IntroVideo.tsx';

/**
 * App launch sequence — the opening flow, before the Menu/Garage.
 *
 * Order (Hamish, 8 Dec 2026), matching bible §11:
 *   1. Intro video (Grey.Filter) — IntroVideo, 6 s, skippable
 *   2. Garage ext — closed roller door, no title (`garage-hero.webp`)
 *   3. Garage ext logo — closed door with BAKED painted on it
 *      (`garage-title.webp`)
 *   4. Garage open transition VFX — the closed door lifts like a
 *      roller door to reveal the open garage beneath. There is no
 *      supplied video of the door opening, so this is a CSS lift
 *      built from the two stills we have (title shot on top,
 *      open-garage shot underneath). If a real door-opening clip
 *      arrives, swap this step for it.
 *   5. Garage interior — the open garage (`garage-interior.webp`)
 *   6. Onboarding — the sequence ends here; the caller navigates to
 *      the Garage, where GarageScreen's onboarding walkthrough
 *      (inventory, then map) is already waiting.
 *
 * Every step is tap-to-skip and auto-advances; the whole thing is
 * at most ~15 s. Users who prefer reduced motion skip the sequence
 * entirely. It plays on every app launch for now — there is no save
 * system yet, so there is no "returning player" state to skip it
 * for. That is an open decision (docs/OPEN-QUESTIONS.md).
 */
const STEPS = ['video', 'ext', 'logo', 'open', 'interior'] as const;
type Step = (typeof STEPS)[number];

// Auto-advance time per still step (ms). The video step runs on the
// video itself (6 s) and the door-lift step on its animation (1.6 s).
const STEP_MS: Record<Exclude<Step, 'video' | 'open'>, number> = {
  ext: 2200,
  logo: 2500,
  interior: 2200,
};

const STILL_SRC: Record<Exclude<Step, 'video' | 'open'>, { src: string; alt: string }> = {
  ext: { src: '/art/garage-hero.webp', alt: 'Gaz’s garage, roller door closed' },
  logo: { src: '/art/garage-title.webp', alt: 'Gaz’s garage with BAKED painted across the roller door' },
  interior: { src: '/art/garage-interior.webp', alt: 'Gaz’s garage, door open' },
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
    const ms = step === 'open' ? 1700 : STEP_MS[step as keyof typeof STEP_MS];
    const t = window.setTimeout(next, ms);
    return () => window.clearTimeout(t);
    // `next` changes identity every render; depending on `step` only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  if (step === 'video') {
    return <IntroVideo onDone={next} />;
  }

  if (step === 'open') {
    return (
      <div
        role="button"
        aria-label="Skip: garage door opening"
        onClick={next}
        style={{ position: 'fixed', inset: 0, zIndex: 200, background: '#000', cursor: 'pointer', overflow: 'hidden' }}
      >
        {/* Open garage underneath… */}
        <img
          src="/art/garage-interior.webp"
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
        {/* …closed door on top, lifting away like a roller door. */}
        <img
          src="/art/garage-title.webp"
          alt="The garage roller door lifting open"
          className="door-lift"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
    );
  }

  const still = STILL_SRC[step as keyof typeof STILL_SRC];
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
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
      <p style={{ position: 'absolute', bottom: '1rem', right: '1.25rem', margin: 0, color: '#f4efe6', opacity: 0.7, fontSize: '0.85rem' }}>
        Tap to skip
      </p>
    </div>
  );
}
