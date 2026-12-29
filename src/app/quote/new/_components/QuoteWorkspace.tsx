'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { runDfmChecks } from '@/lib/laser/dfmChecker';
import { computePathMetrics } from '@/lib/laser/dxfParser';
import { exportLightBurnSvg } from '@/lib/laser/lightburnExporter';
import { DEFAULT_MACHINE_ID, toInches } from '@/lib/laser/machineConfig';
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
import type { LaserOperation, MarinePanelConfig, PhysicalUnit } from '@/lib/laser/types';
import { useBundledFont } from '../_hooks/useBundledFont';
import { useDxfPartsQueue } from '../_hooks/useDxfPartsQueue';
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
  } = useDxfPartsQueue();

  const [marineConfig, setMarineConfig] = useState<MarinePanelConfig>(() =>
    createDefaultMarinePanelConfig(6, 1, true)
  );

  const machineId = DEFAULT_MACHINE_ID;
  const [dxfMaterialId, setDxfMaterialId] = useState<string>(DEFAULT_DXF_MATERIAL_ID);
  const [marineMaterialId, setMarineMaterialId] = useState<string>(DEFAULT_MARINE_MATERIAL_ID);

  const [quantity, setQuantity] = useState<number>(1);
  const [add3mAdhesive, setAdd3mAdhesive] = useState<boolean>(false);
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
  const activeMaterial = getMaterialById(activeTab === 'dxf' ? dxfMaterialId : marineMaterialId);

  const handleTabSwitch = (nextTab: WorkspaceTab) => {
    setActiveTab(nextTab);
    setPreviewMode(nextTab === 'marine' ? 'realistic' : 'toolpath');
    if (nextTab === 'marine' && getMaterialById(marineMaterialId).isReverseEngravable) {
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
      setDxfMaterialId(id);
    } else {
      setMarineMaterialId(id);
      setMarineConfig((prev) => ({ ...prev, materialId: id }));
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
        { exportUnit, mirrorHorizontal, outlineText: true },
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
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <WorkspaceHeader activeTab={activeTab} onTabChange={handleTabSwitch} />

      <main className="mx-auto grid w-full max-w-[1600px] flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_430px]">
        {/* LEFT PANE: Upload Bar + Konva Preview Canvas + DFM Banner */}
        <section className="flex min-w-0 flex-col gap-3">
          {activeTab === 'dxf' && (
            <DxfIntakePanel
              dxfParts={dxfParts}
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
              <MarinePanelControls config={marineConfig} onChange={setMarineConfig} />
            )}

            <ExportAndQuotePanel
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
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
