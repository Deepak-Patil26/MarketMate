import { Subscription } from '../models/Subscription.ts';
import { AppError } from '../middleware/errorHandler.ts';

export async function assertWithinAiQuota(businessId: string): Promise<void> {
  const sub = await Subscription.findOne({ businessId }).lean();
  if (!sub) return;
  if (sub.aiGenerationsUsed >= sub.monthlyAiLimit) {
    throw new AppError(
      `Monthly AI generation limit (${sub.monthlyAiLimit} calls) reached for your ${sub.planTier} plan. Upgrade or adjust your plan in Settings.`,
      429,
      'AI_QUOTA_LIMIT_REACHED'
    );
  }
}

export async function recordAiQuotaUsage(businessId: string): Promise<void> {
  await Subscription.updateOne(
    { businessId },
    { $inc: { aiGenerationsUsed: 1 } }
  );
}
