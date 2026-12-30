import type { Font, PathCommand } from 'opentype.js';
import { computeEntitiesBounds, normalizeAngle } from './dxfGeometry';
import { MM_PER_INCH, toInches } from './machineConfig';
import { suggestOperationForLayer } from './pathMetrics';
import type {
  ArcEntity,
  FitmentProofOptions,
  FitmentProofResult,
  IconEntity,
  LaserOperation,
  LayerMapping,
  NormalizedDocument,
  NormalizedEntity,
  Point2D,
  RoundedRectEntity,
  TextEntity,
} from './types';

export const PDF_PT_PER_INCH = 72;
export const LETTER_LONG_IN = 11.0;
export const LETTER_SHORT_IN = 8.5;
export const MAX_LETTER_PRINTABLE_LONG_IN = 10.0;
export const MAX_LETTER_PRINTABLE_SHORT_IN = 7.5;

const BEZIER_CIRCLE_KAPPA = 0.552284749831;

function fPt(n: number): string {
  const rounded = Number(n.toFixed(4));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function escapePdfText(raw: string): string {
  // Sanitize to printable WinAnsi / ASCII subset for built-in PDF Helvetica-Bold
  return raw
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Checks whether active part dimensions (in inches) fit inside standard US Letter
 * single-page printable bounds (10.0" x 7.5") in either landscape or portrait orientation.
 */
export function checkSinglePageLetterFit(
  partWidthIn: number,
  partHeightIn: number
): { fits: boolean; orientation: 'landscape' | 'portrait' } {
  if (
    partWidthIn <= MAX_LETTER_PRINTABLE_LONG_IN + 1e-6 &&
    partHeightIn <= MAX_LETTER_PRINTABLE_SHORT_IN + 1e-6
  ) {
    return { fits: true, orientation: 'landscape' };
  }
  if (
    partWidthIn <= MAX_LETTER_PRINTABLE_SHORT_IN + 1e-6 &&
    partHeightIn <= MAX_LETTER_PRINTABLE_LONG_IN + 1e-6
  ) {
    return { fits: true, orientation: 'portrait' };
  }
  return {
    fits: false,
    orientation: partWidthIn >= partHeightIn ? 'landscape' : 'portrait',
  };
}

function pdfCircleCommands(cx: number, cy: number, r: number): string {
  const k = r * BEZIER_CIRCLE_KAPPA;
  return [
    `${fPt(cx + r)} ${fPt(cy)} m`,
    `${fPt(cx + r)} ${fPt(cy + k)} ${fPt(cx + k)} ${fPt(cy + r)} ${fPt(cx)} ${fPt(cy + r)} c`,
    `${fPt(cx - k)} ${fPt(cy + r)} ${fPt(cx - r)} ${fPt(cy + k)} ${fPt(cx - r)} ${fPt(cy)} c`,
    `${fPt(cx - r)} ${fPt(cy - k)} ${fPt(cx - k)} ${fPt(cy - r)} ${fPt(cx)} ${fPt(cy - r)} c`,
    `${fPt(cx + k)} ${fPt(cy - r)} ${fPt(cx + r)} ${fPt(cy - k)} ${fPt(cx + r)} ${fPt(cy)} c`,
    'h',
  ].join(' ');
}

/**
 * Draws a Y-up rounded rectangle given bottom-left (x, y), width w, height h, corner radius r in PDF points.
 */
function pdfRoundedRectCommands(x: number, y: number, w: number, h: number, radius: number): string {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  if (r < 1e-4) {
    return `${fPt(x)} ${fPt(y)} ${fPt(w)} ${fPt(h)} re`;
  }
  const k = r * BEZIER_CIRCLE_KAPPA;
  return [
    `${fPt(x + r)} ${fPt(y)} m`,
    `${fPt(x + w - r)} ${fPt(y)} l`,
    `${fPt(x + w - r + k)} ${fPt(y)} ${fPt(x + w)} ${fPt(y + r - k)} ${fPt(x + w)} ${fPt(y + r)} c`,
    `${fPt(x + w)} ${fPt(y + h - r)} l`,
    `${fPt(x + w)} ${fPt(y + h - r + k)} ${fPt(x + w - r + k)} ${fPt(y + h)} ${fPt(x + w - r)} ${fPt(y + h)} c`,
    `${fPt(x + r)} ${fPt(y + h)} l`,
    `${fPt(x + r - k)} ${fPt(y + h)} ${fPt(x)} ${fPt(y + h - r + k)} ${fPt(x)} ${fPt(y + h - r)} c`,
    `${fPt(x)} ${fPt(y + r)} l`,
    `${fPt(x)} ${fPt(y + r - k)} ${fPt(x + r - k)} ${fPt(y)} ${fPt(x + r)} ${fPt(y)} c`,
    'h',
  ].join(' ');
}

function pdfArcCommands(
  arc: ArcEntity,
  mapDocPtToPdf: (docX: number, docY: number) => Point2D
): string {
  const s = normalizeAngle(arc.startAngleRad);
  const e = normalizeAngle(arc.endAngleRad);
  const sweep = arc.ccw
    ? s >= e
      ? s - e
      : s + Math.PI * 2 - e
    : e >= s
      ? e - s
      : e + Math.PI * 2 - s;

  const totalSweep = sweep < 1e-6 ? Math.PI * 2 : sweep;
  const steps = Math.max(16, Math.ceil((totalSweep / (Math.PI * 2)) * 48));
  const cmds: string[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = arc.ccw ? s - totalSweep * t : s + totalSweep * t;
    const pt = mapDocPtToPdf(
      arc.cx + arc.r * Math.cos(angle),
      arc.cy + arc.r * Math.sin(angle)
    );
    cmds.push(`${fPt(pt.x)} ${fPt(pt.y)} ${i === 0 ? 'm' : 'l'}`);
  }
  return cmds.join(' ');
}

function pdfIconCommands(
  icon: IconEntity,
  mapDocPtToPdf: (docX: number, docY: number) => Point2D
): string[] {
  const half = icon.size / 2;
  const topLeftX = icon.x - half;
  const topLeftY = icon.y - half;
  const unitPerIconCoord = icon.size / icon.viewBoxSize;

  return icon.svgPaths
    .map((rawPath) => {
      const tokens = rawPath.match(/[MLZ]|-?\d*\.?\d+/gi) ?? [];
      const out: string[] = [];
      let i = 0;
      while (i < tokens.length) {
        const cmd = tokens[i].toUpperCase();
        if (cmd === 'Z') {
          out.push('h');
          i += 1;
        } else if (cmd === 'M' || cmd === 'L') {
          const vx = Number(tokens[i + 1]);
          const vy = Number(tokens[i + 2]);
          const pt = mapDocPtToPdf(
            topLeftX + vx * unitPerIconCoord,
            topLeftY + vy * unitPerIconCoord
          );
          out.push(`${fPt(pt.x)} ${fPt(pt.y)} ${cmd === 'M' ? 'm' : 'l'}`);
          i += 3;
        } else {
          i += 1;
        }
      }
      return out.length > 0 ? `${out.join(' ')} f` : '';
    })
    .filter(Boolean);
}

function pdfTextOutlinedCommands(
  ent: TextEntity,
  font: Font,
  docOriginX: number,
  docOriginY: number,
  unitToIn: number,
  partLeftIn: number,
  partTopIn: number,
  pageHeightIn: number
): string | null {
  const fontSizeIn = ent.fontSize * unitToIn;
  const advanceWIn = font.getAdvanceWidth(ent.text, fontSizeIn);
  const rawXIn = (ent.x - docOriginX) * unitToIn;
  const rawYIn = (ent.y - docOriginY) * unitToIn;

  const startXIn =
    ent.anchor === 'middle'
      ? rawXIn - advanceWIn / 2
      : ent.anchor === 'end'
        ? rawXIn - advanceWIn
        : rawXIn;

  const glyphPath = font.getPath(ent.text, startXIn, rawYIn, fontSizeIn);
  const toPdf = (xIn: number, yDownIn: number): Point2D => ({
    x: (partLeftIn + xIn) * PDF_PT_PER_INCH,
    y: (pageHeightIn - (partTopIn + yDownIn)) * PDF_PT_PER_INCH,
  });

  const cmds: string[] = [];
  let cur: Point2D = { x: 0, y: 0 };

  for (const cmd of glyphPath.commands as PathCommand[]) {
    if (cmd.type === 'M') {
      const p = toPdf(cmd.x, cmd.y);
      cmds.push(`${fPt(p.x)} ${fPt(p.y)} m`);
      cur = p;
    } else if (cmd.type === 'L') {
      const p = toPdf(cmd.x, cmd.y);
      cmds.push(`${fPt(p.x)} ${fPt(p.y)} l`);
      cur = p;
    } else if (cmd.type === 'Q') {
      // Elevate quadratic Bezier to exact cubic Bezier for PDF
      const q1 = toPdf(cmd.x1, cmd.y1);
      const end = toPdf(cmd.x, cmd.y);
      const cp1x = cur.x + (2 / 3) * (q1.x - cur.x);
      const cp1y = cur.y + (2 / 3) * (q1.y - cur.y);
      const cp2x = end.x + (2 / 3) * (q1.x - end.x);
      const cp2y = end.y + (2 / 3) * (q1.y - end.y);
      cmds.push(`${fPt(cp1x)} ${fPt(cp1y)} ${fPt(cp2x)} ${fPt(cp2y)} ${fPt(end.x)} ${fPt(end.y)} c`);
      cur = end;
    } else if (cmd.type === 'C') {
      const c1 = toPdf(cmd.x1, cmd.y1);
      const c2 = toPdf(cmd.x2, cmd.y2);
      const end = toPdf(cmd.x, cmd.y);
      cmds.push(`${fPt(c1.x)} ${fPt(c1.y)} ${fPt(c2.x)} ${fPt(c2.y)} ${fPt(end.x)} ${fPt(end.y)} c`);
      cur = end;
    } else if (cmd.type === 'Z') {
      cmds.push('h');
    }
  }

  return cmds.length > 0 ? `${cmds.join(' ')} f` : null;
}

function pdfTextLabel(xPt: number, yPt: number, sizePt: number, text: string): string {
  return `BT /F1 ${fPt(sizePt)} Tf ${fPt(xPt)} ${fPt(yPt)} Td (${escapePdfText(text)}) Tj ET`;
}

function serializeSinglePagePdf(
  pageWidthPt: number,
  pageHeightPt: number,
  contentStream: string
): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // index 0 is free object entry
  let byteOffset = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    byteOffset += bytes.byteLength;
  };

  pushStr('%PDF-1.4\n');

  const addObj = (id: number, body: string) => {
    offsets[id] = byteOffset;
    pushStr(`${id} 0 obj\n${body}\nendobj\n`);
  };

  const streamBytesLen = encoder.encode(contentStream).byteLength;

  addObj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  addObj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  addObj(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fPt(pageWidthPt)} ${fPt(pageHeightPt)}] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>`
  );
  addObj(4, `<< /Length ${streamBytesLen} >>\nstream\n${contentStream}\nendstream`);
  addObj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  const xrefOffset = byteOffset;
  const objCount = 6;
  const xrefLines: string[] = [`xref`, `0 ${objCount}`, `0000000000 65535 f `];
  for (let i = 1; i < objCount; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n `);
  }
  pushStr(`${xrefLines.join('\n')}\n`);
  pushStr(
    `trailer\n<< /Size ${objCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const out = new Uint8Array(byteOffset);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return out;
}

/**
 * Generates a true 1:1 physical-scale (72 PDF pt === 1.0000 in) printable fitment proof PDF
 * complete with an exact 1.00" x 1.00" calibration check square and dimensional callouts.
 */
export function exportFitmentProofPdf(
  doc: NormalizedDocument,
  layerMapping: LayerMapping,
  options: FitmentProofOptions = {},
  font?: Font | null
): FitmentProofResult {
  const buckets: Record<Exclude<LaserOperation, 'ignore'>, NormalizedEntity[]> = {
    cut: [],
    engrave: [],
    score: [],
  };

  for (const ent of doc.entities) {
    const op = layerMapping[ent.layer] ?? suggestOperationForLayer(ent.layer);
    if (op === 'ignore') continue;
    buckets[op].push(ent);
  }

  const activeEntities = [...buckets.cut, ...buckets.engrave, ...buckets.score];
  const bounds =
    activeEntities.length > 0
      ? computeEntitiesBounds(activeEntities)
      : doc.bounds;

  const unitToIn = toInches(1, doc.unit);
  const partWidthIn = Number(Math.max(0.01, bounds.width * unitToIn).toFixed(4));
  const partHeightIn = Number(Math.max(0.01, bounds.height * unitToIn).toFixed(4));

  const fit = checkSinglePageLetterFit(partWidthIn, partHeightIn);
  let pageWidthIn: number;
  let pageHeightIn: number;

  if (fit.fits) {
    pageWidthIn = fit.orientation === 'landscape' ? LETTER_LONG_IN : LETTER_SHORT_IN;
    pageHeightIn = fit.orientation === 'landscape' ? LETTER_SHORT_IN : LETTER_LONG_IN;
  } else {
    // True 1:1 oversized sheet (never shrink part below 100% scale)
    pageWidthIn = Number(Math.max(LETTER_LONG_IN, partWidthIn + 1.5).toFixed(4));
    pageHeightIn = Number(Math.max(LETTER_SHORT_IN, partHeightIn + 2.1).toFixed(4));
  }

  const pageWidthPt = pageWidthIn * PDF_PT_PER_INCH;
  const pageHeightPt = pageHeightIn * PDF_PT_PER_INCH;

  // Position part centered horizontally; leave room at bottom for 1" calibration block when spare height allows
  const partLeftIn = (pageWidthIn - partWidthIn) / 2;
  const spareVerticalIn = pageHeightIn - partHeightIn;
  const partTopIn =
    spareVerticalIn >= 2.0
      ? 0.65 + (spareVerticalIn - 2.0) / 2
      : Math.max(0.45, spareVerticalIn / 2);

  const mapDocPtToPdf = (docX: number, docY: number): Point2D => {
    const xIn = (docX - bounds.minX) * unitToIn;
    const yDownIn = (docY - bounds.minY) * unitToIn;
    return {
      x: (partLeftIn + xIn) * PDF_PT_PER_INCH,
      y: (pageHeightIn - (partTopIn + yDownIn)) * PDF_PT_PER_INCH,
    };
  };

  const ops: string[] = [];

  // 1. Header Banner
  ops.push('q');
  ops.push('0.15 0.15 0.18 rg');
  ops.push(
    pdfTextLabel(
      36,
      pageHeightPt - 26,
      8.5,
      'AEROCUT PRECISION LASER  |  1:1 FITMENT PROOF  —  PRINT AT 100% / ACTUAL SIZE (DO NOT FIT TO PAGE)'
    )
  );
  const dimsSummary = `${doc.filename}   |   ${partWidthIn.toFixed(3)}" x ${partHeightIn.toFixed(3)}" (${(partWidthIn * MM_PER_INCH).toFixed(1)} x ${(partHeightIn * MM_PER_INCH).toFixed(1)} mm)${options.materialName ? `   |   ${options.materialName}` : ''}${options.quantity ? `   |   Qty: ${options.quantity}` : ''}`;
  ops.push('0.35 0.35 0.40 rg');
  ops.push(pdfTextLabel(36, pageHeightPt - 38, 7.5, dimsSummary));
  ops.push('Q');

  // 2. Render Engrave Entities (#000000)
  if (buckets.engrave.length > 0) {
    ops.push('q');
    ops.push('0 0 0 rg 0 0 0 RG 0.6 w');
    for (const ent of buckets.engrave) {
      switch (ent.type) {
        case 'line': {
          const p1 = mapDocPtToPdf(ent.x1, ent.y1);
          const p2 = mapDocPtToPdf(ent.x2, ent.y2);
          ops.push(`${fPt(p1.x)} ${fPt(p1.y)} m ${fPt(p2.x)} ${fPt(p2.y)} l S`);
          break;
        }
        case 'polyline': {
          if (ent.points.length < 2) break;
          const pts = ent.points.map((p) => mapDocPtToPdf(p.x, p.y));
          const segs = pts.map((p, idx) => `${fPt(p.x)} ${fPt(p.y)} ${idx === 0 ? 'm' : 'l'}`);
          if (ent.closed) {
            ops.push(`${segs.join(' ')} h f`);
          } else {
            ops.push(`${segs.join(' ')} S`);
          }
          break;
        }
        case 'circle': {
          const c = mapDocPtToPdf(ent.cx, ent.cy);
          ops.push(`${pdfCircleCommands(c.x, c.y, ent.r * unitToIn * PDF_PT_PER_INCH)} f`);
          break;
        }
        case 'arc':
          ops.push(`${pdfArcCommands(ent, mapDocPtToPdf)} S`);
          break;
        case 'rounded_rect': {
          const rr = ent as RoundedRectEntity;
          const bottomLeft = mapDocPtToPdf(rr.x, rr.y + rr.height);
          ops.push(
            `${pdfRoundedRectCommands(
              bottomLeft.x,
              bottomLeft.y,
              rr.width * unitToIn * PDF_PT_PER_INCH,
              rr.height * unitToIn * PDF_PT_PER_INCH,
              rr.radius * unitToIn * PDF_PT_PER_INCH
            )} f`
          );
          break;
        }
        case 'icon':
          ops.push(...pdfIconCommands(ent as IconEntity, mapDocPtToPdf));
          break;
        case 'text': {
          const outlined =
            font &&
            pdfTextOutlinedCommands(
              ent,
              font,
              bounds.minX,
              bounds.minY,
              unitToIn,
              partLeftIn,
              partTopIn,
              pageHeightIn
            );
          if (outlined) {
            ops.push(outlined);
          } else {
            const p = mapDocPtToPdf(ent.x, ent.y);
            const sizePt = Math.max(4, ent.fontSize * unitToIn * PDF_PT_PER_INCH);
            const approxW = ent.text.length * sizePt * 0.56;
            const alignedX =
              ent.anchor === 'middle'
                ? p.x - approxW / 2
                : ent.anchor === 'end'
                  ? p.x - approxW
                  : p.x;
            ops.push(pdfTextLabel(alignedX, p.y, sizePt, ent.text));
          }
          break;
        }
      }
    }
    ops.push('Q');
  }

  // 3. Render Score Entities (#0000FF dashed)
  if (buckets.score.length > 0) {
    ops.push('q');
    ops.push('0 0 0.9 RG 0.65 w [3 2] 0 d');
    for (const ent of buckets.score) {
      renderStrokeEntityPdf(ent, mapDocPtToPdf, unitToIn, ops);
    }
    ops.push('Q');
  }

  // 4. Render Cut Entities (#FF0000 solid)
  if (buckets.cut.length > 0) {
    ops.push('q');
    ops.push('0.9 0 0 RG 0.8 w');
    for (const ent of buckets.cut) {
      renderStrokeEntityPdf(ent, mapDocPtToPdf, unitToIn, ops);
    }
    ops.push('Q');
  }

  // 5. Exact 1.00" x 1.00" (72.0000 x 72.0000 pt) Calibration Check Square (bottom-left at 0.5", 0.35")
  const calX = 36; // 0.5 in
  const calY = 25.2; // 0.35 in
  const calSize = PDF_PT_PER_INCH; // Exact 72 pt === 1.0000 in
  ops.push('q');
  ops.push('0.12 0.12 0.15 RG 0.9 w');
  ops.push(`${calX} ${calY} ${calSize} ${calSize} re S`);
  // 1/4-inch tick marks along bottom and left edges
  for (const stepIn of [0.25, 0.5, 0.75]) {
    const d = stepIn * PDF_PT_PER_INCH;
    const tickLen = stepIn === 0.5 ? 6 : 4;
    ops.push(`${fPt(calX + d)} ${fPt(calY)} m ${fPt(calX + d)} ${fPt(calY + tickLen)} l S`);
    ops.push(`${fPt(calX)} ${fPt(calY + d)} m ${fPt(calX + tickLen)} ${fPt(calY + d)} l S`);
  }
  ops.push('0.12 0.12 0.15 rg');
  ops.push(pdfTextLabel(calX + 8, calY + 44, 7.5, '1.00" x 1.00"'));
  ops.push(pdfTextLabel(calX + 8, calY + 33, 6.5, '(25.4 x 25.4 mm)'));
  ops.push(pdfTextLabel(calX + 8, calY + 21, 6.0, 'SCALE CHECK'));
  ops.push('Q');

  // 6. Footer Legend & Notes (to the right of calibration square)
  ops.push('q');
  ops.push('0.25 0.25 0.30 rg');
  ops.push(
    pdfTextLabel(
      122,
      calY + 44,
      7.5,
      '1. Print at 100% / Actual Size.  2. Measure the 1.00" square with a ruler or caliper before drilling/cutting.'
    )
  );
  ops.push(
    pdfTextLabel(
      122,
      calY + 31,
      7.0,
      `Legend:  RED = Through Cut (${buckets.cut.length})   |   BLACK = Engrave (${buckets.engrave.length})   |   BLUE DASHED = Score (${buckets.score.length})`
    )
  );
  if (!fit.fits) {
    ops.push('0.75 0.25 0.05 rg');
    ops.push(
      pdfTextLabel(
        122,
        calY + 18,
        7.0,
        'NOTE: Part exceeds single-page US Letter (10.0" x 7.5"). Sheet sized to 1:1 custom dimensions; use large-format printer.'
      )
    );
  } else if (options.operatorNotes?.trim()) {
    ops.push(
      pdfTextLabel(122, calY + 18, 6.8, `Notes: ${options.operatorNotes.trim().slice(0, 95)}`)
    );
  }
  ops.push('Q');

  const pdfBytes = serializeSinglePagePdf(pageWidthPt, pageHeightPt, ops.join('\n'));

  return {
    pdfBytes,
    pageOrientation: fit.orientation,
    pageWidthIn,
    pageHeightIn,
    partWidthIn,
    partHeightIn,
    fitsSinglePageLetter: fit.fits,
    calibrationSquarePt: calSize,
  };
}

function renderStrokeEntityPdf(
  ent: NormalizedEntity,
  mapDocPtToPdf: (docX: number, docY: number) => Point2D,
  unitToIn: number,
  ops: string[]
) {
  switch (ent.type) {
    case 'line': {
      const p1 = mapDocPtToPdf(ent.x1, ent.y1);
      const p2 = mapDocPtToPdf(ent.x2, ent.y2);
      ops.push(`${fPt(p1.x)} ${fPt(p1.y)} m ${fPt(p2.x)} ${fPt(p2.y)} l S`);
      break;
    }
    case 'polyline': {
      if (ent.points.length < 2) break;
      const pts = ent.points.map((p) => mapDocPtToPdf(p.x, p.y));
      const segs = pts.map((p, idx) => `${fPt(p.x)} ${fPt(p.y)} ${idx === 0 ? 'm' : 'l'}`);
      ops.push(`${segs.join(' ')}${ent.closed ? ' h' : ''} S`);
      break;
    }
    case 'circle': {
      const c = mapDocPtToPdf(ent.cx, ent.cy);
      ops.push(`${pdfCircleCommands(c.x, c.y, ent.r * unitToIn * PDF_PT_PER_INCH)} S`);
      break;
    }
    case 'arc':
      ops.push(`${pdfArcCommands(ent, mapDocPtToPdf)} S`);
      break;
    case 'rounded_rect': {
      const rr = ent as RoundedRectEntity;
      const bottomLeft = mapDocPtToPdf(rr.x, rr.y + rr.height);
      ops.push(
        `${pdfRoundedRectCommands(
          bottomLeft.x,
          bottomLeft.y,
          rr.width * unitToIn * PDF_PT_PER_INCH,
          rr.height * unitToIn * PDF_PT_PER_INCH,
          rr.radius * unitToIn * PDF_PT_PER_INCH
        )} S`
      );
      break;
    }
    default:
      break;
  }
}
