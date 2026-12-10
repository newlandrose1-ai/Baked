import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, FileCheck2, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { sfx } from './audio.ts';
import { playClearFolderSlide, playCrumple, playKatanaSlice, playStamp } from './effects.ts';
import { ResumeCard, Sacks, StarPip } from './ResumeCard.tsx';
import {
  VERDICT_LABEL,
  isExpensiveResume,
  isTopTenEfficiency,
} from './resumes.ts';
import { attachKeys, attachSwipe, resetTop } from './swipe.ts';
import type { Decision, Resume, ShiftReport } from './types.ts';
import { useShift } from './useShift.ts';
import { SHIFT_AP_COST, SHIFT_DURATION_MS, SHIFTS_PER_DAY } from '../../game/config.ts';
import { canStartShift, startShift } from '../../game/engine.ts';
import { store, useStore } from '../../game/store.ts';
import { Hud } from '../../components/Hud.tsx';
import { asset } from '../../lib/asset.ts';
import './hiring-pile.css';

/**
 * Hiring Pile game — ADAPTED from the v2 AI Studio build
 * (docs/incoming/hiring-pile-v2/hiring-pile_2_ivep.zip, 8 Dec 2026).
 *
 * v2's App.tsx was a full desk-world scene: folder start screen
 * with peek sheets, combo counter, desk recoil, katana slices on
 * fast tosses, holy-choir stamps for expensive resumes, the A4
 * sleeve for top-10%-efficiency keeps, sealed dossiers with a
 * pull-string cover. All of that is kept verbatim — it is the game
 * now, not a prototype.
 *
 * GAME ADAPTATIONS (what changed from v2's standalone App):
 * - The pile and the day come from the store, not from the hook's
 *   own factory: `initialPile: game.resumePile`,
 *   `initialDay: game.day`. The hook's `advanceDay` is never called
 *   in-game — the engine's `endDay` owns day transitions and tops
 *   the pile up (see src/game/engine.ts).
 * - The "+1d" test button and the report screen's "Next Day" button
 *   are GONE. Advancing days inside the minigame would bypass the
 *   engine's day transition (supply, wages, regular movement). Both
 *   are replaced by "Back to Garage".
 * - The folder does not open for free. Opening it charges the shift
 *   through the engine (`startShift`: SHIFT_AP_COST AP, one shift a
 *   day), and the folder button is disabled with the engine's reason
 *   when the shift is unavailable — same rule as the Desk button and
 *   the Recruit Location sheet, no free back-door.
 * - The shift length comes from config (SHIFT_DURATION_MS there
 *   matches the hook's own constant).
 *
 * It does not hire anyone itself — the finished report goes to the
 * parent via `onShiftEnd` (the App route settles it through
 * `engine.settleShift`: kept resumes onto the Desk, unreviewed
 * sheets back in the folder). Hiring happens on the Desk, via the
 * engine, not in the minigame.
 */
