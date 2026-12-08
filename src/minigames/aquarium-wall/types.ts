/**
 * Adapted from newlandrose1-ai/Fishtank (commit c96e3ee) — 'Garage Aquarium Wall' widget. Originals preserved in docs/incoming/fishtank/. See that README for what was left out and why. This file is verbatim except for this header.
 */
export type TankShape =
  | 'wide-rect'
  | 'tall-rect'
  | 'cube'
  | 'deep-rect'
  | 'long-base'
  | 'shallow-tray'
  | 'compact-rect';

export type FrameStyle =
  | 'classic-black'
  | 'rimless'
  | 'heavy-iron'
  | 'brass-trim';

export type DecorTheme =
  | 'sunken-boot'
  | 'neon-arcade'
  | 'ivory-skull'
  | 'driftwood-arch'
  | 'neon-lantern'
  | 'horned-skull'
  | 'neon-tray'
  | 'garage-wreck';

export type TankUpgradeLevel = 0 | 1 | 2 | 3;

export type LightMode = 'daylight' | 'amber' | 'moonlight' | 'off';

export type AerationLevel = 'off' | 'gentle' | 'turbo';

export type FlowLevel = 'calm' | 'breeze' | 'current';

export type SubstrateType =
  | 'river-sand'
  | 'dark-slate'
  | 'quartz-gravel'
  | 'coral-crushed';

export interface TankGridSlot {
  /** 1-indexed column start in 12x12 square stack */
  colStart: number;
  colSpan: number;
  /** 1-indexed row start in 12x12 square stack */
  rowStart: number;
  rowSpan: number;
}

export interface TankConfig {
  id: string;
  name: string;
  shape: TankShape;
  frameStyle: FrameStyle;
  decorTheme: DecorTheme;
  upgradeLevel: TankUpgradeLevel;
  gallons: number;
  capacity: number;
  /** Fill ratio from 0.68 to 0.90 */
  waterLevel: number;
  lightMode: LightMode;
  aeration: AerationLevel;
  flow: FlowLevel;
  substrate: SubstrateType;
  /** Placement inside the flush 12x12 square stack */
  slot: TankGridSlot;
}

/**
 * Future-ready entity contract for host projects to inject unlocked fish
 * into specific tanks on the garage stack.
 */
export interface FishEntity {
  id: string;
  tankId: string;
  speciesId: string;
  name: string;
  primaryColor: string;
  accentColor?: string;
  size?: number;
  speed?: number;
}

export interface WaterTapEvent {
  tankId: string;
  normX: number;
  normY: number;
  isSurface: boolean;
}

export interface TankRenderContext {
  width: number;
  height: number;
  waterTopY: number;
  floorY: number;
  time: number;
}

export interface GarageAquariumWidgetProps {
  /** Optional initial tank layout (falls back to the 8-tank square stack preset) */
  initialTanks?: TankConfig[];
  /** Optional controlled tank list from a host state manager */
  tanks?: TankConfig[];
  /** Fired whenever tank lighting, aeration, flow, water level, or upgrade level updates */
  onTanksChange?: (tanks: TankConfig[]) => void;
  /** Optional fish entities per tank (empty array by default) */
  fish?: FishEntity[];
  /** Controlled selected tank id */
  selectedTankId?: string | null;
  /** Callback when player selects or deselects a tank */
  onSelectTank?: (tank: TankConfig | null) => void;
  /** Fired whenever the player taps or drags through water in any tank */
  onWaterTap?: (event: WaterTapEvent) => void;
  /** Fired whenever a tank is upgraded (levels 1-3) */
  onUpgradeTank?: (tank: TankConfig, newLevel: TankUpgradeLevel) => void;
  /** Optional custom hook to render fish directly onto each tank's Canvas2D water pass */
  renderFishLayer?: (
    ctx: CanvasRenderingContext2D,
    tank: TankConfig,
    fishInTank: FishEntity[],
    bounds: TankRenderContext
  ) => void;
  /** Path or URL to the garage backdrop image */
  garageBackdropUrl?: string;
  /** Enable synthesized Web Audio water ripples, bubble pops & upgrade chimes */
  soundEnabled?: boolean;
  /** Optional extra classes on the root widget container */
  className?: string;
}
