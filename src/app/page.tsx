import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-red-600/20 border border-red-500/40 font-mono text-xs font-bold text-red-400">
              PL
            </div>
            <div>
              <span className="text-sm font-semibold tracking-wide text-slate-100">
                PRECISION LASER
              </span>
              <span className="ml-2 hidden rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-400 sm:inline-block">
                SPACE COAST, FL
              </span>
            </div>
          </div>
          <nav className="flex items-center gap-3">
            <Link
              href="/quote/new"
              className="rounded-md bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-sky-400"
            >
              Launch Quote Workspace
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16">
        <div className="max-w-3xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 font-mono text-xs text-sky-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Phase 1 Local Prototype · LightBurn SVG Pipeline Ready
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            CAD-to-Laser Fabrication for Florida&apos;s Space Coast.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-400">
            Drop a <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-sm text-slate-200">.dxf</code>{' '}
            part or configure a backlit marine switch panel. Run automated DFM checks against AEON MIRA
            bed limits, map CAD layers to LightBurn operations, and export unit-locked physical SVGs.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <Link
            href="/quote/new"
            className="group rounded-xl border border-slate-800 bg-slate-900/60 p-6 transition hover:border-sky-500/50 hover:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <span className="rounded bg-red-500/15 px-2.5 py-1 font-mono text-xs font-medium text-red-400">
                DXF JOB INTAKE
              </span>
              <span className="font-mono text-xs text-slate-500 group-hover:text-sky-400">
                Open →
              </span>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-white">
              Upload CAD (.dxf) &amp; Pre-Flight DFM
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Parse Fusion 360 / SolidWorks / AutoCAD DXFs, confirm <code className="font-mono">in / mm</code>{' '}
              scale, detect open contours and duplicate cuts, map layers to{' '}
              <span className="font-mono text-red-400">#FF0000</span> /{' '}
              <span className="font-mono text-slate-200">#000000</span> /{' '}
              <span className="font-mono text-blue-400">#0000FF</span>, and download LightBurn SVGs.
            </p>
          </Link>

          <Link
            href="/quote/new?tab=marine"
            className="group rounded-xl border border-slate-800 bg-slate-900/60 p-6 transition hover:border-sky-500/50 hover:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <span className="rounded bg-sky-500/15 px-2.5 py-1 font-mono text-xs font-medium text-sky-400">
                MARINE PANEL BUILDER
              </span>
              <span className="font-mono text-xs text-slate-500 group-hover:text-sky-400">
                Open →
              </span>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-white">
              Backlit LED Switch &amp; Breaker Panels
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Configure 4, 6, 8, or 12 Carling rocker switches with push-button circuit breakers,
              marine icons, Red/Blue/White LED glow preview, Reverse-Engrave mirror toggle, and
              outlined vector labels via <code className="font-mono">opentype.js</code>.
            </p>
          </Link>
        </div>

        <div className="mt-10 grid gap-4 rounded-xl border border-slate-800/80 bg-slate-900/40 p-5 font-mono text-xs text-slate-400 sm:grid-cols-3">
          <div>
            <div className="text-slate-500">DEFAULT MACHINE BED</div>
            <div className="mt-1 text-sm font-medium text-slate-200">AEON MIRA 6X · 23.6&quot; × 11.8&quot;</div>
          </div>
          <div>
            <div className="text-slate-500">LARGE-FORMAT BED</div>
            <div className="mt-1 text-sm font-medium text-slate-200">AEON MIRA 9X · 35.4&quot; × 17.7&quot;</div>
          </div>
          <div>
            <div className="text-slate-500">LIGHTBURN EXPORT STANDARD</div>
            <div className="mt-1 text-sm font-medium text-slate-200">Physical in/mm · 0.001&quot; Cut</div>
          </div>
        </div>
      </main>
    </div>
  );
}
