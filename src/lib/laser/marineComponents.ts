import type { MarineComponentType } from './types';

export interface MarineCutoutSpec {
  type: MarineComponentType;
  label: string;
  shape: 'rect' | 'circle';
  widthIn: number;
  heightIn: number;
  diameterIn?: number;
}

/**
 * Exact standard marine cutout dimensions (inches) per docs/dxf-intake-spec.md Section 7.
 */
export const MARINE_CUTOUT_SPECS: Record<MarineComponentType, MarineCutoutSpec> = {
  carling_rocker: {
    type: 'carling_rocker',
    label: 'Carling / Contura Rocker Switch',
    shape: 'rect',
    widthIn: 0.83,
    heightIn: 1.45,
  },
  circuit_breaker: {
    type: 'circuit_breaker',
    label: 'Push-Button Circuit Breaker (7/16")',
    shape: 'circle',
    widthIn: 0.438,
    heightIn: 0.438,
    diameterIn: 0.438,
  },
  push_button_19mm: {
    type: 'push_button_19mm',
    label: 'Stainless LED Push Button (19mm)',
    shape: 'circle',
    widthIn: 0.748,
    heightIn: 0.748,
    diameterIn: 0.748,
  },
  push_button_22mm: {
    type: 'push_button_22mm',
    label: 'Stainless LED Push Button (22mm)',
    shape: 'circle',
    widthIn: 0.866,
    heightIn: 0.866,
    diameterIn: 0.866,
  },
  gauge_2in: {
    type: 'gauge_2in',
    label: 'Standard 2-1/16" Round Gauge',
    shape: 'circle',
    widthIn: 2.0625,
    heightIn: 2.0625,
    diameterIn: 2.0625,
  },
  gauge_3in: {
    type: 'gauge_3in',
    label: 'Standard 3-3/8" Round Gauge',
    shape: 'circle',
    widthIn: 3.375,
    heightIn: 3.375,
    diameterIn: 3.375,
  },
};

export const MOUNTING_HOLE_PRESETS = {
  screw8: { label: '#8 Screw (0.177")', diameterIn: 0.177 },
  screw10: { label: '#10 Screw (0.201")', diameterIn: 0.201 },
} as const;

export const DEFAULT_MOUNTING_INSET_IN = 0.375;

/** Minimum acrylic structural spacing thresholds (inches) */
export const MARINE_BRIDGE_ERROR_IN = 0.35;
export const MARINE_BRIDGE_RECOMMENDED_IN = 0.5;
export const MARINE_MOUNTING_CLEARANCE_MIN_IN = 0.25;

export interface MarineIconDef {
  id: string;
  name: string;
  defaultLabel: string;
  viewBoxSize: number;
  /** Closed filled SVG paths on a 0..24 coordinate box suitable for laser fill engraving */
  paths: string[];
}

/**
 * Curated library of 25 marine helm icons authored as crisp filled vector shapes
 * on a 0..24 coordinate grid so they render identically on Konva and LightBurn SVG.
 */
