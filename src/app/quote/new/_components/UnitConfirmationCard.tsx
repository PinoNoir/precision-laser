'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MACHINE_BEDS, MM_PER_INCH, fitsMachineBed } from '@/lib/laser/machineConfig';
import type { DetectedUnit, MachineId, PhysicalUnit } from '@/lib/laser/types';

interface UnitConfirmationCardProps {
  widthIn: number;
  heightIn: number;
  machineId: MachineId;
  showSourceUnitToggle: boolean;
  detectedUnit: DetectedUnit;
  currentUnit: PhysicalUnit;
  onUnitChange: (unit: PhysicalUnit) => void;
}

export default function UnitConfirmationCard({
  widthIn,
  heightIn,
  machineId,
  showSourceUnitToggle,
  detectedUnit,
  currentUnit,
  onUnitChange,
}: UnitConfirmationCardProps) {
  const selectedBed = MACHINE_BEDS[machineId];
  const fitsSelected = fitsMachineBed(widthIn, heightIn, selectedBed).fits;

  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <div className="flex items-center justify-between">
        <span className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          1. Units &amp; Overall Size
        </span>
        <Badge
          variant={fitsSelected ? 'secondary' : 'destructive'}
          className={`font-mono text-[10px] ${fitsSelected ? 'text-emerald-400' : ''}`}
        >
          {fitsSelected ? `Fits ${selectedBed.id.replace('_', ' ')}` : 'Exceeds Bed'}
        </Badge>
      </div>

      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <div className="font-mono text-base font-semibold tabular-nums text-foreground">
          {widthIn.toFixed(2)}&quot; × {heightIn.toFixed(2)}&quot;
        </div>
        <div className="font-mono text-xs tabular-nums text-muted-foreground">
          {(widthIn * MM_PER_INCH).toFixed(1)} × {(heightIn * MM_PER_INCH).toFixed(1)} mm
        </div>
      </div>

      {showSourceUnitToggle && (
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">
            DXF Source Unit ({detectedUnit}):
          </span>
          <div className="flex gap-1">
            <Button
              type="button"
              size="xs"
              variant={currentUnit === 'in' ? 'default' : 'outline'}
              onClick={() => onUnitChange('in')}
              className="font-mono"
            >
              Inches
            </Button>
            <Button
              type="button"
              size="xs"
              variant={currentUnit === 'mm' ? 'default' : 'outline'}
              onClick={() => onUnitChange('mm')}
              className="font-mono"
            >
              Millimeters
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
