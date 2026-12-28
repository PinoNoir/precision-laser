'use client';

import type { KonvaEventObject } from 'konva/lib/Node';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Circle, Group, Layer, Line, Path, Rect, Shape, Stage, Text } from 'react-konva';
import { suggestOperationForLayer } from '@/lib/laser/dxfParser';
import {
  LIGHTBURN_COLORS,
  MACHINE_BEDS,
  MM_PER_INCH,
  fromInches,
  toInches,
} from '@/lib/laser/machineConfig';
import type {
  DfmReport,
  LayerMapping,
  MachineId,
  MaterialSpec,
  NormalizedDocument,
  NormalizedEntity,
  PhysicalUnit,
  Point2D,
} from '@/lib/laser/types';

export interface DxfPreviewCanvasProps {
  doc: NormalizedDocument;
  layerMapping: LayerMapping;
  material: MaterialSpec;
  machineId: MachineId;
  dfmReport: DfmReport;
  previewMode: 'toolpath' | 'realistic';
  onPreviewModeChange: (mode: 'toolpath' | 'realistic') => void;
  onUnitChange: (unit: PhysicalUnit) => void;
  mirrorPreview?: boolean;
}

const BACKLIGHT_HEX: Record<'red' | 'blue' | 'white', { fill: string; glow: string }> = {
  red: { fill: '#FCA5A5', glow: '#EF4444' },
  blue: { fill: '#BAE6FD', glow: '#0EA5E9' },
  white: { fill: '#FFFFFF', glow: '#F8FAFC' },
};

