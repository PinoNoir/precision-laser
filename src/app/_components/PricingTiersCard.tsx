import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { PRICING_CONSTANTS } from '@/lib/laser/pricingCalculator';
import { cn } from '@/lib/utils';

const QUANTITY_TIERS_ASC = [...PRICING_CONSTANTS.quantityTiers].sort(
  (a, b) => a.minQty - b.minQty
);

const [SMALL_BATCH_LOW, SMALL_BATCH_HIGH, PRODUCTION_TIER] = QUANTITY_TIERS_ASC;

const lowDiscountPct = Math.round(SMALL_BATCH_LOW.discountPct * 100);
const highDiscountPct = Math.round(SMALL_BATCH_HIGH.discountPct * 100);
const prodDiscountPct = Math.round(PRODUCTION_TIER.discountPct * 100);
const rushPct = Math.round(PRICING_CONSTANTS.rush48hMultiplier * 100);

interface PricingTierCardData {
  id: string;
  qtyLabel: string;
  name: string;
  featured?: boolean;
  badgeText?: string;
  headlineValue: string;
  headlineUnit: string;
  subnote: string;
  description: string;
  features: string[];
  ctaLabel: string;
  ctaHref: string;
}

const PRICING_TIER_CARDS: PricingTierCardData[] = [
  {
    id: 'prototype',
    qtyLabel: `1–${SMALL_BATCH_LOW.minQty - 1} PCS`,
    name: 'Prototype & Single Part',
    headlineValue: `$${PRICING_CONSTANTS.minimumOrderFloor}`,
    headlineUnit: 'shop minimum',
    subnote: `$${PRICING_CONSTANTS.setupFee.toFixed(2)} flat setup fee per order`,
    description:
      'For custom marine helm panels, fit-check templates, and one-off replacement parts.',
    features: [
      'Instant pricing from part area & laser runtime',
      `Combine multiple .dxf files under one $${PRICING_CONSTANTS.setupFee.toFixed(0)} setup`,
      'Live DFM pre-flight & 1:1 printable fit template',
      `Optional Marine LED kit (+$${PRICING_CONSTANTS.ledDiffuserKitFlatAddon.toFixed(0)} / panel)`,
    ],
    ctaLabel: 'Quote Single Part',
    ctaHref: '/quote/new',
  },
  {
    id: 'small-batch',
    qtyLabel: `${SMALL_BATCH_LOW.minQty}–${PRODUCTION_TIER.minQty - 1} PCS`,
    name: 'Small Batch',
    featured: true,
    badgeText: 'Most Popular',
    headlineValue: `${lowDiscountPct}–${highDiscountPct}%`,
    headlineUnit: 'off unit rate',
    subnote: `${lowDiscountPct}% off at ${SMALL_BATCH_LOW.minQty}+ pcs · ${highDiscountPct}% off at ${SMALL_BATCH_HIGH.minQty}+ pcs`,
    description:
      'For repeat mechanical brackets, robotics mounts, and small-series equipment runs.',
    features: [
      `${lowDiscountPct}% automatic discount on ${SMALL_BATCH_LOW.minQty}–${SMALL_BATCH_HIGH.minQty - 1} identical parts`,
      `${highDiscountPct}% automatic discount on ${SMALL_BATCH_HIGH.minQty}–${PRODUCTION_TIER.minQty - 1} identical parts`,
      `Single $${PRICING_CONSTANTS.setupFee.toFixed(2)} setup fee across the entire cart`,
      `Optional 48-hour rush turnaround (+${rushPct}%)`,
    ],
    ctaLabel: 'Start Batch Quote',
    ctaHref: '/quote/new',
  },
  {
    id: 'production',
    qtyLabel: `${PRODUCTION_TIER.minQty}+ PCS`,
    name: 'Production Run',
    headlineValue: `${prodDiscountPct}%`,
    headlineUnit: 'off unit rate',
    subnote: `Maximum volume tier · ${PRODUCTION_TIER.minQty}+ identical parts`,
    description:
      'Lowest per-unit cost for equipment tag sets, control panel legend plates, and production hardware.',
    features: [
      `${prodDiscountPct}% maximum per-line production discount`,
      'Ideal for anodized aluminum tags & 2-ply LaserMAX',
      '3M 467MP peel-and-stick adhesive backing option',
      `48-hour rush fabrication available (+${rushPct}%)`,
    ],
    ctaLabel: 'Quote 50+ Run',
    ctaHref: '/quote/new',
  },
];

export default function PricingTiersCard() {
  return (
    <section aria-labelledby="pricing-tiers-heading" className="mt-10 w-full">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="pricing-tiers-heading"
          className="flex items-center gap-2 font-heading text-sm font-semibold uppercase tracking-wider text-foreground-secondary"
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          Pricing &amp; Volume Tiers
        </h2>
        <span className="font-mono text-xs text-foreground">
          Instant per-part calculation · Discounts apply automatically per line item
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {PRICING_TIER_CARDS.map((tier) => (
          <Card
            key={tier.id}
            className={cn(
              'flex h-full flex-col justify-between bg-surface-1 transition-all',
              tier.featured && 'bg-surface-2 ring-primary/60'
            )}
          >
            <div>
              <CardHeader className="border-b border-border-subtle">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] tracking-wider text-muted-foreground">
                    {tier.qtyLabel}
                  </span>
                  {tier.badgeText ? (
                    <Badge variant="default" className="font-mono text-[10px]">
                      {tier.badgeText}
                    </Badge>
                  ) : null}
                </div>

                <h3 className="mt-1 font-heading text-xl font-semibold text-foreground">
                  {tier.name}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {tier.description}
                </p>

                <div className="mt-3 pt-1">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={cn(
                        'font-mono text-3xl font-bold tabular-nums tracking-tight',
                        tier.featured ? 'text-primary' : 'text-foreground'
                      )}
                    >
                      {tier.headlineValue}
                    </span>
                    <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                      {tier.headlineUnit}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-foreground-secondary">
                    {tier.subnote}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-5">
                <ul className="space-y-2.5 text-xs text-muted-foreground">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      <span className="leading-relaxed text-foreground-secondary">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </div>

            <CardFooter className="border-t border-border-subtle">
              <Link
                href={tier.ctaHref}
                className={cn(
                  buttonVariants({
                    variant: tier.featured ? 'default' : 'outline',
                    size: 'default',
                  }),
                  'w-full font-semibold'
                )}
              >
                {tier.ctaLabel}
                <ArrowRight className="size-3.5" />
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>
    </section>
  );
}
