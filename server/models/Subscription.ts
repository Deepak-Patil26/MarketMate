import mongoose, { Schema, Document } from 'mongoose';

export type PlanTier = 'free' | 'starter' | 'professional';

export interface ISubscription extends Document {
  businessId: mongoose.Types.ObjectId;
  planTier: PlanTier;
  monthlyAiLimit: number;
  aiGenerationsUsed: number;
  status: 'demo_active' | 'planned';
  billingMode: 'demo_no_payment_gateway';
  periodStart: Date;
  periodEnd: Date;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscription>(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      unique: true,
      index: true,
    },
    planTier: {
      type: String,
      enum: ['free', 'starter', 'professional'],
      default: 'free',
    },
    monthlyAiLimit: { type: Number, default: 25 },
    aiGenerationsUsed: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['demo_active', 'planned'],
      default: 'demo_active',
    },
    billingMode: {
      type: String,
      enum: ['demo_no_payment_gateway'],
      default: 'demo_no_payment_gateway',
    },
    periodStart: { type: Date, default: Date.now },
    periodEnd: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

export const Subscription =
  mongoose.models.Subscription ||
  mongoose.model<ISubscription>('Subscription', subscriptionSchema);
