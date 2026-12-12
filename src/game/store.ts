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
import type { RubbishFindId } from './config.ts';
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
 * raw GameState JSON. The Menu's `.baked.json` download/upload is
 * wired to this same state (docs/OPEN-QUESTIONS.md #10, resolved
 * 8 Dec 2026): the file wraps this state in a versioned envelope,
 * so the file and localStorage always carry the same shape.
 *
 * A save that cannot be parsed, or whose shape is wrong, is
 * treated as corrupt and the game resets cleanly to a fresh day 1
 * instead of crashing or loading a half-broken state. Saves are
 * only days old — this game has existed for a day — so a strict
 * shape check is honest: a save that fails it is corrupt or from
 * an incompatible build, not a precious old file.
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
  /** Wesley Tell 1 second opportunity (HANDOVER §13.1): a bonus
      order granted by the 30% proc. It costs 0 AP to serve and is
      settled independently of the order that spawned it. */
  bonus?: boolean;
}

/**
 * Ledger entry (HANDOVER §18, 9 Dec 2026 audit). Every economic
 * or state-changing event writes one: the before/after pair for
 * each of cash, flour, salt, AP, loyalty (of `customerId`, when
 * the event touches a customer) and heat, so any change is
 * auditable from the entry alone. `note` is the human line; the
 * Desk shows the recent entries. Product ID and result-payload
 * reference are not applicable: the slice is bake-to-order with
 * no product inventory (see docs/AUDIT-VERTICAL-SLICE-2026-12-09.md),
 * and the settled order's id + `outcome` is the payload reference.
 */
export type LedgerEventType =
  | 'day-start'
  | 'day-end'
  | 'buy'
  | 'settle'
  | 'rejected'
  | 'scout'
  | 'rest'
  | 'hire'
  | 'shift'
  | 'inspection'
  | 'missed-regular';

export interface LedgerEntry {
  id: string;
  day: number;
  seq: number;
  type: LedgerEventType;
  customerId?: string;
  orderId?: string;
  locationId?: string;
  workerId?: number;
  outcome?: string;
  note: string;
  moneyBefore: number;
  moneyAfter: number;
  flourBefore: number;
  flourAfter: number;
  saltBefore: number;
  saltAfter: number;
  apBefore: number;
  apAfter: number;
  loyaltyBefore: number;
  loyaltyAfter: number;
  heatBefore: number;
  heatAfter: number;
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
  rubbishFinds: RubbishFindId[]; // Useful hard-rubbish finds; legacy speaker flag is migrated on load
  // Hiring Pile (8 Dec 2026, v2 merge): the resume folder. The pile
  // is engine state, not minigame state — unreviewed resumes survive
  // the shift and carry into tomorrow, and endDay tops it up.
  shiftsToday: number; // hiring shifts run today (limit: SHIFTS_PER_DAY)
  resumePile: Resume[]; // unreviewed resumes in the folder
  nextResumeId: number; // id counter so new resumes never collide with kept ones
  /** Heat (HANDOVER §14): pressure from sales, scouting and missed
      regulars; bled off by rest and the day transition. 0–∞ in the
      state, clamped at 0 on every change; 30+ risks inspection. */
  heat: number;
  /** Ledger (HANDOVER §18): one entry per economic or
      state-changing event, newest last. */
  ledger: LedgerEntry[];
  seenCustomerReveals: string[]; // regular ids whose first-contact intro has played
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
      bonus: false,
    };
  });
}

/** The Day 1 opening entry: the ledger starts with the starting
    kit on record, so the first day is auditable from entry one. */
export function dayStartLedgerEntry(): LedgerEntry {
  return {
    id: 'd1-1',
    day: 1,
    seq: 1,
    type: 'day-start',
    note: 'Day 1 begins — $50, 12.5 kg flour, 30 g salt, 6 AP.',
    moneyBefore: STARTING_MONEY,
    moneyAfter: STARTING_MONEY,
    flourBefore: STARTING_FLOUR_GRAMS,
    flourAfter: STARTING_FLOUR_GRAMS,
    saltBefore: STARTING_SALT_GRAMS,
    saltAfter: STARTING_SALT_GRAMS,
    apBefore: MAX_AP,
    apAfter: MAX_AP,
    loyaltyBefore: 0,
    loyaltyAfter: 0,
    heatBefore: 0,
    heatAfter: 0,
  };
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
  rubbishFinds: [],
  shiftsToday: 0,
  resumePile: seed.pile,
  nextResumeId: seed.nextId,
  heat: 0,
  ledger: [dayStartLedgerEntry()],
  seenCustomerReveals: [],
};

export type ActionResult =
  | { ok: true; message?: string; patch?: Partial<GameState> }
  | { ok: false; reason: string; patch?: Partial<GameState> };

export type GameAction = (game: GameState) => ActionResult;

const SAVE_KEY = 'baked-save-v1';

