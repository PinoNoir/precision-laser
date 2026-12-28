'use client';

import { Download, FlipHorizontal2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { DEFAULT_MACHINE_ID, MACHINE_BEDS } from '@/lib/laser/machineConfig';
import { MATERIAL_CATALOG } from '@/lib/laser/materialCatalog';
import type {
  DfmReport,
  LightBurnExportResult,
  MaterialSpec,
  PathMetrics,
  PhysicalUnit,
  PricingBreakdown,
} from '@/lib/laser/types';

interface ExportAndQuotePanelProps {
  material: MaterialSpec;
  onMaterialChange: (id: string) => void;
  quantity: number;
  onQuantityChange: (qty: number) => void;
  add3mAdhesive: boolean;
  onAdhesiveChange: (val: boolean) => void;
  isRush48h: boolean;
  onRushChange: (val: boolean) => void;
  exportUnit: PhysicalUnit;
  onExportUnitChange: (unit: PhysicalUnit) => void;
  mirrorHorizontal: boolean;
  onMirrorChange: (val: boolean) => void;
  fontLoaded: boolean;
  metrics: PathMetrics;
  pricing: PricingBreakdown;
  dfmReport: DfmReport;
  exportPreview: LightBurnExportResult;
  onDownloadSvg: () => void;
  isPrewiredRequest?: boolean;
}

export default function ExportAndQuotePanel({
  material,
  onMaterialChange,
  quantity,
  onQuantityChange,
  add3mAdhesive,
  onAdhesiveChange,
  isRush48h,
  onRushChange,
  exportUnit,
  onExportUnitChange,
  mirrorHorizontal,
  onMirrorChange,
  fontLoaded,
  metrics,
  pricing,
  dfmReport,
  exportPreview,
  onDownloadSvg,
  isPrewiredRequest = false,
}: ExportAndQuotePanelProps) {
  const defaultBed = MACHINE_BEDS[DEFAULT_MACHINE_ID];

  return (
    <div className="space-y-4">
      <Separator />

      {/* Material & Job Specs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-foreground">
            Material &amp; Job Specs
          </h3>
          <span className="font-mono text-[10px] text-muted-foreground">
            {defaultBed.name} ({defaultBed.widthIn}&quot;×{defaultBed.heightIn}&quot;)
          </span>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Material</Label>
          <Select
            value={material.id}
            onValueChange={(val) => {
              if (val) onMaterialChange(val);
            }}
          >
            <SelectTrigger className="w-full text-xs">
              <SelectValue>{material.name}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {MATERIAL_CATALOG.map((m) => (
                <SelectItem key={m.id} value={m.id} className="text-xs">
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Label className="text-xs text-muted-foreground">Quantity</Label>
              {pricing.quantityDiscountPct > 0 && (
                <Badge variant="secondary" className="h-4 px-1.5 font-mono text-[10px] text-emerald-400">
                  -{Math.round(pricing.quantityDiscountPct * 100)}%
                </Badge>
              )}
            </div>
            <Input
              type="number"
              min={1}
              max={1000}
              value={quantity}
              onChange={(e) => onQuantityChange(Math.max(1, Number(e.target.value) || 1))}
              className="font-mono text-xs"
            />
          </div>

          <div className="flex flex-col justify-end space-y-2 pb-1">
            <label
              className={`flex cursor-pointer items-center gap-2 text-xs ${
                material.supports3mAdhesive ? 'text-foreground' : 'text-muted-foreground opacity-60'
              }`}
            >
              <Checkbox
                disabled={!material.supports3mAdhesive}
                checked={add3mAdhesive && material.supports3mAdhesive}
                onCheckedChange={(checked) => onAdhesiveChange(Boolean(checked))}
              />
              <span>3M 467MP Adhesive</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
              <Checkbox
                checked={isRush48h}
                onCheckedChange={(checked) => onRushChange(Boolean(checked))}
              />
              <span>48-Hour Rush (+35%)</span>
            </label>
          </div>
        </div>
      </div>

      {/* Live Estimate Summary */}
      <div className="rounded-2xl border border-border bg-muted/30 p-3.5">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-xs uppercase text-muted-foreground">Estimated Total</span>
          <div className="text-right">
            <span className="font-mono text-2xl font-semibold tabular-nums text-foreground">
              ${pricing.total.toFixed(2)}
            </span>
            {quantity > 1 && (
              <div className="font-mono text-[11px] text-muted-foreground">
                ${pricing.unitPrice.toFixed(2)} / ea
              </div>
            )}
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-y-1 border-t border-border pt-2.5 font-mono text-[11px] text-muted-foreground">
          <span>Cut Path Length</span>
          <span className="text-right tabular-nums text-foreground">
            {metrics.totalCutLengthIn.toFixed(2)} in
          </span>
          <span>Est. Laser Run Time</span>
          <span className="text-right tabular-nums text-foreground">
            {(pricing.machineMinutesPerUnit * quantity).toFixed(2)} min
          </span>
          <span>Setup Fee</span>
          <span className="text-right tabular-nums text-foreground">
            ${pricing.setupFee.toFixed(2)}
          </span>
          {pricing.minimumFloorApplied && (
            <>
              <span className="text-amber-300/90">Shop Minimum Applied</span>
              <span className="text-right tabular-nums text-amber-300">$35.00</span>
            </>
          )}
          {pricing.rushFee > 0 && (
            <>
              <span className="text-amber-300">48-Hour Rush (+35%)</span>
              <span className="text-right tabular-nums text-amber-300">
                +${pricing.rushFee.toFixed(2)}
              </span>
            </>
          )}
        </div>

        {isPrewiredRequest && (
          <p className="mt-2 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-300">
            Pre-wired switch kits route to manual review/quote in Phase 2 (bare panel SVG is still
            ready to test below).
          </p>
        )}
      </div>

      {/* LightBurn SVG Export Controls (Phase 1 Primary Verification Flow) */}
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

        <Button
          type="button"
          size="lg"
          onClick={onDownloadSvg}
          className="w-full font-semibold"
        >
          <Download className="size-4" />
          <span>Download LightBurn SVG</span>
          {dfmReport.hasErrors && (
            <Badge variant="destructive" className="ml-1 font-mono text-[10px]">
              DFM Errors
            </Badge>
          )}
        </Button>
      </div>
    </div>
  );
}
