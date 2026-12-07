import mongoose, { Schema, Document } from 'mongoose';

export const BUSINESS_CATEGORIES = [
  'Restaurant',
  'Cafe',
  'Grocery',
  'Clothing',
  'Electronics',
  'Beauty and Salon',
  'Home-based business',
  'Retail shop',
  'Other',
] as const;

export const BUSINESS_SIZES = ['Solo', '2-10 employees', '11-50 employees', '50+ employees'] as const;

export interface IBusiness extends Document {
  ownerId: mongoose.Types.ObjectId;
  name: string;
  category: (typeof BUSINESS_CATEGORIES)[number];
  description: string;
  logoUrl?: string;
  location: string;
  contactNumber: string;
  email: string;
  website?: string;
  socialLinks: {
    instagram?: string;
    facebook?: string;
    whatsapp?: string;
    linkedin?: string;
    x?: string;
    googleBusiness?: string;
  };
  targetAudience: string;
  businessSize: (typeof BUSINESS_SIZES)[number];
  monthlyBudget: number;
  preferredLanguage: string;
  currency: string;
  operatingHours: string;
  maxDiscountPercent: number;
  createdAt: Date;
  updatedAt: Date;
}

const businessSchema = new Schema<IBusiness>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    category: {
      type: String,
      enum: BUSINESS_CATEGORIES,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    logoUrl: {
      type: String,
      default: '',
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    contactNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    website: {
      type: String,
      default: '',
      trim: true,
    },
    socialLinks: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      x: { type: String, default: '' },
      googleBusiness: { type: String, default: '' },
    },
    targetAudience: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    businessSize: {
      type: String,
      enum: BUSINESS_SIZES,
      default: 'Solo',
    },
    monthlyBudget: {
      type: Number,
      default: 0,
      min: 0,
    },
    preferredLanguage: {
      type: String,
      default: 'English',
      trim: true,
    },
    currency: {
      type: String,
      default: 'USD',
      trim: true,
      uppercase: true,
    },
    operatingHours: {
      type: String,
      default: 'Mon-Sat 9:00 AM - 6:00 PM',
      trim: true,
    },
    maxDiscountPercent: {
      type: Number,
      default: 40,
      min: 1,
      max: 90,
    },
  },
  { timestamps: true }
);

export const Business =
  mongoose.models.Business || mongoose.model<IBusiness>('Business', businessSchema);
