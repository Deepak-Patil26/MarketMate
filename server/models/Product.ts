import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  businessId: mongoose.Types.ObjectId;
  name: string;
  description: string;
  category: string;
  price: number;
  originalPrice?: number | null;
  imageUrl?: string;
  targetCustomer: string;
  features: string[];
  availability: 'in_stock' | 'limited' | 'out_of_stock' | 'service_available';
  profitMargin?: number | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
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
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: {
      type: Number,
      default: null,
      min: 0,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    targetCustomer: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    features: {
      type: [String],
      default: [],
    },
    availability: {
      type: String,
      enum: ['in_stock', 'limited', 'out_of_stock', 'service_available'],
      default: 'in_stock',
      index: true,
    },
    profitMargin: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

productSchema.index({ businessId: 1, name: 'text', description: 'text', category: 'text' });

export const Product =
  mongoose.models.Product || mongoose.model<IProduct>('Product', productSchema);
