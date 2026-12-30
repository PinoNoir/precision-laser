import { describe, expect, it } from 'vitest';
import { getMaterialById } from '../materialCatalog';
import { PRICING_CONSTANTS, calculateCartPrice, calculateJobPrice } from '../pricingCalculator';

describe('pricingCalculator', () => {
  it('applies the $35.00 minimum order floor on small single-piece jobs', () => {
    const mat = getMaterialById('acrylic-black-125');
    const quote = calculateJobPrice({
      widthIn: 4,
      heightIn: 2,
      totalCutLengthIn: 12,
      totalEngraveAreaSqIn: 0.5,
      material: mat,
      quantity: 1,
      add3mAdhesive: false,
      isRush48h: false,
    });

    expect(quote.minimumFloorApplied).toBe(true);
    expect(quote.subtotal).toBe(35);
    expect(quote.total).toBe(35);
  });

  it('applies volume discounts, 3M adhesive add-on, and 48-hour rush multiplier', () => {
    const mat = getMaterialById('acrylic-marine-backlit-250');
    const baseQuote = calculateJobPrice({
      widthIn: 10,
      heightIn: 5,
      totalCutLengthIn: 45,
      totalEngraveAreaSqIn: 4,
      material: mat,
      quantity: 10,
      add3mAdhesive: true,
      isRush48h: false,
    });

    expect(baseQuote.quantityDiscountPct).toBe(0.15);
    expect(baseQuote.adhesiveCostPerUnit).toBeCloseTo(50 * 0.03, 2);
    expect(baseQuote.minimumFloorApplied).toBe(false);

    const rushQuote = calculateJobPrice({
      widthIn: 10,
      heightIn: 5,
      totalCutLengthIn: 45,
      totalEngraveAreaSqIn: 4,
      material: mat,
      quantity: 10,
      add3mAdhesive: true,
      isRush48h: true,
    });

    expect(rushQuote.rushFee).toBeCloseTo(baseQuote.subtotal * 0.35, 2);
    expect(rushQuote.total).toBeCloseTo(baseQuote.subtotal + rushQuote.rushFee, 2);
  });

  it('shares a single $15.00 order setup fee across multi-part job carts while matching single-item totals', () => {
    const delrin = getMaterialById('delrin-black-250');
    const acrylic = getMaterialById('acrylic-black-125');

    const itemA = {
      widthIn: 6,
      heightIn: 4,
      totalCutLengthIn: 24,
      totalEngraveAreaSqIn: 1,
      material: delrin,
      quantity: 5,
      add3mAdhesive: false,
      isRush48h: false,
    };
    const itemB = {
      widthIn: 8,
      heightIn: 3,
      totalCutLengthIn: 26,
      totalEngraveAreaSqIn: 2,
      material: acrylic,
      quantity: 10,
      add3mAdhesive: true,
      isRush48h: false,
    };

    // Single-item cart matches calculateJobPrice exactly
    const singleJob = calculateJobPrice(itemA);
    const singleCart = calculateCartPrice([itemA], false);
    expect(singleCart.total).toBe(singleJob.total);

    // Two-item cart charges setupFee once rather than twice
    const jobB = calculateJobPrice(itemB);
    const multiCart = calculateCartPrice([itemA, itemB], false);
    expect(multiCart.lines).toHaveLength(2);
    expect(multiCart.setupFee).toBe(PRICING_CONSTANTS.setupFee);
    expect(multiCart.total).toBeCloseTo(
      singleJob.subtotalBeforeMin + jobB.subtotalBeforeMin - PRICING_CONSTANTS.setupFee,
      2
    );
  });
});
