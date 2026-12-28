import DxfParser, { type IDxf } from 'dxf-parser';
import { toInches } from './machineConfig';
import type {
  ArcEntity,
  BoundingBox,
  CircleEntity,
  DetectedUnit,
  LayerMapping,
  LayerSummary,
  LaserOperation,
  LineEntity,
  NormalizedDocument,
  NormalizedEntity,
  PathMetrics,
  PhysicalUnit,
  Point2D,
  PolylineEntity,
  TextEntity,
} from './types';

interface RawVertex {
  x: number;
  y: number;
  bulge?: number;
}

interface RawEntityLike {
  type: string;
  layer?: string;
  vertices?: RawVertex[];
  shape?: boolean;
  closed?: boolean;
  center?: Point2D;
  radius?: number;
  startAngle?: number;
  endAngle?: number;
  majorAxisEndPoint?: Point2D;
  axisRatio?: number;
  controlPoints?: Point2D[];
  fitPoints?: Point2D[];
  knotValues?: number[];
  degreeOfSplineCurve?: number;
  text?: string;
  startPoint?: Point2D;
  position?: Point2D;
  textHeight?: number;
  height?: number;
  name?: string;
  xScale?: number;
  yScale?: number;
  rotation?: number;
}

interface Transform2D {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  rotRad: number;
}

const IDENTITY_TRANSFORM: Transform2D = { tx: 0, ty: 0, sx: 1, sy: 1, rotRad: 0 };

function applyTransform(p: Point2D, t: Transform2D): Point2D {
  const sx = p.x * t.sx;
  const sy = p.y * t.sy;
  const cos = Math.cos(t.rotRad);
  const sin = Math.sin(t.rotRad);
  return {
    x: sx * cos - sy * sin + t.tx,
    y: sx * sin + sy * cos + t.ty,
  };
}

function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2;
  let a = rad % twoPi;
  if (a < 0) a += twoPi;
  return a;
}

/**
 * Expands a polyline segment with a DXF bulge (tan(theta / 4)) into smooth points in Y-up space.
 */
function tessellateBulgeSegment(p1: Point2D, p2: Point2D, bulge: number): Point2D[] {
  if (!bulge || Math.abs(bulge) < 1e-6) {
    return [p2];
  }
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const chord = Math.hypot(dx, dy);
  if (chord < 1e-9) return [p2];

  const theta = 4 * Math.atan(bulge); // signed included angle (CCW > 0, CW < 0)
  const radius = chord / (2 * Math.sin(Math.abs(theta) / 2));
  const halfAngle = Math.abs(theta) / 2;
  const sagittaCenterDist = radius * Math.cos(halfAngle);

  // Unit normal to the left of p1 -> p2
  const nx = -dy / chord;
  const ny = dx / chord;
  const sign = bulge >= 0 ? 1 : -1;
  const centerDistSigned = (Math.abs(theta) > Math.PI ? -1 : 1) * sign * sagittaCenterDist;

  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const cx = mx + nx * centerDistSigned;
  const cy = my + ny * centerDistSigned;

  const startAngle = Math.atan2(p1.y - cy, p1.x - cx);
  const segments = Math.max(8, Math.ceil((Math.abs(theta) / (Math.PI * 2)) * 48));
  const pts: Point2D[] = [];
  for (let i = 1; i <= segments; i++) {
    const a = startAngle + (theta * i) / segments;
    pts.push({ x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a) });
  }
  return pts;
}

/**
 * Evaluates a B-spline via Cox-de Boor recursion into sampled points.
 */
