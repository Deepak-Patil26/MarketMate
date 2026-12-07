import mongoose, { Schema, Document } from 'mongoose';

export type SegmentCode =
  | 'high_value'
  | 'loyal'
  | 'returning'
  | 'new'
  | 'inactive'
  | 'potential'
  | 'price_sensitive';

export interface ICustomer extends Document {
  businessId: mongoose.Types.ObjectId;
  name: string;
  email?: string;
  phone?: string;
  location?: string;
  ageRange?: string;
  purchaseHistory: Array<{
    date: Date;
    amount: number;
    item?: string;
    discounted?: boolean;
  }>;
  totalSpending: number;
  purchaseCount: number;
  lastPurchaseDate?: Date | null;
  source: string;
  interests: string[];
  consentMarketing: boolean;
  consentChannel: {
    email: boolean;
    whatsapp: boolean;
    sms: boolean;
  };
  segmentId?: mongoose.Types.ObjectId | null;
  segmentCode: SegmentCode;
  segmentReason: string;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<ICustomer>(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    email: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
      index: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    location: {
      type: String,
      default: '',
      trim: true,
    },
    ageRange: {
      type: String,
      default: '',
      trim: true,
    },
    purchaseHistory: [
      {
        date: { type: Date, required: true },
        amount: { type: Number, required: true, min: 0 },
        item: { type: String, default: '' },
        discounted: { type: Boolean, default: false },
      },
    ],
    totalSpending: {
      type: Number,
      default: 0,
      min: 0,
    },
    purchaseCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastPurchaseDate: {
      type: Date,
      default: null,
    },
    source: {
      type: String,
      default: 'Walk-in',
      trim: true,
    },
    interests: {
      type: [String],
      default: [],
    },
    consentMarketing: {
      type: Boolean,
      default: false,
    },
    consentChannel: {
      email: { type: Boolean, default: false },
      whatsapp: { type: Boolean, default: false },
      sms: { type: Boolean, default: false },
    },
    segmentId: {
      type: Schema.Types.ObjectId,
      ref: 'CustomerSegment',
      default: null,
    },
    segmentCode: {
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
      default: 'potential',
      index: true,
    },
    segmentReason: {
      type: String,
      default: 'No recorded purchases yet.',
    },
  },
  { timestamps: true }
);

customerSchema.index({ businessId: 1, segmentCode: 1 });
customerSchema.index({ businessId: 1, email: 1 });

export const Customer =
  mongoose.models.Customer || mongoose.model<ICustomer>('Customer', customerSchema);
