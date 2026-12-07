import mongoose, { Schema, Document } from 'mongoose';

export interface ICampaignEvent extends Document {
  businessId: mongoose.Types.ObjectId;
  campaignId: mongoose.Types.ObjectId;
  eventType: 'impression' | 'click' | 'conversion' | 'engagement' | 'spend';
  platform: string;
  value: number;
  revenueAmount?: number | null;
  source: 'manual' | 'imported';
  metadata?: Record<string, string | number | boolean>;
  occurredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const campaignEventSchema = new Schema<ICampaignEvent>(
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
    eventType: {
      type: String,
      enum: ['impression', 'click', 'conversion', 'engagement', 'spend'],
      required: true,
      index: true,
    },
    platform: { type: String, required: true },
    value: { type: Number, required: true, min: 0 },
    revenueAmount: { type: Number, default: null, min: 0 },
    source: {
      type: String,
      enum: ['manual', 'imported'],
      default: 'manual',
    },
    metadata: { type: Schema.Types.Mixed, default: {} },
    occurredAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const CampaignEvent =
  mongoose.models.CampaignEvent ||
  mongoose.model<ICampaignEvent>('CampaignEvent', campaignEventSchema);