export default function DxfPreviewCanvas({
  doc,
  layerMapping,
  material,
  machineId,
  dfmReport,
  previewMode,
  onPreviewModeChange,
  onUnitChange,
  mirrorPreview = false,
}: DxfPreviewCanvasProps) {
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

  const [showGrid, setShowGrid] = useState(true);
  const [showBedOutline, setShowBedOutline] = useState(true);
  const [rulerActive, setRulerActive] = useState(false);
  const [rulerStart, setRulerStart] = useState<Point2D | null>(null);
  const [rulerEnd, setRulerEnd] = useState<Point2D | null>(null);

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

  // Affected DFM entity IDs for amber canvas highlighting
  const dfmFlaggedIds = useMemo(() => {
    const set = new Set<string>();
    for (const issue of dfmReport.issues) {
      if (issue.severity === 'error' || issue.severity === 'warning') {
        for (const id of issue.affectedEntityIds ?? []) {
          set.add(id);
        }
      }
    }
    return set;
  }, [dfmReport.issues]);

  const bed = MACHINE_BEDS[machineId];
  const bedWidthUnits = fromInches(bed.widthIn, doc.unit);
  const bedHeightUnits = fromInches(bed.heightIn, doc.unit);

  const handleWheel = (e: KonvaEventObject<WheelEvent>) => {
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
  };

  const handleStageClick = (e: KonvaEventObject<MouseEvent>) => {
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
  };

  // Grid line computation in world units (1 in or 10 mm major grid)
  const gridLines = useMemo(() => {
    if (!showGrid) return [];
    const majorStep = doc.unit === 'in' ? 1 : 10;
    const minWorldX = Math.floor(-offset.x / pxPerUnit / majorStep) * majorStep;
    const maxWorldX = Math.ceil((stageSize.width - offset.x) / pxPerUnit / majorStep) * majorStep;
    const minWorldY = Math.floor(-offset.y / pxPerUnit / majorStep) * majorStep;
    const maxWorldY = Math.ceil((stageSize.height - offset.y) / pxPerUnit / majorStep) * majorStep;

    const lines: { key: string; points: number[]; major: boolean }[] = [];
    // Cap total grid lines for smooth performance even when zoomed far out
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

  const isRealistic = previewMode === 'realistic';
  const isMarine = doc.sourceType === 'marine_panel' && Boolean(doc.marineConfig);
  const backlight = doc.marineConfig ? BACKLIGHT_HEX[doc.marineConfig.backlightColor] : null;
  const strokeWidthWorld = Math.max(0.75 / pxPerUnit, 1.4 / pxPerUnit);

  const renderEntity = (ent: NormalizedEntity) => {
    const op = layerMapping[ent.layer] ?? suggestOperationForLayer(ent.layer);
    const isFlagged = dfmFlaggedIds.has(ent.id);

    // Visual styling for Realistic Material Preview vs LightBurn Toolpath Mode
    let stroke = isFlagged ? '#F59E0B' : LIGHTBURN_COLORS[op];
    let fill: string | undefined = undefined;
    const dash: number[] | undefined =
      op === 'ignore' ? [6 / pxPerUnit, 4 / pxPerUnit] : undefined;
    let shadowColor: string | undefined = undefined;
    let shadowBlur = 0;

    if (isRealistic) {
      if (op === 'ignore') return null;
      if (isMarine && ent.id === 'panel_perimeter') {
        fill = material.previewSurfaceHex;
        stroke = isFlagged ? '#F59E0B' : '#475569';
      } else if (isMarine && (ent.layer === 'CUTOUTS' || ent.layer === 'MOUNTING_HOLES')) {
        fill = '#020617';
        stroke = isFlagged ? '#F59E0B' : '#334155';
      } else if (op === 'engrave') {
        fill = isMarine && backlight ? backlight.fill : material.previewEngraveHex;
        stroke = fill;
        if (isMarine && backlight) {
          shadowColor = backlight.glow;
          shadowBlur = 12;
        }
      } else if (op === 'cut') {
        stroke = isFlagged ? '#F59E0B' : '#64748B';
      } else {
        stroke = '#38BDF8';
      }
    } else {
      // Toolpath mode: strict LightBurn colors
      if (op === 'engrave') {
        fill = isFlagged ? '#F59E0B' : LIGHTBURN_COLORS.engrave;
        stroke = fill;
      }
    }

    const effStrokeW = isFlagged ? strokeWidthWorld * 1.9 : strokeWidthWorld;

    switch (ent.type) {
      case 'line':
        return (
          <Line
            key={ent.id}
            points={[ent.x1, ent.y1, ent.x2, ent.y2]}
            stroke={stroke}
            strokeWidth={effStrokeW}
            dash={dash}
            listening={false}
          />
        );
      case 'polyline': {
        const flat: number[] = [];
        for (const p of ent.points) {
          flat.push(p.x, p.y);
        }
        return (
          <Line
            key={ent.id}
            points={flat}
            closed={ent.closed}
            stroke={stroke}
            fill={ent.closed && op === 'engrave' ? fill : undefined}
            strokeWidth={effStrokeW}
            dash={dash}
            listening={false}
          />
        );
      }
      case 'circle':
        return (
          <Circle
            key={ent.id}
            x={ent.cx}
            y={ent.cy}
            radius={ent.r}
            stroke={stroke}
            fill={fill}
            strokeWidth={effStrokeW}
            dash={dash}
            listening={false}
          />
        );
      case 'arc':
        return (
          <Shape
            key={ent.id}
            stroke={stroke}
            strokeWidth={effStrokeW}
            dash={dash}
            listening={false}
            sceneFunc={(ctx, shape) => {
              ctx.beginPath();
              ctx.arc(ent.cx, ent.cy, ent.r, ent.startAngleRad, ent.endAngleRad, ent.ccw);
              ctx.strokeShape(shape);
            }}
          />
        );
      case 'rounded_rect':
        return (
          <Rect
            key={ent.id}
            x={ent.x}
            y={ent.y}
            width={ent.width}
            height={ent.height}
            cornerRadius={ent.radius}
            stroke={stroke}
            fill={fill}
            strokeWidth={effStrokeW}
            dash={dash}
            listening={false}
          />
        );
      case 'text': {
        const approxW = Math.max(ent.fontSize * 2, ent.text.length * ent.fontSize * 0.68);
        const textX =
          ent.anchor === 'middle'
            ? ent.x - approxW / 2
            : ent.anchor === 'end'
              ? ent.x - approxW
              : ent.x;
        return (
          <Text
            key={ent.id}
            x={textX}
            y={ent.y - ent.fontSize * 0.88}
            width={approxW}
            text={ent.text}
            fontSize={ent.fontSize}
            fontStyle="bold"
            fontFamily="Roboto, Inter, Arial, sans-serif"
            align={ent.anchor === 'middle' ? 'center' : ent.anchor === 'end' ? 'right' : 'left'}
            fill={fill ?? stroke}
            shadowColor={shadowColor}
            shadowBlur={shadowBlur}
            shadowOpacity={shadowBlur > 0 ? 0.95 : 0}
            listening={false}
          />
        );
      }
      case 'icon': {
        const iconScale = ent.size / ent.viewBoxSize;
        return (
          <Group
            key={ent.id}
            x={ent.x - ent.size / 2}
            y={ent.y - ent.size / 2}
            scaleX={iconScale}
            scaleY={iconScale}
            listening={false}
          >
            {ent.svgPaths.map((d, idx) => (
              <Path
                key={`${ent.id}_p_${idx}`}
                data={d}
                fill={fill ?? stroke}
                shadowColor={shadowColor}
                shadowBlur={shadowBlur}
                shadowOpacity={shadowBlur > 0 ? 0.95 : 0}
              />
            ))}
          </Group>
        );
      }
    }
  };

  // Ruler measurement readout
  const rulerDistRaw =
    rulerStart && rulerEnd ? Math.hypot(rulerEnd.x - rulerStart.x, rulerEnd.y - rulerStart.y) : null;
  const rulerDistIn = rulerDistRaw !== null ? toInches(rulerDistRaw, doc.unit) : null;
  const rulerDistMm = rulerDistIn !== null ? rulerDistIn * MM_PER_INCH : null;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
      {/* Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/80 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`rounded px-2.5 py-1 font-mono transition ${
              showGrid
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
            }`}
          >
            Grid: {showGrid ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setShowBedOutline((v) => !v)}
            className={`rounded px-2.5 py-1 font-mono transition ${
              showBedOutline
                ? 'bg-slate-800 text-slate-200 border border-slate-700'
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
            }`}
          >
            Bed: {bed.id.replace('_', ' ')}
          </button>

          <button
            type="button"
            onClick={() => {
              setRulerActive((v) => !v);
              setRulerStart(null);
              setRulerEnd(null);
            }}
            className={`rounded px-2.5 py-1 font-mono transition ${
              rulerActive
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50'
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
            }`}
          >
            {rulerActive ? 'Ruler: Click 2 Pts' : 'Ruler'}
          </button>

          <button
            type="button"
            onClick={fitToView}
            className="rounded border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-slate-300 hover:bg-slate-800"
          >
            Zoom Fit
          </button>
          <button
            type="button"
            onClick={() => setViewport(Math.max(0.15, pxPerUnit * 0.8), offset)}
            className="rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-slate-300 hover:bg-slate-800"
            aria-label="Zoom out"
          >
            -
          </button>
          <button
            type="button"
            onClick={() => setViewport(Math.min(1200, pxPerUnit * 1.25), offset)}
            className="rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-slate-300 hover:bg-slate-800"
            aria-label="Zoom in"
          >
            +
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Preview mode toggle */}
          <div className="flex overflow-hidden rounded border border-slate-800 bg-slate-900 font-mono">
            <button
              type="button"
              onClick={() => onPreviewModeChange('toolpath')}
              className={`px-2.5 py-1 transition ${
                previewMode === 'toolpath'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              LightBurn
            </button>
            <button
              type="button"
              onClick={() => onPreviewModeChange('realistic')}
              className={`px-2.5 py-1 transition ${
                previewMode === 'realistic'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Material
            </button>
          </div>

          {/* Quick in | mm toggle */}
          <div className="flex overflow-hidden rounded border border-slate-800 bg-slate-900 font-mono">
            <button
              type="button"
              onClick={() => onUnitChange('in')}
              className={`px-2 py-1 transition ${
                doc.unit === 'in'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              in
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('mm')}
              className={`px-2 py-1 transition ${
                doc.unit === 'mm'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              mm
            </button>
          </div>
        </div>
      </div>

      {/* Main Konva Viewport */}
      <div
        ref={containerRef}
        className={`relative flex-1 min-h-[420px] select-none ${
          isRealistic ? 'bg-slate-950' : 'bg-slate-50'
        } ${rulerActive ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
      >
        <Stage
          width={stageSize.width}
          height={stageSize.height}
          onWheel={handleWheel}
          onClick={handleStageClick}
          draggable={!rulerActive}
          x={offset.x}
          y={offset.y}
          scaleX={pxPerUnit}
          scaleY={pxPerUnit}
          onDragEnd={(e) => {
            setViewport(pxPerUnit, { x: e.target.x(), y: e.target.y() });
          }}
        >
          {/* Grid & Machine Bed Layer */}
          <Layer listening={false}>
            {gridLines.map((gl) => (
              <Line
                key={gl.key}
                points={gl.points}
                stroke={
                  gl.major
                    ? isRealistic
                      ? '#334155'
                      : '#94A3B8'
                    : isRealistic
                      ? '#1E293B'
                      : '#E2E8F0'
                }
                strokeWidth={(gl.major ? 1.2 : 0.75) / pxPerUnit}
              />
            ))}

            {showBedOutline && (
              <Group>
                <Rect
                  x={0}
                  y={0}
                  width={bedWidthUnits}
                  height={bedHeightUnits}
                  stroke={isRealistic ? '#38BDF8' : '#0284C7'}
                  strokeWidth={1.25 / pxPerUnit}
                  dash={[8 / pxPerUnit, 6 / pxPerUnit]}
                  opacity={0.55}
                />
                <Text
                  x={0.12 * (doc.unit === 'in' ? 1 : MM_PER_INCH)}
                  y={-0.3 * (doc.unit === 'in' ? 1 : MM_PER_INCH)}
                  text={`${bed.name} BED (${bed.widthIn}" × ${bed.heightIn}")`}
                  fontSize={11 / pxPerUnit}
                  fontFamily="monospace"
                  fill={isRealistic ? '#7DD3FC' : '#0369A1'}
                />
              </Group>
            )}
          </Layer>

          {/* Geometry Layer */}
          <Layer>
            <Group
              x={mirrorPreview ? doc.bounds.width : 0}
              scaleX={mirrorPreview ? -1 : 1}
            >
              {doc.entities.map(renderEntity)}
            </Group>
          </Layer>

          {/* Ruler Overlay Layer */}
          {rulerStart && (
            <Layer listening={false}>
              <Circle
                x={rulerStart.x}
                y={rulerStart.y}
                radius={4 / pxPerUnit}
                fill="#06B6D4"
              />
              {rulerEnd && (
                <>
                  <Line
                    points={[rulerStart.x, rulerStart.y, rulerEnd.x, rulerEnd.y]}
                    stroke="#06B6D4"
                    strokeWidth={2 / pxPerUnit}
                    dash={[6 / pxPerUnit, 4 / pxPerUnit]}
                  />
                  <Circle
                    x={rulerEnd.x}
                    y={rulerEnd.y}
                    radius={4 / pxPerUnit}
                    fill="#06B6D4"
                  />
                </>
              )}
            </Layer>
          )}
        </Stage>

        {/* Bottom-left Legend & Mirror indicator */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-lg border border-slate-800/90 bg-slate-950/90 px-3 py-1.5 font-mono text-[11px] text-slate-300 backdrop-blur">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF0000]" />
            Cut (#FF0000)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-slate-500 bg-black" />
            Engrave (#000000)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0000FF]" />
            Score (#0000FF)
          </span>
          {mirrorPreview && (
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300">
              MIRRORED (REVERSE ENGRAVE)
            </span>
          )}
        </div>

        {/* Ruler Readout Overlay */}
        {rulerActive && (
          <div className="absolute top-3 left-3 rounded-lg border border-cyan-500/40 bg-slate-950/95 px-3 py-2 font-mono text-xs text-cyan-200 shadow-lg">
            {rulerDistIn !== null && rulerDistMm !== null ? (
              <div className="flex items-center gap-3">
                <span className="tabular-nums font-semibold">
                  {rulerDistIn.toFixed(3)}&quot; ({rulerDistMm.toFixed(2)} mm)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRulerStart(null);
                    setRulerEnd(null);
                  }}
                  className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-slate-700"
                >
                  Clear
                </button>
              </div>
            ) : rulerStart ? (
              <span>Click second point to measure distance...</span>
            ) : (
              <span>Click first point on canvas to start measuring</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
