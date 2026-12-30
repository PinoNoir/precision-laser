import { normalizeAngle } from './dxfGeometry';
import { toInches } from './machineConfig';
import type {
  LaserOperation,
  LayerMapping,
  LayerSummary,
  NormalizedDocument,
  NormalizedEntity,
  PathMetrics,
} from './types';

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

export function entityPerimeterLength(ent: NormalizedEntity): number {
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

export function entityEngraveArea(ent: NormalizedEntity): number {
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
