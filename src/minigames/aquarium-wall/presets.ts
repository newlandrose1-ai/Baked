/**
 * Adapted from newlandrose1-ai/Fishtank (commit c96e3ee) — 'Garage Aquarium Wall' widget. Originals preserved in docs/incoming/fishtank/. See that README for what was left out and why. This file is verbatim except for this header.
 */
import type {
  DecorTheme,
  LightMode,
  SubstrateType,
  TankConfig,
  TankShape,
  TankUpgradeLevel,
} from './types';

export interface LightPalette {
  label: string;
  waterBandTop: string;
  waterBandMid: string;
  waterBandDeep: string;
  backWallTop: string;
  backWallBottom: string;
  surfacePlane: string;
  surfaceRibbon: string;
  surfaceHighlight: string;
  rayColor: string;
  causticColor: string;
  hoodStrip: string;
}

export const LIGHT_PALETTES: Record<LightMode, LightPalette> = {
  daylight: {
    label: 'Day',
    waterBandTop: 'rgba(104, 214, 232, 0.40)',
    waterBandMid: 'rgba(46, 152, 178, 0.54)',
    waterBandDeep: 'rgba(22, 92, 118, 0.72)',
    backWallTop: '#1d2d34',
    backWallBottom: '#111c22',
    surfacePlane: 'rgba(168, 238, 250, 0.28)',
    surfaceRibbon: 'rgba(186, 244, 255, 0.85)',
    surfaceHighlight: '#f4feff',
    rayColor: 'rgba(222, 250, 255, 0.16)',
    causticColor: 'rgba(186, 246, 255, 0.38)',
    hoodStrip: '#bff3ff',
  },
  amber: {
    label: 'Warm',
    waterBandTop: 'rgba(244, 194, 108, 0.36)',
    waterBandMid: 'rgba(62, 146, 142, 0.52)',
    waterBandDeep: 'rgba(28, 78, 82, 0.74)',
    backWallTop: '#2c251d',
    backWallBottom: '#171613',
    surfacePlane: 'rgba(255, 224, 148, 0.25)',
    surfaceRibbon: 'rgba(255, 229, 158, 0.86)',
    surfaceHighlight: '#fff6d6',
    rayColor: 'rgba(255, 226, 148, 0.15)',
    causticColor: 'rgba(255, 222, 138, 0.34)',
    hoodStrip: '#ffe08a',
  },
  moonlight: {
    label: 'Night',
    waterBandTop: 'rgba(92, 122, 225, 0.38)',
    waterBandMid: 'rgba(40, 66, 148, 0.58)',
    waterBandDeep: 'rgba(18, 28, 74, 0.78)',
    backWallTop: '#151a2e',
    backWallBottom: '#0b0e1b',
    surfacePlane: 'rgba(162, 188, 255, 0.24)',
    surfaceRibbon: 'rgba(178, 200, 255, 0.82)',
    surfaceHighlight: '#e8efff',
    rayColor: 'rgba(154, 178, 255, 0.13)',
    causticColor: 'rgba(164, 186, 255, 0.28)',
    hoodStrip: '#a8bdff',
  },
  off: {
    label: 'Off',
    waterBandTop: 'rgba(84, 104, 114, 0.30)',
    waterBandMid: 'rgba(46, 62, 70, 0.48)',
    waterBandDeep: 'rgba(24, 34, 40, 0.72)',
    backWallTop: '#1c1f21',
    backWallBottom: '#111416',
    surfacePlane: 'rgba(160, 178, 186, 0.16)',
    surfaceRibbon: 'rgba(176, 194, 204, 0.48)',
    surfaceHighlight: 'rgba(226, 236, 240, 0.56)',
    rayColor: 'rgba(200, 214, 222, 0.04)',
    causticColor: 'rgba(180, 198, 206, 0.09)',
    hoodStrip: '#4e585e',
  },
};

export interface SubstrateStyle {
  label: string;
  baseColor: string;
  topColor: string;
  shadowColor: string;
  pebbleColors: string[];
}

