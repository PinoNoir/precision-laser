'use client';

import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { DEFAULT_MACHINE_ID, MACHINE_BEDS } from '@/lib/laser/machineConfig';
import type { DfmReport, MachineId } from '@/lib/laser/types';

interface DfmAlertBannerProps {
  report: DfmReport;
  machineId?: MachineId;
}

export default function DfmAlertBanner({
  report,
  machineId = DEFAULT_MACHINE_ID,
}: DfmAlertBannerProps) {
  const bed = MACHINE_BEDS[machineId];

  if (report.issues.length === 0) {
    return (
      <Alert className="border-emerald-500/30 bg-emerald-500/10 text-emerald-200">
        <CheckCircle2 className="size-4 text-emerald-400" />
        <AlertTitle className="text-xs font-semibold text-emerald-200">
          Pre-Flight DFM Passed
        </AlertTitle>
        <AlertDescription className="text-xs text-emerald-300/85">
          Fits {bed.name} bed ({bed.widthIn}&quot; × {bed.heightIn}&quot;) · Closed cut contours ·
          No overlapping lines detected
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-2 rounded-2xl bg-card p-3 ring-1 ring-foreground/10">
      <div className="flex items-center justify-between px-1">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Pre-Flight DFM Checks ({report.issues.length})
        </span>
        <Badge
          variant={report.hasErrors ? 'destructive' : 'secondary'}
          className="font-mono text-[10px]"
        >
          {report.hasErrors
            ? 'Action required'
            : report.hasWarnings
              ? 'Review warnings'
              : 'Informational'}
        </Badge>
      </div>

      <div className="space-y-1.5">
        {report.issues.map((issue, idx) => {
          const isError = issue.severity === 'error';
          const isWarning = issue.severity === 'warning';

          return (
            <Alert
              key={`${issue.code}_${idx}`}
              variant={isError ? 'destructive' : 'default'}
              className={
                isError
                  ? 'border-destructive/40 bg-destructive/10 py-2.5'
                  : isWarning
                    ? 'border-amber-500/40 bg-amber-500/10 py-2.5 text-amber-200'
                    : 'border-border bg-muted/40 py-2.5'
              }
            >
              {isError ? (
                <AlertCircle className="size-4" />
              ) : isWarning ? (
                <AlertTriangle className="size-4 text-amber-400" />
              ) : (
                <Info className="size-4 text-primary" />
              )}
              <AlertTitle className="flex items-center gap-2 text-xs">
                <span>{issue.title}</span>
              </AlertTitle>
              <AlertDescription
                className={`text-[11px] ${
                  isWarning ? 'text-amber-200/85' : ''
                }`}
              >
                {issue.message}
                {issue.suggestion ? ` Tip: ${issue.suggestion}` : ''}
              </AlertDescription>
            </Alert>
          );
        })}
      </div>
    </div>
  );
}