export default function HiringPileGame({
  onShiftEnd,
}: {
  onShiftEnd?: (report: ShiftReport) => void;
}) {
  const nav = useNavigate();
  const { game } = useStore();
  const {
    day,
    playedToday,
    phase,
    stack,
    totalInPile,
    kept,
    msLeft,
    report,
    start,
    decide,
  } = useShift({
    durationMs: SHIFT_DURATION_MS,
    stackSize: 5,
    initialDay: game.day,
    initialPile: game.resumePile,
    onShiftEnd,
  });

  const [soundOn, setSoundOn] = useState(sfx.enabled);
  const [unsealedIds, setUnsealedIds] = useState<Set<number>>(() => new Set());
  const [combo, setCombo] = useState(0);
  const [a4Flash, setA4Flash] = useState(false);
  const [denied, setDenied] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const deskRef = useRef<HTMLDivElement | null>(null);
  const topCardRef = useRef<HTMLElement | null>(null);
  const phaseRef = useRef(phase);
  const topResumeRef = useRef<Resume | undefined>(stack[0]);
  const comboRef = useRef(0);
  const lastDecideAtRef = useRef(0);
  const comboResetTimerRef = useRef<number | null>(null);
  const a4TimerRef = useRef<number | null>(null);

  phaseRef.current = phase;
  topResumeRef.current = stack[0];

  const triggerDeskRecoil = useCallback((kind: 'slam' | 'slice' | 'calm', intensity: number) => {
    const desk = deskRef.current;
    if (!desk) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    if (kind === 'calm') {
      desk.animate(
        [
          { transform: 'translateY(0px)' },
          { transform: 'translateY(-1.5px)' },
          { transform: 'translateY(0px)' },
        ],
        { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
      return;
    }

    const px = kind === 'slice' ? 4 : Math.min(6, 2 + intensity * 1.2);
    desk.animate(
      [
        { transform: 'translate(0px, 0px)' },
        { transform: `translate(${-px}px, ${px * 0.6}px)` },
        { transform: `translate(${px * 0.4}px, ${-px * 0.2}px)` },
        { transform: 'translate(0px, 0px)' },
      ],
      { duration: kind === 'slice' ? 170 : 140, easing: 'ease-out' },
    );
  }, []);

  const handleToggleSound = () => {
    const next = !soundOn;
    sfx.enabled = next;
    setSoundOn(next);
  };

  // The engine is the gate: one shift a day, SHIFT_AP_COST AP, and
  // a non-empty folder. The Desk button and the Recruit Location
  // sheet ask the same question before sending the player here.
  const gate = canStartShift(game);
  const canOpenFolder = !playedToday && totalInPile > 0 && gate.ok;
  const gateNote = !playedToday && totalInPile > 0 && !gate.ok ? gate.reason : null;

  const handleOpenFolder = () => {
    if (!canOpenFolder) return;
    // Charge the shift through the engine first — no free back-door.
    const charged = store.dispatch((g) => startShift(g));
    if (!charged.ok) {
      setDenied(charged.reason);
      return;
    }
    setDenied(null);
    sfx.unlock();
    setUnsealedIds(new Set());
    comboRef.current = 0;
    setCombo(0);
    start();
  };

  const handleUnseal = useCallback((id: number) => {
    setUnsealedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const handleDecide = useCallback(
    (dir: Decision) => {
      if (phaseRef.current !== 'play') return;
      const top = topCardRef.current;
      const stage = stageRef.current;
      const currentResume = topResumeRef.current;

      const now = performance.now();
      const fast = now - lastDecideAtRef.current < 950;
      const nextCombo = fast ? Math.min(9, comboRef.current + 1) : 1;
      comboRef.current = nextCombo;
      lastDecideAtRef.current = now;
      setCombo(nextCombo);

      if (comboResetTimerRef.current) window.clearTimeout(comboResetTimerRef.current);
      comboResetTimerRef.current = window.setTimeout(() => {
        comboRef.current = 0;
        setCombo(0);
      }, 1150);

      const intensity = nextCombo >= 5 ? 3 : nextCombo >= 3 ? 2 : 1;

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function' &&
        !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      ) {
        navigator.vibrate(dir === 'keep' ? (intensity >= 3 ? [8, 10, 6] : 7) : (intensity >= 3 ? [12, 8, 12] : 12));
      }

      if (top && stage) {
        if (dir === 'keep') {
          if (currentResume && isTopTenEfficiency(currentResume)) {
            playClearFolderSlide(top, stage);
            sfx.sleeveSlide();
            triggerDeskRecoil('calm', 1);
            setA4Flash(true);
            if (a4TimerRef.current) window.clearTimeout(a4TimerRef.current);
            a4TimerRef.current = window.setTimeout(() => setA4Flash(false), 680);
          } else if (currentResume && isExpensiveResume(currentResume)) {
            playStamp(top, stage, { expensive: true, intensity });
            sfx.holyChoir();
            sfx.keep(Math.max(1, intensity - 0.3));
            triggerDeskRecoil('slam', intensity);
          } else {
            playStamp(top, stage, { intensity });
            sfx.keep(intensity);
            triggerDeskRecoil('slam', intensity);
          }
        } else {
          const katanaChance = nextCombo >= 3 ? 0.22 : 0.14;
          if (Math.random() < katanaChance) {
            playKatanaSlice(top, stage);
            sfx.katanaSlice();
            triggerDeskRecoil('slice', intensity);
          } else {
            playCrumple(top, stage, intensity);
            sfx.toss(intensity);
            triggerDeskRecoil('slam', intensity);
          }
        }
      }
      decide(dir);
    },
    [decide, triggerDeskRecoil],
  );

  const inPlayScreen = phase === 'play' || phase === 'ending';

  useEffect(() => {
    if (!inPlayScreen || !stageRef.current) return;
    return attachSwipe({
      stage: stageRef.current,
      getTop: () => topCardRef.current,
      isActive: () => phaseRef.current === 'play',
      onDecide: handleDecide,
    });
  }, [inPlayScreen, handleDecide]);

  useEffect(() => {
    if (!inPlayScreen) return;
    return attachKeys(() => phaseRef.current === 'play', handleDecide);
  }, [inPlayScreen, handleDecide]);

  useEffect(() => {
    if (phase === 'ending' && topCardRef.current) {
      resetTop(topCardRef.current);
    }
    if (phase === 'start' || phase === 'report') {
      comboRef.current = 0;
      setCombo(0);
      window.scrollTo(0, 0);
    }
  }, [phase]);

  useEffect(() => {
    return () => {
      if (comboResetTimerRef.current) window.clearTimeout(comboResetTimerRef.current);
      if (a4TimerRef.current) window.clearTimeout(a4TimerRef.current);
    };
  }, []);

  const secs = Math.ceil(msLeft / 1000);
  const pct = Math.max(0, Math.min(100, (msLeft / SHIFT_DURATION_MS) * 100));
  const low = msLeft < 4000;
  const frenzyLevel = combo >= 5 ? 3 : combo >= 3 ? 2 : combo >= 2 ? 1 : 0;

  const peekCount = totalInPile === 0 ? 0 : Math.min(6, Math.max(2, Math.ceil(totalInPile / 3)));
  const a4StoredCount = Math.min(5, kept.length);

  return (
    <div className="hp-scene screen-frame">
      {!inPlayScreen && <Hud game={game} />}
      {/* Upper garage room visible over the back edge of the desk.
          The backdrop image is set here (not in hiring-pile.css) so
          asset() can prefix the served base path — a root-absolute
          url() in CSS 404s under the /Baked/ subpath on GitHub Pages.
          The dark gradient layer lives in the stylesheet; both layers
          are combined here. */}
      <div
        className="hp-room-backdrop"
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(19, 15, 16, 0.12) 0%, rgba(19, 15, 16, 0.28) 34%, rgba(19, 15, 16, 0.72) 100%), url(${asset('/art/garage-interior-2.webp')})`,
        }}
      />
      <div className="hp-ambient-glow" aria-hidden="true" />

      {/* Full-bleed workbench tabletop right in front of the seated player */}
      <div
        ref={deskRef}
        className="hp-desk-world"
        data-frenzy={frenzyLevel}
      >
        <div className="hp-desk-surface" aria-hidden="true">
          <div className="hp-desk-lip" />
          <div className="hp-desk-flour left" />
          <div className="hp-desk-flour right" />
          <div className="hp-speedlines" />
        </div>

        <main className="hp-game">
          {phase === 'start' && (
            <section className="hp-screen hp-start-screen">
              <div className="hp-top-minimal" style={{ justifyContent: 'flex-end' }}>
                {/* The Day lives in the Hud now — this row is just
                    the exits. */}
                <div className="hp-top-icons">
                  <button
                    type="button"
                    className="hp-icon-pill"
                    onClick={() => nav('/garage')}
                    aria-label="Back to the Garage"
                  >
                    ← Garage
                  </button>
                  <button
                    type="button"
                    className="hp-icon-pill"
                    onClick={handleToggleSound}
                    aria-label={soundOn ? 'Mute sound' : 'Enable sound'}
                    aria-pressed={soundOn}
                  >
                    {soundOn ? <Volume2 size={18} strokeWidth={2.2} /> : <VolumeX size={18} strokeWidth={2.2} />}
                  </button>
                </div>
              </div>

              <div className="hp-folder-stage">
                <button
                  type="button"
                  className="hp-folder-btn"
                  onClick={handleOpenFolder}
                  disabled={!canOpenFolder}
                  aria-label={
                    canOpenFolder
                      ? `Open folder — ${SHIFT_AP_COST} AP`
                      : (gateNote ?? 'Folder empty — refills tomorrow')
                  }
                >
                  <div className="hp-folder-back" aria-hidden="true">
                    <div className="hp-folder-tab" />
                  </div>

                  {Array.from({ length: peekCount }).map((_, idx) => {
                    const rot = (idx % 2 === 0 ? 1 : -1) * (1.2 + idx * 0.55);
                    return (
                      <div
                        key={idx}
                        className="hp-folder-peek"
                        aria-hidden="true"
                        style={
                          {
                            top: `${14 - idx * 3}px`,
                            backgroundColor: PEEK_COLORS[idx % PEEK_COLORS.length],
                            transform: `rotate(${rot}deg)`,
                            '--peek-rot': `${rot * 1.4}deg`,
                          } as React.CSSProperties
                        }
                      />
                    );
                  })}

                  <div className="hp-folder-front" aria-hidden="true">
                    <span className={`hp-folder-count${totalInPile === 0 ? ' empty' : ''}`}>
                      {totalInPile}
                    </span>
                    <div className="hp-folder-emblem">
                      <StarPip on />
                    </div>
                  </div>
                </button>
              </div>

              <p className="hp-folder-note" role="status">
                {canOpenFolder
                  ? `Open folder — ${SHIFT_AP_COST} AP · ${totalInPile} resumes`
                  : (denied ?? gateNote ?? 'Folder empty — refills tomorrow')}
              </p>
              <p className="mt-3 max-w-[20rem] text-center text-sm text-[#5d4a39]" aria-label="Swipe left to toss and right to keep. Pull the red string to open sealed dossiers.">
                ← Toss · Keep → · Pull sealed strings
              </p>
            </section>
          )}

          {inPlayScreen && (
            <section className="hp-screen hp-play-screen">
              <div className="hp-play-cues">
                {/* Mid-shift exit (8 Dec 2026 sweep): leaving
                    abandons the shift — the AP stays spent and any
                    keeps so far are never settled to the Desk
                    (engine's abandoned-shift rule). The timer
                    cleans itself up on unmount. */}
                <button
                  type="button"
                  className="hp-icon-pill"
                  onClick={() => nav('/garage')}
                  aria-label="Leave the shift and go back to the Garage"
                >
                  ← Garage
                </button>
                <span className={`hp-secs-quiet${low ? ' low' : ''}`} aria-label={`${secs} seconds left`}>
                  {secs}s
                </span>

                {combo >= 2 && (
                  <span className="hp-combo-tag" aria-live="polite">
                    ×{combo}
                  </span>
                )}

                <span className="hp-counts-quiet" aria-label={`${totalInPile} left, ${kept.length} kept`}>
                  <span>{totalInPile}</span>
                  <span aria-hidden="true">·</span>
                  <span className="kept">
                    <Check size={13} strokeWidth={2.6} />
                    {kept.length}
                  </span>
                </span>
              </div>

              <div className="hp-bar" aria-hidden="true">
                <i className={low ? 'low' : undefined} style={{ width: `${pct}%` }} />
              </div>
              <div className="hp-stage-deck">
                <div
                  className={`hp-desk-a4-prop${a4Flash ? ' is-receiving' : ''}`}
                  aria-hidden="true"
                >
                  <div className="hp-desk-a4-holes">
                    <span /><span /><span />
                  </div>
                  {Array.from({ length: a4StoredCount }).map((_, idx) => (
                    <div
                      key={idx}
                      className="hp-desk-a4-sheet"
                      style={{ transform: `translate(${idx * 1.5}px, ${-idx * 2}px) rotate(${idx * 0.8}deg)` }}
                    />
                  ))}
                  <div className="hp-desk-a4-gloss" />
                </div>

                <div ref={stageRef} className="hp-stage" role="group">
                  {stack.map((resume, depth) => (
                    <ResumeCard
                      key={resume.id}
                      resume={resume}
                      depth={depth}
                      tilt={tiltFor(resume.id)}
                      isUnsealed={unsealedIds.has(resume.id)}
                      onUnseal={handleUnseal}
                      ref={depth === 0 ? topCardRef : undefined}
                    />
                  ))}
                </div>
              </div>

              <div className="hp-actions">
                <button
                  type="button"
                  className="hp-btn toss"
                  onClick={() => handleDecide('toss')}
                  disabled={phase !== 'play'}
                  aria-label="Toss"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                  <span className="hp-btn-label">Toss</span>
                </button>
                <button
                  type="button"
                  className="hp-btn keep"
                  onClick={() => handleDecide('keep')}
                  disabled={phase !== 'play'}
                  aria-label="Keep"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                  <span className="hp-btn-label">Keep</span>
                </button>
              </div>
            </section>
          )}

          {phase === 'report' && report && (
            <section className="hp-screen">
              <div className="hp-report-card">
                <div className="hp-clipboard-clip" aria-hidden="true" />
                <div className="hp-rating">
                  <span className="big">{report.rating}</span>
                  <div className="hp-rating-meta">
                    <span className="ttl">{report.title}</span>
                    <span className="hp-rating-sub">
                      Day {report.day} · {report.pool.length} kept · {report.remaining} left
                    </span>
                  </div>
                </div>

                <ul className="hp-rlist">
                  {report.pool.length > 0 ? (
                    report.pool.map((d) => {
                      const top10 = isTopTenEfficiency(d);
                      const pricey = isExpensiveResume(d);
                      return (
                        <li className="hp-rrow" key={d.id}>
                          <span className="hp-r-name">
                            {d.name}
                            {top10 && (
                              <span className="hp-r-tag a4" title="Top 10% efficiency">
                                <FileCheck2 size={12} strokeWidth={2.3} /> A4
                              </span>
                            )}
                            {!top10 && pricey && (
                              <span className="hp-r-tag holy" title="High-ticket hire">
                                <Sparkles size={12} strokeWidth={2.3} /> $$$
                              </span>
                            )}
                          </span>
                          <span className={`hp-chip ${d.verdict}`}>{VERDICT_LABEL[d.verdict]}</span>
                          <div className="hp-r-nums">
                            <Sacks skill={d.skill} />
                            <span>${d.rate}/day</span>
                          </div>
                        </li>
                      );
                    })
                  ) : (
                    <li className="hp-rrow">
                      <span className="hp-r-name">Nobody made the cut.</span>
                    </li>
                  )}
                </ul>

                <button
                  type="button"
                  className="hp-replay-btn"
                  onClick={() => nav('/garage')}
                >
                  <span>Back to Garage</span>
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

function tiltFor(id: number): number {
  const step = ((id * 73) % 27) - 13; // -1.3deg to +1.3deg
  return Number((step / 10).toFixed(1));
}

const PEEK_COLORS = ['#ede3cf', '#dde4d4', '#dfd2b6', '#efe6d3', '#e4d6c2', '#e6e3d8'];
