'use client';

import { MACHINE_BEDS } from '@/lib/laser/machineConfig';
import { MATERIAL_CATALOG } from '@/lib/laser/materialCatalog';
import type {
  DfmReport,
  LightBurnExportResult,
  MachineId,
  MaterialSpec,
  PathMetrics,
  PhysicalUnit,
  PricingBreakdown,
} from '@/lib/laser/types';

interface ExportAndQuotePanelProps {
  machineId: MachineId;
  onMachineChange: (id: MachineId) => void;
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
  machineId,
  onMachineChange,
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
  return (
    <div className="space-y-4 border-t border-slate-800 pt-4">
      {/* Machine & Material */}
      <div className="space-y-2.5">
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
          Material, Specs &amp; Machine
        </h3>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">
            Target Laser Machine
          </label>
          <div className="grid grid-cols-3 gap-1">
            {(Object.keys(MACHINE_BEDS) as MachineId[]).map((id) => {
              const bed = MACHINE_BEDS[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onMachineChange(id)}
                  className={`rounded-md px-2 py-1.5 text-left font-mono text-[11px] transition ${
                    machineId === id
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400'
                      : 'border border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="font-semibold">{bed.id.replace('_', ' ')}</div>
                  <div className="text-[10px] opacity-75">
                    {bed.widthIn}&quot;×{bed.heightIn}&quot;
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">Material</label>
          <select
            value={material.id}
            onChange={(e) => onMaterialChange(e.target.value)}
            className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
          >
            {MATERIAL_CATALOG.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Quantity
              {pricing.quantityDiscountPct > 0 && (
                <span className="ml-1.5 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                  -{Math.round(pricing.quantityDiscountPct * 100)}%
                </span>
              )}
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              value={quantity}
              onChange={(e) => onQuantityChange(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100"
            />
          </div>

          <div className="flex flex-col justify-end space-y-1.5 pb-0.5">
            <label
              className={`flex items-center gap-2 text-xs ${
                material.supports3mAdhesive ? 'text-slate-200' : 'text-slate-500'
              }`}
            >
              <input
                type="checkbox"
                disabled={!material.supports3mAdhesive}
                checked={add3mAdhesive && material.supports3mAdhesive}
                onChange={(e) => onAdhesiveChange(e.target.checked)}
                className="h-3.5 w-3.5 accent-sky-500"
              />
              3M 467MP Adhesive
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={isRush48h}
                onChange={(e) => onRushChange(e.target.checked)}
                className="h-3.5 w-3.5 accent-amber-500"
              />
              48-Hour Rush (+35%)
            </label>
          </div>
        </div>
      </div>

      {/* Live Estimate Summary */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-xs uppercase text-slate-400">Estimated Total</span>
          <div className="text-right">
            <span className="font-mono text-2xl font-semibold tabular-nums text-white">
              ${pricing.total.toFixed(2)}
            </span>
            {quantity > 1 && (
              <div className="font-mono text-[11px] text-slate-400">
                ${pricing.unitPrice.toFixed(2)} / ea
              </div>
            )}
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-y-1 border-t border-slate-800/80 pt-2.5 font-mono text-[11px] text-slate-400">
          <span>Cut Path Length</span>
          <span className="text-right tabular-nums text-slate-200">
            {metrics.totalCutLengthIn.toFixed(2)} in
          </span>
          <span>Est. Laser Run Time</span>
          <span className="text-right tabular-nums text-slate-200">
            {(pricing.machineMinutesPerUnit * quantity).toFixed(2)} min
          </span>
          <span>Setup Fee</span>
          <span className="text-right tabular-nums text-slate-200">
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
          <p className="mt-2 rounded bg-amber-950/40 px-2 py-1 text-[11px] text-amber-300">
            Pre-wired switch kits route to manual review/quote in Phase 2 (bare panel SVG is still ready to test below).
          </p>
        )}
      </div>

      {/* LightBurn SVG Export Controls (Phase 1 Primary Verification Flow) */}
      <div className="space-y-2.5 rounded-xl border border-sky-500/30 bg-sky-950/15 p-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
            LightBurn / RDWorks Export
          </span>
          <span
            className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
              fontLoaded
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {fontLoaded ? 'opentype.js Paths Ready' : 'Loading Font...'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400">SVG Units:</span>
            <div className="flex overflow-hidden rounded border border-slate-700 bg-slate-900 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => onExportUnitChange('in')}
                className={`px-2 py-0.5 ${
                  exportUnit === 'in' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                in
              </button>
              <button
                type="button"
                onClick={() => onExportUnitChange('mm')}
                className={`px-2 py-0.5 ${
                  exportUnit === 'mm' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                mm
              </button>
            </div>
          </div>

          <label className="flex items-center gap-1.5 text-slate-200">
            <input
              type="checkbox"
              checked={mirrorHorizontal}
              onChange={(e) => onMirrorChange(e.target.checked)}
              className="h-3.5 w-3.5 accent-sky-500"
            />
            Reverse-Engrave Mirror
          </label>
        </div>

        {/* Live physical SVG header check */}
        <div className="overflow-x-auto rounded bg-slate-950/90 px-2.5 py-1.5 font-mono text-[10px] text-slate-400">
          width=&quot;{exportPreview.width}
          {exportPreview.unit}&quot; height=&quot;{exportPreview.height}
          {exportPreview.unit}&quot; viewBox=&quot;0 0 {exportPreview.width} {exportPreview.height}
          &quot; · Cut:{exportPreview.entityCounts.cut} Eng:{exportPreview.entityCounts.engrave} Scr:
          {exportPreview.entityCounts.score}
          {exportPreview.outlinedTextCount > 0 && ` · ${exportPreview.outlinedTextCount} Text→Path`}
        </div>

        <button
          type="button"
          onClick={onDownloadSvg}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-sky-400 active:scale-[0.99]"
        >
          <span>Download LightBurn SVG</span>
          {dfmReport.hasErrors && (
            <span className="rounded bg-red-950/80 px-1.5 py-0.5 font-mono text-[10px] text-red-200">
              DFM Errors
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
