import type { BoundingBox, NormalizedEntity, Point2D } from './types';

export interface Transform2D {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  rotRad: number;
}

export const IDENTITY_TRANSFORM: Transform2D = { tx: 0, ty: 0, sx: 1, sy: 1, rotRad: 0 };

export function applyTransform(p: Point2D, t: Transform2D): Point2D {
  const sx = p.x * t.sx;
  const sy = p.y * t.sy;
  const cos = Math.cos(t.rotRad);
  const sin = Math.sin(t.rotRad);
  return {
    x: sx * cos - sy * sin + t.tx,
    y: sx * sin + sy * cos + t.ty,
  };
}

export function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2;
  let a = rad % twoPi;
  if (a < 0) a += twoPi;
  return a;
}

export function angleIsInCcwSweep(angle: number, start: number, end: number): boolean {
  const a = normalizeAngle(angle);
  const s = normalizeAngle(start);
  const e = normalizeAngle(end);
  if (Math.abs(e - s) < 1e-9) return true;
  if (s < e) return a >= s && a <= e;
  return a >= s || a <= e;
}

export function expandBoundsWithPoint(
  b: { minX: number; minY: number; maxX: number; maxY: number },
  x: number,
  y: number
) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (x < b.minX) b.minX = x;
  if (y < b.minY) b.minY = y;
  if (x > b.maxX) b.maxX = x;
  if (y > b.maxY) b.maxY = y;
}

/**
 * Expands a polyline segment with a DXF bulge (tan(theta / 4)) into smooth points in Y-up space.
 */
export function tessellateBulgeSegment(p1: Point2D, p2: Point2D, bulge: number): Point2D[] {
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
export function sampleBSpline(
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
export function cleanMtext(raw: string): string {
  return raw
    .replace(/\\P/gi, ' ')
    .replace(/\\[A-Za-z][^;]*;/g, '')
    .replace(/[{}]/g, '')
    .trim();
}

/**
 * Computes Y-down bounding box of normalized entities.
 */
export function computeEntitiesBounds(entities: NormalizedEntity[]): BoundingBox {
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
            : angleIsInCcwSweep(c, entity.startAngleRad, entEndAngle(entity));
          if (inside) {
            expandBoundsWithPoint(
              b,
              entity.cx + entity.r * Math.cos(c),
              entity.cy + entity.r * Math.sin(c)
            );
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

function entEndAngle(arc: { endAngleRad: number }): number {
  return arc.endAngleRad;
}
