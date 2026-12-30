'use client';

import { Separator } from '@/components/ui/separator';
import type {
  CartPricingBreakdown,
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
  keepProtectiveMasking: boolean;
  onMaskingChange: (val: boolean) => void;
  operatorNotes: string;
  onOperatorNotesChange: (notes: string) => void;
  customerVerifiedProof: boolean;
  onCustomerVerifiedProofChange: (verified: boolean) => void;
  isRush48h: boolean;
  onRushChange: (val: boolean) => void;
  exportUnit: PhysicalUnit;
  onExportUnitChange: (unit: PhysicalUnit) => void;
  mirrorHorizontal: boolean;
  onMirrorChange: (val: boolean) => void;
  fontLoaded: boolean;
  metrics: PathMetrics;
  pricing: PricingBreakdown;
  cartPricing?: CartPricingBreakdown;
  cartItemCount?: number;
  activeCartIndex?: number;
  dfmReport: DfmReport;
  exportPreview: LightBurnExportResult;
  fitsSinglePageLetter: boolean;
  onDownloadSvg: () => void;
  onDownloadAllSvgs?: () => void;
  onDownloadFitmentPdf: () => void;
  isPrewiredRequest?: boolean;
}

export default function ExportAndQuotePanel({
  material,
  onMaterialChange,
  quantity,
  onQuantityChange,
  add3mAdhesive,
  onAdhesiveChange,
  keepProtectiveMasking,
  onMaskingChange,
  operatorNotes,
  onOperatorNotesChange,
  customerVerifiedProof,
  onCustomerVerifiedProofChange,
  isRush48h,
  onRushChange,
  exportUnit,
  onExportUnitChange,
  mirrorHorizontal,
  onMirrorChange,
  fontLoaded,
  metrics,
  pricing,
  cartPricing,
  cartItemCount = 1,
  activeCartIndex = 0,
  dfmReport,
  exportPreview,
  fitsSinglePageLetter,
  onDownloadSvg,
  onDownloadAllSvgs,
  onDownloadFitmentPdf,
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
        keepProtectiveMasking={keepProtectiveMasking}
        onMaskingChange={onMaskingChange}
        operatorNotes={operatorNotes}
        onOperatorNotesChange={onOperatorNotesChange}
        isRush48h={isRush48h}
        onRushChange={onRushChange}
      />

      <PriceEstimateCard
        quantity={quantity}
        metrics={metrics}
        pricing={pricing}
        cartPricing={cartPricing}
        cartItemCount={cartItemCount}
        activeCartIndex={activeCartIndex}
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
        customerVerifiedProof={customerVerifiedProof}
        onCustomerVerifiedProofChange={onCustomerVerifiedProofChange}
        fitsSinglePageLetter={fitsSinglePageLetter}
        onDownloadSvg={onDownloadSvg}
        onDownloadAllSvgs={onDownloadAllSvgs}
        cartItemCount={cartItemCount}
        onDownloadFitmentPdf={onDownloadFitmentPdf}
      />
    </div>
  );
}
