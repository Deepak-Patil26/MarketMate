import mongoose, { Schema, Document } from 'mongoose';

export interface IGeneratedContent extends Document {
  businessId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  productId?: mongoose.Types.ObjectId | null;
  platform: string;
  contentType: string;
  tone: string;
  language: string;
  objective: string;
  promotionalOffer?: string;
  additionalInstructions?: string;
  variations: Array<{
    title: string;
    body: string;
    hashtags: string[];
    cta: string;
  }>;
  editedText?: string;
  isSaved: boolean;
  isFallback: boolean;
  modelUsed: string;
  createdAt: Date;
  updatedAt: Date;
}

const generatedContentSchema = new Schema<IGeneratedContent>(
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
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    platform: { type: String, required: true, index: true },
    contentType: { type: String, required: true, index: true },
    tone: { type: String, required: true },
    language: { type: String, default: 'English' },
    objective: { type: String, default: '' },
    promotionalOffer: { type: String, default: '' },
    additionalInstructions: { type: String, default: '' },
    variations: [
      {
        title: { type: String, required: true },
        body: { type: String, required: true },
        hashtags: { type: [String], default: [] },
        cta: { type: String, default: '' },
      },
    ],
    editedText: { type: String, default: '' },
    isSaved: { type: Boolean, default: false, index: true },
    isFallback: { type: Boolean, default: false },
    modelUsed: { type: String, default: 'gemini-4-hydrogen' },
  },
  { timestamps: true }
);

generatedContentSchema.index({ businessId: 1, createdAt: -1 });

export const GeneratedContent =
  mongoose.models.GeneratedContent ||
  mongoose.model<IGeneratedContent>('GeneratedContent', generatedContentSchema);
