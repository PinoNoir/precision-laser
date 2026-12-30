'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { runDfmChecks } from '@/lib/laser/dfmChecker';
import { computePathMetrics } from '@/lib/laser/dxfParser';
import {
  checkSinglePageLetterFit,
  exportFitmentProofPdf,
} from '@/lib/laser/fitmentProofExporter';
import { exportLightBurnSvg } from '@/lib/laser/lightburnExporter';
import { DEFAULT_MACHINE_ID, toInches } from '@/lib/laser/machineConfig';
import {
  MARINE_PANEL_LAYER_MAPPING,
  buildMarinePanelDocument,
  createDefaultMarinePanelConfig,
} from '@/lib/laser/marinePanelBuilder';
import {
  DEFAULT_MARINE_MATERIAL_ID,
  getMaterialById,
} from '@/lib/laser/materialCatalog';
import { calculateCartPrice, calculateJobPrice } from '@/lib/laser/pricingCalculator';
import type {
  DfmReport,
  LaserOperation,
  MarinePanelConfig,
  PartJobSpecs,
  PhysicalUnit,
} from '@/lib/laser/types';
import { useBundledFont } from '../_hooks/useBundledFont';
import { createDefaultPartSpecs, useDxfPartsQueue } from '../_hooks/useDxfPartsQueue';
import DfmAlertBanner from './DfmAlertBanner';
import DxfIntakePanel from './DxfIntakePanel';
import ExportAndQuotePanel from './ExportAndQuotePanel';
import LayerMapPanel from './LayerMapPanel';
import MarinePanelControls from './MarinePanelControls';
import UnitConfirmationCard from './UnitConfirmationCard';
import WorkspaceHeader, { type WorkspaceTab } from './WorkspaceHeader';

