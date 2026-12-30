import type {
  CartLinePricing,
  CartPricingBreakdown,
  PricingBreakdown,
  PricingInput,
} from './types';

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

function computeLineCostComponents(input: PricingInput) {
  const qty = Math.max(1, Math.floor(input.quantity));
  const partAreaSqIn = Math.max(0, input.widthIn * input.heightIn);

  const materialCostPerUnit =
    partAreaSqIn * PRICING_CONSTANTS.materialWasteMultiplier * input.material.costPerSqIn;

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

  const adhesiveCostPerUnit =
    input.add3mAdhesive && input.material.supports3mAdhesive
      ? partAreaSqIn * PRICING_CONSTANTS.adhesiveCostPerSqIn
      : 0;

  const ledKitAddon =
    input.assemblyOption === 'bare_with_led'
      ? PRICING_CONSTANTS.ledDiffuserKitFlatAddon * qty
      : 0;

  const quantityDiscountPct = getQuantityDiscountPct(qty);
  const rawProductionPerUnit = materialCostPerUnit + machineCostPerUnit + adhesiveCostPerUnit;
  const discountedProductionTotal = rawProductionPerUnit * qty * (1 - quantityDiscountPct);

  return {
    qty,
    partAreaSqIn,
    materialCostPerUnit,
    machineMinutesPerUnit,
    machineCostPerUnit,
    adhesiveCostPerUnit,
    ledKitAddon,
    quantityDiscountPct,
    discountedProductionTotal,
  };
}

/**
 * Calculates instant fabrication pricing for a single part job.
 */
export function calculateJobPrice(input: PricingInput): PricingBreakdown {
  const line = computeLineCostComponents(input);

  const subtotalBeforeMin = roundCents(
    PRICING_CONSTANTS.setupFee + line.discountedProductionTotal + line.ledKitAddon
  );
  const minimumFloorApplied = subtotalBeforeMin < PRICING_CONSTANTS.minimumOrderFloor;
  const subtotal = minimumFloorApplied
    ? PRICING_CONSTANTS.minimumOrderFloor
    : subtotalBeforeMin;

  const rushFee = input.isRush48h
    ? roundCents(subtotal * PRICING_CONSTANTS.rush48hMultiplier)
    : 0;
  const total = roundCents(subtotal + rushFee);
  const unitPrice = roundCents(total / line.qty);

  return {
    partAreaSqIn: Number(line.partAreaSqIn.toFixed(3)),
    materialCostPerUnit: roundCents(line.materialCostPerUnit),
    machineMinutesPerUnit: Number(line.machineMinutesPerUnit.toFixed(3)),
    machineCostPerUnit: roundCents(line.machineCostPerUnit),
    adhesiveCostPerUnit: roundCents(line.adhesiveCostPerUnit),
    ledKitAddon: roundCents(line.ledKitAddon),
    setupFee: PRICING_CONSTANTS.setupFee,
    quantityDiscountPct: line.quantityDiscountPct,
    subtotalBeforeMin,
    minimumFloorApplied,
    subtotal,
    rushFee,
    total,
    unitPrice,
  };
}

/**
 * Calculates combined job cart pricing across multiple configured parts, applying a single
 * per-order setup fee ($15.00), per-line quantity tier discounts, and the $35.00 shop minimum.
 */
export function calculateCartPrice(
  items: PricingInput[],
  isRush48h: boolean
): CartPricingBreakdown {
  let productionSum = 0;
  let ledKitSum = 0;
  let totalMachineMinutes = 0;

  const lines: CartLinePricing[] = items.map((item) => {
    const c = computeLineCostComponents(item);
    productionSum += c.discountedProductionTotal;
    ledKitSum += c.ledKitAddon;
    const lineMinutes = c.machineMinutesPerUnit * c.qty;
    totalMachineMinutes += lineMinutes;
    const lineTotal = roundCents(c.discountedProductionTotal + c.ledKitAddon);

    return {
      quantity: c.qty,
      quantityDiscountPct: c.quantityDiscountPct,
      machineMinutesTotal: Number(lineMinutes.toFixed(3)),
      lineProductionTotal: lineTotal,
      unitProductionPrice: roundCents(lineTotal / c.qty),
    };
  });

  const setupFee = items.length > 0 ? PRICING_CONSTANTS.setupFee : 0;
  const subtotalBeforeMin = roundCents(setupFee + productionSum + ledKitSum);
  const minimumFloorApplied =
    items.length > 0 && subtotalBeforeMin < PRICING_CONSTANTS.minimumOrderFloor;
  const subtotal = minimumFloorApplied
    ? PRICING_CONSTANTS.minimumOrderFloor
    : subtotalBeforeMin;
  const rushFee = isRush48h ? roundCents(subtotal * PRICING_CONSTANTS.rush48hMultiplier) : 0;
  const total = roundCents(subtotal + rushFee);

  return {
    lines,
    productionTotal: roundCents(productionSum),
    ledKitAddonTotal: roundCents(ledKitSum),
    setupFee,
    totalMachineMinutes: Number(totalMachineMinutes.toFixed(3)),
    subtotalBeforeMin,
    minimumFloorApplied,
    subtotal,
    rushFee,
    total,
  };
}
