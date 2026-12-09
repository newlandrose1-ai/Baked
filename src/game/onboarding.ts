import { useEffect, useState } from 'react';

/**
 * The walkthrough is deliberately short. Each CTA performs the action it
 * names instead of advancing a passive slideshow. Gaz points to the map and
 * stock; the Oven becomes the handoff into the first playable order.
 */
export type OnboardingTarget = 'inventory' | 'map' | 'oven';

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
    line: "This is Gaz's garage — the war table. Open the market stalls to check the ingredients you can buy.",
    cta: 'Open the market',
    target: 'inventory',
  },
  {
    id: 'map',
    title: 'Head to the map',
    line: 'Customers are out in the suburbs. Open the radio hill when you want to scout a location.',
    cta: 'Show me the map',
    target: 'map',
  },
  {
    id: 'first-order',
    title: 'Make the first delivery',
    line: "The Oven holds today's orders. Pick Bake it to weigh a customer's flour or salt, then End Day when you are done.",
    cta: 'Open the Oven',
    target: 'oven',
  },
];

export interface OnboardingState {
  step: number;
  done: boolean;
}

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
