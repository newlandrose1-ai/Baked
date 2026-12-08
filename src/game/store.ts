import { useEffect, useState } from 'react';
import {
  FLOUR_ORDER_PRICES,
  FLOUR_ORDER_WEIGHTS,
  locationById,
  MAX_AP,
  PILE_START,
  REGULARS,
  SALT_ORDER_PRICE,
  STARTING_FLOUR_GRAMS,
  STARTING_MONEY,
  STARTING_SALT_GRAMS,
} from './config.ts';
import type { KeptRecruit, Resume } from '../minigames/hiring-pile/types.ts';
import { createResumeFactory } from '../minigames/hiring-pile/resumes.ts';

/**
 * Game store — the vertical-slice state.
 *
 * This used to be a minimal stub (day, money, salt, flour, AP,
 * bakery name). The audit (docs/AUDIT.md) found the day loop could
 * not exist on it: no orders, no loyalty, no scouting, no workers,
 * no save. Those now live here. Everything is plain JSON data so
 * the whole state can be saved and loaded.
 *
 * Persistence: localStorage, key `baked-save-v1`. Saved on every
 * state change, loaded on startup. This is save format v1 — the
 * Menu's `.baked.json` download/upload is a separate, older format
 * and is not wired to this store yet (see docs/OPEN-QUESTIONS.md).
 */

export type OrderStatus = 'pending' | 'settled' | 'rejected';
export type OrderOutcome =
  | 'perfect'
  | 'in-band'
  | 'undercut'
  | 'overfilled'
  | 'under-accepted'
  | 'under-rejected'
  | null;

export interface Order {
  id: string;
  day: number;
  regularId: string;
  customerName: string;
  kind: 'flour' | 'salt';
  targetWeight: number;
  price: number;
  locationId: string;
  locationName: string;
  status: OrderStatus;
  deliveredGrams: number | null;
  revenue: number | null;
  outcome: OrderOutcome;
}

export interface Worker {
  id: number; // resume id
  name: string;
  skill: number; // 1–5
  rate: number; // $/day wage
  stationedAt: string | null; // location id, or null (unstationed)
}

export interface GameState {
  day: number;
  money: number;
  salt: number;
  flourGrams: number;
  ap: number;
  bakeryName: string;
  orders: Order[];
  loyalty: Record<string, number>;
  services: Record<string, number>;
  tells: Record<string, number>; // regular id -> tells unlocked (0–3)
  scouted: string[]; // location ids
  regularLocations: Record<string, string>; // regular id -> location id
  workers: Worker[];
  keptResumes: KeptRecruit[];
  daySummary: string[] | null;
  apSpentTotal: number; // cumulative AP spent — the checklist's "AP spent"
  speakerFound: boolean; // Hard Rubbish 01's speaker, rigged on the garage
  // Hiring Pile (8 Dec 2026, v2 merge): the resume folder. The pile
  // is engine state, not minigame state — unreviewed resumes survive
  // the shift and carry into tomorrow, and endDay tops it up.
  shiftsToday: number; // hiring shifts run today (limit: SHIFTS_PER_DAY)
  resumePile: Resume[]; // unreviewed resumes in the folder
  nextResumeId: number; // id counter so new resumes never collide with kept ones
}

/** Seed a fresh day-1 folder: PILE_START resumes, ids from 1. */
export function seedResumePile(): { pile: Resume[]; nextId: number } {
  const factory = createResumeFactory(1);
  const pile = Array.from({ length: PILE_START }, () => factory.next());
  return { pile, nextId: PILE_START + 1 };
}

/** One order per starting regular, per day. Flour weights rotate by
    day so the same regular does not always ask for the same loaf.
    `regularLocations` (when given) is where each regular is today —
    orders are placed at that location, not at their home. */
export function generateOrders(
  day: number,
  regularLocations?: Record<string, string>,
): Order[] {
  return REGULARS.map((regular, i) => {
    const targetWeight =
      regular.kind === 'flour'
        ? FLOUR_ORDER_WEIGHTS[(day + i) % FLOUR_ORDER_WEIGHTS.length]
        : 30;
    const price =
      regular.kind === 'flour'
        ? FLOUR_ORDER_PRICES[targetWeight]
        : SALT_ORDER_PRICE;
    const locationId = regularLocations?.[regular.id] ?? regular.homeLocationId;
    return {
      id: `d${day}-${regular.id}`,
      day,
      regularId: regular.id,
      customerName: regular.name,
      kind: regular.kind,
      targetWeight,
      price,
      locationId,
      locationName: locationById(locationId)?.name ?? locationId,
      status: 'pending' as OrderStatus,
      deliveredGrams: null,
      revenue: null,
      outcome: null,
    };
  });
}

const seed = seedResumePile();

export const initialGameState: GameState = {
  day: 1,
  money: STARTING_MONEY,
  salt: STARTING_SALT_GRAMS,
  flourGrams: STARTING_FLOUR_GRAMS,
  ap: MAX_AP,
  bakeryName: 'My Bakery',
  orders: generateOrders(1),
  loyalty: { wesley: 0, tony: 0, nigel: 0 },
  services: { wesley: 0, tony: 0, nigel: 0 },
  tells: { wesley: 0, tony: 0, nigel: 0 },
  scouted: [],
  regularLocations: {
    wesley: 'leopolds-bakery',
    tony: 'hard-rubbish-01',
    nigel: 'auto-farm',
  },
  workers: [],
  keptResumes: [],
  daySummary: null,
  apSpentTotal: 0,
  speakerFound: false,
  shiftsToday: 0,
  resumePile: seed.pile,
  nextResumeId: seed.nextId,
};

export type ActionResult =
  | { ok: true; message?: string; patch?: Partial<GameState> }
  | { ok: false; reason: string; patch?: Partial<GameState> };

export type GameAction = (game: GameState) => ActionResult;

const SAVE_KEY = 'baked-save-v1';

function loadSaved(): GameState | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    // Merge over the initial state so older saves still load if new
    // fields are added later.
    return { ...initialGameState, ...parsed };
  } catch {
    return null;
  }
}

const freshState = (): GameState => {
  // A reset deals a fresh folder — new resumes, not the same seven.
  const freshSeed = seedResumePile();
  return {
    ...initialGameState,
    orders: generateOrders(1),
    loyalty: { ...initialGameState.loyalty },
    services: { ...initialGameState.services },
    tells: { ...initialGameState.tells },
    regularLocations: { ...initialGameState.regularLocations },
    scouted: [],
    workers: [],
    keptResumes: [],
    apSpentTotal: 0,
    speakerFound: false,
    shiftsToday: 0,
    resumePile: freshSeed.pile,
    nextResumeId: freshSeed.nextId,
  };
};

let state: GameState = loadSaved() ?? freshState();
const listeners = new Set<() => void>();

function setState(next: GameState) {
  state = next;
  try {
    window.localStorage?.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable — the game still runs in memory.
  }
  listeners.forEach((l) => l());
}

export const store = {
  getState(): GameState {
    return state;
  },
  /** Run an action against the current state. If it returns a patch,
      merge it in, save, and notify subscribers. */
  dispatch(action: GameAction): ActionResult {
    const result = action(state);
    if (result.patch) setState({ ...state, ...result.patch });
    return result;
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Reset to a fresh day 1 and clear the save. */
  reset() {
    try {
      window.localStorage?.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    setState(freshState());
  },
};

export function useStore(): { game: GameState } {
  const [game, setGame] = useState<GameState>(state);
  useEffect(() => store.subscribe(() => setGame(store.getState())), []);
  return { game };
}