// --- Save validation (slice tightening, 8 Dec 2026) ---
// Strict shape check for a stored GameState. Required fields must be
// present and the right type; specifically migrated fields may be
// absent and are normalized by the loaders below. Element checks
// cover the arrays the screens lean on (orders, workers, resumes).
// A save that fails any required check is corrupt or incompatible.

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function isValidGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  const g = value;
  if (!Number.isInteger(g.day) || (g.day as number) < 1) return false;
  if (
    !isFiniteNumber(g.money) ||
    !isFiniteNumber(g.salt) ||
    !isFiniteNumber(g.flourGrams) ||
    !isFiniteNumber(g.ap) ||
    !isFiniteNumber(g.apSpentTotal)
  ) {
    return false;
  }
  // Heat and ledger arrived with the 9 Dec 2026 vertical-slice
  // audit: a save from before then has neither. They are optional
  // here and normalised to 0 / [] by the loaders below, so an old
  // save still loads instead of being thrown away as corrupt.
  if (g.heat !== undefined && !isFiniteNumber(g.heat)) return false;
  if (g.ledger !== undefined && !Array.isArray(g.ledger)) return false;
  if (typeof g.bakeryName !== 'string') return false;
  if (!Array.isArray(g.orders) || !Array.isArray(g.scouted)) return false;
  if (!Array.isArray(g.workers) || !Array.isArray(g.keptResumes)) return false;
  if (!Array.isArray(g.resumePile)) return false;
  if (
    !isRecord(g.loyalty) ||
    !isRecord(g.services) ||
    !isRecord(g.tells) ||
    !isRecord(g.regularLocations)
  ) {
    return false;
  }
  if (!(g.daySummary === null || Array.isArray(g.daySummary))) return false;
  if (typeof g.speakerFound !== 'boolean') return false;
  if (g.rubbishFinds !== undefined && (!Array.isArray(g.rubbishFinds) || !g.rubbishFinds.every((id) => id === 'speaker' || id === 'scale'))) return false;
  if (g.seenCustomerReveals !== undefined && (!Array.isArray(g.seenCustomerReveals) || !g.seenCustomerReveals.every((id) => typeof id === 'string'))) return false;
  if (!Number.isInteger(g.shiftsToday) || !Number.isInteger(g.nextResumeId)) {
    return false;
  }
  // Element checks — the screens index into these directly.
  const ordersOk = (g.orders as unknown[]).every(
    (o) =>
      isRecord(o) &&
      typeof o.id === 'string' &&
      typeof o.status === 'string' &&
      isFiniteNumber(o.targetWeight),
  );
  if (!ordersOk) return false;
  const workersOk = (g.workers as unknown[]).every(
    (w) => isRecord(w) && Number.isInteger(w.id),
  );
  if (!workersOk) return false;
  const resumesOk = (g.resumePile as unknown[]).every(
    (r) => isRecord(r) && Number.isInteger(r.id),
  );
  if (!resumesOk) return false;
  const keptOk = (g.keptResumes as unknown[]).every(
    (r) => isRecord(r) && Number.isInteger(r.id),
  );
  if (!keptOk) return false;
  return true;
}

/** Parse a stored save string (localStorage or a file's game
    payload). Returns the state merged over the fresh defaults, or
    null when the text is corrupt or the shape is wrong. */
export function parseStoredSave(raw: string | null): GameState | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isValidGameState(parsed)) return null;
  const state = { ...initialGameState, ...parsed };
  if (!Array.isArray(parsed.rubbishFinds)) state.rubbishFinds = parsed.speakerFound ? ['speaker'] : [];
  state.speakerFound = state.rubbishFinds.includes('speaker');
  // Pre-heat/ledger and pre-collection saves normalize to safe defaults;
  // the legacy speaker flag is retained as the first collected find.
  if (typeof parsed.heat !== 'number') state.heat = 0;
  if (!Array.isArray(parsed.ledger)) state.ledger = [];
  return state;
}

/** Has this bakery actually been played? A fresh day-1 save with
    the bible kit and no turf claimed does not count — used to
    decide whether a returning player skips the launch sequence
    (docs/OPEN-QUESTIONS.md #19) and for the Menu's "save found"
    line. Anything spent, earned, scouted, served or hired counts. */
export function hasProgress(game: GameState): boolean {
  return (
    game.day > 1 ||
    game.apSpentTotal > 0 ||
    game.money !== STARTING_MONEY ||
    game.salt !== STARTING_SALT_GRAMS ||
    game.flourGrams !== STARTING_FLOUR_GRAMS ||
    game.scouted.length > 0 ||
    game.keptResumes.length > 0 ||
    game.workers.length > 0 ||
    Object.values(game.services).some((s) => s > 0)
  );
}

function loadSaved(): GameState | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  const raw = window.localStorage.getItem(SAVE_KEY);
  const saved = parseStoredSave(raw);
  if (raw !== null && saved === null) {
    // Corrupt save: clear it so the next launch starts clean
    // instead of tripping over the same bad value again.
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
  }
  return saved;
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
    rubbishFinds: [],
    shiftsToday: 0,
    resumePile: freshSeed.pile,
    nextResumeId: freshSeed.nextId,
    heat: 0,
    ledger: [dayStartLedgerEntry()],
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
  /** Load a GameState from outside (a `.baked.json` import). The
      value is validated first — a damaged or incompatible save is
      refused and the live state is left untouched. */
  importGameState(value: unknown): { ok: true } | { ok: false; reason: string } {
    if (!isValidGameState(value)) {
      return {
        ok: false,
        reason: 'That save is damaged or from an incompatible version.',
      };
    }
    const imported = { ...initialGameState, ...value };
    if (!Array.isArray(value.rubbishFinds)) imported.rubbishFinds = value.speakerFound ? ['speaker'] : [];
    imported.speakerFound = imported.rubbishFinds.includes('speaker');
    setState(imported);
    return { ok: true };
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
