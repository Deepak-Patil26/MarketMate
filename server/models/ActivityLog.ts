import mongoose, { Schema, Document } from 'mongoose';

export interface IActivityLog extends Document {
  businessId?: mongoose.Types.ObjectId | null;
  userId?: mongoose.Types.ObjectId | null;
  action: string;
  entityType: string;
  entityId?: string;
  details: string;
  status: 'success' | 'warning' | 'error';
  createdAt: Date;
  updatedAt: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: 'Business',
      default: null,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    action: { type: String, required: true, index: true },
    entityType: { type: String, required: true },
    entityId: { type: String, default: '' },
    details: { type: String, required: true },
    status: {
      type: String,
      enum: ['success', 'warning', 'error'],
      default: 'success',
    },
  },
  { timestamps: true }
);

activityLogSchema.index({ businessId: 1, createdAt: -1 });

export const ActivityLog =
  mongoose.models.ActivityLog || mongoose.model<IActivityLog>('ActivityLog', activityLogSchema);