export const SUBSTRATE_STYLES: Record<SubstrateType, SubstrateStyle> = {
  'river-sand': {
    label: 'River Sand',
    baseColor: '#7a5d42',
    topColor: '#c29b70',
    shadowColor: '#5c442f',
    pebbleColors: ['#d8b88c', '#9e7a56', '#e6cca4', '#6b5139'],
  },
  'dark-slate': {
    label: 'Dark Slate',
    baseColor: '#2a3036',
    topColor: '#48525c',
    shadowColor: '#1b1f24',
    pebbleColors: ['#63707d', '#3a424a', '#7c8a99', '#23282e'],
  },
  'quartz-gravel': {
    label: 'Quartz',
    baseColor: '#5d6773',
    topColor: '#a2aebc',
    shadowColor: '#414952',
    pebbleColors: ['#d8e1eb', '#7e8b99', '#eef3f8', '#58626e'],
  },
  'coral-crushed': {
    label: 'Shell',
    baseColor: '#8c7e68',
    topColor: '#d9ccb2',
    shadowColor: '#665b4a',
    pebbleColors: ['#f0e6d2', '#b8aa90', '#e3d8c1', '#8a7c66'],
  },
};

export const SHAPE_LABELS: Record<TankShape, string> = {
  'wide-rect': 'Wide Breeder',
  'tall-rect': 'Tall Column',
  cube: 'Square Cube',
  'deep-rect': 'Deep Display',
  'long-base': 'Heavy Base',
  'shallow-tray': 'Shallow Tray',
  'compact-rect': 'Compact Tank',
};

export const UPGRADE_TITLES: Record<TankUpgradeLevel, string> = {
  0: 'Bare Glass',
  1: 'Floor & Accent',
  2: 'Centerpiece',
  3: 'Full Character',
};

export const THEME_UPGRADE_STEPS: Record<
  DecorTheme,
  Record<TankUpgradeLevel, string>
> = {
  'sunken-boot': {
    0: 'Empty',
    1: 'Mossy Stones',
    2: 'Old Work Boot',
    3: 'Glowing Vine & Pad',
  },
  'neon-arcade': {
    0: 'Empty',
    1: 'Slate Ledge',
    2: 'Neon Wave Tube',
    3: 'Dual Neon Halo',
  },
  'ivory-skull': {
    0: 'Empty',
    1: 'Cragged Stones',
    2: 'Sunken Skull',
    3: 'Cyan Eye Glow',
  },
  'driftwood-arch': {
    0: 'Empty',
    1: 'River Slab',
    2: 'Driftwood Arch',
    3: 'Moss Crown & Reeds',
  },
  'neon-lantern': {
    0: 'Empty',
    1: 'Stacked Slate',
    2: 'Vertical Neon Rod',
    3: 'Kelp & Violet Glow',
  },
  'horned-skull': {
    0: 'Empty',
    1: 'Broken Tile',
    2: 'Horned Fossil Skull',
    3: 'Amber Spot & Sprig',
  },
  'neon-tray': {
    0: 'Empty',
    1: 'Low Reef Tile',
    2: 'Neon Bar Light',
    3: 'Neon Coral Nubs',
  },
  'garage-wreck': {
    0: 'Empty',
    1: 'Brick & Moss',
    2: 'Sunken Pipe Cave',
    3: 'Mini Neon & Sword',
  },
};

/**
 * 8 tanks of varied proportions & distinct personalities arranged in a flush
 * 12x12 square stack. Every tank looks different and upgrades differently.
 */
