import type { Font, PathCommand } from 'opentype.js';
import { suggestOperationForLayer } from './dxfParser';
import {
  LIGHTBURN_COLORS,
  convertUnit,
  formatSvgNumber,
  getHairlineStroke,
  toInches,
} from './machineConfig';
import type {
  ArcEntity,
  IconEntity,
  LaserOperation,
  LayerMapping,
  LightBurnExportOptions,
  LightBurnExportResult,
  NormalizedDocument,
  NormalizedEntity,
  PhysicalUnit,
  Point2D,
  RoundedRectEntity,
  TextEntity,
} from './types';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2;
  let a = rad % twoPi;
  if (a < 0) a += twoPi;
  return a;
}

function angleIsInCcwSweep(angle: number, start: number, end: number): boolean {
  const a = normalizeAngle(angle);
  const s = normalizeAngle(start);
  const e = normalizeAngle(end);
  if (Math.abs(e - s) < 1e-9) return true;
  if (s < e) return a >= s && a <= e;
  return a >= s || a <= e;
}

function computeActiveBounds(entities: NormalizedEntity[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  const add = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  for (const ent of entities) {
    switch (ent.type) {
      case 'line':
        add(ent.x1, ent.y1);
        add(ent.x2, ent.y2);
        break;
      case 'polyline':
        for (const p of ent.points) add(p.x, p.y);
        break;
      case 'circle':
        add(ent.cx - ent.r, ent.cy - ent.r);
        add(ent.cx + ent.r, ent.cy + ent.r);
        break;
      case 'arc': {
        add(
          ent.cx + ent.r * Math.cos(ent.startAngleRad),
          ent.cy + ent.r * Math.sin(ent.startAngleRad)
        );
        add(
          ent.cx + ent.r * Math.cos(ent.endAngleRad),
          ent.cy + ent.r * Math.sin(ent.endAngleRad)
        );
        for (const c of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
          const inside = ent.ccw
            ? angleIsInCcwSweep(c, ent.endAngleRad, ent.startAngleRad)
            : angleIsInCcwSweep(c, ent.startAngleRad, ent.endAngleRad);
          if (inside) {
            add(ent.cx + ent.r * Math.cos(c), ent.cy + ent.r * Math.sin(c));
          }
        }
        break;
      }
      case 'rounded_rect':
        add(ent.x, ent.y);
        add(ent.x + ent.width, ent.y + ent.height);
        break;
      case 'text': {
        const w = ent.text.length * ent.fontSize * 0.62;
        const left =
          ent.anchor === 'middle' ? ent.x - w / 2 : ent.anchor === 'end' ? ent.x - w : ent.x;
        add(left, ent.y - ent.fontSize * 0.85);
        add(left + w, ent.y + ent.fontSize * 0.2);
        break;
      }
      case 'icon':
        add(ent.x - ent.size / 2, ent.y - ent.size / 2);
        add(ent.x + ent.size / 2, ent.y + ent.size / 2);
        break;
    }
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }
  return { minX, minY, maxX, maxY };
}

function buildRoundedRectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): string {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  const f = (n: number) => formatSvgNumber(n, 4);

  if (r < 1e-5) {
    return `M ${f(x)} ${f(y)} L ${f(x + w)} ${f(y)} L ${f(x + w)} ${f(y + h)} L ${f(x)} ${f(y + h)} Z`;
  }

  return [
    `M ${f(x + r)} ${f(y)}`,
    `L ${f(x + w - r)} ${f(y)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}`,
    `L ${f(x + w)} ${f(y + h - r)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}`,
    `L ${f(x + r)} ${f(y + h)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + h - r)}`,
    `L ${f(x)} ${f(y + r)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}`,
    'Z',
  ].join(' ');
}

