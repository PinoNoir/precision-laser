'use client';

import type { KonvaEventObject } from 'konva/lib/Node';
import { useCallback, useState } from 'react';
import { MM_PER_INCH, toInches } from '@/lib/laser/machineConfig';
import type { PhysicalUnit, Point2D } from '@/lib/laser/types';

export function useCanvasRuler(unit: PhysicalUnit, pxPerUnit: number, offset: Point2D) {
  const [rulerActive, setRulerActive] = useState(false);
  const [rulerStart, setRulerStart] = useState<Point2D | null>(null);
  const [rulerEnd, setRulerEnd] = useState<Point2D | null>(null);

  const toggleRuler = useCallback(() => {
    setRulerActive((v) => !v);
    setRulerStart(null);
    setRulerEnd(null);
  }, []);

  const clearRulerPoints = useCallback(() => {
    setRulerStart(null);
    setRulerEnd(null);
  }, []);

  const handleStageClick = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      if (!rulerActive) return;
      const stage = e.target.getStage();
      if (!stage) return;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const worldPt: Point2D = {
        x: (pointer.x - offset.x) / pxPerUnit,
        y: (pointer.y - offset.y) / pxPerUnit,
      };

      if (!rulerStart || (rulerStart && rulerEnd)) {
        setRulerStart(worldPt);
        setRulerEnd(null);
      } else {
        setRulerEnd(worldPt);
      }
    },
    [offset.x, offset.y, pxPerUnit, rulerActive, rulerEnd, rulerStart]
  );

  const rulerDistRaw =
    rulerStart && rulerEnd
      ? Math.hypot(rulerEnd.x - rulerStart.x, rulerEnd.y - rulerStart.y)
      : null;
  const rulerDistIn = rulerDistRaw !== null ? toInches(rulerDistRaw, unit) : null;
  const rulerDistMm = rulerDistIn !== null ? rulerDistIn * MM_PER_INCH : null;

  return {
    rulerActive,
    rulerStart,
    rulerEnd,
    rulerDistIn,
    rulerDistMm,
    toggleRuler,
    clearRulerPoints,
    handleStageClick,
  };
}
