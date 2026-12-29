'use client';

import { useMemo, useState } from 'react';
import { Circle, Group, Layer, Line, Rect, Stage, Text } from 'react-konva';
import { MACHINE_BEDS, MM_PER_INCH, fromInches } from '@/lib/laser/machineConfig';
import type {
  DfmReport,
  LayerMapping,
  MachineId,
  MaterialSpec,
  NormalizedDocument,
  PhysicalUnit,
} from '@/lib/laser/types';
import CanvasEntityShape from './canvas/CanvasEntityShape';
import { CanvasLegendOverlay, CanvasRulerOverlay } from './canvas/CanvasOverlays';
import CanvasToolbar from './canvas/CanvasToolbar';
import { useCanvasRuler } from './canvas/useCanvasRuler';
import { useCanvasViewport } from './canvas/useCanvasViewport';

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
  const [showGrid, setShowGrid] = useState(true);
  const [showBedOutline, setShowBedOutline] = useState(true);

  const {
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
  } = useCanvasViewport(doc, showGrid);

  const {
    rulerActive,
    rulerStart,
    rulerEnd,
    rulerDistIn,
    rulerDistMm,
    toggleRuler,
    clearRulerPoints,
    handleStageClick,
  } = useCanvasRuler(doc.unit, pxPerUnit, offset);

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

  const isRealistic = previewMode === 'realistic';
  const isMarine = doc.sourceType === 'marine_panel' && Boolean(doc.marineConfig);
  const strokeWidthWorld = Math.max(0.75 / pxPerUnit, 1.4 / pxPerUnit);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
      <CanvasToolbar
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((v) => !v)}
        showBedOutline={showBedOutline}
        onToggleBedOutline={() => setShowBedOutline((v) => !v)}
        bedLabel={bed.id.replace('_', ' ')}
        rulerActive={rulerActive}
        onToggleRuler={toggleRuler}
        onFitToView={fitToView}
        onZoomOut={zoomOut}
        onZoomIn={zoomIn}
        previewMode={previewMode}
        onPreviewModeChange={onPreviewModeChange}
        unit={doc.unit}
        onUnitChange={onUnitChange}
      />

      {/* Main Konva Viewport */}
      <div
        ref={containerRef}
        className={`relative flex-1 min-h-[420px] select-none ${
          isRealistic ? 'bg-zinc-950' : 'bg-zinc-50'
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
                      ? '#3F3F46'
                      : '#A1A1AA'
                    : isRealistic
                      ? '#18181B'
                      : '#E4E4E7'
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
            <Group x={mirrorPreview ? doc.bounds.width : 0} scaleX={mirrorPreview ? -1 : 1}>
              {doc.entities.map((ent) => (
                <CanvasEntityShape
                  key={ent.id}
                  entity={ent}
                  layerMapping={layerMapping}
                  material={material}
                  isFlagged={dfmFlaggedIds.has(ent.id)}
                  isRealistic={isRealistic}
                  isMarine={isMarine}
                  backlightColor={doc.marineConfig?.backlightColor}
                  pxPerUnit={pxPerUnit}
                  strokeWidthWorld={strokeWidthWorld}
                />
              ))}
            </Group>
          </Layer>

          {/* Ruler Overlay Layer */}
          {rulerStart && (
            <Layer listening={false}>
              <Circle x={rulerStart.x} y={rulerStart.y} radius={4 / pxPerUnit} fill="#06B6D4" />
              {rulerEnd && (
                <>
                  <Line
                    points={[rulerStart.x, rulerStart.y, rulerEnd.x, rulerEnd.y]}
                    stroke="#06B6D4"
                    strokeWidth={2 / pxPerUnit}
                    dash={[6 / pxPerUnit, 4 / pxPerUnit]}
                  />
                  <Circle x={rulerEnd.x} y={rulerEnd.y} radius={4 / pxPerUnit} fill="#06B6D4" />
                </>
              )}
            </Layer>
          )}
        </Stage>

        <CanvasLegendOverlay mirrorPreview={mirrorPreview} />

        {rulerActive && (
          <CanvasRulerOverlay
            rulerStart={rulerStart}
            rulerDistIn={rulerDistIn}
            rulerDistMm={rulerDistMm}
            onClear={clearRulerPoints}
          />
        )}
      </div>
    </div>
  );
}
