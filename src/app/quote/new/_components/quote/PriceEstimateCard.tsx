'use client';

import type { PathMetrics, PricingBreakdown } from '@/lib/laser/types';

interface PriceEstimateCardProps {
  quantity: number;
  metrics: PathMetrics;
  pricing: PricingBreakdown;
  isPrewiredRequest: boolean;
}

export default function PriceEstimateCard({
  quantity,
  metrics,
  pricing,
  isPrewiredRequest,
}: PriceEstimateCardProps) {
  return (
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
  );
}
