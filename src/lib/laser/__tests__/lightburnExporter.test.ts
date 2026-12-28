import fs from 'node:fs';
import path from 'node:path';
import { parse as parseFont, type Font } from 'opentype.js';
import { describe, expect, it } from 'vitest';
import {
  SAMPLE_BRACKET_DXF,
  buildDefaultLayerMapping,
  parseDxfString,
} from '../dxfParser';
import { exportLightBurnSvg } from '../lightburnExporter';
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

describe('lightburnExporter', () => {
  it('exports physical-unit inches SVG with strict LightBurn layer colors and strips ignored layers', () => {
    const font = loadBundledFont();
    const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'bracket.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);

    const result = exportLightBurnSvg(doc, mapping, { exportUnit: 'in', outlineText: true }, font);

    // DIMS layer at y = -0.35 was ignored, so active part height tightens cleanly to 3.5in!
    expect(result.width).toBeCloseTo(6.0, 3);
    expect(result.height).toBeCloseTo(3.5, 3);
    expect(result.svg).toContain('width="6in" height="3.5in" viewBox="0 0 6 3.5"');
    expect(result.svg).toContain('stroke="#FF0000" stroke-width="0.001"');
    expect(result.svg).toContain('stroke="#0000FF" stroke-width="0.001"');
    expect(result.svg).toContain('fill="#000000"');
    expect(result.entityCounts.ignored).toBe(1);
    expect(result.outlinedTextCount).toBe(1);
    // Outlined via opentype.js -> no raw <text> elements left for LightBurn font substitution
    expect(result.svg).not.toContain('<text ');
  });

  it('exports physical-unit millimeters SVG with 0.0254mm hairline stroke', () => {
    const font = loadBundledFont();
    const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'bracket.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);

    const result = exportLightBurnSvg(doc, mapping, { exportUnit: 'mm', outlineText: true }, font);

    // 6.0 in = 152.4 mm, 3.5 in = 88.9 mm
    expect(result.width).toBeCloseTo(152.4, 2);
    expect(result.height).toBeCloseTo(88.9, 2);
    expect(result.svg).toContain('width="152.4mm" height="88.9mm" viewBox="0 0 152.4 88.9"');
    expect(result.svg).toContain('stroke-width="0.0254"');
  });

  it('outlines all Marine Panel labels with opentype.js and supports Reverse-Engrave mirroring', () => {
    const font = loadBundledFont();
    const config = createDefaultMarinePanelConfig(6, 1, true);
    const doc = buildMarinePanelDocument(config);

    const normal = exportLightBurnSvg(
      doc,
      MARINE_PANEL_LAYER_MAPPING,
      { exportUnit: 'in', mirrorHorizontal: false, outlineText: true },
      font
    );
    const mirrored = exportLightBurnSvg(
      doc,
      MARINE_PANEL_LAYER_MAPPING,
      { exportUnit: 'in', mirrorHorizontal: true, outlineText: true },
      font
    );

    expect(normal.outlinedTextCount).toBe(6);
    expect(mirrored.outlinedTextCount).toBe(6);
    expect(normal.svg).not.toContain('<text ');
    expect(mirrored.svg).not.toContain('<text ');
    // Zero nested SVG transform attributes — pure baked coordinates for LightBurn/RDWorks
    expect(mirrored.svg).not.toContain('transform=');
    expect(mirrored.svg).toContain('Mirrored: yes');
    expect(normal.width).toBeCloseTo(config.widthIn, 3);
    expect(mirrored.width).toBeCloseTo(config.widthIn, 3);
    expect(normal.svg).not.toEqual(mirrored.svg);
  });
});
