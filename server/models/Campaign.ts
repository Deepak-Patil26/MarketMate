import mongoose, { Schema, Document } from 'mongoose';

export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed';

export interface ICampaign extends Document {
  businessId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  objective: string;
  campaignType: string;
  productId?: mongoose.Types.ObjectId | null;
  targetAudience: string;
  platforms: string[];
  budget: number;
  startDate: Date;
  endDate: Date;
  tone: string;
  additionalInstructions?: string;
  status: CampaignStatus;
  managementMode: 'planned_in_marketmate';
  aiPlan: {
    strategy: string;
    audienceRecommendation: string;
    suggestedPlatforms: string[];
    contentIdeas: Array<{
      platform: string;
      hook: string;
      caption: string;
      cta: string;
    }>;
    postingSchedule: Array<{
      dayOrWindow: string;
      platform: string;
      action: string;
    }>;
    budgetAllocation: Array<{
      channel: string;
      percentage: number;
      amount: number;
      rationale: string;
    }>;
    expectedKpis: Array<{
      metric: string;
      target: string;
      note: string;
    }>;
    cta: string;
    executionSteps: string[];
  };
  isFallbackPlan: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const campaignSchema = new Schema<ICampaign>(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    objective: { type: String, required: true },
    campaignType: { type: String, required: true },
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    targetAudience: { type: String, required: true },
    platforms: { type: [String], required: true },
    budget: { type: Number, required: true, min: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    tone: { type: String, default: 'Friendly' },
    additionalInstructions: { type: String, default: '' },
    status: {
      type: String,
      enum: ['draft', 'active', 'paused', 'completed'],
      default: 'draft',
      index: true,
    },
    managementMode: {
      type: String,
      enum: ['planned_in_marketmate'],
      default: 'planned_in_marketmate',
    },
    aiPlan: {
      strategy: { type: String, default: '' },
      audienceRecommendation: { type: String, default: '' },
      suggestedPlatforms: { type: [String], default: [] },
      contentIdeas: [
        {
          platform: String,
          hook: String,
          caption: String,
          cta: String,
        },
      ],
      postingSchedule: [
        {
          dayOrWindow: String,
          platform: String,
          action: String,
        },
      ],
      budgetAllocation: [
        {
          channel: String,
          percentage: Number,
          amount: Number,
          rationale: String,
        },
      ],
      expectedKpis: [
        {
          metric: String,
          target: String,
          note: String,
        },
      ],
      cta: { type: String, default: '' },
      executionSteps: { type: [String], default: [] },
    },
    isFallbackPlan: { type: Boolean, default: false },
  },
  { timestamps: true }
);

campaignSchema.index({ businessId: 1, status: 1, createdAt: -1 });

export const Campaign =
  mongoose.models.Campaign || mongoose.model<ICampaign>('Campaign', campaignSchema);
