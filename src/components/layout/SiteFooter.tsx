import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface-1/90">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-5 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-heading font-semibold text-primary">
              AeroCut Precision Laser Works
            </span>
            <span>•</span>
            <span className="font-body font-semibold text-foreground">Space Coast, FL (Brevard County Pickup &amp; U.S. Shipping)</span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-4 font-mono">
            <Link href="/quote/new" className="transition-colors hover:text-foreground">
              DXF Job Intake
            </Link>
            <Link
              href="/quote/new?tab=marine"
              className="transition-colors hover:text-foreground"
            >
              Marine Panel Builder
            </Link>
          </nav>
        </div>

        <div className="border-t border-border/70 pt-3 font-mono text-[11px]">
          Commercial / Non-ITAR files only. Do not upload export-controlled defense data.
        </div>
      </div>
    </footer>
  );
}