function sampleBSpline(
  controlPoints: Point2D[],
  degree: number,
  knots: number[],
  samples = 48
): Point2D[] {
  const n = controlPoints.length - 1;
  if (n < 1) return controlPoints;
  const p = Math.min(Math.max(1, degree || 3), n);

  // Build uniform clamped knot vector if DXF knots are missing or invalid
  let U = knots;
  if (!U || U.length !== n + p + 2) {
    U = [];
    for (let i = 0; i <= n + p + 1; i++) {
      if (i <= p) U.push(0);
      else if (i >= n + 1) U.push(1);
      else U.push((i - p) / (n - p + 1));
    }
  }

  const uMin = U[p];
  const uMax = U[n + 1];
  if (uMax <= uMin) return controlPoints;

  const evalPoint = (u: number): Point2D => {
    // De Boor algorithm
    let k = p;
    for (let i = p; i <= n; i++) {
      if (u >= U[i] && u < U[i + 1]) {
        k = i;
        break;
      }
    }
    if (u >= uMax) k = n;

    const d: Point2D[] = [];
    for (let j = 0; j <= p; j++) {
      const idx = Math.max(0, Math.min(n, k - p + j));
      d.push({ ...controlPoints[idx] });
    }
    for (let r = 1; r <= p; r++) {
      for (let j = p; j >= r; j--) {
        const denom = U[j + 1 + k - r] - U[j + k - p];
        const alpha = denom > 1e-12 ? (u - U[j + k - p]) / denom : 0;
        d[j] = {
          x: (1 - alpha) * d[j - 1].x + alpha * d[j].x,
          y: (1 - alpha) * d[j - 1].y + alpha * d[j].y,
        };
      }
    }
    return d[p];
  };

  const out: Point2D[] = [];
  for (let i = 0; i <= samples; i++) {
    const u = uMin + ((uMax - uMin) * i) / samples;
    out.push(evalPoint(u));
  }
  return out;
}

/**
 * Strips basic AutoCAD MTEXT inline formatting codes like {\fArial;...}, \P, \H...;
 */
function cleanMtext(raw: string): string {
  return raw
    .replace(/\\P/gi, ' ')
    .replace(/\\[A-Za-z][^;]*;/g, '')
    .replace(/[{}]/g, '')
    .trim();
}

export function suggestOperationForLayer(layerName: string): LaserOperation {
  const upper = layerName.toUpperCase();
  if (
    upper.includes('DIM') ||
    upper.includes('REF') ||
    upper.includes('DEFPOINT') ||
    upper.includes('GUIDE') ||
    upper.includes('CONSTRUCTION') ||
    upper.includes('IGNORE') ||
    upper.includes('BORDER') ||
    upper.includes('TITLE')
  ) {
    return 'ignore';
  }
  if (
    upper.includes('ENGRAVE') ||
    upper.includes('ETCH') ||
    upper.includes('TEXT') ||
    upper.includes('LABEL') ||
    upper.includes('ICON') ||
    upper.includes('FILL')
  ) {
    return 'engrave';
  }
  if (
    upper.includes('SCORE') ||
    upper.includes('MARK') ||
    upper.includes('BEND') ||
    upper.includes('FOLD') ||
    upper.includes('SCRIB')
  ) {
    return 'score';
  }
  return 'cut';
}

export function buildDefaultLayerMapping(layers: LayerSummary[]): LayerMapping {
  const mapping: LayerMapping = {};
  for (const layer of layers) {
    mapping[layer.name] = layer.suggestedOperation;
  }
  return mapping;
}

function detectDxfUnit(dxf: IDxf): { detected: DetectedUnit; effective: PhysicalUnit } {
  const insUnits = dxf.header?.['$INSUNITS'];
  if (insUnits === 1) return { detected: 'in', effective: 'in' };
  if (insUnits === 4) return { detected: 'mm', effective: 'mm' };
  return { detected: 'unitless', effective: 'in' };
}

function expandBoundsWithPoint(b: { minX: number; minY: number; maxX: number; maxY: number }, x: number, y: number) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (x < b.minX) b.minX = x;
  if (y < b.minY) b.minY = y;
  if (x > b.maxX) b.maxX = x;
  if (y > b.maxY) b.maxY = y;
}

function angleIsInCcwSweep(angle: number, start: number, end: number): boolean {
  const a = normalizeAngle(angle);
  const s = normalizeAngle(start);
  const e = normalizeAngle(end);
  if (Math.abs(e - s) < 1e-9) return true;
  if (s < e) return a >= s && a <= e;
  return a >= s || a <= e;
}

