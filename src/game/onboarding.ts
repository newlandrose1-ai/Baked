import { useEffect, useState } from 'react';

/**
 * Onboarding — STUB.
 *
 * GarageScreen.tsx arrived referencing this module, but it was NOT
 * in the uploads. The steps below are a minimal draft matching what
 * the screen actually renders (inventory, then map) and the bible's
 * division of labour (Gaz teaches the map; Cat teaches the first
 * minigame). They are not the Abacus build's onboarding copy.
 * Replace with the real steps when that module is supplied.
 */
export type OnboardingTarget = 'inventory' | 'map' | 'cat';

export interface OnboardingStep {
  id: string;
  title: string;
  line: string;
  cta: string;
  target: OnboardingTarget;
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to the garage',
    line: "This is Gaz's garage — the war table. Stock's at the market stalls, the road out is the radio hill.",
    cta: 'Show me the stock',
    target: 'inventory',
  },
  {
    id: 'map',
    title: 'Head to the map',
    line: 'Customers are out in the suburbs. Scout the map to find them.',
    cta: 'Got it',
    target: 'map',
  },
];

export interface OnboardingState {
  step: number;
  done: boolean;
}

export const CAT_TIPS: string[] = [
  'Salt comes in whole pieces — no pouring, no fractions.',
  'Over-giving still sells, but the extra ingredients come out of your profit.',
  'Serve a customer three days running and they may become a regular.',
];

export function currentStep(state: OnboardingState): OnboardingStep | null {
  if (state.done || state.step >= ONBOARDING_STEPS.length) return null;
  return ONBOARDING_STEPS[state.step];
}

export function advanceOnboarding(state: OnboardingState): OnboardingState {
  const next = state.step + 1;
  return { step: next, done: next >= ONBOARDING_STEPS.length };
}

export function skipOnboarding(): OnboardingState {
  return { step: ONBOARDING_STEPS.length, done: true };
}

export function setOnboarding(next: OnboardingState): void {
  onboardingState = next;
  onboardingListeners.forEach((l) => l());
}

let onboardingState: OnboardingState = { step: 0, done: false };
const onboardingListeners = new Set<() => void>();

export function useOnboarding(): OnboardingState {
  const [s, setS] = useState<OnboardingState>(onboardingState);
  useEffect(() => {
    const l = () => setS(onboardingState);
    onboardingListeners.add(l);
    return () => {
      onboardingListeners.delete(l);
    };
  }, []);
  return s;
}

export function nextTipIndex(current: number | null): number {
  if (current === null) return 0;
  return (current + 1) % CAT_TIPS.length;
}
