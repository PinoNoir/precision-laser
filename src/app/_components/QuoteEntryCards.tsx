import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import DxfIntakeThumbnail from './thumbnails/DxfIntakeThumbnail';
import MarinePanelThumbnail from './thumbnails/MarinePanelThumbnail';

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