function computeEntitiesBounds(entities: NormalizedEntity[]): BoundingBox {
  const b = {
    minX: Number.POSITIVE_INFINITY,
    minY: Number.POSITIVE_INFINITY,
    maxX: Number.NEGATIVE_INFINITY,
    maxY: Number.NEGATIVE_INFINITY,
  };

  for (const entity of entities) {
    switch (entity.type) {
      case 'line':
        expandBoundsWithPoint(b, entity.x1, entity.y1);
        expandBoundsWithPoint(b, entity.x2, entity.y2);
        break;
      case 'polyline':
        for (const p of entity.points) {
          expandBoundsWithPoint(b, p.x, p.y);
        }
        break;
      case 'circle':
        expandBoundsWithPoint(b, entity.cx - entity.r, entity.cy - entity.r);
        expandBoundsWithPoint(b, entity.cx + entity.r, entity.cy + entity.r);
        break;
      case 'arc': {
        expandBoundsWithPoint(
          b,
          entity.cx + entity.r * Math.cos(entity.startAngleRad),
          entity.cy + entity.r * Math.sin(entity.startAngleRad)
        );
        expandBoundsWithPoint(
          b,
          entity.cx + entity.r * Math.cos(entity.endAngleRad),
          entity.cy + entity.r * Math.sin(entity.endAngleRad)
        );
        // Check cardinal extrema in Y-down space
        const cardinals = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
        for (const c of cardinals) {
          // If ccw in Y-down, sweep decreases angle from start -> end; otherwise increases.
          const inside = entity.ccw
            ? angleIsInCcwSweep(c, entity.endAngleRad, entity.startAngleRad)
            : angleIsInCcwSweep(c, entity.startAngleRad, entity.endAngleRad);
          if (inside) {
            expandBoundsWithPoint(b, entity.cx + entity.r * Math.cos(c), entity.cy + entity.r * Math.sin(c));
          }
        }
        break;
      }
      case 'rounded_rect':
        expandBoundsWithPoint(b, entity.x, entity.y);
        expandBoundsWithPoint(b, entity.x + entity.width, entity.y + entity.height);
        break;
      case 'text': {
        const approxW = entity.text.length * entity.fontSize * 0.62;
        const left =
          entity.anchor === 'middle'
            ? entity.x - approxW / 2
            : entity.anchor === 'end'
              ? entity.x - approxW
              : entity.x;
        expandBoundsWithPoint(b, left, entity.y - entity.fontSize * 0.85);
        expandBoundsWithPoint(b, left + approxW, entity.y + entity.fontSize * 0.2);
        break;
      }
      case 'icon':
        expandBoundsWithPoint(b, entity.x - entity.size / 2, entity.y - entity.size / 2);
        expandBoundsWithPoint(b, entity.x + entity.size / 2, entity.y + entity.size / 2);
        break;
    }
  }

  if (!Number.isFinite(b.minX)) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
  }
  return {
    minX: b.minX,
    minY: b.minY,
    maxX: b.maxX,
    maxY: b.maxY,
    width: Math.max(0, b.maxX - b.minX),
    height: Math.max(0, b.maxY - b.minY),
  };
}

/**
 * Parses an ASCII DXF string into a normalized Y-down document anchored at origin (0, 0).
 */
