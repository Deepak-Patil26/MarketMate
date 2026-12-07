import { ActivityLog } from '../models/ActivityLog.ts';

export async function logActivity(params: {
  businessId?: string | null;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string;
  details: string;
  status?: 'success' | 'warning' | 'error';
}) {
  try {
    await ActivityLog.create({
      businessId: params.businessId || null,
      userId: params.userId || null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId || '',
      details: params.details,
      status: params.status || 'success',
    });
  } catch (err) {
    console.error('[ActivityLog] Failed to log activity:', (err as Error).message);
  }
}
