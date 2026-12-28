import {
  DEFAULT_MOUNTING_INSET_IN,
  MARINE_CUTOUT_SPECS,
  MARINE_ICON_LIBRARY,
  MOUNTING_HOLE_PRESETS,
  getMarineIcon,
} from './marineComponents';
import { DEFAULT_MARINE_MATERIAL_ID } from './materialCatalog';
import type {
  CircleEntity,
  IconEntity,
  LayerMapping,
  LayerSummary,
  MarinePanelComponent,
  MarinePanelConfig,
  NormalizedDocument,
  NormalizedEntity,
  RoundedRectEntity,
  TextEntity,
} from './types';

const DEFAULT_SWITCH_PRESETS = [
  { iconId: 'nav_lights', label: 'NAV LTS' },
  { iconId: 'anchor_light', label: 'ANCHOR' },
  { iconId: 'bilge_pump', label: 'BILGE' },
  { iconId: 'livewell', label: 'LIVEWELL' },
  { iconId: 'courtesy_lights', label: 'COURTESY' },
  { iconId: 'spreader_lights', label: 'SPREADER' },
  { iconId: 'horn', label: 'HORN' },
  { iconId: 'washdown', label: 'WASHDOWN' },
  { iconId: 'fresh_water', label: 'FRESH H2O' },
  { iconId: 'vhf_radio', label: 'VHF' },
  { iconId: 'stereo', label: 'STEREO' },
  { iconId: 'acc_1', label: 'ACC 1' },
];

const SWITCH_PITCH_X_IN = 1.48; // 0.830" cutout + 0.650" bridge (> 0.50" recommended)
const SIDE_MARGIN_IN = 1.05; // Clears 0.375" corner holes with generous structural web
const TOP_HEADER_IN = 1.15; // Space for icon + text label above first row
const BOTTOM_MARGIN_IN = 0.8;
const BREAKER_OFFSET_Y_IN = 1.48; // Center-to-center below rocker (>= 0.50" acrylic bridge)
const TWO_ROW_PITCH_Y_IN = 3.55; // With breakers
const TWO_ROW_PITCH_NO_BREAKERS_Y_IN = 2.75;

/**
 * Computes auto-sized panel dimensions & evenly centered grid coordinates for
 * 4, 6, 8, or 12 switches arranged in 1 or 2 rows with optional push-button circuit breakers.
 */
export function layoutMarinePanelGrid(
  config: Pick<
    MarinePanelConfig,
    'switchCount' | 'rows' | 'includeBreakers' | 'breakerDiameterIn' | 'autoSize' | 'widthIn' | 'heightIn'
  >,
  existingComponents?: MarinePanelComponent[]
): { widthIn: number; heightIn: number; components: MarinePanelComponent[] } {
  const cols = Math.ceil(config.switchCount / config.rows);
  const rockerSpec = MARINE_CUTOUT_SPECS.carling_rocker;

  const autoWidth = Number(
    (SIDE_MARGIN_IN * 2 + (cols - 1) * SWITCH_PITCH_X_IN + rockerSpec.widthIn).toFixed(3)
  );
  const rowPitchY = config.includeBreakers ? TWO_ROW_PITCH_Y_IN : TWO_ROW_PITCH_NO_BREAKERS_Y_IN;
  const breakerExtraH = config.includeBreakers
    ? BREAKER_OFFSET_Y_IN + config.breakerDiameterIn / 2 - rockerSpec.heightIn / 2
    : 0;
  const autoHeight = Number(
    (
      TOP_HEADER_IN +
      rockerSpec.heightIn +
      (config.rows - 1) * rowPitchY +
      breakerExtraH +
      BOTTOM_MARGIN_IN
    ).toFixed(3)
  );

  const widthIn = config.autoSize ? autoWidth : Math.max(3, config.widthIn);
  const heightIn = config.autoSize ? autoHeight : Math.max(2.5, config.heightIn);

  const existingSwitches = (existingComponents ?? []).filter((c) => c.type === 'carling_rocker');

  // Center the switch block cleanly inside the panel
  const totalGridW = (cols - 1) * SWITCH_PITCH_X_IN;
  const startX = (widthIn - totalGridW) / 2;

  const blockVisualHeight =
    (config.rows - 1) * rowPitchY +
    rockerSpec.heightIn +
    (config.includeBreakers
      ? BREAKER_OFFSET_Y_IN + config.breakerDiameterIn / 2 - rockerSpec.heightIn / 2
      : 0);
  // Slightly lower than geometric center to leave clean room above for icon + label
  const topOffset = Math.max(
    0.95,
    (heightIn - blockVisualHeight) / 2 + 0.18
  );
  const firstRowCenterY = topOffset + rockerSpec.heightIn / 2;

  const components: MarinePanelComponent[] = [];
  for (let i = 0; i < config.switchCount; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const xIn = Number((startX + col * SWITCH_PITCH_X_IN).toFixed(4));
    const yIn = Number((firstRowCenterY + row * rowPitchY).toFixed(4));

    const prev = existingSwitches[i];
    const preset = DEFAULT_SWITCH_PRESETS[i % DEFAULT_SWITCH_PRESETS.length];
    const switchId = `sw_${i + 1}`;

    components.push({
      id: switchId,
      type: 'carling_rocker',
      xIn,
      yIn,
      label: prev?.label ?? preset.label,
      iconId: prev?.iconId !== undefined ? prev.iconId : preset.iconId,
    });

    if (config.includeBreakers) {
      components.push({
        id: `cb_${i + 1}`,
        type: 'circuit_breaker',
        xIn,
        yIn: Number((yIn + BREAKER_OFFSET_Y_IN).toFixed(4)),
        diameterOverrideIn: config.breakerDiameterIn,
      });
    }
  }

  return { widthIn, heightIn, components };
}

