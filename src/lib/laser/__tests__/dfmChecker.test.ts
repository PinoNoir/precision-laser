import { describe, expect, it } from 'vitest';
import { runDfmChecks } from '../dfmChecker';
import {
  SAMPLE_BRACKET_DXF,
  SAMPLE_DFM_WARNING_DXF,
  buildDefaultLayerMapping,
  parseDxfString,
} from '../dxfParser';
import { DEFAULT_MACHINE_ID } from '../machineConfig';
import {
  MARINE_PANEL_LAYER_MAPPING,
  buildMarinePanelDocument,
  createDefaultMarinePanelConfig,
} from '../marinePanelBuilder';
import { getMaterialById } from '../materialCatalog';

describe('dfmChecker', () => {
  it('defaults to MIRA_9X (35.4" x 17.7") and passes cleanly on the sample bracket', () => {
    expect(DEFAULT_MACHINE_ID).toBe('MIRA_9X');
    const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'bracket.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);
    const report = runDfmChecks(doc, mapping, getMaterialById('acrylic-black-125'));

    expect(report.hasErrors).toBe(false);
    expect(report.hasWarnings).toBe(false);
    expect(report.fitsMira9x).toBe(true);
  });

  it('passes a 28" x 14" center-console panel on default MIRA 9X without MIRA 6X warnings', () => {
    const dashDxf = `0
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
CUT
90
4
70
1
10
0
20
0
10
28
20
0
10
28
20
14
10
0
20
14
0
ENDSEC
0
EOF`;
    const doc = parseDxfString(dashDxf, 'console_dash.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);
    const defaultReport = runDfmChecks(doc, mapping, getMaterialById('acrylic-marine-backlit-250'));

    expect(defaultReport.fitsMira9x).toBe(true);
    expect(defaultReport.fitsMira6x).toBe(false);
    expect(defaultReport.issues).toHaveLength(0);

    const mira6xReport = runDfmChecks(
      doc,
      mapping,
      getMaterialById('acrylic-marine-backlit-250'),
      'MIRA_6X'
    );
    expect(mira6xReport.issues.some((i) => i.code === 'BED_EXCEEDS_MIRA_6X')).toBe(true);
  });

  it('flags open contours, duplicate overlapping segments, and micro-features', () => {
    const doc = parseDxfString(SAMPLE_DFM_WARNING_DXF, 'warn.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);
    const report = runDfmChecks(doc, mapping, getMaterialById('acrylic-black-125'), 'MIRA_6X');

    const codes = report.issues.map((i) => i.code);
    expect(codes).toContain('OPEN_CONTOUR');
    expect(codes).toContain('DUPLICATE_SEGMENT');
    expect(codes).toContain('MICRO_FEATURE');
  });

  it('blocks Cut Through layers on CO2 mark-only Anodized Aluminum', () => {
    const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'bracket.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);
    const anodized = getMaterialById('anodized-al-032');
    const report = runDfmChecks(doc, mapping, anodized, 'MIRA_6X');

    expect(report.hasErrors).toBe(true);
    expect(report.issues.some((i) => i.code === 'MATERIAL_NO_CO2_CUT')).toBe(true);
  });

  it('flags bed overflow for oversized parts exceeding MIRA 6X and MIRA 9X', () => {
    const hugeDxf = `0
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
CUT
90
4
70
1
10
0
20
0
10
40
20
0
10
40
20
20
10
0
20
20
0
ENDSEC
0
EOF`;
    const doc = parseDxfString(hugeDxf, 'huge.dxf');
    const mapping = buildDefaultLayerMapping(doc.layers);
    const report = runDfmChecks(doc, mapping, getMaterialById('acrylic-black-125'), 'MIRA_6X');

    expect(report.fitsMira6x).toBe(false);
    expect(report.fitsMira9x).toBe(false);
    expect(report.hasErrors).toBe(true);
    expect(report.issues.some((i) => i.code === 'BED_EXCEEDS_MIRA_9X')).toBe(true);
  });

  it('passes default Marine Panel structural checks and flags narrow bridges when shrunk', () => {
    const defaultConfig = createDefaultMarinePanelConfig(6, 1, true);
    const defaultDoc = buildMarinePanelDocument(defaultConfig);
    const acrylic = getMaterialById('acrylic-reverse-engrave-125');

    const okReport = runDfmChecks(defaultDoc, MARINE_PANEL_LAYER_MAPPING, acrylic, 'MIRA_6X');
    expect(okReport.hasErrors).toBe(false);

    // Move two rockers too close together (< 0.35" bridge)
    const crampedConfig = {
      ...defaultConfig,
      components: defaultConfig.components.map((c, idx) =>
        idx === 0 ? { ...c, xIn: 2.0 } : idx === 2 ? { ...c, xIn: 3.0 } : c
      ),
    };
    const crampedDoc = buildMarinePanelDocument(crampedConfig);
    const badReport = runDfmChecks(crampedDoc, MARINE_PANEL_LAYER_MAPPING, acrylic, 'MIRA_6X');
    expect(badReport.hasErrors).toBe(true);
    expect(badReport.issues.some((i) => i.code === 'MARINE_BRIDGE_TOO_NARROW')).toBe(true);
  });
});
