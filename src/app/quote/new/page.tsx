import type { Metadata } from 'next';
import { Suspense } from 'react';
import QuoteWorkspace from './_components/QuoteWorkspace';

export const metadata: Metadata = {
  title: 'New Quote & LightBurn SVG Workbench | Precision Laser',
  description:
    'Upload DXF files or configure backlit marine switch panels, run automated DFM checks, and export physical-unit LightBurn SVGs.',
};

export default function NewQuotePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background font-mono text-xs text-muted-foreground">
          Loading Precision Laser Workbench...
        </div>
      }
    >
      <QuoteWorkspace />
    </Suspense>
  );
}