export function createDefaultMarinePanelConfig(
  switchCount: 4 | 6 | 8 | 12 = 6,
  rows: 1 | 2 = 1,
  includeBreakers = true
): MarinePanelConfig {
  const base = {
    switchCount,
    rows,
    includeBreakers,
    breakerDiameterIn: 0.438 as const,
    autoSize: true,
    widthIn: 10.5,
    heightIn: 4.5,
  };
  const { widthIn, heightIn, components } = layoutMarinePanelGrid(base);

  return {
    ...base,
    widthIn,
    heightIn,
    cornerRadiusIn: 0.25,
    materialId: DEFAULT_MARINE_MATERIAL_ID,
    backlightColor: 'blue',
    mountingHoles: {
      enabled: true,
      insetIn: DEFAULT_MOUNTING_INSET_IN,
      diameterIn: MOUNTING_HOLE_PRESETS.screw8.diameterIn,
    },
    layoutMode: 'grid',
    assemblyOption: 'bare_with_led',
    components,
  };
}

export const MARINE_PANEL_LAYER_MAPPING: LayerMapping = {
  PERIMETER: 'cut',
  CUTOUTS: 'cut',
  MOUNTING_HOLES: 'cut',
  LABELS: 'engrave',
  ICONS: 'engrave',
};

/**
 * Generates a NormalizedDocument in inches from a parametric MarinePanelConfig.
 * Outer perimeter, switch/breaker/gauge cutouts, and mounting holes go to Cut layers;
 * labels and icons go to Engrave layers.
 */