const DxfPreviewCanvas = dynamic(() => import('./DxfPreviewCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[420px] items-center justify-center rounded-2xl bg-card font-mono text-xs text-muted-foreground ring-1 ring-foreground/10">
      Initializing client-only React-Konva CAD canvas...
    </div>
  ),
});

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function QuoteWorkspace() {
  const searchParams = useSearchParams();
  const initialTab: WorkspaceTab = searchParams.get('tab') === 'marine' ? 'marine' : 'dxf';

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const {
    dxfParts,
    activeDxfItem,
    uploadError,
    ingestFiles,
    loadSample,
    selectPart,
    removePart,
    reinterpretActiveUnit,
    updateActiveLayerOperation,
    updateActivePartSpecs,
  } = useDxfPartsQueue();

  const [marineConfig, setMarineConfig] = useState<MarinePanelConfig>(() =>
    createDefaultMarinePanelConfig(6, 1, true)
  );
  const [marineSpecs, setMarineSpecs] = useState<PartJobSpecs>(() =>
    createDefaultPartSpecs(DEFAULT_MARINE_MATERIAL_ID)
  );

  const machineId = DEFAULT_MACHINE_ID;
  const [isRush48h, setIsRush48h] = useState<boolean>(false);

  const [exportUnit, setExportUnit] = useState<PhysicalUnit>('in');
  const [mirrorHorizontal, setMirrorHorizontal] = useState<boolean>(
    initialTab === 'marine' &&
      Boolean(getMaterialById(DEFAULT_MARINE_MATERIAL_ID).isReverseEngravable)
  );
  const [previewMode, setPreviewMode] = useState<'toolpath' | 'realistic'>(
    initialTab === 'marine' ? 'realistic' : 'toolpath'
  );

  const bundledFont = useBundledFont();

  const marineDoc = useMemo(() => buildMarinePanelDocument(marineConfig), [marineConfig]);
  const activeDoc = activeTab === 'dxf' ? activeDxfItem.doc : marineDoc;
  const activeLayerMapping =
    activeTab === 'dxf' ? activeDxfItem.layerMapping : MARINE_PANEL_LAYER_MAPPING;
  const activeSpecs = activeTab === 'dxf' ? activeDxfItem.specs : marineSpecs;
  const activeMaterial = getMaterialById(activeSpecs.materialId);

  const updateSpecs = (patch: Partial<PartJobSpecs>) => {
    if (activeTab === 'dxf') {
      updateActivePartSpecs(patch);
    } else {
      setMarineSpecs((prev) => ({ ...prev, ...patch }));
    }
  };

  const handleTabSwitch = (nextTab: WorkspaceTab) => {
    setActiveTab(nextTab);
    setPreviewMode(nextTab === 'marine' ? 'realistic' : 'toolpath');
    if (nextTab === 'marine' && getMaterialById(marineSpecs.materialId).isReverseEngravable) {
      setMirrorHorizontal(true);
    } else if (nextTab === 'dxf') {
      setMirrorHorizontal(false);
    }
  };

  const handleUnitToggle = (nextUnit: PhysicalUnit) => {
    if (activeTab === 'dxf') {
      reinterpretActiveUnit(nextUnit);
    }
    setExportUnit(nextUnit);
  };

  const handleLayerOperationChange = (layerName: string, op: LaserOperation) => {
    if (activeTab === 'dxf') {
      updateActiveLayerOperation(layerName, op);
    }
  };

  const handleMaterialChange = (id: string) => {
    const mat = getMaterialById(id);
    if (activeTab === 'dxf') {
      updateActivePartSpecs({
        materialId: id,
        add3mAdhesive: mat.supports3mAdhesive ? activeDxfItem.specs.add3mAdhesive : false,
      });
    } else {
      setMarineSpecs((prev) => ({
        ...prev,
        materialId: id,
        add3mAdhesive: mat.supports3mAdhesive ? prev.add3mAdhesive : false,
      }));
      setMarineConfig((prev) => ({ ...prev, materialId: id }));
      setMirrorHorizontal(Boolean(mat.isReverseEngravable));
    }
  };

  const handleMarineConfigChange = (nextConfig: MarinePanelConfig) => {
    const dimsChanged =
      nextConfig.widthIn !== marineConfig.widthIn ||
      nextConfig.heightIn !== marineConfig.heightIn ||
      nextConfig.switchCount !== marineConfig.switchCount ||
      nextConfig.rows !== marineConfig.rows ||
      nextConfig.includeBreakers !== marineConfig.includeBreakers;
    setMarineConfig(nextConfig);
    if (dimsChanged && marineSpecs.customerVerifiedProof) {
      setMarineSpecs((prev) => ({ ...prev, customerVerifiedProof: false }));
    }
  };

  // Pre-compute DFM reports for all queued DXF parts so queue pills show live OK/Check status
  const partDfmReports = useMemo<Record<string, DfmReport>>(() => {
    const map: Record<string, DfmReport> = {};
    for (const item of dxfParts) {
      map[item.id] = runDfmChecks(
        item.doc,
        item.layerMapping,
        getMaterialById(item.specs.materialId),
        machineId
      );
    }
    return map;
  }, [dxfParts, machineId]);

  const dfmReport = useMemo(
    () =>
      activeTab === 'dxf'
        ? partDfmReports[activeDxfItem.id] ??
          runDfmChecks(activeDoc, activeLayerMapping, activeMaterial, machineId)
        : runDfmChecks(activeDoc, activeLayerMapping, activeMaterial, machineId),
    [
      activeDoc,
      activeDxfItem.id,
      activeLayerMapping,
      activeMaterial,
      activeTab,
      machineId,
      partDfmReports,
    ]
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
        quantity: activeSpecs.quantity,
        add3mAdhesive: activeSpecs.add3mAdhesive,
        isRush48h,
        assemblyOption: activeTab === 'marine' ? marineConfig.assemblyOption : undefined,
      }),
    [
      activeMaterial,
      activeSpecs.add3mAdhesive,
      activeSpecs.quantity,
      activeTab,
      heightIn,
      isRush48h,
      marineConfig.assemblyOption,
      pathMetrics.totalCutLengthIn,
      pathMetrics.totalEngraveAreaSqIn,
      widthIn,
    ]
  );

  // Combined multi-part job cart pricing when > 1 DXF file is queued
  const dxfCartPricing = useMemo(() => {
    if (activeTab !== 'dxf' || dxfParts.length <= 1) return undefined;
    const inputs = dxfParts.map((item) => {
      const m = computePathMetrics(item.doc, item.layerMapping);
      return {
        widthIn: toInches(item.doc.bounds.width, item.doc.unit),
        heightIn: toInches(item.doc.bounds.height, item.doc.unit),
        totalCutLengthIn: m.totalCutLengthIn,
        totalEngraveAreaSqIn: m.totalEngraveAreaSqIn,
        material: getMaterialById(item.specs.materialId),
        quantity: item.specs.quantity,
        add3mAdhesive: item.specs.add3mAdhesive,
        isRush48h,
      };
    });
    return calculateCartPrice(inputs, isRush48h);
  }, [activeTab, dxfParts, isRush48h]);

  const activeCartIndex = useMemo(
    () => Math.max(0, dxfParts.findIndex((p) => p.id === activeDxfItem.id)),
    [activeDxfItem.id, dxfParts]
  );

  const exportPreview = useMemo(
    () =>
      exportLightBurnSvg(
        activeDoc,
        activeLayerMapping,
        { exportUnit, mirrorHorizontal, outlineText: true },
        bundledFont
      ),
    [activeDoc, activeLayerMapping, bundledFont, exportUnit, mirrorHorizontal]
  );

  const fitsSinglePageLetter = useMemo(
    () => checkSinglePageLetterFit(exportPreview.widthIn, exportPreview.heightIn).fits,
    [exportPreview.heightIn, exportPreview.widthIn]
  );

  const handleDownloadSvg = () => {
    const blob = new Blob([exportPreview.svg], { type: 'image/svg+xml;charset=utf-8' });
    const baseName = activeDoc.filename.replace(/\.(dxf|svg)$/i, '');
    const suffix = mirrorHorizontal ? '-mirrored' : '';
    triggerBlobDownload(blob, `${baseName}-lightburn-${exportUnit}${suffix}.svg`);
  };

  const handleDownloadAllSvgs = () => {
    if (activeTab !== 'dxf') return;
    for (const item of dxfParts) {
      const exported = exportLightBurnSvg(
        item.doc,
        item.layerMapping,
        { exportUnit, mirrorHorizontal: false, outlineText: true },
        bundledFont
      );
      const blob = new Blob([exported.svg], { type: 'image/svg+xml;charset=utf-8' });
      const baseName = item.doc.filename.replace(/\.(dxf|svg)$/i, '');
      triggerBlobDownload(blob, `${baseName}-lightburn-${exportUnit}.svg`);
    }
  };

  const handleDownloadFitmentPdf = () => {
    const proof = exportFitmentProofPdf(
      activeDoc,
      activeLayerMapping,
      {
        materialName: activeMaterial.name,
        quantity: activeSpecs.quantity,
        operatorNotes: activeSpecs.operatorNotes,
      },
      bundledFont
    );
    const pdfBuffer = proof.pdfBytes.buffer.slice(
      proof.pdfBytes.byteOffset,
      proof.pdfBytes.byteOffset + proof.pdfBytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
    const baseName = activeDoc.filename.replace(/\.(dxf|svg)$/i, '');
    triggerBlobDownload(blob, `${baseName}-fitment-proof-1to1.pdf`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <WorkspaceHeader activeTab={activeTab} onTabChange={handleTabSwitch} />

      <main className="mx-auto grid w-full max-w-[1600px] flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_430px]">
        {/* LEFT PANE: Upload Bar + Konva Preview Canvas + DFM Banner */}
        <section className="flex min-w-0 flex-col gap-3">
          {activeTab === 'dxf' && (
            <DxfIntakePanel
              dxfParts={dxfParts}
              partDfmReports={partDfmReports}
              activePartId={activeDxfItem.id}
              uploadError={uploadError}
              onIngestFiles={(files) => {
                void ingestFiles(files, (unit) => {
                  setActiveTab('dxf');
                  setPreviewMode('toolpath');
                  setExportUnit(unit);
                });
              }}
              onLoadSample={(kind) => {
                loadSample(kind, () => {
                  setActiveTab('dxf');
                  setPreviewMode('toolpath');
                });
              }}
              onSelectPart={(item) => selectPart(item, setExportUnit)}
              onRemovePart={(id) => removePart(id, setExportUnit)}
            />
          )}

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

          <DfmAlertBanner report={dfmReport} machineId={machineId} />
        </section>

        {/* RIGHT PANE: Units Banner + Layer Mapper / Marine Controls + Pricing & Export */}
        <Card size="sm" className="h-fit">
          <CardContent className="flex flex-col gap-4">
            <UnitConfirmationCard
              widthIn={widthIn}
              heightIn={heightIn}
              machineId={machineId}
              showSourceUnitToggle={activeTab === 'dxf'}
              detectedUnit={activeDoc.detectedUnit}
              currentUnit={activeDoc.unit}
              onUnitChange={handleUnitToggle}
            />

            {activeTab === 'dxf' ? (
              <LayerMapPanel
                layers={activeDoc.layers}
                layerMapping={activeLayerMapping}
                onChange={handleLayerOperationChange}
              />
            ) : (
              <MarinePanelControls config={marineConfig} onChange={handleMarineConfigChange} />
            )}

            <ExportAndQuotePanel
              material={activeMaterial}
              onMaterialChange={handleMaterialChange}
              quantity={activeSpecs.quantity}
              onQuantityChange={(quantity) => updateSpecs({ quantity })}
              add3mAdhesive={activeSpecs.add3mAdhesive}
              onAdhesiveChange={(add3mAdhesive) => updateSpecs({ add3mAdhesive })}
              keepProtectiveMasking={activeSpecs.keepProtectiveMasking}
              onMaskingChange={(keepProtectiveMasking) => updateSpecs({ keepProtectiveMasking })}
              operatorNotes={activeSpecs.operatorNotes}
              onOperatorNotesChange={(operatorNotes) => updateSpecs({ operatorNotes })}
              customerVerifiedProof={activeSpecs.customerVerifiedProof}
              onCustomerVerifiedProofChange={(customerVerifiedProof) =>
                updateSpecs({ customerVerifiedProof })
              }
              isRush48h={isRush48h}
              onRushChange={setIsRush48h}
              exportUnit={exportUnit}
              onExportUnitChange={setExportUnit}
              mirrorHorizontal={mirrorHorizontal}
              onMirrorChange={setMirrorHorizontal}
              fontLoaded={Boolean(bundledFont)}
              metrics={pathMetrics}
              pricing={pricing}
              cartPricing={dxfCartPricing}
              cartItemCount={activeTab === 'dxf' ? dxfParts.length : 1}
              activeCartIndex={activeCartIndex}
              dfmReport={dfmReport}
              exportPreview={exportPreview}
              fitsSinglePageLetter={fitsSinglePageLetter}
              onDownloadSvg={handleDownloadSvg}
              onDownloadAllSvgs={handleDownloadAllSvgs}
              onDownloadFitmentPdf={handleDownloadFitmentPdf}
              isPrewiredRequest={
                activeTab === 'marine' && marineConfig.assemblyOption === 'request_prewired'
              }
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
