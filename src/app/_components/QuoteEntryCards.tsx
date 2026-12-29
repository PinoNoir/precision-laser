import { ArrowRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

function DxfIntakeThumbnail() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col items-center justify-center rounded-xl border border-border bg-background/85 p-3"
    >
      <svg width="92" height="68" viewBox="0 0 92 68" fill="none">
        <rect x="4" y="4" width="84" height="60" rx="3" stroke="#EF4444" strokeWidth="1.5" />
        <circle cx="15" cy="15" r="4" stroke="#EF4444" strokeWidth="1.3" />
        <circle cx="77" cy="15" r="4" stroke="#EF4444" strokeWidth="1.3" />
        <circle cx="15" cy="53" r="4" stroke="#EF4444" strokeWidth="1.3" />
        <circle cx="77" cy="53" r="4" stroke="#EF4444" strokeWidth="1.3" />
        <circle cx="48" cy="36" r="13" stroke="#EF4444" strokeWidth="1.4" />
        <line x1="25" y1="12" x2="25" y2="56" stroke="#3B82F6" strokeWidth="1.3" />
      </svg>
      <span className="mt-2 font-mono text-[10px] tabular-nums text-muted-foreground">
        6.00&quot; × 3.85&quot;
      </span>
    </div>
  );
}

function MarinePanelThumbnail() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col items-center justify-center rounded-xl border border-border bg-background/85 p-3"
    >
      <svg width="92" height="68" viewBox="0 0 92 68" fill="none">
        <rect x="4" y="8" width="84" height="52" rx="5" stroke="#52525B" strokeWidth="1.5" />
        <rect x="14" y="20" width="12" height="24" rx="2" stroke="#38BDF8" strokeWidth="1.4" />
        <rect x="31" y="20" width="12" height="24" rx="2" stroke="#38BDF8" strokeWidth="1.4" />
        <rect x="48" y="20" width="12" height="24" rx="2" stroke="#38BDF8" strokeWidth="1.4" />
        <rect x="65" y="20" width="12" height="24" rx="2" stroke="#38BDF8" strokeWidth="1.4" />
      </svg>
      <span className="mt-2 font-mono text-[10px] tracking-wider text-sky-300">LED BACKLIT</span>
    </div>
  );
}

export default function QuoteEntryCards() {
  return (
    <section aria-labelledby="start-quote-heading" className="mt-7">
      <h2
        id="start-quote-heading"
        className="mb-3 font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground"
      >
        Start a New Quote
      </h2>

      <div className="grid gap-5 md:grid-cols-2">
        <Link href="/quote/new" className="group block">
          <Card className="h-full py-5 transition-all group-hover:ring-primary/50">
            <CardContent className="grid h-full gap-4 sm:grid-cols-[128px_minmax(0,1fr)]">
              <DxfIntakeThumbnail />

              <div className="flex flex-col justify-between gap-4">
                <div>
                  <div className="font-mono text-[11px] tracking-wider text-muted-foreground">
                    DXF JOB INTAKE
                  </div>
                  <h3 className="mt-1.5 font-heading text-xl font-semibold text-foreground">
                    Upload CAD (.dxf) &amp; Pre-Flight DFM
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Parse Fusion 360 / SolidWorks / AutoCAD DXFs, confirm{' '}
                    <code className="font-mono text-foreground">in / mm</code> scale, detect open
                    contours and duplicate cuts, map layers to{' '}
                    <span className="font-mono text-red-400">#FF0000</span> /{' '}
                    <span className="font-mono text-foreground">#000000</span> /{' '}
                    <span className="font-mono text-blue-400">#0000FF</span>, and download LightBurn
                    SVGs.
                  </p>
                </div>

                <div>
                  <span
                    className={cn(
                      buttonVariants({ variant: 'default', size: 'sm' }),
                      'font-semibold'
                    )}
                  >
                    <Plus className="size-3.5" />
                    Upload .DXF Part
                    <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/quote/new?tab=marine" className="group block">
          <Card className="h-full py-5 transition-all group-hover:ring-primary/50">
            <CardContent className="grid h-full gap-4 sm:grid-cols-[128px_minmax(0,1fr)]">
              <MarinePanelThumbnail />

              <div className="flex flex-col justify-between gap-4">
                <div>
                  <div className="font-mono text-[11px] tracking-wider text-muted-foreground">
                    MARINE PANEL BUILDER
                  </div>
                  <h3 className="mt-1.5 font-heading text-xl font-semibold text-foreground">
                    Backlit LED Switch &amp; Breaker Panels
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Configure 4, 6, 8, or 12 Carling rocker switches with push-button circuit
                    breakers, marine icons, Red/Blue/White LED glow preview, Reverse-Engrave mirror
                    toggle, and outlined vector labels via{' '}
                    <code className="font-mono text-foreground">opentype.js</code>.
                  </p>
                </div>

                <div>
                  <span
                    className={cn(
                      buttonVariants({ variant: 'secondary', size: 'sm' }),
                      'border-border font-semibold'
                    )}
                  >
                    <Plus className="size-3.5" />
                    Build Switch Panel
                    <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </section>
  );
}
