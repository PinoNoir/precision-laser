'use client';

import {
  Grid3X3,
  Maximize2,
  Ruler,
  SquareDashed,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PhysicalUnit } from '@/lib/laser/types';

interface CanvasToolbarProps {
  showGrid: boolean;
  onToggleGrid: () => void;
  showBedOutline: boolean;
  onToggleBedOutline: () => void;
  bedLabel: string;
  rulerActive: boolean;
  onToggleRuler: () => void;
  onFitToView: () => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  previewMode: 'toolpath' | 'realistic';
  onPreviewModeChange: (mode: 'toolpath' | 'realistic') => void;
  unit: PhysicalUnit;
  onUnitChange: (unit: PhysicalUnit) => void;
}

export default function CanvasToolbar({
  showGrid,
  onToggleGrid,
  showBedOutline,
  onToggleBedOutline,
  bedLabel,
  rulerActive,
  onToggleRuler,
  onFitToView,
  onZoomOut,
  onZoomIn,
  previewMode,
  onPreviewModeChange,
  unit,
  onUnitChange,
}: CanvasToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          size="xs"
          variant={showGrid ? 'default' : 'outline'}
          onClick={onToggleGrid}
          className="font-mono"
        >
          <Grid3X3 className="size-3" />
          Grid
        </Button>

        <Button
          type="button"
          size="xs"
          variant={showBedOutline ? 'secondary' : 'outline'}
          onClick={onToggleBedOutline}
          className="font-mono"
        >
          <SquareDashed className="size-3" />
          {bedLabel}
        </Button>

        <Button
          type="button"
          size="xs"
          variant={rulerActive ? 'default' : 'outline'}
          onClick={onToggleRuler}
          className="font-mono"
        >
          <Ruler className="size-3" />
          {rulerActive ? 'Click 2 Pts' : 'Ruler'}
        </Button>

        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={onFitToView}
          className="font-mono"
        >
          <Maximize2 className="size-3" />
          Fit
        </Button>
        <Button
          type="button"
          size="icon-xs"
          variant="outline"
          onClick={onZoomOut}
          aria-label="Zoom out"
        >
          <ZoomOut className="size-3" />
        </Button>
        <Button
          type="button"
          size="icon-xs"
          variant="outline"
          onClick={onZoomIn}
          aria-label="Zoom in"
        >
          <ZoomIn className="size-3" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        {/* Preview mode toggle */}
        <div className="flex items-center gap-1 rounded-md bg-muted p-0.5">
          <Button
            type="button"
            size="xs"
            variant={previewMode === 'toolpath' ? 'secondary' : 'ghost'}
            onClick={() => onPreviewModeChange('toolpath')}
            className="h-6 font-mono text-[11px]"
          >
            LightBurn
          </Button>
          <Button
            type="button"
            size="xs"
            variant={previewMode === 'realistic' ? 'secondary' : 'ghost'}
            onClick={() => onPreviewModeChange('realistic')}
            className="h-6 font-mono text-[11px]"
          >
            Material
          </Button>
        </div>

        {/* Quick in | mm toggle */}
        <div className="flex items-center gap-0.5 rounded-md bg-muted p-0.5">
          <Button
            type="button"
            size="xs"
            variant={unit === 'in' ? 'default' : 'ghost'}
            onClick={() => onUnitChange('in')}
            className="h-6 px-2 font-mono text-[11px]"
          >
            in
          </Button>
          <Button
            type="button"
            size="xs"
            variant={unit === 'mm' ? 'default' : 'ghost'}
            onClick={() => onUnitChange('mm')}
            className="h-6 px-2 font-mono text-[11px]"
          >
            mm
          </Button>
        </div>
      </div>
    </div>
  );
}
