'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MARINE_ICON_LIBRARY, getMarineIcon } from '@/lib/laser/marineComponents';
import type { MarinePanelComponent } from '@/lib/laser/types';

interface MarineSwitchLabelsListProps {
  rockerSwitches: MarinePanelComponent[];
  onUpdateSwitchMeta: (switchId: string, patch: { label?: string; iconId?: string }) => void;
}

export default function MarineSwitchLabelsList({
  rockerSwitches,
  onUpdateSwitchMeta,
}: MarineSwitchLabelsListProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs text-muted-foreground">
          Switch Labels &amp; Icons ({rockerSwitches.length})
        </Label>
        <span className="font-mono text-[10px] text-muted-foreground">
          Outlined via opentype.js
        </span>
      </div>

      <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
        {rockerSwitches.map((sw, idx) => {
          const activeIcon = getMarineIcon(sw.iconId);
          return (
            <div
              key={sw.id}
              className="grid grid-cols-[26px_1fr_1fr] items-center gap-1.5 rounded-md border border-border bg-muted/20 px-2 py-1.5"
            >
              <span className="font-mono text-[10px] text-muted-foreground">#{idx + 1}</span>
              <Input
                type="text"
                maxLength={12}
                value={sw.label ?? ''}
                onChange={(e) => onUpdateSwitchMeta(sw.id, { label: e.target.value })}
                placeholder="LABEL"
                className="h-8 px-2.5 font-mono text-xs uppercase"
              />
              <Select
                value={sw.iconId ?? 'none'}
                onValueChange={(val) =>
                  onUpdateSwitchMeta(sw.id, {
                    iconId: !val || val === 'none' ? undefined : val,
                  })
                }
              >
                <SelectTrigger size="sm" className="w-full text-xs">
                  <SelectValue>{activeIcon ? activeIcon.name : 'No Icon'}</SelectValue>
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="none">No Icon</SelectItem>
                  {MARINE_ICON_LIBRARY.map((icon) => (
                    <SelectItem key={icon.id} value={icon.id}>
                      {icon.name}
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
