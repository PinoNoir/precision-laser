'use client';

import { Badge } from '@/components/ui/badge';
import { layoutMarinePanelGrid } from '@/lib/laser/marinePanelBuilder';
import type { MarinePanelConfig } from '@/lib/laser/types';
import MarineGridAndHardwareSection from './marine/MarineGridAndHardwareSection';
import MarineSwitchLabelsList from './marine/MarineSwitchLabelsList';

interface MarinePanelControlsProps {
  config: MarinePanelConfig;
  onChange: (next: MarinePanelConfig) => void;
}

export default function MarinePanelControls({ config, onChange }: MarinePanelControlsProps) {
  const updateGrid = (partial: Partial<MarinePanelConfig>) => {
    const merged: MarinePanelConfig = { ...config, ...partial };
    const laidOut = layoutMarinePanelGrid(merged, config.components);
    onChange({
      ...merged,
      widthIn: laidOut.widthIn,
      heightIn: laidOut.heightIn,
      components: laidOut.components,
    });
  };

  const updateSwitchMeta = (switchId: string, patch: { label?: string; iconId?: string }) => {
    onChange({
      ...config,
      components: config.components.map((c) => (c.id === switchId ? { ...c, ...patch } : c)),
    });
  };

  const rockerSwitches = config.components.filter((c) => c.type === 'carling_rocker');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-foreground">
          Marine Switch Panel Layout
        </h3>
        <Badge variant="outline" className="font-mono text-[10px]">
          Carling 0.830&quot; × 1.450&quot;
        </Badge>
      </div>

      <MarineGridAndHardwareSection
        config={config}
        onUpdateGrid={updateGrid}
        onChange={onChange}
      />

      <MarineSwitchLabelsList
        rockerSwitches={rockerSwitches}
        onUpdateSwitchMeta={updateSwitchMeta}
      />
    </div>
  );
}
