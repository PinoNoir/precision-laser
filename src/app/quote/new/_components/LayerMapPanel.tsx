'use client';

import { Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
      <div className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
        No CAD layers found in this file.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-foreground">
          <Layers className="size-3.5 text-primary" />
          Layer-to-Operation Mapping
        </h3>
        <Badge variant="secondary" className="font-mono text-[10px]">
          {layers.length} layers
        </Badge>
      </div>

      <div className="space-y-1.5">
        {layers.map((layer) => {
          const currentOp = layerMapping[layer.name] ?? layer.suggestedOperation;
          const swatch = LIGHTBURN_COLORS[currentOp];

          return (
            <div
              key={layer.name}
              className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/25 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full ring-1 ring-foreground/25"
                    style={{ backgroundColor: swatch }}
                  />
                  <span className="truncate font-mono text-xs font-medium text-foreground">
                    {layer.name}
                  </span>
                  <Badge variant="outline" className="h-4 px-1.5 font-mono text-[10px]">
                    {layer.entityCount}
                  </Badge>
                </div>
              </div>

              <Select
                value={currentOp}
                onValueChange={(val) => {
                  if (val) onChange(layer.name, val as LaserOperation);
                }}
              >
                <SelectTrigger
                  size="sm"
                  aria-label={`Operation for layer ${layer.name}`}
                  className="w-[188px] text-xs"
                >
                  <SelectValue>{OPERATION_LABELS[currentOp]}</SelectValue>
                </SelectTrigger>
                <SelectContent align="end">
                  {OPERATIONS.map((op) => (
                    <SelectItem key={op} value={op} className="text-xs">
                      <span
                        className="size-2 rounded-full ring-1 ring-foreground/20"
                        style={{ backgroundColor: LIGHTBURN_COLORS[op] }}
                      />
                      {OPERATION_LABELS[op]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