export function buildMarinePanelDocument(config: MarinePanelConfig): NormalizedDocument {
  const entities: NormalizedEntity[] = [];

  // 1. Outer Panel Perimeter (#FF0000 Cut)
  const perimeter: RoundedRectEntity = {
    id: 'panel_perimeter',
    type: 'rounded_rect',
    layer: 'PERIMETER',
    x: 0,
    y: 0,
    width: config.widthIn,
    height: config.heightIn,
    radius: Math.max(0, Math.min(config.cornerRadiusIn, config.widthIn / 2, config.heightIn / 2)),
  };
  entities.push(perimeter);

  // 2. Corner Mounting Holes (#FF0000 Cut)
  if (config.mountingHoles.enabled && config.mountingHoles.diameterIn > 0) {
    const inset = config.mountingHoles.insetIn;
    const r = config.mountingHoles.diameterIn / 2;
    const corners = [
      { id: 'mount_tl', cx: inset, cy: inset },
      { id: 'mount_tr', cx: config.widthIn - inset, cy: inset },
      { id: 'mount_br', cx: config.widthIn - inset, cy: config.heightIn - inset },
      { id: 'mount_bl', cx: inset, cy: config.heightIn - inset },
    ];
    for (const c of corners) {
      const hole: CircleEntity = {
        id: c.id,
        type: 'circle',
        layer: 'MOUNTING_HOLES',
        cx: Number(c.cx.toFixed(4)),
        cy: Number(c.cy.toFixed(4)),
        r: Number(r.toFixed(4)),
      };
      entities.push(hole);
    }
  }

  // 3. Component Cutouts, Icons & Labels
  for (const comp of config.components) {
    const spec = MARINE_CUTOUT_SPECS[comp.type];
    if (spec.shape === 'rect') {
      const cutout: RoundedRectEntity = {
        id: `cutout_${comp.id}`,
        type: 'rounded_rect',
        layer: 'CUTOUTS',
        x: Number((comp.xIn - spec.widthIn / 2).toFixed(4)),
        y: Number((comp.yIn - spec.heightIn / 2).toFixed(4)),
        width: spec.widthIn,
        height: spec.heightIn,
        radius: 0.02, // Subtle corner relief for crisp rocker snap-in
      };
      entities.push(cutout);
    } else {
      const dia = comp.diameterOverrideIn ?? spec.diameterIn ?? spec.widthIn;
      const hole: CircleEntity = {
        id: `cutout_${comp.id}`,
        type: 'circle',
        layer: 'CUTOUTS',
        cx: Number(comp.xIn.toFixed(4)),
        cy: Number(comp.yIn.toFixed(4)),
        r: Number((dia / 2).toFixed(4)),
      };
      entities.push(hole);
    }

    // Add engraved icon & label above switch/component
    const topOfCutout = comp.yIn - spec.heightIn / 2;
    if (comp.label && comp.label.trim()) {
      const labelEnt: TextEntity = {
        id: `label_${comp.id}`,
        type: 'text',
        layer: 'LABELS',
        x: Number(comp.xIn.toFixed(4)),
        y: Number((topOfCutout - 0.16).toFixed(4)),
        text: comp.label.trim().toUpperCase(),
        fontSize: 0.145,
        anchor: 'middle',
      };
      entities.push(labelEnt);
    }

    if (comp.iconId) {
      const iconDef = getMarineIcon(comp.iconId) ?? MARINE_ICON_LIBRARY[0];
      const iconEnt: IconEntity = {
        id: `icon_${comp.id}`,
        type: 'icon',
        layer: 'ICONS',
        x: Number(comp.xIn.toFixed(4)),
        y: Number((topOfCutout - 0.5).toFixed(4)),
        size: 0.34,
        iconId: iconDef.id,
        svgPaths: iconDef.paths,
        viewBoxSize: iconDef.viewBoxSize,
      };
      entities.push(iconEnt);
    }
  }

  // Summarize layers
  const counts = new Map<string, number>();
  for (const ent of entities) {
    counts.set(ent.layer, (counts.get(ent.layer) ?? 0) + 1);
  }
  const layerOrder = ['PERIMETER', 'CUTOUTS', 'MOUNTING_HOLES', 'LABELS', 'ICONS'];
  const layers: LayerSummary[] = layerOrder
    .filter((name) => (counts.get(name) ?? 0) > 0)
    .map((name) => ({
      name,
      entityCount: counts.get(name) ?? 0,
      suggestedOperation: MARINE_PANEL_LAYER_MAPPING[name] ?? 'cut',
    }));

  const slug = `marine-panel-${config.switchCount}sw-${config.widthIn.toFixed(1)}x${config.heightIn.toFixed(1)}in`;

  return {
    sourceType: 'marine_panel',
    filename: `${slug}.svg`,
    detectedUnit: 'in',
    unit: 'in',
    bounds: {
      minX: 0,
      minY: 0,
      maxX: config.widthIn,
      maxY: config.heightIn,
      width: config.widthIn,
      height: config.heightIn,
    },
    layers,
    entities,
    warnings: [],
    marineConfig: config,
  };
}
