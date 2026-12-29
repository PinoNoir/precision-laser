'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Point2D } from '@/lib/laser/types';

export function CanvasLegendOverlay({ mirrorPreview }: { mirrorPreview: boolean }) {
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-md bg-card/95 px-3 py-1.5 font-mono text-[11px] text-foreground ring-1 ring-foreground/10 backdrop-blur">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-[#FF0000]" />
        Cut (#FF0000)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full border border-muted-foreground bg-black" />
        Engrave (#000000)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-[#0000FF]" />
        Score (#0000FF)
      </span>
      {mirrorPreview && (
        <Badge variant="secondary" className="h-4 font-mono text-[10px] text-amber-300">
          MIRRORED (REVERSE ENGRAVE)
        </Badge>
      )}
    </div>
  );
}

interface CanvasRulerOverlayProps {
  rulerStart: Point2D | null;
  rulerDistIn: number | null;
  rulerDistMm: number | null;
  onClear: () => void;
}

export function CanvasRulerOverlay({
  rulerStart,
  rulerDistIn,
  rulerDistMm,
  onClear,
}: CanvasRulerOverlayProps) {
  return (
    <div className="absolute top-3 left-3 rounded-2xl bg-card/95 px-3 py-2 font-mono text-xs text-foreground shadow-lg ring-1 ring-primary/40">
      {rulerDistIn !== null && rulerDistMm !== null ? (
        <div className="flex items-center gap-3">
          <span className="tabular-nums font-semibold text-primary">
            {rulerDistIn.toFixed(3)}&quot; ({rulerDistMm.toFixed(2)} mm)
          </span>
          <Button type="button" size="xs" variant="secondary" onClick={onClear}>
            Clear
          </Button>
        </div>
      ) : rulerStart ? (
        <span>Click second point to measure distance...</span>
      ) : (
        <span>Click first point on canvas to start measuring</span>
      )}
    </div>
  );
}