export function parseDxfString(dxfContent: string, filename = 'uploaded.dxf'): NormalizedDocument {
  if (!dxfContent || !dxfContent.trim()) {
    throw new Error('DXF file is empty.');
  }

  const parser = new DxfParser();
  const parsed = parser.parseSync(dxfContent);
  if (!parsed) {
    throw new Error('Could not parse DXF content. Verify the file is a valid ASCII .dxf export.');
  }

  const { detected, effective } = detectDxfUnit(parsed);
  const warnings: string[] = [];
  let idCounter = 1;
  const nextId = (prefix: string) => `${prefix}_${idCounter++}`;

  // Collect entities in raw Y-up DXF coordinates first
  const rawEntitiesYUp: NormalizedEntity[] = [];

  const processEntities = (
    entities: RawEntityLike[],
    transform: Transform2D,
    inheritedLayer?: string,
    depth = 0
  ) => {
    if (depth > 8) {
      warnings.push('Deeply nested DXF block reference exceeded recursion limit and was skipped.');
      return;
    }

    for (const ent of entities) {
      const layer = ent.layer && ent.layer !== '0' ? ent.layer : inheritedLayer ?? ent.layer ?? '0';

      if (ent.type === 'INSERT' && ent.name && parsed.blocks?.[ent.name]) {
        const block = parsed.blocks[ent.name];
        const rotRad = ((ent.rotation ?? 0) * Math.PI) / 180;
        const pos = ent.position ?? { x: 0, y: 0 };
        const base = block.position ?? { x: 0, y: 0 };
        const sx = ent.xScale ?? 1;
        const sy = ent.yScale ?? 1;

        const blockTransform: Transform2D = {
          tx: transform.tx + pos.x - base.x * sx,
          ty: transform.ty + pos.y - base.y * sy,
          sx: transform.sx * sx,
          sy: transform.sy * sy,
          rotRad: transform.rotRad + rotRad,
        };
        processEntities(block.entities as unknown as RawEntityLike[], blockTransform, layer, depth + 1);
        continue;
      }

      if (ent.type === 'LINE' && ent.vertices && ent.vertices.length >= 2) {
        const p1 = applyTransform(ent.vertices[0], transform);
        const p2 = applyTransform(ent.vertices[1], transform);
        const line: LineEntity = {
          id: nextId('line'),
          type: 'line',
          layer,
          x1: p1.x,
          y1: p1.y,
          x2: p2.x,
          y2: p2.y,
        };
        rawEntitiesYUp.push(line);
      } else if ((ent.type === 'LWPOLYLINE' || ent.type === 'POLYLINE') && ent.vertices && ent.vertices.length >= 2) {
        const verts = ent.vertices;
        const closed = Boolean(ent.shape || ent.closed);
        const pts: Point2D[] = [applyTransform(verts[0], transform)];
        const segCount = closed ? verts.length : verts.length - 1;
        for (let i = 0; i < segCount; i++) {
          const a = verts[i];
          const b = verts[(i + 1) % verts.length];
          const expanded = tessellateBulgeSegment(a, b, a.bulge ?? 0);
          for (const ep of expanded) {
            pts.push(applyTransform(ep, transform));
          }
        }
        // If closed, remove duplicate closing vertex since `closed: true` implies closure
        if (closed && pts.length > 2) {
          const first = pts[0];
          const last = pts[pts.length - 1];
          if (Math.hypot(first.x - last.x, first.y - last.y) < 1e-6) {
            pts.pop();
          }
        }
        const poly: PolylineEntity = {
          id: nextId('poly'),
          type: 'polyline',
          layer,
          points: pts,
          closed,
        };
        rawEntitiesYUp.push(poly);
      } else if (ent.type === 'CIRCLE' && ent.center && typeof ent.radius === 'number') {
        const c = applyTransform(ent.center, transform);
        const scale = (Math.abs(transform.sx) + Math.abs(transform.sy)) / 2;
        const circle: CircleEntity = {
          id: nextId('circle'),
          type: 'circle',
          layer,
          cx: c.x,
          cy: c.y,
          r: Math.abs(ent.radius * scale),
        };
        rawEntitiesYUp.push(circle);
      } else if (
        ent.type === 'ARC' &&
        ent.center &&
        typeof ent.radius === 'number' &&
        typeof ent.startAngle === 'number' &&
        typeof ent.endAngle === 'number'
      ) {
        const c = applyTransform(ent.center, transform);
        const scale = (Math.abs(transform.sx) + Math.abs(transform.sy)) / 2;
        const arc: ArcEntity = {
          id: nextId('arc'),
          type: 'arc',
          layer,
          cx: c.x,
          cy: c.y,
          r: Math.abs(ent.radius * scale),
          // Still Y-up here; flipped cleanly below
          startAngleRad: ent.startAngle + transform.rotRad,
          endAngleRad: ent.endAngle + transform.rotRad,
          ccw: true,
        };
        rawEntitiesYUp.push(arc);
      } else if (ent.type === 'ELLIPSE' && ent.center && ent.majorAxisEndPoint) {
        const cx = ent.center.x;
        const cy = ent.center.y;
        const mx = ent.majorAxisEndPoint.x;
        const my = ent.majorAxisEndPoint.y;
        const rx = Math.hypot(mx, my);
        const ry = rx * (ent.axisRatio ?? 1);
        const rot = Math.atan2(my, mx);
        const start = ent.startAngle ?? 0;
        const end = ent.endAngle ?? Math.PI * 2;
        const sweep = end > start ? end - start : Math.PI * 2;
        const isClosed = Math.abs(sweep - Math.PI * 2) < 1e-4;
        const steps = 48;
        const pts: Point2D[] = [];
        for (let i = 0; i < (isClosed ? steps : steps + 1); i++) {
          const t = start + (sweep * i) / steps;
          const lx = rx * Math.cos(t);
          const ly = ry * Math.sin(t);
          const px = cx + lx * Math.cos(rot) - ly * Math.sin(rot);
          const py = cy + lx * Math.sin(rot) + ly * Math.cos(rot);
          pts.push(applyTransform({ x: px, y: py }, transform));
        }
        rawEntitiesYUp.push({
          id: nextId('ellipse'),
          type: 'polyline',
          layer,
          points: pts,
          closed: isClosed,
        });
      } else if (ent.type === 'SPLINE') {
        const srcPoints =
          ent.controlPoints && ent.controlPoints.length >= 2
            ? sampleBSpline(
                ent.controlPoints,
                ent.degreeOfSplineCurve ?? 3,
                ent.knotValues ?? [],
                Math.max(24, ent.controlPoints.length * 8)
              )
            : ent.fitPoints ?? [];
        if (srcPoints.length >= 2) {
          rawEntitiesYUp.push({
            id: nextId('spline'),
            type: 'polyline',
            layer,
            points: srcPoints.map((p) => applyTransform(p, transform)),
            closed: Boolean(ent.closed),
          });
        }
      } else if ((ent.type === 'TEXT' || ent.type === 'MTEXT') && ent.text) {
        const pos = ent.startPoint ?? ent.position;
        if (pos) {
          const p = applyTransform(pos, transform);
          const cleaned = ent.type === 'MTEXT' ? cleanMtext(ent.text) : ent.text.trim();
          if (cleaned) {
            const textEnt: TextEntity = {
              id: nextId('text'),
              type: 'text',
              layer,
              x: p.x,
              y: p.y,
              text: cleaned,
              fontSize: Math.max(0.05, (ent.textHeight ?? ent.height ?? 0.25) * Math.abs(transform.sy)),
              anchor: 'start',
            };
            rawEntitiesYUp.push(textEnt);
          }
        }
      } else if (ent.type !== 'DIMENSION' && ent.type !== 'SOLID' && ent.type !== 'POINT') {
        warnings.push(`Skipped unsupported DXF entity type "${ent.type}" on layer "${layer}".`);
      }
    }
  };

  processEntities((parsed.entities ?? []) as unknown as RawEntityLike[], IDENTITY_TRANSFORM);

  // Compute raw Y-up bounds so we can flip Y cleanly and shift origin to (0, 0)
  const rawBounds = {
    minX: Number.POSITIVE_INFINITY,
    minY: Number.POSITIVE_INFINITY,
    maxX: Number.NEGATIVE_INFINITY,
    maxY: Number.NEGATIVE_INFINITY,
  };

  for (const ent of rawEntitiesYUp) {
    switch (ent.type) {
      case 'line':
        expandBoundsWithPoint(rawBounds, ent.x1, ent.y1);
        expandBoundsWithPoint(rawBounds, ent.x2, ent.y2);
        break;
      case 'polyline':
        for (const p of ent.points) expandBoundsWithPoint(rawBounds, p.x, p.y);
        break;
      case 'circle':
        expandBoundsWithPoint(rawBounds, ent.cx - ent.r, ent.cy - ent.r);
        expandBoundsWithPoint(rawBounds, ent.cx + ent.r, ent.cy + ent.r);
        break;
      case 'arc': {
        expandBoundsWithPoint(
          rawBounds,
          ent.cx + ent.r * Math.cos(ent.startAngleRad),
          ent.cy + ent.r * Math.sin(ent.startAngleRad)
        );
        expandBoundsWithPoint(
          rawBounds,
          ent.cx + ent.r * Math.cos(ent.endAngleRad),
          ent.cy + ent.r * Math.sin(ent.endAngleRad)
        );
        for (const c of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
          if (angleIsInCcwSweep(c, ent.startAngleRad, ent.endAngleRad)) {
            expandBoundsWithPoint(rawBounds, ent.cx + ent.r * Math.cos(c), ent.cy + ent.r * Math.sin(c));
          }
        }
        break;
      }
      case 'text':
        expandBoundsWithPoint(rawBounds, ent.x, ent.y);
        expandBoundsWithPoint(rawBounds, ent.x + ent.text.length * ent.fontSize * 0.62, ent.y + ent.fontSize);
        break;
    }
  }

  const originX = Number.isFinite(rawBounds.minX) ? rawBounds.minX : 0;
  const maxY = Number.isFinite(rawBounds.maxY) ? rawBounds.maxY : 0;

  // Flip Y-up -> Y-down and shift to (0, 0)
  const normalizedEntities: NormalizedEntity[] = rawEntitiesYUp.map((ent) => {
    switch (ent.type) {
      case 'line':
        return {
          ...ent,
          x1: ent.x1 - originX,
          y1: maxY - ent.y1,
          x2: ent.x2 - originX,
          y2: maxY - ent.y2,
        };
      case 'polyline':
        return {
          ...ent,
          points: ent.points.map((p) => ({ x: p.x - originX, y: maxY - p.y })),
        };
      case 'circle':
        return {
          ...ent,
          cx: ent.cx - originX,
          cy: maxY - ent.cy,
        };
      case 'arc':
        return {
          ...ent,
          cx: ent.cx - originX,
          cy: maxY - ent.cy,
          // Negating angles maps Y-up CCW to Y-down CCW (SVG sweep-flag = 0)
          startAngleRad: normalizeAngle(-ent.startAngleRad),
          endAngleRad: normalizeAngle(-ent.endAngleRad),
          ccw: true,
        };
      case 'text':
        return {
          ...ent,
          x: ent.x - originX,
          y: maxY - ent.y,
        };
      default:
        return ent;
    }
  });

  // Summarize layers
  const layerCounts = new Map<string, number>();
  for (const ent of normalizedEntities) {
    layerCounts.set(ent.layer, (layerCounts.get(ent.layer) ?? 0) + 1);
  }
  const layerTable = parsed.tables?.layer?.layers ?? {};
  const layers: LayerSummary[] = Array.from(layerCounts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, entityCount]) => ({
      name,
      entityCount,
      aciColor: layerTable[name]?.colorIndex,
      suggestedOperation: suggestOperationForLayer(name),
    }));

  const bounds = computeEntitiesBounds(normalizedEntities);

  return {
    sourceType: 'dxf_upload',
    filename,
    detectedUnit: detected,
    unit: effective,
    bounds,
    layers,
    entities: normalizedEntities,
    warnings,
  };
}

