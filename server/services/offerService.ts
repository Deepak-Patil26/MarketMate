import { AppError } from '../middleware/errorHandler.ts';

export interface OfferValidationInput {
  basePrice: number;
  discountType: 'percentage' | 'fixed' | 'bundle_perk';
  discountValue: number;
  maxDiscountPercent: number;
  profitMarginPercent?: number | null;
}

export interface OfferValidationResult {
  discountedPrice: number;
  effectiveDiscountPercent: number;
  remainingMarginPercent: number | null;
}

export function validateOfferCalculation(input: OfferValidationInput): OfferValidationResult {
  const { basePrice, discountType, discountValue, maxDiscountPercent, profitMarginPercent } = input;

  if (basePrice <= 0) {
    throw new AppError('Product price must be greater than zero to create an offer.', 400, 'INVALID_PRICE');
  }

  if (discountValue < 0) {
    throw new AppError('Discount value cannot be negative.', 400, 'NEGATIVE_DISCOUNT');
  }

  let discountedPrice = basePrice;
  let effectiveDiscountPercent = 0;

  if (discountType === 'percentage') {
    if (discountValue === 0 || discountValue >= 100) {
      throw new AppError(
        'Percentage discount must be greater than 0% and less than 100%.',
        400,
        'INVALID_DISCOUNT_PERCENT'
      );
    }
    effectiveDiscountPercent = discountValue;
    discountedPrice = Number((basePrice * (1 - discountValue / 100)).toFixed(2));
  } else if (discountType === 'fixed') {
    if (discountValue === 0 || discountValue >= basePrice) {
      throw new AppError(
        'Fixed discount must be greater than 0 and strictly less than the product price.',
        400,
        'INVALID_FIXED_DISCOUNT'
      );
    }
    discountedPrice = Number((basePrice - discountValue).toFixed(2));
    effectiveDiscountPercent = Number(((discountValue / basePrice) * 100).toFixed(2));
  } else {
    // bundle_perk: discountValue represents optional effective discount % (0 if gift/perk)
    if (discountValue >= 100) {
      throw new AppError('Effective bundle discount must be below 100%.', 400, 'INVALID_DISCOUNT');
    }
    effectiveDiscountPercent = discountValue;
    discountedPrice =
      discountValue > 0 ? Number((basePrice * (1 - discountValue / 100)).toFixed(2)) : basePrice;
  }

  if (discountedPrice <= 0) {
    throw new AppError(
      'Resulting selling price must remain positive.',
      400,
      'NEGATIVE_SELLING_PRICE'
    );
  }

  if (effectiveDiscountPercent > maxDiscountPercent) {
    throw new AppError(
      `Offer discount (${effectiveDiscountPercent}%) exceeds your configured maximum limit of ${maxDiscountPercent}%.`,
      400,
      'EXCEEDS_MAX_DISCOUNT'
    );
  }

  let remainingMarginPercent: number | null = null;
  if (profitMarginPercent != null) {
    const cost = basePrice * (1 - profitMarginPercent / 100);
    const newProfit = discountedPrice - cost;
    remainingMarginPercent = Number(((newProfit / discountedPrice) * 100).toFixed(2));

    if (newProfit < 0) {
      throw new AppError(
        `Offer discount (${effectiveDiscountPercent}%) exceeds your product's ${profitMarginPercent}% profit margin and would sell at a loss.`,
        400,
        'EXCEEDS_PROFIT_MARGIN'
      );
    }
  }

  return {
    discountedPrice,
    effectiveDiscountPercent,
    remainingMarginPercent,
  };
}
