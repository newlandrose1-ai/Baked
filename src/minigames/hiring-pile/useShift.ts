import { useCallback, useEffect, useRef, useState } from 'react';
import type { Decision, Phase, Resume, ShiftReport } from './types';
import { buildReport, createResumeFactory } from './resumes';

export const SHIFT_DURATION_MS = 20000;
export const DAY_ONE_RESUMES = 7;
export const DAILY_NEW_MIN = 3;
export const DAILY_NEW_MAX = 5;

function randomDailyBatch(): number {
  return Math.floor(DAILY_NEW_MIN + Math.random() * (DAILY_NEW_MAX - DAILY_NEW_MIN + 1));
}

interface Options {
  durationMs?: number; // default 20 seconds
  stackSize?: number; // max sheets rendered at once in the pile, default 5
  initialDay?: number; // starting in-game day, default 1
  initialCount?: number; // starting resumes on Day 1, default 7
  // GAME ADAPTATION (8 Dec 2026, Hiring Pile v2 merge): the pile the
  // engine owns. When given, the hook sorts THESE sheets instead of
  // generating its own — the store is the single source of truth for
  // what is in the folder, and `advanceDay` (the standalone day
  // control) is never called in-game: the engine's `endDay` tops the
  // pile up. Omit it for standalone use.
  initialPile?: Resume[];
  onShiftEnd?: (report: ShiftReport) => void; // hand the recruit pool to the parent game
}

/**
 * Game state machine for a finite, day-accumulating resume pile:
 * - Day 1 starts with 7 resumes in the folder.
 * - Each in-game day grants 1 shift (20 seconds) to sort the current pile.
 * - Unreviewed resumes stay in the folder; every in-game day that passes adds 3-5 more.
 * - In the full Baked game, the parent game controls when days pass via advanceDay() / props.
 */
export function useShift({
  durationMs = SHIFT_DURATION_MS,
  stackSize = 5,
  initialDay = 1,
  initialCount = DAY_ONE_RESUMES,
  initialPile,
  onShiftEnd,
}: Options = {}) {
  const factoryRef = useRef(createResumeFactory());

  const [day, setDay] = useState<number>(initialDay);
  const [playedToday, setPlayedToday] = useState<boolean>(false);
  const [phase, setPhaseState] = useState<Phase>('start');
  const [pile, setPile] = useState<Resume[]>(() =>
    initialPile ? [...initialPile] : Array.from({ length: initialCount }, () => factoryRef.current.next()),
  );
  const [kept, setKept] = useState<Resume[]>([]);
  const [msLeft, setMsLeft] = useState(durationMs);
  const [report, setReport] = useState<ShiftReport | null>(null);

  // Refs mirror state so timers and event handlers never read stale values
  const dayRef = useRef<number>(initialDay);
  const phaseRef = useRef<Phase>('start');
  const pileRef = useRef<Resume[]>(pile);
  const keptRef = useRef<Resume[]>([]);
  const seenRef = useRef(0);
  const endAtRef = useRef(0);
  const pausedLeftRef = useRef<number | null>(null);
  const onEndRef = useRef(onShiftEnd);
  onEndRef.current = onShiftEnd;

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  /** Start today's 20-second shift on the current finite pile (once per in-game day). */
  const start = useCallback(() => {
    if (pileRef.current.length === 0) return;
    keptRef.current = [];
    seenRef.current = 0;
    pausedLeftRef.current = null;
    setKept([]);
    setReport(null);
    setMsLeft(durationMs);
    setPlayedToday(true);
    endAtRef.current = performance.now() + durationMs;
    setPhase('play');
  }, [durationMs, setPhase]);

  /**
   * Advance in-game days. Each day adds 3-5 new resumes onto whatever was left
   * in the folder and unlocks today's 20s shift.
   * NOTE: In the full Baked game, the parent game calls/triggers this when a day rolls over.
   */
  const advanceDay = useCallback(
    (days = 1) => {
      if (phaseRef.current === 'play' || phaseRef.current === 'ending') return;
      const steps = Math.max(1, Math.floor(days));
      let addedCount = 0;
      for (let i = 0; i < steps; i++) {
        addedCount += randomDailyBatch();
      }
      const incoming = Array.from({ length: addedCount }, () => factoryRef.current.next());
      const nextPile = [...pileRef.current, ...incoming];
      pileRef.current = nextPile;
      dayRef.current += steps;

      setPile(nextPile);
      setDay(dayRef.current);
      setPlayedToday(false);
      setReport(null);
      setPhase('start');
    },
    [setPhase],
  );

  // 20-second countdown clock
  useEffect(() => {
    if (phase !== 'play') return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const left = Math.max(0, endAtRef.current - performance.now());
      setMsLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
        setPhase('ending');
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [phase, setPhase]);

  // Short pause so exit effects finish, then build today's report
  useEffect(() => {
    if (phase !== 'ending') return;
    const id = window.setTimeout(() => {
      const r = buildReport(
        keptRef.current,
        seenRef.current,
        dayRef.current,
        pileRef.current.length,
      );
      // GAME ADAPTATION: hand the actual remaining sheets back so
      // the engine can persist the pile (see types.ts).
      r.remainingPile = [...pileRef.current];
      setReport(r);
      setPhase('report');
      onEndRef.current?.(r);
    }, 600);
    return () => window.clearTimeout(id);
  }, [phase, setPhase]);

  // Pause clock while tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      if (phaseRef.current !== 'play') return;
      if (document.hidden) {
        pausedLeftRef.current = endAtRef.current - performance.now();
      } else if (pausedLeftRef.current !== null) {
        endAtRef.current = performance.now() + pausedLeftRef.current;
        pausedLeftRef.current = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  /** Decide top card in the finite pile; never refills mid-shift. Ends early if pile hits 0. */
  const decide = useCallback(
    (d: Decision) => {
      if (phaseRef.current !== 'play') return;
      const top = pileRef.current[0];
      if (!top) return;

      seenRef.current += 1;
      if (d === 'keep') {
        keptRef.current = [...keptRef.current, top];
        setKept(keptRef.current);
      }

      const rest = pileRef.current.slice(1);
      pileRef.current = rest;
      setPile(rest);

      if (rest.length === 0) {
        setPhase('ending');
      }
    },
    [setPhase],
  );

  const visibleStack = pile.slice(0, stackSize);

  return {
    day,
    playedToday,
    phase,
    stack: visibleStack,
    totalInPile: pile.length,
    kept,
    msLeft,
    report,
    start,
    advanceDay,
    decide,
  };
}