/**
 * Re-interprets the physical unit of a DXF document (e.g. toggling 14.25 mm <-> 14.25 in)
 * without altering numeric coordinates, so engineers can immediately fix unitless DXF scale.
 */
export function reinterpretDocumentUnit(
  doc: NormalizedDocument,
  newUnit: PhysicalUnit
): NormalizedDocument {
  if (doc.unit === newUnit) return doc;
  return {
    ...doc,
    unit: newUnit,
  };
}

function entityPerimeterLength(ent: NormalizedEntity): number {
  switch (ent.type) {
    case 'line':
      return Math.hypot(ent.x2 - ent.x1, ent.y2 - ent.y1);
    case 'polyline': {
      let len = 0;
      for (let i = 0; i < ent.points.length - 1; i++) {
        len += Math.hypot(
          ent.points[i + 1].x - ent.points[i].x,
          ent.points[i + 1].y - ent.points[i].y
        );
      }
      if (ent.closed && ent.points.length > 2) {
        const last = ent.points[ent.points.length - 1];
        const first = ent.points[0];
        len += Math.hypot(first.x - last.x, first.y - last.y);
      }
      return len;
    }
    case 'circle':
      return 2 * Math.PI * ent.r;
    case 'arc': {
      const s = normalizeAngle(ent.startAngleRad);
      const e = normalizeAngle(ent.endAngleRad);
      const sweep = ent.ccw
        ? s >= e
          ? s - e
          : s + Math.PI * 2 - e
        : e >= s
          ? e - s
          : e + Math.PI * 2 - s;
      return ent.r * (sweep < 1e-6 ? Math.PI * 2 : sweep);
    }
    case 'rounded_rect': {
      const r = Math.min(ent.radius, ent.width / 2, ent.height / 2);
      return 2 * (ent.width - 2 * r) + 2 * (ent.height - 2 * r) + 2 * Math.PI * r;
    }
    default:
      return 0;
  }
}

