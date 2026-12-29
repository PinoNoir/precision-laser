'use client';

import { Download, FlipHorizontal2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import type { DfmReport, LightBurnExportResult, PhysicalUnit } from '@/lib/laser/types';

interface LightBurnExportCardProps {
  exportUnit: PhysicalUnit;
  onExportUnitChange: (unit: PhysicalUnit) => void;
  mirrorHorizontal: boolean;
  onMirrorChange: (val: boolean) => void;
  fontLoaded: boolean;
  dfmReport: DfmReport;
  exportPreview: LightBurnExportResult;
  onDownloadSvg: () => void;
}

export default function LightBurnExportCard({
  exportUnit,
  onExportUnitChange,
  mirrorHorizontal,
  onMirrorChange,
  fontLoaded,
  dfmReport,
  exportPreview,
  onDownloadSvg,
}: LightBurnExportCardProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-primary/35 bg-primary/10 p-3.5">
      <div className="flex items-center justify-between">
        <span className="font-heading text-xs font-semibold uppercase tracking-wider text-foreground">
          LightBurn / RDWorks Export
        </span>
        <Badge variant={fontLoaded ? 'default' : 'secondary'} className="font-mono text-[10px]">
          {fontLoaded ? 'opentype.js Paths Ready' : 'Loading Font...'}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">SVG Units:</span>
          <div className="flex gap-1">
            <Button
              type="button"
              size="xs"
              variant={exportUnit === 'in' ? 'default' : 'outline'}
              onClick={() => onExportUnitChange('in')}
              className="font-mono"
            >
              in
            </Button>
            <Button
              type="button"
              size="xs"
              variant={exportUnit === 'mm' ? 'default' : 'outline'}
              onClick={() => onExportUnitChange('mm')}
              className="font-mono"
            >
              mm
            </Button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
          <FlipHorizontal2 className="size-3.5 text-muted-foreground" />
          <span>Reverse Mirror</span>
          <Switch
            size="sm"
            checked={mirrorHorizontal}
            onCheckedChange={(checked) => onMirrorChange(Boolean(checked))}
          />
        </label>
      </div>

      {/* Live physical SVG header check */}
      <div className="overflow-x-auto rounded-md bg-background/80 px-2.5 py-1.5 font-mono text-[10px] text-muted-foreground ring-1 ring-foreground/10">
        width=&quot;{exportPreview.width}
        {exportPreview.unit}&quot; height=&quot;{exportPreview.height}
        {exportPreview.unit}&quot; viewBox=&quot;0 0 {exportPreview.width} {exportPreview.height}
        &quot; · Cut:{exportPreview.entityCounts.cut} Eng:{exportPreview.entityCounts.engrave}{' '}
        Scr:{exportPreview.entityCounts.score}
        {exportPreview.outlinedTextCount > 0 && ` · ${exportPreview.outlinedTextCount} Text→Path`}
      </div>

      <Button type="button" size="lg" onClick={onDownloadSvg} className="w-full font-semibold">
        <Download className="size-4" />
        <span>Download LightBurn SVG</span>
        {dfmReport.hasErrors && (
          <Badge variant="destructive" className="ml-1 font-mono text-[10px]">
            DFM Errors
          </Badge>
        )}
      </Button>
    </div>
  );
}
