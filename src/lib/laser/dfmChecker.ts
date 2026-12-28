import { suggestOperationForLayer } from './dxfParser';
import {
  DEFAULT_MACHINE_ID,
  MACHINE_BEDS,
  fitsMachineBed,
  toInches,
} from './machineConfig';
import {
  MARINE_BRIDGE_ERROR_IN,
  MARINE_BRIDGE_RECOMMENDED_IN,
  MARINE_CUTOUT_SPECS,
  MARINE_MOUNTING_CLEARANCE_MIN_IN,
} from './marineComponents';
import type {
  DfmIssue,
  DfmReport,
  LayerMapping,
  MachineId,
  MaterialSpec,
  NormalizedDocument,
  NormalizedEntity,
  Point2D,
} from './types';

interface Segment2D {
  entityId: string;
  p1: Point2D;
  p2: Point2D;
}

const ENDPOINT_TOLERANCE_IN = 0.005;

function quantizePoint(p: Point2D, tol = ENDPOINT_TOLERANCE_IN): string {
  return `${Math.round(p.x / tol)},${Math.round(p.y / tol)}`;
}

function segmentKey(a: Point2D, b: Point2D, tol = ENDPOINT_TOLERANCE_IN): string {
  const ka = quantizePoint(a, tol);
  const kb = quantizePoint(b, tol);
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
}

function getArcEndpoints(ent: Extract<NormalizedEntity, { type: 'arc' }>): [Point2D, Point2D] {
  return [
    {
      x: ent.cx + ent.r * Math.cos(ent.startAngleRad),
      y: ent.cy + ent.r * Math.sin(ent.startAngleRad),
    },
    {
      x: ent.cx + ent.r * Math.cos(ent.endAngleRad),
      y: ent.cy + ent.r * Math.sin(ent.endAngleRad),
    },
  ];
}

function getMarineComponentBoundsIn(comp: {
  type: keyof typeof MARINE_CUTOUT_SPECS;
  xIn: number;
  yIn: number;
  diameterOverrideIn?: number;
}) {
  const spec = MARINE_CUTOUT_SPECS[comp.type];
  const w = spec.shape === 'circle' ? comp.diameterOverrideIn ?? spec.diameterIn ?? spec.widthIn : spec.widthIn;
  const h = spec.shape === 'circle' ? w : spec.heightIn;
  return {
    left: comp.xIn - w / 2,
    right: comp.xIn + w / 2,
    top: comp.yIn - h / 2,
    bottom: comp.yIn + h / 2,
    width: w,
    height: h,
  };
}

function boxToBoxClearance(
  a: { left: number; right: number; top: number; bottom: number },
  b: { left: number; right: number; top: number; bottom: number }
): number {
  const dx = Math.max(0, b.left - a.right, a.left - b.right);
  const dy = Math.max(0, b.top - a.bottom, a.top - b.bottom);
  // Negative overlap if boxes intersect
  if (dx === 0 && dy === 0) {
    const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return -Math.min(overlapX, overlapY);
  }
  return Math.hypot(dx, dy);
}

/**
 * Runs automated Design for Manufacturability (DFM) checks on any parsed DXF or
 * parametric Marine Panel document.
 */
