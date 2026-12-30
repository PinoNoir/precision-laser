export type PhysicalUnit = 'in' | 'mm';
export type DetectedUnit = 'in' | 'mm' | 'unitless';
export type LaserOperation = 'cut' | 'engrave' | 'score' | 'ignore';
export type LayerMapping = Record<string, LaserOperation>;
export type MachineId = 'MIRA_6X' | 'MIRA_9X' | 'MIRA_9S';

export interface Point2D {
  x: number;
  y: number;
}

export interface LineEntity {
  id: string;
  type: 'line';
  layer: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PolylineEntity {
  id: string;
  type: 'polyline';
  layer: string;
  points: Point2D[];
  closed: boolean;
}

export interface CircleEntity {
  id: string;
  type: 'circle';
  layer: string;
  cx: number;
  cy: number;
  r: number;
}

export interface ArcEntity {
  id: string;
  type: 'arc';
  layer: string;
  cx: number;
  cy: number;
  r: number;
  /** Start angle in radians in Y-down coordinate space (0 = +X, PI/2 = +Y) */
  startAngleRad: number;
  /** End angle in radians in Y-down coordinate space */
  endAngleRad: number;
  /** True if arc sweeps counter-clockwise in Y-down space (SVG sweep-flag = 0) */
  ccw: boolean;
}

export interface RoundedRectEntity {
  id: string;
  type: 'rounded_rect';
  layer: string;
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

export interface TextEntity {
  id: string;
  type: 'text';
  layer: string;
  x: number;
  y: number;
  text: string;
  fontSize: number;
  anchor?: 'start' | 'middle' | 'end';
}

export interface IconEntity {
  id: string;
  type: 'icon';
  layer: string;
  /** Center X of the icon in document units */
  x: number;
  /** Center Y of the icon in document units */
  y: number;
  /** Rendered icon box width/height in document units */
  size: number;
  iconId: string;
  /** Vector SVG paths authored on a 0..viewBoxSize grid */
  svgPaths: string[];
  viewBoxSize: number;
}

export type NormalizedEntity =
  | LineEntity
  | PolylineEntity
  | CircleEntity
  | ArcEntity
  | RoundedRectEntity
  | TextEntity
  | IconEntity;

export interface LayerSummary {
  name: string;
  entityCount: number;
  aciColor?: number;
  suggestedOperation: LaserOperation;
}

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export interface PathMetrics {
  totalCutLengthIn: number;
  totalScoreLengthIn: number;
  totalEngraveAreaSqIn: number;
  cutEntityCount: number;
  engraveEntityCount: number;
  scoreEntityCount: number;
  ignoredEntityCount: number;
}

export type MarineComponentType =
  | 'carling_rocker'
  | 'circuit_breaker'
  | 'push_button_19mm'
  | 'push_button_22mm'
  | 'gauge_2in'
  | 'gauge_3in';

export interface MarinePanelComponent {
  id: string;
  type: MarineComponentType;
  /** Center X in inches from panel top-left origin */
  xIn: number;
  /** Center Y in inches from panel top-left origin */
  yIn: number;
  label?: string;
  iconId?: string;
  /** Optional diameter override (e.g. 0.438 vs 0.500 for circuit breakers) */
  diameterOverrideIn?: number;
}

export interface MarinePanelConfig {
  widthIn: number;
  heightIn: number;
  cornerRadiusIn: number;
  materialId: string;
  backlightColor: 'red' | 'blue' | 'white';
  mountingHoles: {
    enabled: boolean;
    insetIn: number;
    diameterIn: number;
  };
  layoutMode: 'grid' | 'freeform';
  assemblyOption: 'bare_panel' | 'bare_with_led' | 'request_prewired';
  switchCount: 4 | 6 | 8 | 12;
  rows: 1 | 2;
  includeBreakers: boolean;
  breakerDiameterIn: 0.438 | 0.5;
  autoSize: boolean;
  components: MarinePanelComponent[];
}

export interface NormalizedDocument {
  sourceType: 'dxf_upload' | 'marine_panel';
  filename: string;
  detectedUnit: DetectedUnit;
  /** Unit in which all entity coordinates and bounds are currently expressed */
  unit: PhysicalUnit;
  bounds: BoundingBox;
  layers: LayerSummary[];
  entities: NormalizedEntity[];
  warnings: string[];
  marineConfig?: MarinePanelConfig;
}

export type MaterialCategory =
  | 'acrylic'
  | 'delrin'
  | 'anodized'
  | 'phenolic'
  | 'gasket'
  | 'foam';

export interface MaterialSpec {
  id: string;
  name: string;
  category: MaterialCategory;
  thicknessIn: number;
  sheetWidthIn: number;
  sheetHeightIn: number;
  costPerSqIn: number;
  /** 0 indicates CO2 engrave/mark only (cannot cut through on CO2 laser) */
  cutSpeedInPerMin: number;
  engraveRateSqInPerMin: number;
  kerfIn: number;
  supports3mAdhesive: boolean;
  isReverseEngravable?: boolean;
  previewSurfaceHex: string;
  previewEngraveHex: string;
}

export interface MachineBedSpec {
  id: MachineId;
  name: string;
  widthIn: number;
  heightIn: number;
  laserSpec: string;
}

export type DfmSeverity = 'error' | 'warning' | 'info';

export type DfmIssueCode =
  | 'EMPTY_GEOMETRY'
  | 'UNITLESS_DXF'
  | 'BED_EXCEEDS_MIRA_6X'
  | 'BED_EXCEEDS_MIRA_9X'
  | 'BED_FITS_ROTATED'
  | 'MATERIAL_NO_CO2_CUT'
  | 'OPEN_CONTOUR'
  | 'DUPLICATE_SEGMENT'
  | 'MICRO_FEATURE'
  | 'MARINE_BRIDGE_TOO_NARROW'
  | 'MARINE_MOUNTING_CLEARANCE';

export interface DfmIssue {
  code: DfmIssueCode;
  severity: DfmSeverity;
  title: string;
  message: string;
  suggestion?: string;
  affectedEntityIds?: string[];
}

export interface DfmReport {
  hasErrors: boolean;
  hasWarnings: boolean;
  fitsMira6x: boolean;
  fitsMira9x: boolean;
  requiresRotationForBed: boolean;
  issues: DfmIssue[];
}

export interface LightBurnExportOptions {
  exportUnit?: PhysicalUnit;
  mirrorHorizontal?: boolean;
  paddingIn?: number;
  /** Convert text entities into vector <path> outlines using bundled opentype.js font */
  outlineText?: boolean;
}

export interface LightBurnExportResult {
  svg: string;
  unit: PhysicalUnit;
  width: number;
  height: number;
  widthIn: number;
  heightIn: number;
  outlinedTextCount: number;
  entityCounts: {
    cut: number;
    engrave: number;
    score: number;
    ignored: number;
  };
}

export interface PricingInput {
  widthIn: number;
  heightIn: number;
  totalCutLengthIn: number;
  totalEngraveAreaSqIn: number;
  material: MaterialSpec;
  quantity: number;
  add3mAdhesive: boolean;
  isRush48h: boolean;
  assemblyOption?: 'bare_panel' | 'bare_with_led' | 'request_prewired';
}

export interface PricingBreakdown {
  partAreaSqIn: number;
  materialCostPerUnit: number;
  machineMinutesPerUnit: number;
  machineCostPerUnit: number;
  adhesiveCostPerUnit: number;
  ledKitAddon: number;
  setupFee: number;
  quantityDiscountPct: number;
  subtotalBeforeMin: number;
  minimumFloorApplied: boolean;
  subtotal: number;
  rushFee: number;
  total: number;
  unitPrice: number;
}

export interface PartJobSpecs {
  materialId: string;
  quantity: number;
  add3mAdhesive: boolean;
  keepProtectiveMasking: boolean;
  operatorNotes: string;
  customerVerifiedProof: boolean;
}

export interface CartLinePricing {
  quantity: number;
  quantityDiscountPct: number;
  machineMinutesTotal: number;
  lineProductionTotal: number;
  unitProductionPrice: number;
}

export interface CartPricingBreakdown {
  lines: CartLinePricing[];
  productionTotal: number;
  ledKitAddonTotal: number;
  setupFee: number;
  totalMachineMinutes: number;
  subtotalBeforeMin: number;
  minimumFloorApplied: boolean;
  subtotal: number;
  rushFee: number;
  total: number;
}

export interface FitmentProofOptions {
  materialName?: string;
  quantity?: number;
  operatorNotes?: string;
}

export interface FitmentProofResult {
  pdfBytes: Uint8Array;
  pageOrientation: 'landscape' | 'portrait';
  pageWidthIn: number;
  pageHeightIn: number;
  partWidthIn: number;
  partHeightIn: number;
  fitsSinglePageLetter: boolean;
  calibrationSquarePt: number;
}
