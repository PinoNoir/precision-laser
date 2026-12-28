import type { PricingBreakdown, PricingInput } from './types';

/**
 * Default pricing constants calibrated per docs/dxf-intake-spec.md Section 6.
 */
export const PRICING_CONSTANTS = {
  materialWasteMultiplier: 1.25,
  machineRunRatePerMin: 1.75,
  setupFee: 15.0,
  minimumOrderFloor: 35.0,
  adhesiveCostPerSqIn: 0.03,
  ledDiffuserKitFlatAddon: 35.0,
  rush48hMultiplier: 0.35,
  quantityTiers: [
    { minQty: 50, discountPct: 0.35 },
    { minQty: 25, discountPct: 0.25 },
    { minQty: 10, discountPct: 0.15 },
  ] as const,
};

export function getQuantityDiscountPct(quantity: number): number {
  for (const tier of PRICING_CONSTANTS.quantityTiers) {
    if (quantity >= tier.minQty) return tier.discountPct;
  }
  return 0;
}

function roundCents(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Calculates instant fabrication pricing from bounding box, cut length, engrave area,
 * material parameters, quantity tier breaks, adhesive add-on, LED kit, and rush multiplier.
 */
export function calculateJobPrice(input: PricingInput): PricingBreakdown {
  const qty = Math.max(1, Math.floor(input.quantity));
  const partAreaSqIn = Math.max(0, input.widthIn * input.heightIn);

  // 1. Material cost per unit (with waste multiplier)
  const materialCostPerUnit =
    partAreaSqIn * PRICING_CONSTANTS.materialWasteMultiplier * input.material.costPerSqIn;

  // 2. Machine time per unit
  const cutMinutes =
    input.material.cutSpeedInPerMin > 0
      ? input.totalCutLengthIn / input.material.cutSpeedInPerMin
      : 0;
  const engraveMinutes =
    input.material.engraveRateSqInPerMin > 0
      ? input.totalEngraveAreaSqIn / input.material.engraveRateSqInPerMin
      : 0;
  const machineMinutesPerUnit = cutMinutes + engraveMinutes;
  const machineCostPerUnit = machineMinutesPerUnit * PRICING_CONSTANTS.machineRunRatePerMin;

  // 3. Optional 3M 467MP adhesive backing
  const adhesiveCostPerUnit =
    input.add3mAdhesive && input.material.supports3mAdhesive
      ? partAreaSqIn * PRICING_CONSTANTS.adhesiveCostPerSqIn
      : 0;

  // 4. Optional waterproof LED diffuser kit for Marine Panel Builder
  const ledKitAddon =
    input.assemblyOption === 'bare_with_led'
      ? PRICING_CONSTANTS.ledDiffuserKitFlatAddon * qty
      : 0;

  // 5. Quantity discount applied to per-unit production cost (before setup fee)
  const quantityDiscountPct = getQuantityDiscountPct(qty);
  const rawProductionPerUnit = materialCostPerUnit + machineCostPerUnit + adhesiveCostPerUnit;
  const discountedProductionTotal = rawProductionPerUnit * qty * (1 - quantityDiscountPct);

  const subtotalBeforeMin = roundCents(
    PRICING_CONSTANTS.setupFee + discountedProductionTotal + ledKitAddon
  );
  const minimumFloorApplied = subtotalBeforeMin < PRICING_CONSTANTS.minimumOrderFloor;
  const subtotal = minimumFloorApplied
    ? PRICING_CONSTANTS.minimumOrderFloor
    : subtotalBeforeMin;

  const rushFee = input.isRush48h
    ? roundCents(subtotal * PRICING_CONSTANTS.rush48hMultiplier)
    : 0;
  const total = roundCents(subtotal + rushFee);
  const unitPrice = roundCents(total / qty);

  return {
    partAreaSqIn: Number(partAreaSqIn.toFixed(3)),
    materialCostPerUnit: roundCents(materialCostPerUnit),
    machineMinutesPerUnit: Number(machineMinutesPerUnit.toFixed(3)),
    machineCostPerUnit: roundCents(machineCostPerUnit),
    adhesiveCostPerUnit: roundCents(adhesiveCostPerUnit),
    ledKitAddon: roundCents(ledKitAddon),
    setupFee: PRICING_CONSTANTS.setupFee,
    quantityDiscountPct,
    subtotalBeforeMin,
    minimumFloorApplied,
    subtotal,
    rushFee,
    total,
    unitPrice,
  };
}
