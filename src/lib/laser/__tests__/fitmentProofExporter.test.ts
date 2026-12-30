import fs from 'node:fs';
import path from 'node:path';
import { parse as parseFont, type Font } from 'opentype.js';
import { describe, expect, it } from 'vitest';
import {
  SAMPLE_BRACKET_DXF,
  buildDefaultLayerMapping,
  parseDxfString,
} from '../dxfParser';
import {
  PDF_PT_PER_INCH,
  checkSinglePageLetterFit,
  exportFitmentProofPdf,
} from '../fitmentProofExporter';
import {
  MARINE_PANEL_LAYER_MAPPING,
  buildMarinePanelDocument,
  createDefaultMarinePanelConfig,
} from '../marinePanelBuilder';

function loadBundledFont(): Font {
  const fontPath = path.join(process.cwd(), 'public/fonts/Roboto-Bold.ttf');
  const buf = fs.readFileSync(fontPath);
  const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return parseFont(arrayBuffer);
}

describe('fitmentProofExporter', () => {
  it('generates a valid 1:1 US Letter Landscape PDF with an exact 72x72pt (1.00") calibration square', () => {
    const font = loadBundledFont();
    const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'ksc_gse_bracket.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);

    const result = exportFitmentProofPdf(
      doc,
      mapping,
      { materialName: 'Delrin (Acetal) - Black (1/4")', quantity: 5 },
      font
    );

    expect(result.fitsSinglePageLetter).toBe(true);
    expect(result.pageOrientation).toBe('landscape');
    expect(result.pageWidthIn).toBe(11);
    expect(result.pageHeightIn).toBe(8.5);
    // DIMS layer ignored -> active height is 3.5"
    expect(result.partWidthIn).toBeCloseTo(6.0, 3);
    expect(result.partHeightIn).toBeCloseTo(3.5, 3);
    expect(result.calibrationSquarePt).toBe(PDF_PT_PER_INCH);

    const pdfText = new TextDecoder().decode(result.pdfBytes);
    expect(pdfText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true);
    // US Letter Landscape MediaBox: 11*72 = 792, 8.5*72 = 612
    expect(pdfText).toContain('/MediaBox [0 0 792 612]');
    // Exact 1.00" x 1.00" (72 x 72 pt) calibration square command
    expect(pdfText).toContain('36 25.2 72 72 re S');
  });

  it('auto-rotates tall parts (e.g. 6-switch 2-row marine panel) to US Letter Portrait at 1:1 scale', () => {
    const font = loadBundledFont();
    const config = createDefaultMarinePanelConfig(6, 2, true);
    const doc = buildMarinePanelDocument(config);

    const result = exportFitmentProofPdf(doc, MARINE_PANEL_LAYER_MAPPING, {}, font);

    expect(result.fitsSinglePageLetter).toBe(true);
    expect(result.pageOrientation).toBe('portrait');
    expect(result.pageWidthIn).toBe(8.5);
    expect(result.pageHeightIn).toBe(11);

    const pdfText = new TextDecoder().decode(result.pdfBytes);
    expect(pdfText).toContain('/MediaBox [0 0 612 792]');
  });

  it('flags panels exceeding 10.0" x 7.5" as too large for single-page US Letter without shrinking scale', () => {
    const fitCheck = checkSinglePageLetterFit(10.33, 4.405);
    expect(fitCheck.fits).toBe(false);

    const config = createDefaultMarinePanelConfig(8, 1, true);
    const doc = buildMarinePanelDocument(config);
    const result = exportFitmentProofPdf(doc, MARINE_PANEL_LAYER_MAPPING);

    expect(result.fitsSinglePageLetter).toBe(false);
    expect(result.partWidthIn).toBeGreaterThan(10.0);
    // Sheet expands rather than shrinking part below 1:1 scale
    expect(result.pageWidthIn).toBeGreaterThan(11.0);
  });
});
