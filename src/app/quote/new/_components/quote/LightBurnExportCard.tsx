'use client';

import { Download, FileCheck2, FlipHorizontal2, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
  customerVerifiedProof: boolean;
  onCustomerVerifiedProofChange: (verified: boolean) => void;
  fitsSinglePageLetter: boolean;
  onDownloadSvg: () => void;
  onDownloadAllSvgs?: () => void;
  cartItemCount?: number;
  onDownloadFitmentPdf: () => void;
}

export default function LightBurnExportCard({
  exportUnit,
  onExportUnitChange,
  mirrorHorizontal,
  onMirrorChange,
  fontLoaded,
  dfmReport,
  exportPreview,
  customerVerifiedProof,
  onCustomerVerifiedProofChange,
  fitsSinglePageLetter,
  onDownloadSvg,
  onDownloadAllSvgs,
  cartItemCount = 1,
  onDownloadFitmentPdf,
}: LightBurnExportCardProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-primary/35 bg-primary/10 p-3.5">
      <div className="flex items-center justify-between">
        <span className="font-heading text-xs font-semibold uppercase tracking-wider text-foreground">
          Proof Sign-Off &amp; Production Export
        </span>
        <Badge variant={fontLoaded ? 'default' : 'secondary'} className="font-mono text-[10px]">
          {fontLoaded ? 'opentype.js Paths Ready' : 'Loading Font...'}
        </Badge>
      </div>

      {/* Dimensional Liability & Layer Verification Sign-Off */}
      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-background/75 p-2.5 text-xs transition hover:border-primary/45">
        <Checkbox
          checked={customerVerifiedProof}
          onCheckedChange={(checked) => onCustomerVerifiedProofChange(Boolean(checked))}
          className="mt-0.5"
        />
        <span className="leading-snug text-foreground">
          I have verified overall dimensions, unit scale, and cut/engrave layer assignments.
        </span>
      </label>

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

      <div className="space-y-2">
        <Button type="button" size="lg" onClick={onDownloadSvg} className="w-full font-semibold">
          <Download className="size-4" />
          <span>Download LightBurn SVG</span>
          {customerVerifiedProof && (
            <FileCheck2 aria-hidden="true" className="size-4 text-emerald-300" />
          )}
          {dfmReport.hasErrors && (
            <Badge variant="destructive" className="ml-1 font-mono text-[10px]">
              DFM Errors
            </Badge>
          )}
        </Button>

        {cartItemCount > 1 && onDownloadAllSvgs && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onDownloadAllSvgs}
            className="w-full font-mono text-xs"
          >
            <Download className="size-3.5" />
            <span>Download All ({cartItemCount}) LightBurn SVGs</span>
          </Button>
        )}

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onDownloadFitmentPdf}
          className="w-full bg-background/70 text-xs"
        >
          <Printer className="size-3.5" />
          <span>
            {fitsSinglePageLetter
              ? 'Download 1:1 Fitment Proof PDF (US Letter)'
              : 'Download 1:1 Fitment Proof PDF (Oversized Sheet)'}
          </span>
        </Button>

        {!fitsSinglePageLetter && (
          <p className="rounded-lg bg-amber-500/10 px-2.5 py-1.5 font-mono text-[10px] leading-relaxed text-amber-300">
            Too large for single-page US Letter print (&gt; 10.0&quot; × 7.5&quot;). Tiled
            multi-page Letter printing with alignment crosshairs launches in V2.
          </p>
        )}
      </div>
    </div>
  );
}
