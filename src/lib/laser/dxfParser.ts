import DxfParser, { type IDxf } from 'dxf-parser';
import {
  IDENTITY_TRANSFORM,
  type Transform2D,
  angleIsInCcwSweep,
  applyTransform,
  cleanMtext,
  computeEntitiesBounds,
  expandBoundsWithPoint,
  normalizeAngle,
  sampleBSpline,
  tessellateBulgeSegment,
} from './dxfGeometry';
import { suggestOperationForLayer } from './pathMetrics';
import type {
  ArcEntity,
  CircleEntity,
  DetectedUnit,
  LayerSummary,
  LineEntity,
  NormalizedDocument,
  NormalizedEntity,
  PhysicalUnit,
  Point2D,
  PolylineEntity,
  TextEntity,
} from './types';

export {
  buildDefaultLayerMapping,
  computePathMetrics,
  suggestOperationForLayer,
} from './pathMetrics';
export { SAMPLE_BRACKET_DXF, SAMPLE_DFM_WARNING_DXF } from './sampleDxfFixtures';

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

function detectDxfUnit(dxf: IDxf): { detected: DetectedUnit; effective: PhysicalUnit } {
  const insUnits = dxf.header?.['$INSUNITS'];
  if (insUnits === 1) return { detected: 'in', effective: 'in' };
  if (insUnits === 4) return { detected: 'mm', effective: 'mm' };
  return { detected: 'unitless', effective: 'in' };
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
        processEntities(
          block.entities as unknown as RawEntityLike[],
          blockTransform,
          layer,
          depth + 1
        );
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
      } else if (
        (ent.type === 'LWPOLYLINE' || ent.type === 'POLYLINE') &&
        ent.vertices &&
        ent.vertices.length >= 2
      ) {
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
              fontSize: Math.max(
                0.05,
                (ent.textHeight ?? ent.height ?? 0.25) * Math.abs(transform.sy)
              ),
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
            expandBoundsWithPoint(
              rawBounds,
              ent.cx + ent.r * Math.cos(c),
              ent.cy + ent.r * Math.sin(c)
            );
          }
        }
        break;
      }
      case 'text':
        expandBoundsWithPoint(rawBounds, ent.x, ent.y);
        expandBoundsWithPoint(
          rawBounds,
          ent.x + ent.text.length * ent.fontSize * 0.62,
          ent.y + ent.fontSize
        );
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
