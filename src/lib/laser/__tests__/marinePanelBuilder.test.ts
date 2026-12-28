import { describe, expect, it } from 'vitest';
import {
  MARINE_PANEL_LAYER_MAPPING,
  buildMarinePanelDocument,
  createDefaultMarinePanelConfig,
} from '../marinePanelBuilder';

describe('marinePanelBuilder', () => {
  it('generates exact Carling rocker (0.830" x 1.450") and circuit breaker (0.438") cutouts', () => {
    const config = createDefaultMarinePanelConfig(6, 1, true);
    const doc = buildMarinePanelDocument(config);

    expect(doc.unit).toBe('in');
    expect(doc.sourceType).toBe('marine_panel');

    const rockerCutouts = doc.entities.filter(
      (e) => e.layer === 'CUTOUTS' && e.type === 'rounded_rect'
    );
    const breakerCutouts = doc.entities.filter(
      (e) => e.layer === 'CUTOUTS' && e.type === 'circle'
    );
    const mountHoles = doc.entities.filter((e) => e.layer === 'MOUNTING_HOLES');
    const labels = doc.entities.filter((e) => e.layer === 'LABELS');
    const icons = doc.entities.filter((e) => e.layer === 'ICONS');

    expect(rockerCutouts).toHaveLength(6);
    expect(breakerCutouts).toHaveLength(6);
    expect(mountHoles).toHaveLength(4);
    expect(labels).toHaveLength(6);
    expect(icons).toHaveLength(6);

    const firstRocker = rockerCutouts[0];
    if (firstRocker.type === 'rounded_rect') {
      expect(firstRocker.width).toBeCloseTo(0.83, 4);
      expect(firstRocker.height).toBeCloseTo(1.45, 4);
    }

    const firstBreaker = breakerCutouts[0];
    if (firstBreaker.type === 'circle') {
      expect(firstBreaker.r * 2).toBeCloseTo(0.438, 4);
    }
  });

  it('supports 2-row 12-switch panels with correct layer mapping', () => {
    const config = createDefaultMarinePanelConfig(12, 2, false);
    const doc = buildMarinePanelDocument(config);

    const rockerCutouts = doc.entities.filter(
      (e) => e.layer === 'CUTOUTS' && e.type === 'rounded_rect'
    );
    expect(rockerCutouts).toHaveLength(12);
    expect(MARINE_PANEL_LAYER_MAPPING.PERIMETER).toBe('cut');
    expect(MARINE_PANEL_LAYER_MAPPING.LABELS).toBe('engrave');
    expect(MARINE_PANEL_LAYER_MAPPING.ICONS).toBe('engrave');
  });
});
