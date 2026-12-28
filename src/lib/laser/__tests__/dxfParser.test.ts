import { describe, expect, it } from 'vitest';
import {
  SAMPLE_BRACKET_DXF,
  buildDefaultLayerMapping,
  computePathMetrics,
  parseDxfString,
  reinterpretDocumentUnit,
} from '../dxfParser';

describe('dxfParser', () => {
  it('parses the sample bracket DXF with $INSUNITS=1 (inches) and accurate bounds', () => {
    const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'bracket.dxf');
    expect(doc.detectedUnit).toBe('in');
    expect(doc.unit).toBe('in');
    expect(doc.bounds.width).toBeCloseTo(6.0, 3);
    // Includes DIMS line at y = -0.35 -> total height = 3.5 - (-0.35) = 3.85
    expect(doc.bounds.height).toBeCloseTo(3.85, 3);
    expect(doc.layers.map((l) => l.name)).toEqual(['DIMS', 'ENGRAVE', 'OUTER', 'SCORE']);
  });

  it('auto-maps DXF layers by naming convention', () => {
    const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'bracket.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);
    expect(mapping.OUTER).toBe('cut');
    expect(mapping.ENGRAVE).toBe('engrave');
    expect(mapping.SCORE).toBe('score');
    expect(mapping.DIMS).toBe('ignore');
  });

  it('computes accurate cut perimeter length and strips ignored layers from metrics', () => {
    const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'bracket.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);
    const metrics = computePathMetrics(doc, mapping);

    // Outer rect = 2*(6+3.5)=19.0, 4 corner holes r=0.125 -> 4*2*pi*0.125 = pi, center hole r=0.625 -> 2*pi*0.625 = 1.25*pi
    const expectedCutLen = 19.0 + Math.PI * (1 + 1.25);
    expect(metrics.totalCutLengthIn).toBeCloseTo(expectedCutLen, 2);
    expect(metrics.totalScoreLengthIn).toBeCloseTo(3.0, 2);
    expect(metrics.ignoredEntityCount).toBe(1);
    expect(metrics.engraveEntityCount).toBe(1);
  });

  it('reinterprets units (in <-> mm) cleanly without re-parsing', () => {
    const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'bracket.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);
    const asMm = reinterpretDocumentUnit(doc, 'mm');
    expect(asMm.unit).toBe('mm');

    const metricsIn = computePathMetrics(doc, mapping);
    const metricsMm = computePathMetrics(asMm, mapping);
    expect(metricsIn.totalCutLengthIn / metricsMm.totalCutLengthIn).toBeCloseTo(25.4, 3);
  });

  it('flips Y-up DXF ARC coordinates into Y-down space cleanly', () => {
    const arcDxf = `0
SECTION
2
HEADER
9
$INSUNITS
70
4
0
ENDSEC
0
SECTION
2
ENTITIES
0
ARC
8
CUT
10
10.0
20
10.0
40
5.0
50
0.0
51
90.0
0
ENDSEC
0
EOF`;
    const doc = parseDxfString(arcDxf, 'arc.dxf');
    expect(doc.detectedUnit).toBe('mm');
    expect(doc.unit).toBe('mm');
    expect(doc.bounds.width).toBeCloseTo(5.0, 3);
    expect(doc.bounds.height).toBeCloseTo(5.0, 3);
    const arc = doc.entities[0];
    expect(arc.type).toBe('arc');
    if (arc.type === 'arc') {
      // Top of 0..90 deg arc sits at y = 0 in Y-down space, center at (0, 5)
      expect(arc.cx).toBeCloseTo(0, 3);
      expect(arc.cy).toBeCloseTo(5, 3);
      expect(arc.ccw).toBe(true);
    }
  });
});