function entityEngraveArea(ent: NormalizedEntity): number {
  switch (ent.type) {
    case 'text':
      // Approximate solid glyph ink coverage (~38% of text bounding box)
      return ent.text.length * ent.fontSize * 0.62 * ent.fontSize * 0.38;
    case 'icon':
      return ent.size * ent.size * 0.4;
    case 'circle':
      return Math.PI * ent.r * ent.r;
    case 'rounded_rect':
      return ent.width * ent.height;
    case 'polyline': {
      if (!ent.closed || ent.points.length < 3) return entityPerimeterLength(ent) * 0.02;
      // Shoelace area
      let area2 = 0;
      for (let i = 0; i < ent.points.length; i++) {
        const a = ent.points[i];
        const b = ent.points[(i + 1) % ent.points.length];
        area2 += a.x * b.y - b.x * a.y;
      }
      return Math.abs(area2) / 2;
    }
    default:
      return entityPerimeterLength(ent) * 0.02;
  }
}

export function computePathMetrics(
  doc: NormalizedDocument,
  layerMapping: LayerMapping
): PathMetrics {
  let cutLenRaw = 0;
  let scoreLenRaw = 0;
  let engraveAreaRaw = 0;
  let cutEntityCount = 0;
  let engraveEntityCount = 0;
  let scoreEntityCount = 0;
  let ignoredEntityCount = 0;

  for (const ent of doc.entities) {
    const op = layerMapping[ent.layer] ?? suggestOperationForLayer(ent.layer);
    if (op === 'ignore') {
      ignoredEntityCount++;
      continue;
    }
    if (op === 'cut') {
      cutEntityCount++;
      cutLenRaw += entityPerimeterLength(ent);
    } else if (op === 'score') {
      scoreEntityCount++;
      scoreLenRaw += entityPerimeterLength(ent);
    } else if (op === 'engrave') {
      engraveEntityCount++;
      engraveAreaRaw += entityEngraveArea(ent);
    }
  }

  const unitToIn = toInches(1, doc.unit);
  return {
    totalCutLengthIn: cutLenRaw * unitToIn,
    totalScoreLengthIn: scoreLenRaw * unitToIn,
    totalEngraveAreaSqIn: engraveAreaRaw * unitToIn * unitToIn,
    cutEntityCount,
    engraveEntityCount,
    scoreEntityCount,
    ignoredEntityCount,
  };
}

