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
        <div className="flex min-h-screen items-center justify-center bg-slate-950 font-mono text-xs text-slate-400">
          Loading Precision Laser Workbench...
        </div>
      }
    >
      <QuoteWorkspace />
    </Suspense>
  );
}
