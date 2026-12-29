'use client';

import { Separator } from '@/components/ui/separator';
import type {
  DfmReport,
  LightBurnExportResult,
  MaterialSpec,
  PathMetrics,
  PhysicalUnit,
  PricingBreakdown,
} from '@/lib/laser/types';
import LightBurnExportCard from './quote/LightBurnExportCard';
import MaterialAndSpecsSection from './quote/MaterialAndSpecsSection';
import PriceEstimateCard from './quote/PriceEstimateCard';

export interface ExportAndQuotePanelProps {
  material: MaterialSpec;
  onMaterialChange: (id: string) => void;
  quantity: number;
  onQuantityChange: (qty: number) => void;
  add3mAdhesive: boolean;
  onAdhesiveChange: (val: boolean) => void;
  isRush48h: boolean;
  onRushChange: (val: boolean) => void;
  exportUnit: PhysicalUnit;
  onExportUnitChange: (unit: PhysicalUnit) => void;
  mirrorHorizontal: boolean;
  onMirrorChange: (val: boolean) => void;
  fontLoaded: boolean;
  metrics: PathMetrics;
  pricing: PricingBreakdown;
  dfmReport: DfmReport;
  exportPreview: LightBurnExportResult;
  onDownloadSvg: () => void;
  isPrewiredRequest?: boolean;
}

export default function ExportAndQuotePanel({
  material,
  onMaterialChange,
  quantity,
  onQuantityChange,
  add3mAdhesive,
  onAdhesiveChange,
  isRush48h,
  onRushChange,
  exportUnit,
  onExportUnitChange,
  mirrorHorizontal,
  onMirrorChange,
  fontLoaded,
  metrics,
  pricing,
  dfmReport,
  exportPreview,
  onDownloadSvg,
  isPrewiredRequest = false,
}: ExportAndQuotePanelProps) {
  return (
    <div className="space-y-4">
      <Separator />

      <MaterialAndSpecsSection
        material={material}
        onMaterialChange={onMaterialChange}
        quantity={quantity}
        onQuantityChange={onQuantityChange}
        quantityDiscountPct={pricing.quantityDiscountPct}
        add3mAdhesive={add3mAdhesive}
        onAdhesiveChange={onAdhesiveChange}
        isRush48h={isRush48h}
        onRushChange={onRushChange}
      />

      <PriceEstimateCard
        quantity={quantity}
        metrics={metrics}
        pricing={pricing}
        isPrewiredRequest={isPrewiredRequest}
      />

      <LightBurnExportCard
        exportUnit={exportUnit}
        onExportUnitChange={onExportUnitChange}
        mirrorHorizontal={mirrorHorizontal}
        onMirrorChange={onMirrorChange}
        fontLoaded={fontLoaded}
        dfmReport={dfmReport}
        exportPreview={exportPreview}
        onDownloadSvg={onDownloadSvg}
      />
    </div>
  );
}
