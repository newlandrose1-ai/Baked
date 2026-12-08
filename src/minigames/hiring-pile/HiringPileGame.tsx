import { useEffect, useRef, useState } from 'react';
import { sfx } from './audio.ts';
import { playCrumple, playStamp } from './effects.ts';
import { ResumeCard, Sacks } from './ResumeCard.tsx';
import { attachKeys, attachSwipe } from './swipe.ts';
import type { Decision, ShiftReport } from './types.ts';
import { useShift } from './useShift.ts';
import { VERDICT_LABEL } from './resumes.ts';
import './hiring-pile.css';

/**
 * Hiring Pile game — NEW, built from the build kit.
 *
 * The kit (docs/incoming/hiring-pile/Hiring_Pile_Build_Kit.md) supplied
 * the game logic as starter files (types, resumes, audio, effects,
 * swipe, useShift, ResumeCard, hiring-pile.css) and a working
 * single-file reference (reference.html), but no App.tsx. This file
 * is that missing App, assembled exactly as the kit instructs:
 * start -> play (10 s) -> report, `handleDecide` plays the effect
 * and sound on a clone of the top card BEFORE calling `decide()`,
 * and the finished pool is handed to the parent via `onShiftEnd`.
 *
 * It does not hire anyone itself — the parent game owns the kept
 * pool. That is the integration point with the Desk / recruitment
 * system in the bible (§9).
 */
export default function HiringPileGame({
  onShiftEnd,
}: {
  onShiftEnd?: (report: ShiftReport) => void;
}) {
  const { phase, stack, kept, msLeft, report, start, decide } = useShift({
    onShiftEnd,
  });
  const [soundOn, setSoundOn] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);
  const topCardRef = useRef<HTMLElement | null>(null);

  const handleDecide = (dir: Decision) => {
    const top = topCardRef.current;
    const stage = stageRef.current;
    if (!top || !stage) return;
    // Effect clones the card before React removes it — order matters.
    if (dir === 'keep') {
      playStamp(top, stage);
      sfx.keep();
    } else {
      playCrumple(top, stage);
      sfx.toss();
    }
    decide(dir);
  };

  useEffect(() => {
    if (phase !== 'play') return;
    const stage = stageRef.current;
    if (!stage) return;
    const cleanupSwipe = attachSwipe({
      stage,
      getTop: () => topCardRef.current,
      isActive: () => phase === 'play',
      onDecide: handleDecide,
    });
    const cleanupKeys = attachKeys(() => phase === 'play', handleDecide);
    return () => {
      cleanupSwipe();
      cleanupKeys();
    };
    // handleDecide is intentionally not a dep: it reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const secs = Math.ceil(msLeft / 1000);

  if (phase === 'start') {
    return (
      <main className="game">
        <section className="screen">
          <h1>Hiring Pile</h1>
          <p className="lede">
            Ten seconds. Swipe right on people worth their day rate, left on
            the rest. Whoever you keep is who you&apos;re left with.
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => {
              sfx.unlock();
              start();
            }}
          >
            Start
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              sfx.enabled = next;
            }}
          >
            Sound {soundOn ? 'on' : 'off'}
          </button>
        </section>
      </main>
    );
  }

  if (phase === 'report' && report) {
    return (
      <main className="game">
        <section className="screen">
          <div className="rating">
            <span className="big">{report.rating}</span>
            <span className="ttl">{report.title}</span>
          </div>
          <ul className="rlist">
            {report.pool.map((r) => (
              <li key={r.id} className="rrow">
                <span className="r-name">{r.name}</span>
                <span className={`hp-chip ${r.verdict}`}>{VERDICT_LABEL[r.verdict]}</span>
                <span className="r-nums">
                  <Sacks skill={r.skill} />
                  <span>
                    ${r.rate}
                    /day
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {report.pool.length === 0 && <p>Kept nobody this shift.</p>}
          <div className="cta">
            <button type="button" className="primary" onClick={start}>
              Run another shift
            </button>
          </div>
        </section>
      </main>
    );
  }

  // play (and the brief 'ending' phase, which reuses the play screen)
  return (
    <main className="game">
      <section className="screen">
        <div className="top">
          <span id="secs">{secs}</span>
          <span id="kept">{kept.length} kept</span>
        </div>
        <div className="bar" aria-hidden="true">
          <i style={{ width: `${(msLeft / 10000) * 100}%` }} />
        </div>
        <div id="stage" className="stage" ref={stageRef} role="group" aria-label="Resume pile">
          {stack.map((resume, i) => (
            <ResumeCard
              key={resume.id}
              ref={i === 0 ? topCardRef : undefined}
              resume={resume}
              depth={i}
              tilt={(((resume.id * 37) % 26) - 13) / 10}
            />
          ))}
        </div>
        <div className="actions">
          <button type="button" className="btn toss" aria-label="Toss" onClick={() => handleDecide('toss')}>
            ✕
          </button>
          <button type="button" className="btn keep" aria-label="Keep" onClick={() => handleDecide('keep')}>
            ✓
          </button>
        </div>
      </section>
    </main>
  );
}
