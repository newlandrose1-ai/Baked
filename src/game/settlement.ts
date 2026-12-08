/**
 * Settlement — unified 8 Dec 2026 (vertical-slice audit).
 *
 * Bible §6: "Minigames report their results; a single settlement
 * owner should handle the transaction and its state changes."
 *
 * The owner is `src/game/engine.ts` (`settleOrder`). Flour Pouring,
 * Salt Bagging and the Hiring Pile all report into it; nothing else
 * mutates money, inventory, loyalty or AP after a minigame.
 *
 * What each minigame still owns locally:
 *
 * - Flour Pouring: `evaluatePour()` + `calculateImpliedEconomy()`
 *   in src/minigames/flour-pouring/minigame/rules.ts. Pure functions
 *   that evaluate one pour. The game-level settlement (money,
 *   loyalty, AP, tells) happens in `settleOrder`, not here.
 *
 * - Salt Bagging: `FulfillmentManager` in
 *   src/minigames/salt-bagging/saltBagging/FulfillmentManager.ts
 *   still settles its own demo ledger (its internal inventory and
 *   revenue display). When a salt order belongs to the day loop,
 *   the game calls `settleOrder` with the bag's final weight and
 *   the game state is the truth — the demo ledger is display only.
 *
 * - Hiring Pile: `useShift()` returns a `ShiftReport` via the
 *   `onShiftEnd` prop. The engine's `keepResumes` / `hireWorker`
 *   own what happens to the kept pool.
 */
export interface UnifiedSettlement {
  orderId: string;
  finalWeight: number;
  targetWeight: number;
  inBand: boolean;
  overfilled: boolean;
  underfilled: boolean;
  fixedSalePrice: number;
  ingredientsConsumed: number;
}
