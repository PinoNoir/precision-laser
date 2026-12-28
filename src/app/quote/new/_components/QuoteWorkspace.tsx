'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { parse as parseFont, type Font } from 'opentype.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { runDfmChecks } from '@/lib/laser/dfmChecker';
import {
  SAMPLE_BRACKET_DXF,
  SAMPLE_DFM_WARNING_DXF,
  buildDefaultLayerMapping,
  computePathMetrics,
  parseDxfString,
  reinterpretDocumentUnit,
} from '@/lib/laser/dxfParser';
import { exportLightBurnSvg } from '@/lib/laser/lightburnExporter';
import {
  DEFAULT_MACHINE_ID,
  MACHINE_BEDS,
  MM_PER_INCH,
  fitsMachineBed,
  toInches,
} from '@/lib/laser/machineConfig';
import {
  MARINE_PANEL_LAYER_MAPPING,
  buildMarinePanelDocument,
  createDefaultMarinePanelConfig,
} from '@/lib/laser/marinePanelBuilder';
import {
  DEFAULT_DXF_MATERIAL_ID,
  DEFAULT_MARINE_MATERIAL_ID,
  getMaterialById,
} from '@/lib/laser/materialCatalog';
import { calculateJobPrice } from '@/lib/laser/pricingCalculator';
import type {
  LaserOperation,
  LayerMapping,
  MachineId,
  MarinePanelConfig,
  NormalizedDocument,
  PhysicalUnit,
} from '@/lib/laser/types';
import DfmAlertBanner from './DfmAlertBanner';
import ExportAndQuotePanel from './ExportAndQuotePanel';
import LayerMapPanel from './LayerMapPanel';
import MarinePanelControls from './MarinePanelControls';

const DxfPreviewCanvas = dynamic(() => import('./DxfPreviewCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[420px] items-center justify-center rounded-xl border border-slate-800 bg-slate-900 font-mono text-xs text-slate-400">
      Initializing client-only React-Konva CAD canvas...
    </div>
  ),
});

interface UploadedPartItem {
  id: string;
  doc: NormalizedDocument;
  layerMapping: LayerMapping;
}

type WorkspaceTab = 'dxf' | 'marine';

function createInitialDxfPart(): UploadedPartItem {
  const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'ksc_gse_bracket_sample.dxf');
  return {
    id: 'sample_bracket',
    doc,
    layerMapping: buildDefaultLayerMapping(doc.layers),
  };
}

