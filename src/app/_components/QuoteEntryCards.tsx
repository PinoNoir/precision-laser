import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import DxfIntakeThumbnail from "./thumbnails/DxfIntakeThumbnail";
import MarinePanelThumbnail from "./thumbnails/MarinePanelThumbnail";

export default function QuoteEntryCards() {
  return (
    <section aria-labelledby="start-quote-heading" className="mt-7">
      <h2
        id="start-quote-heading"
        className="mb-3 flex items-center gap-2 font-heading text-sm font-semibold uppercase tracking-wider text-foreground-secondary"
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
        Start a New Quote
      </h2>

      <div className="grid gap-5 md:grid-cols-2">
        <Link href="/quote/new" className="group block">
          <Card className="h-full bg-surface-1 py-5 transition-all group-hover:bg-surface-2/80 group-hover:ring-primary/60">
            <CardContent className="grid h-full gap-4 sm:grid-cols-[128px_minmax(0,1fr)]">
              <DxfIntakeThumbnail />

              <div className="flex flex-col justify-between gap-4">
                <div>
                  <div className="font-mono text-[11px] tracking-wider text-primary">
                    CUSTOM CAD PARTS
                  </div>
                  <h3 className="mt-1.5 font-heading text-xl font-semibold text-foreground">
                    Upload Your .DXF Drawing
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Already have a file from Fusion 360, SolidWorks, or AutoCAD?
                    Drop in one or more{" "}
                    <code className="font-mono text-foreground">.dxf</code>{" "}
                    drawings to double-check your dimensions, assign cut and
                    engrave lines, pick a stocked material, and get instant
                    pricing.
                  </p>
                </div>

                <div>
                  <span
                    className={cn(
                      buttonVariants({ variant: "secondary", size: "sm" }),
                      "border-border font-semibold",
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
          <Card className="h-full bg-surface-1 py-5 transition-all group-hover:bg-surface-2/80 group-hover:ring-primary/60">
            <CardContent className="grid h-full gap-4 sm:grid-cols-[128px_minmax(0,1fr)]">
              <MarinePanelThumbnail />

              <div className="flex flex-col justify-between gap-4">
                <div>
                  <div className="font-mono text-[11px] tracking-wider text-primary">
                    MARINE SWITCH & BREAKER PANELS
                  </div>
                  <h3 className="mt-1.5 font-heading text-xl font-semibold text-foreground">
                    Backlit LED Panels
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    No CAD software needed. Choose 4, 6, 8, or 12 standard
                    rocker switches, add push-button breakers, customize every
                    label and marine icon, preview red, blue, or white LED
                    backlighting, and print a 1:1 template to test the fit on
                    your helm.
                  </p>
                </div>

                <div>
                  <span
                    className={cn(
                      buttonVariants({ variant: "secondary", size: "sm" }),
                      "border-border font-semibold",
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
