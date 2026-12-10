import { useEffect, useCallback, useRef } from 'react';

interface UsePourInputOptions {
  enabled: boolean;
  canSubmit: boolean;
  onPourStart: (pressure: number) => void;
  onPressureChange: (pressure: number) => void;
  onPourStop: () => void;
  onSubmit: () => void;
}

/** Mouse pressure is usually a fixed browser value; treat it as neutral. */
export function resolvePointerPressure(pointerType: string, pressure: number): number {
  if (pointerType === 'mouse' || !Number.isFinite(pressure) || pressure <= 0) return 0.5;
  return Math.max(0, Math.min(1, pressure));
}

/**
 * Separated input handling hook for hold-to-pour (pointer + Spacebar)
 * and manual commit (Enter key / button).
 */
export function usePourInput({
  enabled,
  canSubmit,
  onPourStart,
  onPressureChange,
  onPourStop,
  onSubmit,
}: UsePourInputOptions) {
  const activePointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space') {
        e.preventDefault();
        onPourStart(0.5);
      } else if (e.code === 'Enter' && canSubmit) {
        e.preventDefault();
        onSubmit();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        onPourStop();
      }
    };

    const handleBlur = () => {
      onPourStop();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [enabled, canSubmit, onPourStart, onPourStop, onSubmit]);

  const pointerHandlers = {
    onPointerDown: useCallback(
      (e: React.PointerEvent) => {
        if (!enabled) return;
        e.preventDefault();
        // FIXED 8 Dec 2026 (visual-consistency sweep): the pour
        // used to stop the moment a finger slid off the button —
        // onPointerLeave fired mid-hold, and without touch-action
        // the browser could steal the touch for scrolling. A 4 s
        // hold on the tour gave 10.5 g once and ~85 g another time
        // on the old linear 42 g/s engine, purely from lost contact.
        // Pointer capture keeps the pour running until the finger
        // lifts (pointerup) or the touch is cancelled, wherever
        // it wanders; the button also gets touch-action: none.
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Capture can fail if the pointer is already gone; the
          // up/cancel handlers below still stop the pour.
        }
        activePointerIdRef.current = e.pointerId;
        onPourStart(resolvePointerPressure(e.pointerType, e.pressure));
      },
      [enabled, onPourStart]
    ),
    onPointerMove: useCallback((e: React.PointerEvent) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      onPressureChange(resolvePointerPressure(e.pointerType, e.pressure));
    }, [onPressureChange]),
    onPointerUp: useCallback((e: React.PointerEvent) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      activePointerIdRef.current = null;
      onPourStop();
    }, [onPourStop]),
    onPointerCancel: useCallback((e: React.PointerEvent) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      activePointerIdRef.current = null;
      onPourStop();
    }, [onPourStop]),
    onLostPointerCapture: useCallback((e: React.PointerEvent) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      activePointerIdRef.current = null;
      onPourStop();
    }, [onPourStop]),
  };

  return { pointerHandlers };
}
