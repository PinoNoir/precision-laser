'use client';

import { Badge } from '@/components/ui/badge';
import type { CartPricingBreakdown, PathMetrics, PricingBreakdown } from '@/lib/laser/types';

interface PriceEstimateCardProps {
  quantity: number;
  metrics: PathMetrics;
  pricing: PricingBreakdown;
  cartPricing?: CartPricingBreakdown;
  cartItemCount?: number;
  activeCartIndex?: number;
  isPrewiredRequest: boolean;
}

export default function PriceEstimateCard({
  quantity,
  metrics,
  pricing,
  cartPricing,
  cartItemCount = 1,
  activeCartIndex = 0,
  isPrewiredRequest,
}: PriceEstimateCardProps) {
  const isMultiCart = Boolean(cartPricing && cartItemCount > 1);
  const displayTotal = isMultiCart && cartPricing ? cartPricing.total : pricing.total;
  const displayRunMinutes =
    isMultiCart && cartPricing
      ? cartPricing.totalMachineMinutes
      : pricing.machineMinutesPerUnit * quantity;
  const displaySetupFee = isMultiCart && cartPricing ? cartPricing.setupFee : pricing.setupFee;
  const displayMinApplied =
    isMultiCart && cartPricing ? cartPricing.minimumFloorApplied : pricing.minimumFloorApplied;
  const displayRushFee = isMultiCart && cartPricing ? cartPricing.rushFee : pricing.rushFee;
  const activeLine =
    isMultiCart && cartPricing ? cartPricing.lines[activeCartIndex] : undefined;

  return (
    <div className="rounded-2xl border border-border bg-muted/30 p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-xs uppercase text-muted-foreground">
            {isMultiCart ? 'Estimated Job Cart' : 'Estimated Total'}
          </span>
          {isMultiCart && (
            <Badge variant="secondary" className="h-4 px-1.5 font-mono text-[10px]">
              {cartItemCount} parts
            </Badge>
          )}
        </div>
        <div className="text-right">
          <span className="font-mono text-2xl font-semibold tabular-nums text-foreground">
            ${displayTotal.toFixed(2)}
          </span>
          {!isMultiCart && quantity > 1 && (
            <div className="font-mono text-[11px] text-muted-foreground">
              ${pricing.unitPrice.toFixed(2)} / ea
            </div>
          )}
          {isMultiCart && activeLine && (
            <div className="font-mono text-[11px] text-muted-foreground">
              Active part: ${activeLine.lineProductionTotal.toFixed(2)} ({activeLine.quantity} pcs)
            </div>
          )}
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-y-1 border-t border-border pt-2.5 font-mono text-[11px] text-muted-foreground">
        <span>Active Part Cut Length</span>
        <span className="text-right tabular-nums text-foreground">
          {metrics.totalCutLengthIn.toFixed(2)} in
        </span>
        <span>{isMultiCart ? 'Combined Laser Run Time' : 'Est. Laser Run Time'}</span>
        <span className="text-right tabular-nums text-foreground">
          {displayRunMinutes.toFixed(2)} min
        </span>
        <span>{isMultiCart ? 'Shared Job Setup Fee' : 'Setup Fee'}</span>
        <span className="text-right tabular-nums text-foreground">
          ${displaySetupFee.toFixed(2)}
        </span>
        {displayMinApplied && (
          <>
            <span className="text-amber-300/90">Shop Minimum Applied</span>
            <span className="text-right tabular-nums text-amber-300">$35.00</span>
          </>
        )}
        {displayRushFee > 0 && (
          <>
            <span className="text-amber-300">48-Hour Rush (+35%)</span>
            <span className="text-right tabular-nums text-amber-300">
              +${displayRushFee.toFixed(2)}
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
