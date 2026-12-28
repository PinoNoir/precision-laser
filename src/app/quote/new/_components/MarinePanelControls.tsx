'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  MARINE_ICON_LIBRARY,
  MOUNTING_HOLE_PRESETS,
  getMarineIcon,
} from '@/lib/laser/marineComponents';
import { layoutMarinePanelGrid } from '@/lib/laser/marinePanelBuilder';
import type { MarinePanelConfig } from '@/lib/laser/types';

interface MarinePanelControlsProps {
  config: MarinePanelConfig;
  onChange: (next: MarinePanelConfig) => void;
}

const SWITCH_COUNTS: Array<4 | 6 | 8 | 12> = [4, 6, 8, 12];

const ASSEMBLY_LABELS: Record<MarinePanelConfig['assemblyOption'], string> = {
  bare_panel: 'Bare Cut & Engraved Panel',
  bare_with_led: 'Bare Panel + Waterproof 12V LED Kit (+$35)',
  request_prewired: 'Request Pre-Wired Switch Kit (Manual Quote)',
};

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
  const activeScrewLabel =
    Math.abs(config.mountingHoles.diameterIn - MOUNTING_HOLE_PRESETS.screw10.diameterIn) < 1e-3
      ? MOUNTING_HOLE_PRESETS.screw10.label
      : MOUNTING_HOLE_PRESETS.screw8.label;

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

      {/* Switch Count & Rows */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Rocker Switches</Label>
          <div className="grid grid-cols-4 gap-1">
            {SWITCH_COUNTS.map((cnt) => (
              <Button
                key={cnt}
                type="button"
                size="sm"
                variant={config.switchCount === cnt ? 'default' : 'outline'}
                onClick={() =>
                  updateGrid({
                    switchCount: cnt,
                    rows: cnt === 12 ? 2 : config.rows,
                  })
                }
                className="px-0 font-mono text-xs"
              >
                {cnt}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Rows</Label>
          <div className="grid grid-cols-2 gap-1">
            {([1, 2] as const).map((r) => (
              <Button
                key={r}
                type="button"
                size="sm"
                variant={config.rows === r ? 'default' : 'outline'}
                onClick={() => updateGrid({ rows: r })}
                className="font-mono text-xs"
              >
                {r} {r === 1 ? 'Row' : 'Rows'}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Circuit Breakers */}
      <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/25 px-3 py-2">
        <div className="flex items-center gap-2">
          <Switch
            size="sm"
            checked={config.includeBreakers}
            onCheckedChange={(checked) => updateGrid({ includeBreakers: Boolean(checked) })}
          />
          <span className="text-xs font-medium text-foreground">Push-Button Breakers</span>
        </div>

        {config.includeBreakers && (
          <Select
            value={String(config.breakerDiameterIn)}
            onValueChange={(val) => {
              if (val) updateGrid({ breakerDiameterIn: Number(val) as 0.438 | 0.5 });
            }}
          >
            <SelectTrigger size="sm" className="w-[132px] font-mono text-[11px]">
              <SelectValue>
                {config.breakerDiameterIn === 0.5 ? '1/2" (0.500")' : '7/16" (0.438")'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="0.438" className="font-mono text-xs">
                7/16&quot; (0.438&quot;)
              </SelectItem>
              <SelectItem value="0.5" className="font-mono text-xs">
                1/2&quot; (0.500&quot;)
              </SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Panel Dimensions & Corner Radius */}
      <div className="space-y-2.5 rounded-md border border-border bg-muted/25 p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-foreground">Panel Dimensions (in)</span>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <span>Auto-Size</span>
            <Switch
              size="sm"
              checked={config.autoSize}
              onCheckedChange={(checked) => updateGrid({ autoSize: Boolean(checked) })}
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Width</Label>
            <Input
              type="number"
              step={0.125}
              min={3}
              max={35.4}
              disabled={config.autoSize}
              value={config.widthIn}
              onChange={(e) => updateGrid({ widthIn: Number(e.target.value) || config.widthIn })}
              className="h-8 px-2.5 font-mono text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Height</Label>
            <Input
              type="number"
              step={0.125}
              min={2.5}
              max={17.7}
              disabled={config.autoSize}
              value={config.heightIn}
              onChange={(e) => updateGrid({ heightIn: Number(e.target.value) || config.heightIn })}
              className="h-8 px-2.5 font-mono text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Corner Rad</Label>
            <Input
              type="number"
              step={0.0625}
              min={0}
              max={0.75}
              value={config.cornerRadiusIn}
              onChange={(e) =>
                onChange({ ...config, cornerRadiusIn: Math.max(0, Number(e.target.value) || 0) })
              }
              className="h-8 px-2.5 font-mono text-xs"
            />
          </div>
        </div>
      </div>

      {/* LED Backlight Color & Mounting Holes */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">LED Backlight</Label>
          <div className="grid grid-cols-3 gap-1">
            {(['red', 'blue', 'white'] as const).map((color) => (
              <Button
                key={color}
                type="button"
                size="sm"
                variant={config.backlightColor === color ? 'default' : 'outline'}
                onClick={() => onChange({ ...config, backlightColor: color })}
                className="px-2 text-xs capitalize"
              >
                {color}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-muted-foreground">Corner Screws</Label>
            <Switch
              size="sm"
              checked={config.mountingHoles.enabled}
              onCheckedChange={(checked) =>
                onChange({
                  ...config,
                  mountingHoles: { ...config.mountingHoles, enabled: Boolean(checked) },
                })
              }
            />
          </div>
          <Select
            disabled={!config.mountingHoles.enabled}
            value={String(config.mountingHoles.diameterIn)}
            onValueChange={(val) => {
              if (val) {
                onChange({
                  ...config,
                  mountingHoles: {
                    ...config.mountingHoles,
                    diameterIn: Number(val),
                  },
                });
              }
            }}
          >
            <SelectTrigger size="sm" className="w-full text-xs">
              <SelectValue>{activeScrewLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value={String(MOUNTING_HOLE_PRESETS.screw8.diameterIn)}>
                {MOUNTING_HOLE_PRESETS.screw8.label}
              </SelectItem>
              <SelectItem value={String(MOUNTING_HOLE_PRESETS.screw10.diameterIn)}>
                {MOUNTING_HOLE_PRESETS.screw10.label}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Assembly Option */}
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Assembly Option</Label>
        <Select
          value={config.assemblyOption}
          onValueChange={(val) => {
            if (val) {
              onChange({
                ...config,
                assemblyOption: val as MarinePanelConfig['assemblyOption'],
              });
            }
          }}
        >
          <SelectTrigger size="sm" className="w-full text-xs">
            <SelectValue>{ASSEMBLY_LABELS[config.assemblyOption]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bare_panel">{ASSEMBLY_LABELS.bare_panel}</SelectItem>
            <SelectItem value="bare_with_led">{ASSEMBLY_LABELS.bare_with_led}</SelectItem>
            <SelectItem value="request_prewired">{ASSEMBLY_LABELS.request_prewired}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Per-Switch Labels & Marine Icons */}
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
                  onChange={(e) => updateSwitchMeta(sw.id, { label: e.target.value })}
                  placeholder="LABEL"
                  className="h-8 px-2.5 font-mono text-xs uppercase"
                />
                <Select
                  value={sw.iconId ?? 'none'}
                  onValueChange={(val) =>
                    updateSwitchMeta(sw.id, {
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
    </div>
  );
}
