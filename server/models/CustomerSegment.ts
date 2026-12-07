import mongoose, { Schema, Document } from 'mongoose';
import { SegmentCode } from './Customer.ts';

export interface ICustomerSegment extends Document {
  businessId: mongoose.Types.ObjectId;
  code: SegmentCode;
  name: string;
  description: string;
  criteriaSummary: string;
  suggestedCampaignAngle: string;
  customerCount: number;
  totalRevenue: number;
  averageSpend: number;
  lastComputedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const customerSegmentSchema = new Schema<ICustomerSegment>(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    code: {
      type: String,
      enum: [
        'high_value',
        'loyal',
        'returning',
        'new',
        'inactive',
        'potential',
        'price_sensitive',
      ],
      required: true,
    },
    name: { type: String, required: true },
    description: { type: String, required: true },
    criteriaSummary: { type: String, required: true },
    suggestedCampaignAngle: { type: String, required: true },
    customerCount: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    averageSpend: { type: Number, default: 0 },
    lastComputedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

customerSegmentSchema.index({ businessId: 1, code: 1 }, { unique: true });

export const CustomerSegment =
  mongoose.models.CustomerSegment ||
  mongoose.model<ICustomerSegment>('CustomerSegment', customerSegmentSchema);