export function runDfmChecks(
  doc: NormalizedDocument,
  layerMapping: LayerMapping,
  material: MaterialSpec,
  targetMachineId: MachineId = DEFAULT_MACHINE_ID
): DfmReport {
  const issues: DfmIssue[] = [];
  const scaleToIn = toInches(1, doc.unit);

  const widthIn = doc.bounds.width * scaleToIn;
  const heightIn = doc.bounds.height * scaleToIn;

  // 0. Empty geometry check
  if (doc.entities.length === 0 || (widthIn < 1e-4 && heightIn < 1e-4)) {
    issues.push({
      code: 'EMPTY_GEOMETRY',
      severity: 'error',
      title: 'No cuttable geometry detected',
      message: 'The file contains no supported 2D entities (lines, polylines, circles, arcs, or splines).',
      suggestion: 'Re-export from CAD as 2D ASCII DXF (R12/2000) with curves projected to the XY plane.',
    });
  }

  // 1. Unitless DXF reminder
  if (doc.sourceType === 'dxf_upload' && doc.detectedUnit === 'unitless') {
    issues.push({
      code: 'UNITLESS_DXF',
      severity: 'info',
      title: 'DXF has no embedded $INSUNITS header',
      message: `Assuming ${doc.unit === 'in' ? 'Inches' : 'Millimeters'} (${widthIn.toFixed(2)}" × ${heightIn.toFixed(2)}").`,
      suggestion: 'Verify the overall dimensions above and use the in / mm toggle if the part looks 25.4x off.',
    });
  }

  // 2. Machine Bed Guardrails (Default: MIRA 9X 35.4" x 17.7")
  const mira6xFit = fitsMachineBed(widthIn, heightIn, MACHINE_BEDS.MIRA_6X);
  const mira9xFit = fitsMachineBed(widthIn, heightIn, MACHINE_BEDS.MIRA_9X);
  const targetBed = MACHINE_BEDS[targetMachineId];
  const targetFit = fitsMachineBed(widthIn, heightIn, targetBed);

  if (!targetFit.fits) {
    if (targetMachineId === 'MIRA_6X' && mira9xFit.fits) {
      issues.push({
        code: 'BED_EXCEEDS_MIRA_6X',
        severity: 'warning',
        title: 'Exceeds MIRA 6X bed — fits MIRA 9X',
        message: `Part size (${widthIn.toFixed(2)}" × ${heightIn.toFixed(2)}") exceeds the MIRA 6X bed (23.6" × 11.8") but fits on MIRA 9X (35.4" × 17.7").`,
        suggestion: 'Switch machine profile to MIRA 9X or verify whether your DXF was exported in millimeters.',
      });
    } else {
      issues.push({
        code: 'BED_EXCEEDS_MIRA_9X',
        severity: 'error',
        title: `Part exceeds ${targetBed.name} machine bed`,
        message: `Part size (${widthIn.toFixed(2)}" × ${heightIn.toFixed(2)}") exceeds the ${targetBed.name} work area (${targetBed.widthIn}" × ${targetBed.heightIn}").`,
        suggestion: 'Check your in / mm unit toggle or split the design into tiled sections.',
      });
    }
  } else if (targetFit.rotated) {
    issues.push({
      code: 'BED_FITS_ROTATED',
      severity: 'info',
      title: 'Fits bed when rotated 90°',
      message: `Part (${widthIn.toFixed(2)}" × ${heightIn.toFixed(2)}") will be rotated 90° to fit inside the ${targetBed.name} work area.`,
    });
  }

  // Partition active cut entities
  const cutEntities = doc.entities.filter(
    (ent) => (layerMapping[ent.layer] ?? suggestOperationForLayer(ent.layer)) === 'cut'
  );

  // 3. CO2 Cut-Through Material Guardrail (e.g. Anodized Aluminum mark-only)
  if (material.cutSpeedInPerMin <= 0 && cutEntities.length > 0) {
    issues.push({
      code: 'MATERIAL_NO_CO2_CUT',
      severity: 'error',
      title: `${material.name} cannot be cut through on a CO2 laser`,
      message: `Detected ${cutEntities.length} entities mapped to "Cut Through" on an engrave/mark-only metal material.`,
      suggestion:
        'Map outer borders to "Ignore" (when engraving pre-cut blanks) or select a cuttable material like Cast Acrylic, Delrin, or 2-Ply Phenolic.',
      affectedEntityIds: cutEntities.map((e) => e.id),
    });
  }

  // 4. Open Contours & Duplicate Segments on Cut Layers
  const endpointDegree = new Map<string, { count: number; entityIds: Set<string> }>();
  const addEndpoint = (ptIn: Point2D, entityId: string) => {
    const k = quantizePoint(ptIn);
    const entry = endpointDegree.get(k) ?? { count: 0, entityIds: new Set<string>() };
    entry.count++;
    entry.entityIds.add(entityId);
    endpointDegree.set(k, entry);
  };

  const segments: Segment2D[] = [];
  const circleMap = new Map<string, string[]>();
  const microFeatureIds: string[] = [];
  const minFeatureIn = Math.max(0.035, material.kerfIn * 2);

  for (const ent of cutEntities) {
    if (ent.type === 'line') {
      const p1 = { x: ent.x1 * scaleToIn, y: ent.y1 * scaleToIn };
      const p2 = { x: ent.x2 * scaleToIn, y: ent.y2 * scaleToIn };
      if (Math.hypot(p2.x - p1.x, p2.y - p1.y) > 1e-5) {
        addEndpoint(p1, ent.id);
        addEndpoint(p2, ent.id);
        segments.push({ entityId: ent.id, p1, p2 });
      }
    } else if (ent.type === 'arc') {
      const [rawA, rawB] = getArcEndpoints(ent);
      const p1 = { x: rawA.x * scaleToIn, y: rawA.y * scaleToIn };
      const p2 = { x: rawB.x * scaleToIn, y: rawB.y * scaleToIn };
      addEndpoint(p1, ent.id);
      addEndpoint(p2, ent.id);
    } else if (ent.type === 'polyline' && ent.points.length >= 2) {
      const ptsIn = ent.points.map((p) => ({ x: p.x * scaleToIn, y: p.y * scaleToIn }));
      for (let i = 0; i < ptsIn.length - 1; i++) {
        segments.push({ entityId: ent.id, p1: ptsIn[i], p2: ptsIn[i + 1] });
      }
      if (ent.closed) {
        segments.push({ entityId: ent.id, p1: ptsIn[ptsIn.length - 1], p2: ptsIn[0] });
      } else {
        const first = ptsIn[0];
        const last = ptsIn[ptsIn.length - 1];
        if (Math.hypot(first.x - last.x, first.y - last.y) > ENDPOINT_TOLERANCE_IN) {
          addEndpoint(first, ent.id);
          addEndpoint(last, ent.id);
        }
      }
    } else if (ent.type === 'circle') {
      const cx = ent.cx * scaleToIn;
      const cy = ent.cy * scaleToIn;
      const r = ent.r * scaleToIn;
      const dia = r * 2;
      if (dia < minFeatureIn) {
        microFeatureIds.push(ent.id);
      }
      const cKey = `${Math.round(cx / ENDPOINT_TOLERANCE_IN)},${Math.round(cy / ENDPOINT_TOLERANCE_IN)},${Math.round(r / ENDPOINT_TOLERANCE_IN)}`;
      const list = circleMap.get(cKey) ?? [];
      list.push(ent.id);
      circleMap.set(cKey, list);
    } else if (ent.type === 'rounded_rect') {
      const w = ent.width * scaleToIn;
      const h = ent.height * scaleToIn;
      if (Math.min(w, h) < minFeatureIn) {
        microFeatureIds.push(ent.id);
      }
    }
  }

  // Open contour detection (any vertex with odd degree === 1 on cut layers)
  const openEntityIds = new Set<string>();
  let openEndpointCount = 0;
  for (const entry of endpointDegree.values()) {
    if (entry.count % 2 !== 0) {
      openEndpointCount++;
      for (const id of entry.entityIds) openEntityIds.add(id);
    }
  }
  if (openEndpointCount > 0) {
    issues.push({
      code: 'OPEN_CONTOUR',
      severity: 'warning',
      title: `Open cut contour detected (${openEndpointCount} unconnected endpoint${openEndpointCount === 1 ? '' : 's'})`,
      message: 'One or more cut paths do not form a closed loop. Open cut lines can leave parts attached or drop out unexpectedly.',
      suggestion: 'Verify whether this layer should be mapped to "Score / Mark" or close the loop in CAD.',
      affectedEntityIds: Array.from(openEntityIds),
    });
  }

  // Duplicate overlapping cut segments/circles
  const seenSegments = new Map<string, string[]>();
  const dupEntityIds = new Set<string>();
  let dupCount = 0;
  for (const seg of segments) {
    const k = segmentKey(seg.p1, seg.p2);
    const list = seenSegments.get(k) ?? [];
    list.push(seg.entityId);
    seenSegments.set(k, list);
  }
  for (const ids of seenSegments.values()) {
    if (ids.length > 1) {
      dupCount += ids.length - 1;
      for (const id of ids) dupEntityIds.add(id);
    }
  }
  for (const ids of circleMap.values()) {
    if (ids.length > 1) {
      dupCount += ids.length - 1;
      for (const id of ids) dupEntityIds.add(id);
    }
  }
  if (dupCount > 0) {
    issues.push({
      code: 'DUPLICATE_SEGMENT',
      severity: 'warning',
      title: `Duplicate overlapping cut geometry (${dupCount} overlap${dupCount === 1 ? '' : 's'})`,
      message: 'Stacked cut lines cause the laser to fire twice on the same edge, melting acrylic or widening kerf.',
      suggestion: 'Run OVERKILL / Delete Duplicates in CAD or LightBurn before cutting.',
      affectedEntityIds: Array.from(dupEntityIds),
    });
  }

  // Micro-feature kerf check
  if (microFeatureIds.length > 0) {
    issues.push({
      code: 'MICRO_FEATURE',
      severity: 'warning',
      title: `Small feature near laser kerf (${microFeatureIds.length} feature${microFeatureIds.length === 1 ? '' : 's'})`,
      message: `Detected cut features smaller than ${minFeatureIn.toFixed(3)}" (2x kerf / minimum cuttable slot for ${material.name}).`,
      suggestion: 'Increase hole/slot size or remap fine markings to "Engrave" or "Score".',
      affectedEntityIds: microFeatureIds,
    });
  }

  // 5. Marine Panel Structural Checks (Minimum Bridge Spacing & Mounting Hole Clearance)
  if (doc.marineConfig) {
    const mc = doc.marineConfig;
    const comps = mc.components;
    const tightBridgeIds = new Set<string>();
    let minBridgeSeen = Number.POSITIVE_INFINITY;

    for (let i = 0; i < comps.length; i++) {
      const a = getMarineComponentBoundsIn(comps[i]);
      for (let j = i + 1; j < comps.length; j++) {
        const b = getMarineComponentBoundsIn(comps[j]);
        const clearance = boxToBoxClearance(a, b);
        if (clearance < minBridgeSeen) minBridgeSeen = clearance;
        if (clearance < MARINE_BRIDGE_RECOMMENDED_IN) {
          tightBridgeIds.add(`cutout_${comps[i].id}`);
          tightBridgeIds.add(`cutout_${comps[j].id}`);
        }
      }
    }

    if (minBridgeSeen < MARINE_BRIDGE_ERROR_IN) {
      issues.push({
        code: 'MARINE_BRIDGE_TOO_NARROW',
        severity: 'error',
        title: `Acrylic bridge too narrow (${Math.max(0, minBridgeSeen).toFixed(2)}")`,
        message: `Minimum cutout spacing is below the ${MARINE_BRIDGE_ERROR_IN.toFixed(2)}" structural floor. Acrylic can crack when snapping in rocker switches.`,
        suggestion: 'Enable Auto-Size Panel or increase panel dimensions so bridges are at least 0.35"–0.50".',
        affectedEntityIds: Array.from(tightBridgeIds),
      });
    } else if (minBridgeSeen < MARINE_BRIDGE_RECOMMENDED_IN) {
      issues.push({
        code: 'MARINE_BRIDGE_TOO_NARROW',
        severity: 'warning',
        title: `Tight cutout bridge spacing (${minBridgeSeen.toFixed(2)}")`,
        message: `Cutout spacing is under the recommended ${MARINE_BRIDGE_RECOMMENDED_IN.toFixed(2)}" bridge width for rigid marine switch panels.`,
        suggestion: 'Consider increasing panel width/height slightly for extra rigidity.',
        affectedEntityIds: Array.from(tightBridgeIds),
      });
    }

    // Mounting hole & perimeter clearance check
    const mountIssueIds = new Set<string>();
    let minMountClearance = Number.POSITIVE_INFINITY;
    const holes = mc.mountingHoles.enabled
      ? [
          { id: 'mount_tl', cx: mc.mountingHoles.insetIn, cy: mc.mountingHoles.insetIn },
          { id: 'mount_tr', cx: mc.widthIn - mc.mountingHoles.insetIn, cy: mc.mountingHoles.insetIn },
          { id: 'mount_br', cx: mc.widthIn - mc.mountingHoles.insetIn, cy: mc.heightIn - mc.mountingHoles.insetIn },
          { id: 'mount_bl', cx: mc.mountingHoles.insetIn, cy: mc.heightIn - mc.mountingHoles.insetIn },
        ]
      : [];
    const holeR = mc.mountingHoles.diameterIn / 2;

    for (const comp of comps) {
      const box = getMarineComponentBoundsIn(comp);
      // Perimeter edge clearance
      const edgeClearance = Math.min(
        box.left,
        box.top,
        mc.widthIn - box.right,
        mc.heightIn - box.bottom
      );
      if (edgeClearance < MARINE_MOUNTING_CLEARANCE_MIN_IN) {
        minMountClearance = Math.min(minMountClearance, edgeClearance);
        mountIssueIds.add(`cutout_${comp.id}`);
      }

      // Corner mounting hole clearance
      for (const h of holes) {
        const hBox = {
          left: h.cx - holeR,
          right: h.cx + holeR,
          top: h.cy - holeR,
          bottom: h.cy + holeR,
        };
        const clr = boxToBoxClearance(box, hBox);
        if (clr < MARINE_MOUNTING_CLEARANCE_MIN_IN) {
          minMountClearance = Math.min(minMountClearance, clr);
          mountIssueIds.add(`cutout_${comp.id}`);
          mountIssueIds.add(h.id);
        }
      }
    }

    if (mountIssueIds.size > 0) {
      issues.push({
        code: 'MARINE_MOUNTING_CLEARANCE',
        severity: 'error',
        title: `Insufficient mounting / edge clearance (${Math.max(0, minMountClearance).toFixed(2)}")`,
        message: `One or more cutouts are within ${MARINE_MOUNTING_CLEARANCE_MIN_IN.toFixed(2)}" of the panel edge or corner mounting screws.`,
        suggestion: 'Increase panel width/height or adjust mounting hole inset to maintain clearance.',
        affectedEntityIds: Array.from(mountIssueIds),
      });
    }
  }

  return {
    hasErrors: issues.some((i) => i.severity === 'error'),
    hasWarnings: issues.some((i) => i.severity === 'warning'),
    fitsMira6x: mira6xFit.fits,
    fitsMira9x: mira9xFit.fits,
    requiresRotationForBed: targetFit.fits && targetFit.rotated,
    issues,
  };
}