export default function QuoteWorkspace() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const searchParams = useSearchParams();
  const initialTab: WorkspaceTab = searchParams.get('tab') === 'marine' ? 'marine' : 'dxf';

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [dxfParts, setDxfParts] = useState<UploadedPartItem[]>(() => [createInitialDxfPart()]);
  const [activeDxfId, setActiveDxfId] = useState<string>('sample_bracket');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [marineConfig, setMarineConfig] = useState<MarinePanelConfig>(() =>
    createDefaultMarinePanelConfig(6, 1, true)
  );

  const [machineId, setMachineId] = useState<MachineId>(DEFAULT_MACHINE_ID);
  const [dxfMaterialId, setDxfMaterialId] = useState<string>(DEFAULT_DXF_MATERIAL_ID);
  const [marineMaterialId, setMarineMaterialId] = useState<string>(DEFAULT_MARINE_MATERIAL_ID);

  const [quantity, setQuantity] = useState<number>(1);
  const [add3mAdhesive, setAdd3mAdhesive] = useState<boolean>(false);
  const [isRush48h, setIsRush48h] = useState<boolean>(false);

  const [exportUnit, setExportUnit] = useState<PhysicalUnit>('in');
  const [mirrorHorizontal, setMirrorHorizontal] = useState<boolean>(
    initialTab === 'marine' && Boolean(getMaterialById(DEFAULT_MARINE_MATERIAL_ID).isReverseEngravable)
  );
  const [previewMode, setPreviewMode] = useState<'toolpath' | 'realistic'>(
    initialTab === 'marine' ? 'realistic' : 'toolpath'
  );

  const [bundledFont, setBundledFont] = useState<Font | null>(null);

  // Load bundled static Roboto-Bold.ttf once for client-side opentype.js text-to-path outlining
  useEffect(() => {
    let cancelled = false;
    fetch('/fonts/Roboto-Bold.ttf')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load bundled font');
        return res.arrayBuffer();
      })
      .then((buf) => {
        if (!cancelled) {
          setBundledFont(parseFont(buf));
        }
      })
      .catch(() => {
        // Fallback to standard SVG <text> if font fails to load
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeDxfItem = useMemo(
    () => dxfParts.find((p) => p.id === activeDxfId) ?? dxfParts[0],
    [activeDxfId, dxfParts]
  );

  const marineDoc = useMemo(() => buildMarinePanelDocument(marineConfig), [marineConfig]);

  const activeDoc = activeTab === 'dxf' ? activeDxfItem.doc : marineDoc;
  const activeLayerMapping =
    activeTab === 'dxf' ? activeDxfItem.layerMapping : MARINE_PANEL_LAYER_MAPPING;
  const activeMaterial = getMaterialById(
    activeTab === 'dxf' ? dxfMaterialId : marineMaterialId
  );

  const handleTabSwitch = (nextTab: WorkspaceTab) => {
    setActiveTab(nextTab);
    setPreviewMode(nextTab === 'marine' ? 'realistic' : 'toolpath');
    if (nextTab === 'marine' && getMaterialById(marineMaterialId).isReverseEngravable) {
      setMirrorHorizontal(true);
    } else if (nextTab === 'dxf') {
      setMirrorHorizontal(false);
    }
  };

  const ingestDxfFiles = useCallback(async (files: FileList | File[]) => {
    setUploadError(null);
    const list = Array.from(files);
    if (list.length === 0) return;

    const added: UploadedPartItem[] = [];
    for (const file of list) {
      if (file.size > 10 * 1024 * 1024) {
        setUploadError(`"${file.name}" exceeds the 10 MB Phase 1 upload limit.`);
        continue;
      }
      if (!file.name.toLowerCase().endsWith('.dxf')) {
        setUploadError(`"${file.name}" is not a .dxf file. Drop ASCII .dxf exports here.`);
        continue;
      }
      try {
        const text = await file.text();
        const doc = parseDxfString(text, file.name);
        added.push({
          id: `dxf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          doc,
          layerMapping: buildDefaultLayerMapping(doc.layers),
        });
      } catch (err) {
        setUploadError(
          `Failed to parse "${file.name}": ${err instanceof Error ? err.message : 'Unknown error'}`
        );
      }
    }

    if (added.length > 0) {
      setDxfParts((prev) => [...prev, ...added]);
      setActiveDxfId(added[0].id);
      setActiveTab('dxf');
      setPreviewMode('toolpath');
      setExportUnit(added[0].doc.unit);
    }
  }, []);

  const loadSampleDxf = (kind: 'bracket' | 'warning') => {
    setUploadError(null);
    const filename =
      kind === 'bracket' ? 'ksc_gse_bracket_sample.dxf' : 'dfm_open_contour_test.dxf';
    const raw = kind === 'bracket' ? SAMPLE_BRACKET_DXF : SAMPLE_DFM_WARNING_DXF;
    const id = `sample_${kind}`;

    setDxfParts((prev) => {
      const existing = prev.find((p) => p.id === id);
      if (existing) return prev;
      const doc = parseDxfString(raw, filename);
      return [...prev, { id, doc, layerMapping: buildDefaultLayerMapping(doc.layers) }];
    });
    setActiveDxfId(id);
    setActiveTab('dxf');
    setPreviewMode('toolpath');
  };

  const handleUnitToggle = (nextUnit: PhysicalUnit) => {
    if (activeTab === 'dxf') {
      setDxfParts((prev) =>
        prev.map((item) =>
          item.id === activeDxfItem.id
            ? { ...item, doc: reinterpretDocumentUnit(item.doc, nextUnit) }
            : item
        )
      );
    }
    setExportUnit(nextUnit);
  };

  const handleLayerOperationChange = (layerName: string, op: LaserOperation) => {
    if (activeTab !== 'dxf') return;
    setDxfParts((prev) =>
      prev.map((item) =>
        item.id === activeDxfItem.id
          ? {
              ...item,
              layerMapping: { ...item.layerMapping, [layerName]: op },
            }
          : item
      )
    );
  };

  const handleMaterialChange = (id: string) => {
    const mat = getMaterialById(id);
    if (activeTab === 'dxf') {
      setDxfMaterialId(id);
    } else {
      setMarineMaterialId(id);
      setMarineConfig((prev) => ({ ...prev, materialId: id }));
      // Auto-toggle mirror when switching to/from Reverse-Engravable Acrylic
      setMirrorHorizontal(Boolean(mat.isReverseEngravable));
    }
  };

  const dfmReport = useMemo(
    () => runDfmChecks(activeDoc, activeLayerMapping, activeMaterial, machineId),
    [activeDoc, activeLayerMapping, activeMaterial, machineId]
  );

  const pathMetrics = useMemo(
    () => computePathMetrics(activeDoc, activeLayerMapping),
    [activeDoc, activeLayerMapping]
  );

  const widthIn = toInches(activeDoc.bounds.width, activeDoc.unit);
  const heightIn = toInches(activeDoc.bounds.height, activeDoc.unit);

  const pricing = useMemo(
    () =>
      calculateJobPrice({
        widthIn,
        heightIn,
        totalCutLengthIn: pathMetrics.totalCutLengthIn,
        totalEngraveAreaSqIn: pathMetrics.totalEngraveAreaSqIn,
        material: activeMaterial,
        quantity,
        add3mAdhesive,
        isRush48h,
        assemblyOption: activeTab === 'marine' ? marineConfig.assemblyOption : undefined,
      }),
    [
      activeMaterial,
      activeTab,
      add3mAdhesive,
      heightIn,
      isRush48h,
      marineConfig.assemblyOption,
      pathMetrics.totalCutLengthIn,
      pathMetrics.totalEngraveAreaSqIn,
      quantity,
      widthIn,
    ]
  );

  const exportPreview = useMemo(
    () =>
      exportLightBurnSvg(
        activeDoc,
        activeLayerMapping,
        {
          exportUnit,
          mirrorHorizontal,
          outlineText: true,
        },
        bundledFont
      ),
    [activeDoc, activeLayerMapping, bundledFont, exportUnit, mirrorHorizontal]
  );

  const handleDownloadSvg = () => {
    const blob = new Blob([exportPreview.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const baseName = activeDoc.filename.replace(/\.(dxf|svg)$/i, '');
    const suffix = mirrorHorizontal ? '-mirrored' : '';
    const link = document.createElement('a');
    link.href = url;
    link.download = `${baseName}-lightburn-${exportUnit}${suffix}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      {/* Top Portal Bar */}
      <header className="border-b border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 hover:opacity-90">
              <div className="flex h-7 w-7 items-center justify-center rounded bg-red-600/20 border border-red-500/40 font-mono text-xs font-bold text-red-400">
                PL
              </div>
              <span className="text-sm font-semibold tracking-wide">PRECISION LASER</span>
            </Link>
            <span className="hidden h-4 w-px bg-slate-800 sm:inline-block" />
            <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => handleTabSwitch('dxf')}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  activeTab === 'dxf'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Upload CAD (.dxf)
              </button>
              <button
                type="button"
                onClick={() => handleTabSwitch('marine')}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  activeTab === 'marine'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Marine Panel Builder
              </button>
              <span className="hidden cursor-not-allowed items-center px-2.5 py-1 text-[11px] text-slate-500 md:inline-flex">
                CSV Batch Tags (Phase 3)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400">
            <span className="rounded border border-slate-800 bg-slate-900 px-2 py-1">
              Phase 1 Local Prototype
            </span>
          </div>
        </div>
      </header>

      {/* Main Split-Screen Workbench */}
      <main className="mx-auto grid w-full max-w-[1600px] flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* LEFT PANE: Upload Bar + Konva Preview Canvas + DFM Banner */}
        <section className="flex min-w-0 flex-col gap-3">
          {activeTab === 'dxf' && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingFile(false);
                void ingestDxfFiles(e.dataTransfer.files);
              }}
              className={`rounded-xl border border-dashed px-4 py-3 transition ${
                isDraggingFile
                  ? 'border-sky-400 bg-sky-500/10'
                  : 'border-slate-700 bg-slate-900/60 hover:border-slate-600'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".dxf"
                    multiple
                    onChange={(e) => {
                      if (e.target.files) void ingestDxfFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-md bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
                  >
                    + Choose .DXF File(s)
                  </button>
                  <span className="text-xs text-slate-400">
                    or drag &amp; drop ASCII .dxf anywhere here
                  </span>
                </div>

                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                  <span className="text-slate-500">Samples:</span>
                  <button
                    type="button"
                    onClick={() => loadSampleDxf('bracket')}
                    className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-300 hover:border-sky-500 hover:text-sky-300"
                  >
                    GSE Bracket
                  </button>
                  <button
                    type="button"
                    onClick={() => loadSampleDxf('warning')}
                    className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-amber-300/90 hover:border-amber-400"
                  >
                    DFM Warning Test
                  </button>
                </div>
              </div>

              {/* Multi-file parts queue strip */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {dxfParts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveDxfId(item.id);
                        setExportUnit(item.doc.unit);
                      }}
                      className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition ${
                        item.id === activeDxfItem.id
                          ? 'bg-sky-500/20 text-sky-200 border border-sky-500/50'
                          : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {item.doc.filename}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-500">
                  Commercial / Non-ITAR files only. Do not upload export-controlled defense data.
                </span>
              </div>

              {uploadError && (
                <div className="mt-2 rounded bg-red-950/60 px-2.5 py-1.5 text-xs text-red-300">
                  {uploadError}
                </div>
              )}
            </div>
          )}

          {/* Client-only React-Konva Canvas */}
          <div className="flex-1 min-h-[460px]">
            <DxfPreviewCanvas
              doc={activeDoc}
              layerMapping={activeLayerMapping}
              material={activeMaterial}
              machineId={machineId}
              dfmReport={dfmReport}
              previewMode={previewMode}
              onPreviewModeChange={setPreviewMode}
              onUnitChange={handleUnitToggle}
              mirrorPreview={mirrorHorizontal}
            />
          </div>

          {/* Pre-Flight DFM Banner */}
          <DfmAlertBanner report={dfmReport} machineId={machineId} />
        </section>

        {/* RIGHT PANE: Units Banner + Layer Mapper / Marine Controls + Pricing & Export */}
        <aside className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          {/* 1. Unit Confirmation Banner */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                1. Units &amp; Overall Size
              </span>
              {(() => {
                const selectedBed = MACHINE_BEDS[machineId];
                const fitsSelected = fitsMachineBed(widthIn, heightIn, selectedBed).fits;
                return (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                      fitsSelected
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : dfmReport.fitsMira9x
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-red-500/20 text-red-300'
                    }`}
                  >
                    {fitsSelected
                      ? `Fits ${selectedBed.id.replace('_', ' ')}`
                      : dfmReport.fitsMira9x
                        ? 'Fits MIRA 9X'
                        : 'Exceeds Bed'}
                  </span>
                );
              })()}
            </div>

            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <div className="font-mono text-base font-semibold tabular-nums text-white">
                {widthIn.toFixed(2)}&quot; × {heightIn.toFixed(2)}&quot;
              </div>
              <div className="font-mono text-xs tabular-nums text-slate-400">
                {(widthIn * MM_PER_INCH).toFixed(1)} × {(heightIn * MM_PER_INCH).toFixed(1)} mm
              </div>
            </div>

            {activeTab === 'dxf' && (
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  DXF Source Unit ({activeDoc.detectedUnit}):
                </span>
                <div className="flex overflow-hidden rounded border border-slate-700 bg-slate-900 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => handleUnitToggle('in')}
                    className={`px-2.5 py-1 transition ${
                      activeDoc.unit === 'in'
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Inches
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnitToggle('mm')}
                    className={`px-2.5 py-1 transition ${
                      activeDoc.unit === 'mm'
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Millimeters
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 2. Mode-Specific Controls (Layer Mapper for DXF OR Guided Builder for Marine Panel) */}
          {activeTab === 'dxf' ? (
            <LayerMapPanel
              layers={activeDoc.layers}
              layerMapping={activeLayerMapping}
              onChange={handleLayerOperationChange}
            />
          ) : (
            <MarinePanelControls config={marineConfig} onChange={setMarineConfig} />
          )}

          {/* 3. Material, Live Quote & Download LightBurn SVG */}
          <ExportAndQuotePanel
            machineId={machineId}
            onMachineChange={setMachineId}
            material={activeMaterial}
            onMaterialChange={handleMaterialChange}
            quantity={quantity}
            onQuantityChange={setQuantity}
            add3mAdhesive={add3mAdhesive}
            onAdhesiveChange={setAdd3mAdhesive}
            isRush48h={isRush48h}
            onRushChange={setIsRush48h}
            exportUnit={exportUnit}
            onExportUnitChange={setExportUnit}
            mirrorHorizontal={mirrorHorizontal}
            onMirrorChange={setMirrorHorizontal}
            fontLoaded={Boolean(bundledFont)}
            metrics={pathMetrics}
            pricing={pricing}
            dfmReport={dfmReport}
            exportPreview={exportPreview}
            onDownloadSvg={handleDownloadSvg}
            isPrewiredRequest={
              activeTab === 'marine' && marineConfig.assemblyOption === 'request_prewired'
            }
          />
        </aside>
      </main>
    </div>
  );
}
