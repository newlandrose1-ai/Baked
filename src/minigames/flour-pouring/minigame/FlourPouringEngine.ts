import { evaluatePour } from './rules';
import {
  MinigameLifecycleCallbacks,
  MinigameResult,
  ModifierId,
  OrderInput,
} from './types';

interface WeightSample {
  timeMs: number;
  weight: number;
}

function clampPressure(pressure: number): number {
  return Number.isFinite(pressure) ? Math.max(0, Math.min(1, pressure)) : 0.5;
}

export interface EngineSnapshot {
  actualWeight: number;
  displayedWeight: number;
  pouring: boolean;
  instantRate: number;
  baselineRate: number;
}

export interface EngineConfig {
  /** Rate (g/s) at the moment a pour starts — the pour then
      ramps up from here. See the POUR_* constants in
      src/game/config.ts. */
  startRateGPerSec?: number; // g/s
  /** ms of continuous hold per doubling of the pour rate. */
  rampDoublingMs?: number; // ms
  /** Hard cap on the pour rate (g/s) — a long hold must not go absurd. */
  maxRateGPerSec?: number; // g/s
  cheapScaleLagMs?: number;  // ms
  cheapScaleStep?: number;   // g
}

/**
 * FlourPouringEngine — isolated minigame state & physics controller.
 * - Zero DOM dependencies; zero coupling to global money, trust, AP, or inventory.
 * - Manual submit only: no auto-success condition exists anywhere in this class.
 * - Noise doctrine: ShakyHands perturbs instantaneous stream rate; CheapScale lags and rounds
 *   display weight; neither alters the exact integration of `actualWeight`.
 * - Pour-speed doctrine (8 Dec 2026, Hamish: "way too fucking slow —
 *   quick, gone too fast, gotta slow down"): the pour is NOT a slow
 *   linear trickle. It starts at `startRate` and DOUBLES every
 *   `rampDoublingMs` of continuous hold (capped at `maxRate`), so a
 *   full hold runs away and overshoots fast — the skill is
 *   feathering in short bursts, which pour small amounts because
 *   each burst starts back at the low start rate. Releasing resets
 *   the ramp. The bible ±7.5% band and settlement are untouched.
 */
export class FlourPouringEngine {
  public order: OrderInput;
  public modifiers: ModifierId[];
  /** The rate a pour starts at (g/s). The live rate ramps up from
      here; this stays the start rate so the snapshot's baseline
      (and the sound/canvas ratios built on it) keep meaning "1×". */
  public readonly baselineFlowRate: number;
  public readonly rampDoublingMs: number;
  public readonly maxRate: number;
  public readonly cheapScaleLagMs: number;
  public readonly cheapScaleStep: number;

  private actualWeight: number = 0; // true ledger — always exact
  private pouring: boolean = false;
  private instantRate: number = 0;
  /** Normalized physical pressure when the browser exposes it (0–1). */
  private inputPressure: number = 0.5;
  /** ms of continuous hold in the current pour — the ramp clock.
      Resets on release, so every feathered tap starts slow. */
  private pourElapsedMs: number = 0;
  private tremorPhase: number = 0;
  private weightHistory: WeightSample[] = [];
  private lastSampleTimeMs: number = 0;
  private callbacks: MinigameLifecycleCallbacks;

  constructor(
    order: OrderInput,
    modifiers: ModifierId[] = [],
    config: EngineConfig = {},
    callbacks: MinigameLifecycleCallbacks = {},
    initialTimeMs: number = 0
  ) {
    this.order = { ...order };
    this.modifiers = [...modifiers];
    this.baselineFlowRate = config.startRateGPerSec ?? 60;
    this.rampDoublingMs = config.rampDoublingMs ?? 800;
    this.maxRate = config.maxRateGPerSec ?? 600;
    this.cheapScaleLagMs = config.cheapScaleLagMs ?? 380;
    this.cheapScaleStep = config.cheapScaleStep ?? 10;
    this.callbacks = callbacks;
    this.reset(order, modifiers, initialTimeMs);
  }

  public hasModifier(id: ModifierId): boolean {
    return this.modifiers.includes(id);
  }

  public setModifiers(modifiers: ModifierId[]): void {
    this.modifiers = [...modifiers];
  }

