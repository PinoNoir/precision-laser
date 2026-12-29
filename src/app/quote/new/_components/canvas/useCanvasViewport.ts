'use client';

import type { KonvaEventObject } from 'konva/lib/Node';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { NormalizedDocument, Point2D } from '@/lib/laser/types';

export interface GridLineItem {
  key: string;
  points: number[];
  major: boolean;
}

export function useCanvasViewport(doc: NormalizedDocument, showGrid: boolean) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 760, height: 520 });

  // Derive default auto-fit viewport without calling setState inside an effect
  const viewportKey = `${doc.filename}:${doc.unit}:${doc.bounds.width.toFixed(4)}:${doc.bounds.height.toFixed(4)}:${stageSize.width}x${stageSize.height}`;

  const fittedViewport = useMemo(() => {
    const padPx = 56;
    const partW = Math.max(0.1, doc.bounds.width);
    const partH = Math.max(0.1, doc.bounds.height);
    const availW = Math.max(120, stageSize.width - padPx * 2);
    const availH = Math.max(120, stageSize.height - padPx * 2);
    const scale = Math.max(0.2, Math.min(Math.min(availW / partW, availH / partH), 500));
    const drawW = partW * scale;
    const drawH = partH * scale;
    return {
      pxPerUnit: scale,
      offset: {
        x: (stageSize.width - drawW) / 2 - doc.bounds.minX * scale,
        y: (stageSize.height - drawH) / 2 - doc.bounds.minY * scale,
      },
    };
  }, [
    doc.bounds.height,
    doc.bounds.minX,
    doc.bounds.minY,
    doc.bounds.width,
    stageSize.height,
    stageSize.width,
  ]);

  // Optional user pan/zoom override scoped to current viewportKey
  const [manualViewport, setManualViewport] = useState<{
    key: string;
    pxPerUnit: number;
    offset: Point2D;
  } | null>(null);

  const activeViewport =
    manualViewport && manualViewport.key === viewportKey ? manualViewport : fittedViewport;
  const pxPerUnit = activeViewport.pxPerUnit;
  const offset = activeViewport.offset;

  const setViewport = useCallback(
    (nextPxPerUnit: number, nextOffset: Point2D) => {
      setManualViewport({
        key: viewportKey,
        pxPerUnit: nextPxPerUnit,
        offset: nextOffset,
      });
    },
    [viewportKey]
  );

  const fitToView = useCallback(() => {
    setManualViewport(null);
  }, []);

  const zoomOut = useCallback(() => {
    setViewport(Math.max(0.15, pxPerUnit * 0.8), offset);
  }, [offset, pxPerUnit, setViewport]);

  const zoomIn = useCallback(() => {
    setViewport(Math.min(1200, pxPerUnit * 1.25), offset);
  }, [offset, pxPerUnit, setViewport]);

  // Resize observer so canvas fills its split-screen pane crisply
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 50 && rect.height > 50) {
        setStageSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleWheel = useCallback(
    (e: KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const stage = e.target.getStage();
      if (!stage) return;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const factor = e.evt.deltaY > 0 ? 0.9 : 1.12;
      const nextScale = Math.max(0.15, Math.min(pxPerUnit * factor, 1200));
      const worldX = (pointer.x - offset.x) / pxPerUnit;
      const worldY = (pointer.y - offset.y) / pxPerUnit;

      setViewport(nextScale, {
        x: pointer.x - worldX * nextScale,
        y: pointer.y - worldY * nextScale,
      });
    },
    [offset.x, offset.y, pxPerUnit, setViewport]
  );

  // Grid line computation in world units (1 in or 10 mm major grid)
  const gridLines = useMemo<GridLineItem[]>(() => {
    if (!showGrid) return [];
    const majorStep = doc.unit === 'in' ? 1 : 10;
    const minWorldX = Math.floor(-offset.x / pxPerUnit / majorStep) * majorStep;
    const maxWorldX = Math.ceil((stageSize.width - offset.x) / pxPerUnit / majorStep) * majorStep;
    const minWorldY = Math.floor(-offset.y / pxPerUnit / majorStep) * majorStep;
    const maxWorldY = Math.ceil((stageSize.height - offset.y) / pxPerUnit / majorStep) * majorStep;

    const lines: GridLineItem[] = [];
    const stepX = (maxWorldX - minWorldX) / majorStep > 80 ? majorStep * 5 : majorStep;
    const stepY = (maxWorldY - minWorldY) / majorStep > 80 ? majorStep * 5 : majorStep;

    for (let x = minWorldX; x <= maxWorldX; x += stepX) {
      lines.push({
        key: `gx_${x}`,
        points: [x, minWorldY, x, maxWorldY],
        major: Math.abs(x) < 1e-6,
      });
    }
    for (let y = minWorldY; y <= maxWorldY; y += stepY) {
      lines.push({
        key: `gy_${y}`,
        points: [minWorldX, y, maxWorldX, y],
        major: Math.abs(y) < 1e-6,
      });
    }
    return lines;
  }, [doc.unit, offset.x, offset.y, pxPerUnit, showGrid, stageSize.height, stageSize.width]);

  return {
    containerRef,
    stageSize,
    pxPerUnit,
    offset,
    gridLines,
    setViewport,
    fitToView,
    zoomIn,
    zoomOut,
    handleWheel,
  };
}
