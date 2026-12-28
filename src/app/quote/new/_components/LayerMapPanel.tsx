'use client';

import { LIGHTBURN_COLORS, OPERATION_LABELS } from '@/lib/laser/machineConfig';
import type { LaserOperation, LayerMapping, LayerSummary } from '@/lib/laser/types';

interface LayerMapPanelProps {
  layers: LayerSummary[];
  layerMapping: LayerMapping;
  onChange: (layerName: string, op: LaserOperation) => void;
}

const OPERATIONS: LaserOperation[] = ['cut', 'engrave', 'score', 'ignore'];

export default function LayerMapPanel({
  layers,
  layerMapping,
  onChange,
}: LayerMapPanelProps) {
  if (layers.length === 0) {
    return (
      <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-xs text-slate-400">
        No CAD layers found in this file.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
          Layer-to-Operation Mapping
        </h3>
        <span className="font-mono text-[11px] text-slate-500">{layers.length} layers</span>
      </div>

      <div className="space-y-1.5">
        {layers.map((layer) => {
          const currentOp = layerMapping[layer.name] ?? layer.suggestedOperation;
          const swatch = LIGHTBURN_COLORS[currentOp];

          return (
            <div
              key={layer.name}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-600"
                    style={{ backgroundColor: swatch }}
                  />
                  <span className="truncate font-mono text-xs font-medium text-slate-100">
                    {layer.name}
                  </span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                    {layer.entityCount}
                  </span>
                </div>
              </div>

              <select
                value={currentOp}
                onChange={(e) => onChange(layer.name, e.target.value as LaserOperation)}
                aria-label={`Operation for layer ${layer.name}`}
                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
              >
                {OPERATIONS.map((op) => (
                  <option key={op} value={op}>
                    {OPERATION_LABELS[op]}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