function buildArcPath(
  arc: ArcEntity,
  mapPt: (x: number, y: number) => Point2D,
  scale: number,
  mirrored: boolean
): string {
  const f = (n: number) => formatSvgNumber(n, 4);
  const r = arc.r * scale;
  const startRaw = {
    x: arc.cx + arc.r * Math.cos(arc.startAngleRad),
    y: arc.cy + arc.r * Math.sin(arc.startAngleRad),
  };
  const endRaw = {
    x: arc.cx + arc.r * Math.cos(arc.endAngleRad),
    y: arc.cy + arc.r * Math.sin(arc.endAngleRad),
  };

  const pStart = mapPt(startRaw.x, startRaw.y);
  const pEnd = mapPt(endRaw.x, endRaw.y);

  const s = normalizeAngle(arc.startAngleRad);
  const e = normalizeAngle(arc.endAngleRad);
  const sweepRad = arc.ccw
    ? s >= e
      ? s - e
      : s + Math.PI * 2 - e
    : e >= s
      ? e - s
      : e + Math.PI * 2 - s;

  const largeArcFlag = sweepRad > Math.PI ? 1 : 0;
  // In Y-down SVG, ccw => sweep-flag 0; mirroring horizontally flips sweep direction
  const effectiveCcw = mirrored ? !arc.ccw : arc.ccw;
  const sweepFlag = effectiveCcw ? 0 : 1;

  return `M ${f(pStart.x)} ${f(pStart.y)} A ${f(r)} ${f(r)} 0 ${largeArcFlag} ${sweepFlag} ${f(pEnd.x)} ${f(pEnd.y)}`;
}

/**
 * Bakes an IconEntity's simple M/L/Z path strings directly into physical output coordinates
 * (with optional horizontal mirroring), avoiding SVG transform attributes for RDWorks/LightBurn reliability.
 */
function bakeIconPaths(
  icon: IconEntity,
  mapPt: (x: number, y: number) => Point2D
): string[] {
  const f = (n: number) => formatSvgNumber(n, 4);
  const half = icon.size / 2;
  const topLeftX = icon.x - half;
  const topLeftY = icon.y - half;
  const unitPerIconCoord = icon.size / icon.viewBoxSize;

  return icon.svgPaths.map((rawPath) => {
    const tokens = rawPath.match(/[MLZ]|-?\d*\.?\d+/gi) ?? [];
    const out: string[] = [];
    let i = 0;
    while (i < tokens.length) {
      const cmd = tokens[i].toUpperCase();
      if (cmd === 'Z') {
        out.push('Z');
        i += 1;
      } else if (cmd === 'M' || cmd === 'L') {
        const vx = Number(tokens[i + 1]);
        const vy = Number(tokens[i + 2]);
        const docX = topLeftX + vx * unitPerIconCoord;
        const docY = topLeftY + vy * unitPerIconCoord;
        const mapped = mapPt(docX, docY);
        out.push(`${cmd} ${f(mapped.x)} ${f(mapped.y)}`);
        i += 3;
      } else {
        i += 1;
      }
    }
    return out.join(' ');
  });
}

/**
 * Converts a TextEntity into a baked SVG <path> string using opentype.js so LightBurn
 * never substitutes missing system fonts.
 */
function textEntityToOutlinedPath(
  ent: TextEntity,
  font: Font,
  offsetX: number,
  offsetY: number,
  scale: number,
  paddingOut: number,
  totalWidthOut: number,
  mirrored: boolean
): string {
  const fontSizeOut = ent.fontSize * scale;
  const advanceW = font.getAdvanceWidth(ent.text, fontSizeOut);

  const rawXOut = (ent.x - offsetX) * scale + paddingOut;
  const rawYOut = (ent.y - offsetY) * scale + paddingOut;

  const startX =
    ent.anchor === 'middle'
      ? rawXOut - advanceW / 2
      : ent.anchor === 'end'
        ? rawXOut - advanceW
        : rawXOut;

  const path = font.getPath(ent.text, startX, rawYOut, fontSizeOut);
  const f = (n: number) => formatSvgNumber(n, 4);
  const mx = (x: number) => (mirrored ? totalWidthOut - x : x);

  const parts: string[] = [];
  for (const cmd of path.commands as PathCommand[]) {
    switch (cmd.type) {
      case 'M':
        parts.push(`M ${f(mx(cmd.x))} ${f(cmd.y)}`);
        break;
      case 'L':
        parts.push(`L ${f(mx(cmd.x))} ${f(cmd.y)}`);
        break;
      case 'Q':
        parts.push(`Q ${f(mx(cmd.x1))} ${f(cmd.y1)} ${f(mx(cmd.x))} ${f(cmd.y)}`);
        break;
      case 'C':
        parts.push(
          `C ${f(mx(cmd.x1))} ${f(cmd.y1)} ${f(mx(cmd.x2))} ${f(cmd.y2)} ${f(mx(cmd.x))} ${f(cmd.y)}`
        );
        break;
      case 'Z':
        parts.push('Z');
        break;
    }
  }
  return parts.join(' ');
}

