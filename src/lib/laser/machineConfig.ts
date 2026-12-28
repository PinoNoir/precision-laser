import type { LaserOperation, MachineBedSpec, MachineId, PhysicalUnit } from './types';

export const MM_PER_INCH = 25.4;

export const HAIRLINE_STROKE_IN = 0.001;
export const HAIRLINE_STROKE_MM = 0.0254;

export const DEFAULT_MACHINE_ID: MachineId = 'MIRA_9X';

export const MACHINE_BEDS: Record<MachineId, MachineBedSpec> = {
  MIRA_9X: {
    id: 'MIRA_9X',
    name: 'AEON MIRA 9X',
    widthIn: 35.4,
    heightIn: 17.7,
    laserSpec: '75W RF CO2',
  },
  MIRA_6X: {
    id: 'MIRA_6X',
    name: 'AEON MIRA 6X',
    widthIn: 23.6,
    heightIn: 11.8,
    laserSpec: '40W Air-Cooled RF CO2',
  },
  MIRA_9S: {
    id: 'MIRA_9S',
    name: 'AEON MIRA 9S',
    widthIn: 35.5,
    heightIn: 23.6,
    laserSpec: '100W CO2',
  },
};

export const LIGHTBURN_COLORS: Record<LaserOperation, string> = {
  cut: '#FF0000',
  engrave: '#000000',
  score: '#0000FF',
  ignore: '#94A3B8',
};

export const OPERATION_LABELS: Record<LaserOperation, string> = {
  cut: 'Cut Through (#FF0000)',
  engrave: 'Engrave / Fill (#000000)',
  score: 'Score / Mark (#0000FF)',
  ignore: 'Ignore (Reference)',
};

export function toInches(value: number, unit: PhysicalUnit): number {
  return unit === 'in' ? value : value / MM_PER_INCH;
}

export function fromInches(valueIn: number, unit: PhysicalUnit): number {
  return unit === 'in' ? valueIn : valueIn * MM_PER_INCH;
}

export function convertUnit(value: number, from: PhysicalUnit, to: PhysicalUnit): number {
  if (from === to) return value;
  return from === 'in' ? value * MM_PER_INCH : value / MM_PER_INCH;
}

export function getHairlineStroke(unit: PhysicalUnit): number {
  return unit === 'in' ? HAIRLINE_STROKE_IN : HAIRLINE_STROKE_MM;
}

/**
 * Formats a physical dimension or coordinate for SVG without scientific notation
 * and without redundant trailing zeroes.
 */
export function formatSvgNumber(value: number, decimals = 4): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.abs(value) < 1e-9 ? 0 : value;
  const fixed = rounded.toFixed(decimals);
  return fixed.replace(/\.?0+$/, '') || '0';
}

export function fitsMachineBed(
  widthIn: number,
  heightIn: number,
  machine: MachineBedSpec
): { fits: boolean; rotated: boolean } {
  const eps = 1e-4;
  if (widthIn <= machine.widthIn + eps && heightIn <= machine.heightIn + eps) {
    return { fits: true, rotated: false };
  }
  if (heightIn <= machine.widthIn + eps && widthIn <= machine.heightIn + eps) {
    return { fits: true, rotated: true };
  }
  return { fits: false, rotated: false };
}