export const DEFAULT_GARAGE_TANKS: TankConfig[] = [
  // Top Tier (rows 1-3)
  {
    id: 'tank-top-compact-18',
    name: '18G Boot Tank',
    shape: 'compact-rect',
    frameStyle: 'rimless',
    decorTheme: 'sunken-boot',
    upgradeLevel: 0,
    gallons: 18,
    capacity: 4,
    waterLevel: 0.84,
    lightMode: 'amber',
    aeration: 'gentle',
    flow: 'calm',
    substrate: 'river-sand',
    slot: { colStart: 1, colSpan: 4, rowStart: 1, rowSpan: 3 },
  },
  {
    id: 'tank-top-long-45',
    name: '45G Neon Breeder',
    shape: 'wide-rect',
    frameStyle: 'classic-black',
    decorTheme: 'neon-arcade',
    upgradeLevel: 0,
    gallons: 45,
    capacity: 11,
    waterLevel: 0.85,
    lightMode: 'moonlight',
    aeration: 'gentle',
    flow: 'breeze',
    substrate: 'dark-slate',
    slot: { colStart: 5, colSpan: 8, rowStart: 1, rowSpan: 3 },
  },
  // Middle Tier (rows 4-7 + tall column spanning rows 4-9)
  {
    id: 'tank-mid-nano-15',
    name: '15G Skull Nano',
    shape: 'compact-rect',
    frameStyle: 'rimless',
    decorTheme: 'ivory-skull',
    upgradeLevel: 0,
    gallons: 15,
    capacity: 4,
    waterLevel: 0.84,
    lightMode: 'daylight',
    aeration: 'gentle',
    flow: 'calm',
    substrate: 'quartz-gravel',
    slot: { colStart: 1, colSpan: 3, rowStart: 4, rowSpan: 4 },
  },
  {
    id: 'tank-mid-deep-55',
    name: '55G Driftwood Bay',
    shape: 'deep-rect',
    frameStyle: 'heavy-iron',
    decorTheme: 'driftwood-arch',
    upgradeLevel: 0,
    gallons: 55,
    capacity: 13,
    waterLevel: 0.86,
    lightMode: 'daylight',
    aeration: 'turbo',
    flow: 'breeze',
    substrate: 'river-sand',
    slot: { colStart: 4, colSpan: 6, rowStart: 4, rowSpan: 4 },
  },
  {
    id: 'tank-right-tall-32',
    name: '32G Neon Column',
    shape: 'tall-rect',
    frameStyle: 'brass-trim',
    decorTheme: 'neon-lantern',
    upgradeLevel: 0,
    gallons: 32,
    capacity: 7,
    waterLevel: 0.87,
    lightMode: 'moonlight',
    aeration: 'turbo',
    flow: 'calm',
    substrate: 'dark-slate',
    slot: { colStart: 10, colSpan: 3, rowStart: 4, rowSpan: 6 },
  },
  // Lower Tier (rows 8-12)
  {
    id: 'tank-base-cube-40',
    name: '40G Fossil Cube',
    shape: 'cube',
    frameStyle: 'classic-black',
    decorTheme: 'horned-skull',
    upgradeLevel: 0,
    gallons: 40,
    capacity: 10,
    waterLevel: 0.84,
    lightMode: 'amber',
    aeration: 'gentle',
    flow: 'breeze',
    substrate: 'coral-crushed',
    slot: { colStart: 1, colSpan: 5, rowStart: 8, rowSpan: 5 },
  },
  {
    id: 'tank-mid-tray-8',
    name: '8G Neon Tray',
    shape: 'shallow-tray',
    frameStyle: 'rimless',
    decorTheme: 'neon-tray',
    upgradeLevel: 0,
    gallons: 8,
    capacity: 2,
    waterLevel: 0.80,
    lightMode: 'moonlight',
    aeration: 'gentle',
    flow: 'current',
    substrate: 'quartz-gravel',
    slot: { colStart: 6, colSpan: 4, rowStart: 8, rowSpan: 2 },
  },
  {
    id: 'tank-base-long-65',
    name: '65G Garage Base',
    shape: 'long-base',
    frameStyle: 'heavy-iron',
    decorTheme: 'garage-wreck',
    upgradeLevel: 0,
    gallons: 65,
    capacity: 15,
    waterLevel: 0.85,
    lightMode: 'amber',
    aeration: 'gentle',
    flow: 'current',
    substrate: 'river-sand',
    slot: { colStart: 6, colSpan: 7, rowStart: 10, rowSpan: 3 },
  },
];
