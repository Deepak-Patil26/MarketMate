import mongoose, { Schema, Document } from 'mongoose';

export interface IAIRecommendation extends Document {
  businessId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  campaignId?: mongoose.Types.ObjectId | null;
  title: string;
  summary: string;
  dataSufficient: boolean;
  missingDataGuidance: string;
  strengths: string[];
  weaknesses: string[];
  underperformingPlatforms: Array<{
    platform: string;
    observation: string;
    recommendation: string;
  }>;
  audienceInsights: string[];
  contentSuggestions: string[];
  budgetOptimization: string[];
  nextSteps: string[];
  alternativeContent: Array<{
    platform: string;
    headline: string;
    body: string;
    cta: string;
  }>;
  futureCampaigns: Array<{
    name: string;
    objective: string;
    campaignType: string;
    platforms: string[];
    rationale: string;
  }>;
  dataSnapshot: Record<string, unknown>;
  appliedCampaignId?: mongoose.Types.ObjectId | null;
  isFallback: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const aiRecommendationSchema = new Schema<IAIRecommendation>(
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
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: 'Campaign',
      default: null,
    },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    dataSufficient: { type: Boolean, default: false },
    missingDataGuidance: { type: String, default: '' },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    underperformingPlatforms: [
      {
        platform: String,
        observation: String,
        recommendation: String,
      },
    ],
    audienceInsights: { type: [String], default: [] },
    contentSuggestions: { type: [String], default: [] },
    budgetOptimization: { type: [String], default: [] },
    nextSteps: { type: [String], default: [] },
    alternativeContent: [
      {
        platform: String,
        headline: String,
        body: String,
        cta: String,
      },
    ],
    futureCampaigns: [
      {
        name: String,
        objective: String,
        campaignType: String,
        platforms: [String],
        rationale: String,
      },
    ],
    dataSnapshot: { type: Schema.Types.Mixed, default: {} },
    appliedCampaignId: {
      type: Schema.Types.ObjectId,
      ref: 'Campaign',
      default: null,
    },
    isFallback: { type: Boolean, default: false },
  },
  { timestamps: true }
);

aiRecommendationSchema.index({ businessId: 1, createdAt: -1 });

export const AIRecommendation =
  mongoose.models.AIRecommendation ||
  mongoose.model<IAIRecommendation>('AIRecommendation', aiRecommendationSchema);