  public reset(
    order: OrderInput = this.order,
    modifiers: ModifierId[] = this.modifiers,
    initialTimeMs: number = 0
  ): void {
    this.order = { ...order };
    this.modifiers = [...modifiers];
    this.actualWeight = 0;
    this.pouring = false;
    this.instantRate = 0;
    this.inputPressure = 0.5;
    this.pourElapsedMs = 0;
    this.tremorPhase = 0;
    this.lastSampleTimeMs = initialTimeMs;
    this.weightHistory = [{ timeMs: initialTimeMs, weight: 0 }];
  }

  public startPour(pressure: number = 0.5): void {
    if (this.pouring) return;
    this.inputPressure = clampPressure(pressure);
    this.pouring = true;
    this.callbacks.onPourStart?.();
  }

  /** Updates flow pressure during a captured touch/pen hold. */
  public setPourPressure(pressure: number): void {
    if (!this.pouring) return;
    this.inputPressure = clampPressure(pressure);
  }

  public stopPour(): void {
    if (!this.pouring) return;
    this.pouring = false;
    this.instantRate = 0;
    // The ramp resets on release: the next tap starts slow again,
    // which is what makes feathering precise.
    this.pourElapsedMs = 0;
    this.callbacks.onPourStop?.(this.actualWeight);
  }

  public tick(dtSeconds: number, nowMs: number): EngineSnapshot {
    const dt = Math.min(Math.max(dtSeconds, 0), 0.1);

    if (this.pouring && dt > 0) {
      // Accelerating pour: the rate doubles every rampDoublingMs
      // of continuous hold, capped at maxRate. A short tap barely
      // gets going (~6 g in 100 ms at the defaults); a full hold
      // runs away — see the pour-speed doctrine above.
      this.pourElapsedMs += dt * 1000;
      // A soft touch starts below the neutral rate; firm pressure can
      // nearly double it, and also shortens the ramp interval. Devices
      // without pressure sensing use the neutral 0.5 fallback.
      const pressureMultiplier = 0.55 + Math.pow(this.inputPressure, 1.7) * 1.45;
      const pressureRamp = 0.75 + this.inputPressure * 0.5;
      const rampInterval = this.rampDoublingMs / pressureRamp;
      let rate = this.baselineFlowRate * pressureMultiplier * Math.pow(2, this.pourElapsedMs / rampInterval);
      rate = Math.min(rate, this.maxRate);
      if (this.hasModifier('ShakyHands')) {
        // Input noise: stream wobbles smoothly + stochastically without corrupting ledger accounting
        this.tremorPhase += dt * 19;
        const surge = Math.sin(this.tremorPhase) * 0.14;
        const jitter = (Math.random() - 0.5) * 0.36;
        rate *= Math.max(0.45, 1 + surge + jitter);
      }
      // ShakyHands must not punch through the hard flow ceiling.
      rate = Math.min(rate, this.maxRate);
      this.instantRate = rate;
      this.actualWeight += rate * dt;
    } else {
      this.instantRate = 0;
    }

    if (nowMs - this.lastSampleTimeMs >= 14) {
      this.weightHistory.push({ timeMs: nowMs, weight: this.actualWeight });
      this.lastSampleTimeMs = nowMs;

      const cutoff = nowMs - 3000;
      while (this.weightHistory.length > 2 && this.weightHistory[1].timeMs < cutoff) {
        this.weightHistory.shift();
      }
    }

    return {
      actualWeight: this.actualWeight,
      displayedWeight: this.getDisplayWeight(nowMs),
      pouring: this.pouring,
      instantRate: this.instantRate,
      baselineRate: this.baselineFlowRate,
    };
  }

  /**
   * Information channel: CheapScale reads delayed history and snaps to 10 g increments.
   */
  public getDisplayWeight(nowMs: number): number {
    if (!this.hasModifier('CheapScale')) {
      return this.actualWeight;
    }

    const targetTime = nowMs - this.cheapScaleLagMs;
    let laggedWeight = 0;

    for (let i = this.weightHistory.length - 1; i >= 0; i--) {
      if (this.weightHistory[i].timeMs <= targetTime) {
        laggedWeight = this.weightHistory[i].weight;
        break;
      }
    }

    return Math.round(laggedWeight / this.cheapScaleStep) * this.cheapScaleStep;
  }

  public getActualWeight(): number {
    return this.actualWeight;
  }

  public isPouring(): boolean {
    return this.pouring;
  }

  /**
   * Manual submit ONLY — returns the MinigameResult object to the calling harness.
   */
  public submit(): MinigameResult {
    this.stopPour();
    const result = evaluatePour(this.actualWeight, this.order);
    this.callbacks.onSubmit?.(result);
    return result;
  }
}
