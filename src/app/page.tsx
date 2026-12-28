import { ArrowRight, Crosshair, FileCode2, Sliders } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-md bg-primary/15 ring-1 ring-primary/35 font-mono text-xs font-bold text-primary">
              PL
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-heading text-sm font-semibold tracking-wide">
                PRECISION LASER
              </span>
              <Badge variant="secondary" className="hidden font-mono text-[11px] sm:inline-flex">
                SPACE COAST, FL
              </Badge>
            </div>
          </div>
          <nav className="flex items-center gap-3">
            <Link href="/quote/new" className={cn(buttonVariants({ variant: 'default' }))}>
              Launch Quote Workspace
              <ArrowRight className="size-4" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16">
        <div className="max-w-3xl">
          <Badge variant="outline" className="mb-4 gap-2 px-3 py-1 font-mono text-xs">
            <span className="size-2 rounded-full bg-emerald-400" />
            Phase 1 Local Prototype · LightBurn SVG Pipeline Ready
          </Badge>
          <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
            CAD-to-Laser Fabrication for Florida&apos;s Space Coast.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Drop a{' '}
            <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-sm text-foreground">
              .dxf
            </code>{' '}
            part or configure a backlit marine switch panel. Run automated DFM checks against our
            AEON MIRA 9X bed, map CAD layers to LightBurn operations, and export unit-locked
            physical SVGs.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <Link href="/quote/new" className="group block">
            <Card className="h-full transition-all group-hover:ring-primary/50">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="destructive" className="font-mono">
                    <FileCode2 className="size-3" />
                    DXF JOB INTAKE
                  </Badge>
                </div>
                <CardAction>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground transition-colors group-hover:text-primary">
                    Open
                    <ArrowRight className="size-3.5" />
                  </span>
                </CardAction>
                <CardTitle className="mt-2 text-xl">
                  Upload CAD (.dxf) &amp; Pre-Flight DFM
                </CardTitle>
                <CardDescription className="leading-relaxed">
                  Parse Fusion 360 / SolidWorks / AutoCAD DXFs, confirm{' '}
                  <code className="font-mono text-foreground">in / mm</code> scale, detect open
                  contours and duplicate cuts, map layers to{' '}
                  <span className="font-mono text-red-400">#FF0000</span> /{' '}
                  <span className="font-mono text-foreground">#000000</span> /{' '}
                  <span className="font-mono text-blue-400">#0000FF</span>, and download LightBurn
                  SVGs.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/quote/new?tab=marine" className="group block">
            <Card className="h-full transition-all group-hover:ring-primary/50">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="font-mono">
                    <Sliders className="size-3" />
                    MARINE PANEL BUILDER
                  </Badge>
                </div>
                <CardAction>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground transition-colors group-hover:text-primary">
                    Open
                    <ArrowRight className="size-3.5" />
                  </span>
                </CardAction>
                <CardTitle className="mt-2 text-xl">
                  Backlit LED Switch &amp; Breaker Panels
                </CardTitle>
                <CardDescription className="leading-relaxed">
                  Configure 4, 6, 8, or 12 Carling rocker switches with push-button circuit
                  breakers, marine icons, Red/Blue/White LED glow preview, Reverse-Engrave mirror
                  toggle, and outlined vector labels via{' '}
                  <code className="font-mono text-foreground">opentype.js</code>.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>

        <Card size="sm" className="mt-10 bg-card/60">
          <CardContent className="grid gap-4 font-mono text-xs sm:grid-cols-3">
            <div>
              <div className="text-muted-foreground">DEFAULT MACHINE BED</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
                <Crosshair className="size-3.5 text-primary" />
                AEON MIRA 9X · 35.4&quot; × 17.7&quot;
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">LASER SOURCE</div>
              <div className="mt-1 text-sm font-medium text-foreground">
                75W RF CO2 · High-Speed Engraving
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">LIGHTBURN EXPORT STANDARD</div>
              <div className="mt-1 text-sm font-medium text-foreground">
                Physical in/mm · 0.001&quot; Cut
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
