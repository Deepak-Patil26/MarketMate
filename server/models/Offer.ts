import mongoose, { Schema, Document } from 'mongoose';

export type OfferType =
  | 'percentage_discount'
  | 'fixed_discount'
  | 'bogo'
  | 'bundle'
  | 'limited_time'
  | 'festival'
  | 'loyalty_reward'
  | 'first_purchase'
  | 'repeat_purchase';

export interface IOffer extends Document {
  businessId: mongoose.Types.ObjectId;
  productId?: mongoose.Types.ObjectId | null;
  title: string;
  offerType: OfferType;
  description: string;
  targetSegment: string;
  discountType: 'percentage' | 'fixed' | 'bundle_perk';
  discountValue: number;
  suggestedDiscountLabel: string;
  basePrice: number;
  discountedPrice: number;
  profitMarginPercent?: number | null;
  remainingMarginPercent?: number | null;
  objective: string;
  reason: string;
  estimatedImpact: string;
  isEstimate: boolean;
  isFallback: boolean;
  status: 'draft' | 'active' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

const offerSchema = new Schema<IOffer>(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    title: { type: String, required: true, trim: true },
    offerType: {
      type: String,
      enum: [
        'percentage_discount',
        'fixed_discount',
        'bogo',
        'bundle',
        'limited_time',
        'festival',
        'loyalty_reward',
        'first_purchase',
        'repeat_purchase',
      ],
      required: true,
    },
    description: { type: String, required: true },
    targetSegment: { type: String, required: true },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed', 'bundle_perk'],
      required: true,
    },
    discountValue: { type: Number, required: true, min: 0 },
    suggestedDiscountLabel: { type: String, required: true },
    basePrice: { type: Number, required: true, min: 0 },
    discountedPrice: { type: Number, required: true, min: 0 },
    profitMarginPercent: { type: Number, default: null },
    remainingMarginPercent: { type: Number, default: null },
    objective: { type: String, required: true },
    reason: { type: String, required: true },
    estimatedImpact: { type: String, required: true },
    isEstimate: { type: Boolean, default: true },
    isFallback: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['draft', 'active', 'archived'],
      default: 'draft',
      index: true,
    },
  },
  { timestamps: true }
);

offerSchema.index({ businessId: 1, createdAt: -1 });

export const Offer = mongoose.models.Offer || mongoose.model<IOffer>('Offer', offerSchema);