/**
 * Generates a LightBurn / RDWorks compliant SVG string with explicit real-world
 * physical units (`in` or `mm`), strict color-coded layers (#FF0000 / #000000 / #0000FF),
 * origin normalized to (0, 0), and opentype.js vector text outlining when a Font is provided.
 */
export function exportLightBurnSvg(
  doc: NormalizedDocument,
  layerMapping: LayerMapping,
  options: LightBurnExportOptions = {},
  font?: Font | null
): LightBurnExportResult {
  const exportUnit: PhysicalUnit = options.exportUnit ?? doc.unit;
  const mirrored = Boolean(options.mirrorHorizontal);
  const paddingIn = Math.max(0, options.paddingIn ?? 0);
  const outlineText = options.outlineText !== false;

  const scale = convertUnit(1, doc.unit, exportUnit);
  const paddingOut = convertUnit(paddingIn, 'in', exportUnit);
  const hairline = formatSvgNumber(getHairlineStroke(exportUnit), 4);

  // Partition active entities by mapped laser operation
  const buckets: Record<Exclude<LaserOperation, 'ignore'>, NormalizedEntity[]> = {
    cut: [],
    engrave: [],
    score: [],
  };
  let ignoredCount = 0;

  for (const ent of doc.entities) {
    const op = layerMapping[ent.layer] ?? suggestOperationForLayer(ent.layer);
    if (op === 'ignore') {
      ignoredCount++;
      continue;
    }
    buckets[op].push(ent);
  }

  const activeEntities = [...buckets.cut, ...buckets.engrave, ...buckets.score];
  const bounds =
    activeEntities.length > 0
      ? computeActiveBounds(activeEntities)
      : { minX: 0, minY: 0, maxX: doc.bounds.width, maxY: doc.bounds.height };

  const contentWidthOut = Math.max(0.01, (bounds.maxX - bounds.minX) * scale);
  const contentHeightOut = Math.max(0.01, (bounds.maxY - bounds.minY) * scale);
  const totalWidthOut = contentWidthOut + paddingOut * 2;
  const totalHeightOut = contentHeightOut + paddingOut * 2;

  const mapPt = (x: number, y: number): Point2D => {
    const sx = (x - bounds.minX) * scale + paddingOut;
    const sy = (y - bounds.minY) * scale + paddingOut;
    return {
      x: mirrored ? totalWidthOut - sx : sx,
      y: sy,
    };
  };

  const f = (n: number) => formatSvgNumber(n, 4);
  let outlinedTextCount = 0;

  const renderEntity = (ent: NormalizedEntity, op: Exclude<LaserOperation, 'ignore'>): string[] => {
    const color = LIGHTBURN_COLORS[op];
    const isStrokeOnlyOp = op === 'cut' || op === 'score';
    const openStrokeAttr = isStrokeOnlyOp
      ? ''
      : ` fill="none" stroke="${color}" stroke-width="${hairline}"`;

    switch (ent.type) {
      case 'line': {
        const p1 = mapPt(ent.x1, ent.y1);
        const p2 = mapPt(ent.x2, ent.y2);
        return [
          `    <line x1="${f(p1.x)}" y1="${f(p1.y)}" x2="${f(p2.x)}" y2="${f(p2.y)}"${openStrokeAttr} />`,
        ];
      }
      case 'polyline': {
        if (ent.points.length < 2) return [];
        const pts = ent.points.map((p) => mapPt(p.x, p.y));
        const dParts = [`M ${f(pts[0].x)} ${f(pts[0].y)}`];
        for (let i = 1; i < pts.length; i++) {
          dParts.push(`L ${f(pts[i].x)} ${f(pts[i].y)}`);
        }
        if (ent.closed) dParts.push('Z');
        const extraAttr = !ent.closed && !isStrokeOnlyOp ? openStrokeAttr : '';
        return [`    <path d="${dParts.join(' ')}"${extraAttr} />`];
      }
      case 'circle': {
        const c = mapPt(ent.cx, ent.cy);
        const r = ent.r * scale;
        return [`    <circle cx="${f(c.x)}" cy="${f(c.y)}" r="${f(r)}" />`];
      }
      case 'arc': {
        const d = buildArcPath(ent, mapPt, scale, mirrored);
        return [`    <path d="${d}"${openStrokeAttr} />`];
      }
      case 'rounded_rect': {
        const rr = ent as RoundedRectEntity;
        const w = rr.width * scale;
        const h = rr.height * scale;
        const r = rr.radius * scale;
        const xLeft = (rr.x - bounds.minX) * scale + paddingOut;
        const yTop = (rr.y - bounds.minY) * scale + paddingOut;
        const mappedX = mirrored ? totalWidthOut - (xLeft + w) : xLeft;
        const d = buildRoundedRectPath(mappedX, yTop, w, h, r);
        return [`    <path d="${d}" />`];
      }
      case 'icon': {
        const baked = bakeIconPaths(ent as IconEntity, mapPt);
        return baked.filter(Boolean).map((d) => `    <path d="${d}" />`);
      }
      case 'text': {
        if (outlineText && font) {
          const d = textEntityToOutlinedPath(
            ent,
            font,
            bounds.minX,
            bounds.minY,
            scale,
            paddingOut,
            totalWidthOut,
            mirrored
          );
          if (d) {
            outlinedTextCount++;
            return [`    <path d="${d}" />`];
          }
        }
        const p = mapPt(ent.x, ent.y);
        const fontSizeOut = ent.fontSize * scale;
        const anchor = ent.anchor ?? 'start';
        const mirrorTransform = mirrored
          ? ` transform="translate(${f(p.x * 2)} 0) scale(-1 1)"`
          : '';
        return [
          `    <text x="${f(p.x)}" y="${f(p.y)}" font-size="${f(fontSizeOut)}" text-anchor="${anchor}" font-family="Roboto, Inter, Arial, sans-serif" font-weight="700"${mirrorTransform}>${escapeXml(ent.text)}</text>`,
        ];
      }
    }
  };

  const wStr = f(totalWidthOut);
  const hStr = f(totalHeightOut);

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<!-- Generated by Precision Laser Portal | Unit: ${exportUnit} | Mirrored: ${mirrored ? 'yes' : 'no'} | LightBurn Layers: #FF0000=Cut #000000=Engrave #0000FF=Score -->`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${wStr}${exportUnit}" height="${hStr}${exportUnit}" viewBox="0 0 ${wStr} ${hStr}">`,
  ];

  if (buckets.engrave.length > 0) {
    lines.push(`  <g id="layer-engrave" fill="${LIGHTBURN_COLORS.engrave}" stroke="none">`);
    for (const ent of buckets.engrave) {
      lines.push(...renderEntity(ent, 'engrave'));
    }
    lines.push('  </g>');
  }

  if (buckets.score.length > 0) {
    lines.push(
      `  <g id="layer-score" fill="none" stroke="${LIGHTBURN_COLORS.score}" stroke-width="${hairline}">`
    );
    for (const ent of buckets.score) {
      lines.push(...renderEntity(ent, 'score'));
    }
    lines.push('  </g>');
  }

  if (buckets.cut.length > 0) {
    lines.push(
      `  <g id="layer-cut" fill="none" stroke="${LIGHTBURN_COLORS.cut}" stroke-width="${hairline}">`
    );
    for (const ent of buckets.cut) {
      lines.push(...renderEntity(ent, 'cut'));
    }
    lines.push('  </g>');
  }

  lines.push('</svg>');

  return {
    svg: lines.join('\n'),
    unit: exportUnit,
    width: Number(totalWidthOut.toFixed(4)),
    height: Number(totalHeightOut.toFixed(4)),
    widthIn: Number(toInches(totalWidthOut, exportUnit).toFixed(4)),
    heightIn: Number(toInches(totalHeightOut, exportUnit).toFixed(4)),
    outlinedTextCount,
    entityCounts: {
      cut: buckets.cut.length,
      engrave: buckets.engrave.length,
      score: buckets.score.length,
      ignored: ignoredCount,
    },
  };
}
