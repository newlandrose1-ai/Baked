import { useEffect, useState } from 'react';
import { BAKE_TIMER_MS, SCOUT_AP } from './config.ts';

/**
 * The walkthrough is deliberately short. Each CTA performs the action it
 * names instead of advancing a passive slideshow. Gaz points to the market
 * and map; the Oven keeps its first-bake guidance beside the real controls.
 */
export type OnboardingTarget = 'inventory' | 'map' | 'oven';
export type FirstBakeGuidePhase = 'start' | 'complete';

export interface OnboardingStep {
  id: string;
  title: string;
  line: string;
  cta: string;
  target: OnboardingTarget;
}

export function firstBakeGuideLine(phase: FirstBakeGuidePhase): string {
  if (phase === 'start') {
    return `Choose an order and tap Start baking. Its ${BAKE_TIMER_MS / 1000}-second timer begins. When it ends, tap Complete bake to weigh the ingredients.`;
  }
  return 'When the timer reaches 00:00, tap Complete bake to weigh the ingredients.';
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
    line: `Choose a district, then a location and Scout it for ${SCOUT_AP} AP. Your first order is ready at the Oven, so scouting can wait.`,
    cta: 'Show me the map',
    target: 'map',
  },
  {
    id: 'first-order',
    title: 'Make your first bake',
    line: firstBakeGuideLine('start'),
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
