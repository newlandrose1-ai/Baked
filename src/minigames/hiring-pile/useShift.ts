import { useCallback, useEffect, useRef, useState } from 'react';
import type { Decision, Phase, Resume, ShiftReport } from './types';
import { buildReport, createResumeFactory } from './resumes';

interface Options {
  durationMs?: number; // default 10 seconds
  stackSize?: number; // sheets visible in the pile, default 5
  onShiftEnd?: (report: ShiftReport) => void; // hand the recruit pool to the parent game
}

/**
 * Game state machine: start -> play (10s) -> ending (600ms so exit effects finish) -> report.
 * stack[0] is the top resume. Call decide() AFTER playing the effect and sound for the top card.
 */
export function useShift({ durationMs = 10000, stackSize = 5, onShiftEnd }: Options = {}) {
  const [phase, setPhaseState] = useState<Phase>('start');
  const [stack, setStack] = useState<Resume[]>([]);
  const [kept, setKept] = useState<Resume[]>([]);
  const [msLeft, setMsLeft] = useState(durationMs);
  const [report, setReport] = useState<ShiftReport | null>(null);

  // refs mirror the state so timers and event handlers never read stale values
  const phaseRef = useRef<Phase>('start');
  const stackRef = useRef<Resume[]>([]);
  const keptRef = useRef<Resume[]>([]);
  const seenRef = useRef(0);
  const factoryRef = useRef(createResumeFactory());
  const endAtRef = useRef(0);
  const pausedLeftRef = useRef<number | null>(null);
  const onEndRef = useRef(onShiftEnd);
  onEndRef.current = onShiftEnd;

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  const start = useCallback(() => {
    factoryRef.current = createResumeFactory();
    stackRef.current = Array.from({ length: stackSize }, () => factoryRef.current.next());
    keptRef.current = [];
    seenRef.current = 0;
    pausedLeftRef.current = null;
    setStack(stackRef.current);
    setKept([]);
    setReport(null);
    setMsLeft(durationMs);
    endAtRef.current = performance.now() + durationMs;
    setPhase('play');
  }, [durationMs, stackSize, setPhase]);

  // the clock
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

  // short pause so the last effects can finish, then the report
  useEffect(() => {
    if (phase !== 'ending') return;
    const id = window.setTimeout(() => {
      const r = buildReport(keptRef.current, seenRef.current);
      setReport(r);
      setPhase('report');
      onEndRef.current?.(r);
    }, 600);
    return () => window.clearTimeout(id);
  }, [phase, setPhase]);

  // pause the clock while the tab is hidden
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

  const decide = useCallback((d: Decision) => {
    if (phaseRef.current !== 'play') return;
    const top = stackRef.current[0];
    if (!top) return;
    seenRef.current += 1;
    if (d === 'keep') {
      keptRef.current = [...keptRef.current, top];
      setKept(keptRef.current);
    }
    stackRef.current = [...stackRef.current.slice(1), factoryRef.current.next()];
    setStack(stackRef.current);
  }, []);

  return { phase, stack, kept, msLeft, report, start, decide };
}
