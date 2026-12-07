import mongoose, { Schema, Document } from 'mongoose';

export interface ICampaignMetric extends Document {
  businessId: mongoose.Types.ObjectId;
  campaignId: mongoose.Types.ObjectId;
  productId?: mongoose.Types.ObjectId | null;
  platform: string;
  date: Date;
  impressions: number;
  clicks: number;
  conversions: number;
  engagement: number;
  spend: number;
  revenue: number | null;
  source: 'manual' | 'imported';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const campaignMetricSchema = new Schema<ICampaignMetric>(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
      index: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    platform: { type: String, required: true, index: true },
    date: { type: Date, required: true, index: true },
    impressions: { type: Number, default: 0, min: 0 },
    clicks: { type: Number, default: 0, min: 0 },
    conversions: { type: Number, default: 0, min: 0 },
    engagement: { type: Number, default: 0, min: 0 },
    spend: { type: Number, default: 0, min: 0 },
    revenue: { type: Number, default: null, min: 0 },
    source: {
      type: String,
      enum: ['manual', 'imported'],
      default: 'manual',
    },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

campaignMetricSchema.index({ businessId: 1, date: 1 });
campaignMetricSchema.index({ businessId: 1, campaignId: 1, date: 1 });

export const CampaignMetric =
  mongoose.models.CampaignMetric ||
  mongoose.model<ICampaignMetric>('CampaignMetric', campaignMetricSchema);