export const MARINE_ICON_LIBRARY: MarineIconDef[] = [
  {
    id: 'nav_lights',
    name: 'Nav Lights',
    defaultLabel: 'NAV LTS',
    viewBoxSize: 24,
    paths: [
      'M 12 3 L 19 15 L 5 15 Z',
      'M 3 18 L 21 18 L 19 21 L 5 21 Z',
    ],
  },
  {
    id: 'anchor_light',
    name: 'Anchor Light',
    defaultLabel: 'ANCHOR',
    viewBoxSize: 24,
    paths: [
      'M 11 3 L 13 3 L 13 19 L 11 19 Z',
      'M 7 7 L 17 7 L 17 9 L 7 9 Z',
      'M 5 14 L 7 14 L 8 17 L 12 19 L 16 17 L 17 14 L 19 14 L 18 19 L 12 22 L 6 19 Z',
    ],
  },
  {
    id: 'bilge_pump',
    name: 'Bilge Pump',
    defaultLabel: 'BILGE',
    viewBoxSize: 24,
    paths: [
      'M 3 13 L 16 13 L 16 17 L 3 17 Z',
      'M 12 6 L 16 6 L 16 13 L 12 13 Z',
      'M 16 6 L 21 9 L 16 12 Z',
      'M 2 19 L 22 19 L 22 21 L 2 21 Z',
    ],
  },
  {
    id: 'livewell',
    name: 'Livewell',
    defaultLabel: 'LIVEWELL',
    viewBoxSize: 24,
    paths: [
      'M 3 12 L 10 7 L 16 10 L 21 7 L 19 12 L 21 17 L 16 14 L 10 17 Z',
    ],
  },
  {
    id: 'baitwell',
    name: 'Baitwell',
    defaultLabel: 'BAITWELL',
    viewBoxSize: 24,
    paths: [
      'M 4 10 L 10 6 L 15 9 L 19 6 L 17 10 L 19 14 L 15 11 L 10 14 Z',
      'M 3 18 L 21 18 L 21 20 L 3 20 Z',
    ],
  },
  {
    id: 'horn',
    name: 'Horn',
    defaultLabel: 'HORN',
    viewBoxSize: 24,
    paths: [
      'M 3 10 L 9 10 L 18 5 L 18 19 L 9 14 L 3 14 Z',
      'M 20 8 L 22 8 L 22 16 L 20 16 Z',
    ],
  },
  {
    id: 'courtesy_lights',
    name: 'Courtesy Lights',
    defaultLabel: 'COURTESY',
    viewBoxSize: 24,
    paths: [
      'M 8 5 L 16 5 L 18 11 L 6 11 Z',
      'M 5 14 L 8 14 L 7 20 L 4 20 Z',
      'M 11 14 L 13 14 L 13 20 L 11 20 Z',
      'M 16 14 L 19 14 L 20 20 L 17 20 Z',
    ],
  },
  {
    id: 'spreader_lights',
    name: 'Spreader Lights',
    defaultLabel: 'SPREADER',
    viewBoxSize: 24,
    paths: [
      'M 4 7 L 12 7 L 14 12 L 4 12 Z',
      'M 15 6 L 21 4 L 21 7 L 15 8 Z',
      'M 15 10 L 22 10 L 22 12 L 15 12 Z',
      'M 15 14 L 21 16 L 21 19 L 15 16 Z',
    ],
  },
  {
    id: 'deck_lights',
    name: 'Deck Lights',
    defaultLabel: 'DECK LTS',
    viewBoxSize: 24,
    paths: [
      'M 9 3 L 15 3 L 17 9 L 7 9 Z',
      'M 4 12 L 20 12 L 22 16 L 2 16 Z',
      'M 6 19 L 18 19 L 18 21 L 6 21 Z',
    ],
  },
  {
    id: 'underwater_lights',
    name: 'Underwater Lights',
    defaultLabel: 'UW LTS',
    viewBoxSize: 24,
    paths: [
      'M 2 6 L 22 6 L 22 8 L 2 8 Z',
      'M 7 11 L 17 11 L 20 19 L 4 19 Z',
    ],
  },
  {
    id: 'cabin_lights',
    name: 'Cabin Lights',
    defaultLabel: 'CABIN',
    viewBoxSize: 24,
    paths: [
      'M 12 3 L 21 10 L 18 10 L 18 20 L 6 20 L 6 10 L 3 10 Z',
    ],
  },
  {
    id: 'wiper',
    name: 'Wiper',
    defaultLabel: 'WIPER',
    viewBoxSize: 24,
    paths: [
      'M 3 15 L 7 7 L 17 7 L 21 15 L 18 16 L 15 10 L 9 10 L 6 16 Z',
      'M 11 19 L 16 9 L 18 10 L 13 20 Z',
    ],
  },
  {
    id: 'blower',
    name: 'Blower',
    defaultLabel: 'BLOWER',
    viewBoxSize: 24,
    paths: [
      'M 10 3 L 14 3 L 13 11 L 11 11 Z',
      'M 11 13 L 13 13 L 14 21 L 10 21 Z',
      'M 3 10 L 11 11 L 11 13 L 3 14 Z',
      'M 13 11 L 21 10 L 21 14 L 13 13 Z',
    ],
  },
  {
    id: 'washdown',
    name: 'Raw Water Washdown',
    defaultLabel: 'WASHDOWN',
    viewBoxSize: 24,
    paths: [
      'M 3 11 L 13 11 L 13 15 L 3 15 Z',
      'M 14 8 L 21 5 L 21 9 L 14 11 Z',
      'M 14 12 L 22 12 L 22 14 L 14 14 Z',
      'M 14 15 L 21 17 L 21 20 L 14 17 Z',
    ],
  },
  {
    id: 'fresh_water',
    name: 'Fresh Water',
    defaultLabel: 'FRESH H2O',
    viewBoxSize: 24,
    paths: [
      'M 12 3 L 18 13 L 17 18 L 12 21 L 7 18 L 6 13 Z',
    ],
  },
  {
    id: 'fish_finder',
    name: 'Fish Finder / Sonar',
    defaultLabel: 'SONAR',
    viewBoxSize: 24,
    paths: [
      'M 3 4 L 21 4 L 21 18 L 3 18 Z',
      'M 8 19 L 16 19 L 18 21 L 6 21 Z',
    ],
  },
  {
    id: 'vhf_radio',
    name: 'VHF Radio',
    defaultLabel: 'VHF',
    viewBoxSize: 24,
    paths: [
      'M 7 3 L 9 3 L 9 9 L 7 9 Z',
      'M 5 9 L 19 9 L 19 21 L 5 21 Z',
    ],
  },
  {
    id: 'radar',
    name: 'Radar',
    defaultLabel: 'RADAR',
    viewBoxSize: 24,
    paths: [
      'M 4 8 L 20 8 L 18 14 L 6 14 Z',
      'M 10 14 L 14 14 L 16 20 L 8 20 Z',
    ],
  },
  {
    id: 'gps_mfd',
    name: 'GPS / Plotter',
    defaultLabel: 'GPS/MFD',
    viewBoxSize: 24,
    paths: [
      'M 12 2 L 20 20 L 12 16 L 4 20 Z',
    ],
  },
  {
    id: 'stereo',
    name: 'Stereo / Audio',
    defaultLabel: 'STEREO',
    viewBoxSize: 24,
    paths: [
      'M 10 5 L 20 3 L 20 15 L 17 15 L 17 7 L 12 8 L 12 18 L 8 18 L 8 14 L 10 14 Z',
      'M 4 15 L 10 15 L 10 20 L 4 20 Z',
      'M 14 14 L 20 14 L 20 19 L 14 19 Z',
    ],
  },
  {
    id: 'trim_tabs',
    name: 'Trim Tabs',
    defaultLabel: 'TRIM TAB',
    viewBoxSize: 24,
    paths: [
      'M 3 8 L 11 8 L 9 16 L 3 16 Z',
      'M 13 8 L 21 8 L 21 16 L 15 16 Z',
      'M 11 4 L 13 4 L 13 20 L 11 20 Z',
    ],
  },
  {
    id: 'masthead',
    name: 'Masthead / All-Round',
    defaultLabel: 'MASTHEAD',
    viewBoxSize: 24,
    paths: [
      'M 11 3 L 13 3 L 13 21 L 11 21 Z',
      'M 8 6 L 16 6 L 16 11 L 8 11 Z',
      'M 4 8 L 7 8 L 7 10 L 4 10 Z',
      'M 17 8 L 20 8 L 20 10 L 17 10 Z',
    ],
  },
  {
    id: 'power_main',
    name: 'Main Power',
    defaultLabel: 'POWER',
    viewBoxSize: 24,
    paths: [
      'M 11 3 L 13 3 L 13 12 L 11 12 Z',
      'M 6 6 L 8 8 L 6 12 L 8 17 L 12 19 L 16 17 L 18 12 L 16 8 L 18 6 L 21 12 L 18 19 L 12 22 L 6 19 L 3 12 Z',
    ],
  },
  {
    id: 'acc_1',
    name: 'Accessory 1',
    defaultLabel: 'ACC 1',
    viewBoxSize: 24,
    paths: [
      'M 13 2 L 6 13 L 11 13 L 10 22 L 18 10 L 13 10 Z',
    ],
  },
  {
    id: 'acc_2',
    name: 'Accessory 2',
    defaultLabel: 'ACC 2',
    viewBoxSize: 24,
    paths: [
      'M 5 5 L 19 5 L 19 19 L 5 19 Z',
      'M 9 9 L 15 9 L 15 15 L 9 15 Z',
    ],
  },
];

export function getMarineIcon(iconId?: string): MarineIconDef | undefined {
  if (!iconId) return undefined;
  return MARINE_ICON_LIBRARY.find((icon) => icon.id === iconId);
}
