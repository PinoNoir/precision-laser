'use client';

import {
  MARINE_ICON_LIBRARY,
  MOUNTING_HOLE_PRESETS,
} from '@/lib/laser/marineComponents';
import { layoutMarinePanelGrid } from '@/lib/laser/marinePanelBuilder';
import type { MarinePanelConfig } from '@/lib/laser/types';

interface MarinePanelControlsProps {
  config: MarinePanelConfig;
  onChange: (next: MarinePanelConfig) => void;
}

const SWITCH_COUNTS: Array<4 | 6 | 8 | 12> = [4, 6, 8, 12];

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
      components: config.components.map((c) =>
        c.id === switchId ? { ...c, ...patch } : c
      ),
    });
  };

  const rockerSwitches = config.components.filter((c) => c.type === 'carling_rocker');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
          Marine Switch Panel Layout
        </h3>
        <span className="font-mono text-[11px] text-sky-400">
          Carling 0.830&quot; × 1.450&quot;
        </span>
      </div>

      {/* Switch Count & Rows */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">
            Rocker Switches
          </label>
          <div className="grid grid-cols-4 gap-1">
            {SWITCH_COUNTS.map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() =>
                  updateGrid({
                    switchCount: cnt,
                    rows: cnt === 12 ? 2 : config.rows,
                  })
                }
                className={`rounded-md py-1.5 font-mono text-xs transition ${
                  config.switchCount === cnt
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'border border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {cnt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">Rows</label>
          <div className="grid grid-cols-2 gap-1">
            {([1, 2] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => updateGrid({ rows: r })}
                className={`rounded-md py-1.5 font-mono text-xs transition ${
                  config.rows === r
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'border border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {r} {r === 1 ? 'Row' : 'Rows'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Circuit Breakers */}
      <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
        <label className="flex items-center gap-2 text-xs text-slate-200">
          <input
            type="checkbox"
            checked={config.includeBreakers}
            onChange={(e) => updateGrid({ includeBreakers: e.target.checked })}
            className="h-3.5 w-3.5 accent-sky-500"
          />
          Push-Button Circuit Breakers
        </label>
        {config.includeBreakers && (
          <select
            value={config.breakerDiameterIn}
            onChange={(e) =>
              updateGrid({ breakerDiameterIn: Number(e.target.value) as 0.438 | 0.5 })
            }
            className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-200"
          >
            <option value={0.438}>7/16&quot; (0.438&quot;)</option>
            <option value={0.5}>1/2&quot; (0.500&quot;)</option>
          </select>
        )}
      </div>

      {/* Panel Dimensions & Corner Radius */}
      <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300">Panel Dimensions (in)</span>
          <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <input
              type="checkbox"
              checked={config.autoSize}
              onChange={(e) => updateGrid({ autoSize: e.target.checked })}
              className="h-3.5 w-3.5 accent-sky-500"
            />
            Auto-Size
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[10px] text-slate-400">Width (in)</label>
            <input
              type="number"
              step={0.125}
              min={3}
              max={35.4}
              disabled={config.autoSize}
              value={config.widthIn}
              onChange={(e) => updateGrid({ widthIn: Number(e.target.value) || config.widthIn })}
              className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-slate-100 disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400">Height (in)</label>
            <input
              type="number"
              step={0.125}
              min={2.5}
              max={17.7}
              disabled={config.autoSize}
              value={config.heightIn}
              onChange={(e) => updateGrid({ heightIn: Number(e.target.value) || config.heightIn })}
              className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-slate-100 disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400">Corner Rad</label>
            <input
              type="number"
              step={0.0625}
              min={0}
              max={0.75}
              value={config.cornerRadiusIn}
              onChange={(e) =>
                onChange({ ...config, cornerRadiusIn: Math.max(0, Number(e.target.value) || 0) })
              }
              className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-slate-100"
            />
          </div>
        </div>
      </div>

      {/* LED Backlight Color & Mounting Holes */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">
            LED Backlight Color
          </label>
          <div className="grid grid-cols-3 gap-1">
            {(['red', 'blue', 'white'] as const).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => onChange({ ...config, backlightColor: color })}
                className={`rounded-md py-1.5 text-xs capitalize transition ${
                  config.backlightColor === color
                    ? color === 'red'
                      ? 'bg-red-500/25 text-red-200 border border-red-400'
                      : color === 'blue'
                        ? 'bg-sky-500/25 text-sky-200 border border-sky-400'
                        : 'bg-slate-200 text-slate-950 font-medium'
                    : 'border border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                }`}
              >
                {color}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">
            Corner Mounting Holes
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={config.mountingHoles.enabled}
              onChange={(e) =>
                onChange({
                  ...config,
                  mountingHoles: { ...config.mountingHoles, enabled: e.target.checked },
                })
              }
              className="h-3.5 w-3.5 accent-sky-500"
            />
            <select
              disabled={!config.mountingHoles.enabled}
              value={config.mountingHoles.diameterIn}
              onChange={(e) =>
                onChange({
                  ...config,
                  mountingHoles: {
                    ...config.mountingHoles,
                    diameterIn: Number(e.target.value),
                  },
                })
              }
              className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 disabled:opacity-40"
            >
              <option value={MOUNTING_HOLE_PRESETS.screw8.diameterIn}>
                {MOUNTING_HOLE_PRESETS.screw8.label}
              </option>
              <option value={MOUNTING_HOLE_PRESETS.screw10.diameterIn}>
                {MOUNTING_HOLE_PRESETS.screw10.label}
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Assembly Option */}
      <div>
        <label className="mb-1 block text-[11px] font-medium text-slate-400">
          Assembly Option
        </label>
        <select
          value={config.assemblyOption}
          onChange={(e) =>
            onChange({
              ...config,
              assemblyOption: e.target.value as MarinePanelConfig['assemblyOption'],
            })
          }
          className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
        >
          <option value="bare_panel">Bare Cut &amp; Engraved Panel</option>
          <option value="bare_with_led">Bare Panel + Waterproof 12V LED Diffuser Kit (+$35)</option>
          <option value="request_prewired">Request Pre-Wired Switch Kit (Manual Quote)</option>
        </select>
      </div>

      {/* Per-Switch Labels & Marine Icons */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-400">
            Switch Labels &amp; Icons ({rockerSwitches.length})
          </span>
          <span className="font-mono text-[10px] text-slate-500">Outlined via opentype.js</span>
        </div>

        <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
          {rockerSwitches.map((sw, idx) => (
            <div
              key={sw.id}
              className="grid grid-cols-[24px_1fr_1fr] items-center gap-1.5 rounded-md border border-slate-800/80 bg-slate-950/60 px-2 py-1.5"
            >
              <span className="font-mono text-[10px] text-slate-500">#{idx + 1}</span>
              <input
                type="text"
                maxLength={12}
                value={sw.label ?? ''}
                onChange={(e) => updateSwitchMeta(sw.id, { label: e.target.value })}
                placeholder="LABEL"
                className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs uppercase text-slate-100 focus:border-sky-500 focus:outline-none"
              />
              <select
                value={sw.iconId ?? ''}
                onChange={(e) =>
                  updateSwitchMeta(sw.id, { iconId: e.target.value || undefined })
                }
                className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
              >
                <option value="">No Icon</option>
                {MARINE_ICON_LIBRARY.map((icon) => (
                  <option key={icon.id} value={icon.id}>
                    {icon.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
