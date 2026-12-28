'use client';

import type { DfmReport } from '@/lib/laser/types';

interface DfmAlertBannerProps {
  report: DfmReport;
}

export default function DfmAlertBanner({ report }: DfmAlertBannerProps) {
  if (report.issues.length === 0) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-300">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="font-medium">Pre-Flight DFM Passed</span>
          <span className="text-emerald-400/80">
            · Fits AEON MIRA 6X bed · Closed cut contours · No overlapping lines detected
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
      <div className="flex items-center justify-between px-1">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Pre-Flight DFM Checks ({report.issues.length})
        </span>
        <span className="font-mono text-[11px] text-slate-500">
          {report.hasErrors
            ? 'Action required before cutting'
            : report.hasWarnings
              ? 'Review warnings before export'
              : 'Informational notices'}
        </span>
      </div>

      <div className="space-y-1.5">
        {report.issues.map((issue, idx) => {
          const styles =
            issue.severity === 'error'
              ? 'border-red-500/40 bg-red-950/30 text-red-200'
              : issue.severity === 'warning'
                ? 'border-amber-500/40 bg-amber-950/25 text-amber-200'
                : 'border-sky-500/30 bg-sky-950/25 text-sky-200';
          const badge =
            issue.severity === 'error'
              ? 'bg-red-500/20 text-red-300'
              : issue.severity === 'warning'
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-sky-500/20 text-sky-300';

          return (
            <div key={`${issue.code}_${idx}`} className={`rounded-lg border px-3 py-2 text-xs ${styles}`}>
              <div className="flex items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${badge}`}>
                  {issue.severity}
                </span>
                <span className="font-medium">{issue.title}</span>
              </div>
              <p className="mt-1 text-[11px] opacity-90">{issue.message}</p>
              {issue.suggestion && (
                <p className="mt-0.5 text-[11px] opacity-75">Tip: {issue.suggestion}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