/**
 * Sample 6.0" x 3.5" aerospace GSE mounting bracket DXF with OUTER (cut),
 * ENGRAVE (text), SCORE (fold/alignment mark), and DIMS (reference) layers.
 */
export const SAMPLE_BRACKET_DXF = `0
SECTION
2
HEADER
9
$INSUNITS
70
1
0
ENDSEC
0
SECTION
2
ENTITIES
0
LWPOLYLINE
8
OUTER
90
4
70
1
10
0.0
20
0.0
10
6.0
20
0.0
10
6.0
20
3.5
10
0.0
20
3.5
0
CIRCLE
8
OUTER
10
0.5
20
0.5
40
0.125
0
CIRCLE
8
OUTER
10
5.5
20
0.5
40
0.125
0
CIRCLE
8
OUTER
10
5.5
20
3.0
40
0.125
0
CIRCLE
8
OUTER
10
0.5
20
3.0
40
0.125
0
CIRCLE
8
OUTER
10
3.0
20
1.75
40
0.625
0
LINE
8
SCORE
10
1.25
20
0.25
11
1.25
21
3.25
0
TEXT
8
ENGRAVE
10
1.65
20
2.75
40
0.22
1
KSC-GSE-042 REV B
0
LINE
8
DIMS
10
0.0
20
-0.35
11
6.0
21
-0.35
0
ENDSEC
0
EOF`;

/**
 * Sample DXF intentionally containing an open cut contour and duplicate overlapping line
 * so operators can verify DFM alerts immediately.
 */
export const SAMPLE_DFM_WARNING_DXF = `0
SECTION
2
HEADER
9
$INSUNITS
70
1
0
ENDSEC
0
SECTION
2
ENTITIES
0
LINE
8
CUT
10
0.0
20
0.0
11
4.0
21
0.0
0
LINE
8
CUT
10
0.0
20
0.0
11
4.0
21
0.0
0
LINE
8
CUT
10
4.0
20
0.0
11
4.0
21
2.5
0
LINE
8
CUT
10
4.0
20
2.5
11
0.0
21
2.5
0
CIRCLE
8
CUT
10
2.0
20
1.25
40
0.008
0
ENDSEC
0
EOF`;
