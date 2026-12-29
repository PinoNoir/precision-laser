import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { PRICING_CONSTANTS } from '@/lib/laser/pricingCalculator';

const QUANTITY_TIERS_ASC = [...PRICING_CONSTANTS.quantityTiers].sort(
  (a, b) => a.minQty - b.minQty
);

export default function PricingTiersCard() {
  return (
    <Card size="sm" className="bg-card/60">
      <CardContent className="flex h-full flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pricing &amp; Volume Tiers
            </h2>
            <Badge variant="secondary" className="font-mono text-[10px]">
              Instant Estimate
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-border bg-background/60 p-2.5">
              <div className="font-mono text-[11px] text-muted-foreground">SHOP MINIMUM</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">
                ${PRICING_CONSTANTS.minimumOrderFloor.toFixed(2)}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-background/60 p-2.5">
              <div className="font-mono text-[11px] text-muted-foreground">JOB SETUP FEE</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">
                ${PRICING_CONSTANTS.setupFee.toFixed(2)}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1.5 font-mono text-[11px] text-muted-foreground">
              QUANTITY DISCOUNTS (PER LINE ITEM)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {QUANTITY_TIERS_ASC.map((tier) => (
                <div
                  key={tier.minQty}
                  className="rounded-lg border border-border bg-background/60 px-2.5 py-2 font-mono"
                >
                  <div className="text-[11px] text-muted-foreground">{tier.minQty}+ pcs</div>
                  <div className="mt-0.5 text-sm font-semibold tabular-nums text-emerald-400">
                    -{Math.round(tier.discountPct * 100)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1.5 border-t border-border pt-3 font-mono text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">48-Hour Rush Turnaround</span>
            <span className="tabular-nums text-foreground">
              +{Math.round(PRICING_CONSTANTS.rush48hMultiplier * 100)}%
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Waterproof Marine LED Kit</span>
            <span className="tabular-nums text-foreground">
              +${PRICING_CONSTANTS.ledDiffuserKitFlatAddon.toFixed(2)} / panel
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
