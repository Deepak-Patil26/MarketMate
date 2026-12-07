import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { parse } from 'csv-parse/sync';
import { Campaign } from '../models/Campaign.ts';
import { CampaignMetric } from '../models/CampaignMetric.ts';
import { CampaignEvent } from '../models/CampaignEvent.ts';
import { authenticate, requireBusiness } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { getAnalyticsSummary } from '../services/analyticsService.ts';
import { logActivity } from '../services/activityService.ts';

const router = Router();

const recordMetricSchema = z
  .object({
    campaignId: z.string().min(1, 'Campaign is required'),
    platform: z.string().trim().min(2),
    date: z.string().min(4),
    impressions: z.coerce.number().int().min(0),
    clicks: z.coerce.number().int().min(0),
    conversions: z.coerce.number().int().min(0),
    engagement: z.coerce.number().int().min(0).default(0),
    spend: z.coerce.number().min(0).default(0),
    revenue: z.coerce.number().min(0).nullable().optional(),
    source: z.enum(['manual', 'imported']).default('manual'),
    notes: z.string().trim().max(400).optional().default(''),
  })
  .refine((d) => d.clicks <= d.impressions || d.impressions === 0, {
    message: 'Clicks cannot exceed impressions when impressions are recorded.',
    path: ['clicks'],
  });

const recordEventSchema = z.object({
  campaignId: z.string().min(1),
  eventType: z.enum(['impression', 'click', 'conversion', 'engagement', 'spend']),
  platform: z.string().trim().min(2),
  value: z.coerce.number().min(0),
  revenueAmount: z.coerce.number().min(0).nullable().optional(),
  source: z.enum(['manual', 'imported']).default('manual'),
  occurredAt: z.string().optional(),
});

router.use(authenticate, requireBusiness);

router.get('/summary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const summary = await getAnalyticsSummary({
      businessId: req.user!.businessId!,
      startDate: req.query.startDate ? String(req.query.startDate) : undefined,
      endDate: req.query.endDate ? String(req.query.endDate) : undefined,
      campaignId: req.query.campaignId ? String(req.query.campaignId) : undefined,
      platform: req.query.platform ? String(req.query.platform) : undefined,
      productId: req.query.productId ? String(req.query.productId) : undefined,
    });
    res.json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
});

router.get('/metrics', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter: Record<string, unknown> = { businessId: req.user!.businessId };
    if (req.query.campaignId) filter.campaignId = req.query.campaignId;
    if (req.query.platform) filter.platform = req.query.platform;

    const items = await CampaignMetric.find(filter)
      .populate('campaignId', 'name status')
      .sort({ date: -1 })
      .limit(200)
      .lean();
    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/metrics',
  validateBody(recordMetricSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await Campaign.findOne({
        _id: req.body.campaignId,
        businessId: req.user!.businessId,
      }).lean();
      if (!campaign) throw new AppError('Campaign not found.', 404, 'CAMPAIGN_NOT_FOUND');

      const metric = await CampaignMetric.create({
        businessId: req.user!.businessId,
        campaignId: campaign._id,
        productId: campaign.productId || null,
        platform: req.body.platform,
        date: new Date(req.body.date),
        impressions: req.body.impressions,
        clicks: req.body.clicks,
        conversions: req.body.conversions,
        engagement: req.body.engagement,
        spend: req.body.spend,
        revenue: req.body.revenue ?? null,
        source: req.body.source,
        notes: req.body.notes,
      });

      await logActivity({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        action: 'campaign_metric_recorded',
        entityType: 'CampaignMetric',
        entityId: String(metric._id),
        details: `Recorded ${req.body.source} metrics for "${campaign.name}" on ${req.body.platform}`,
      });

      res.status(201).json({ success: true, data: { metric } });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/events',
  validateBody(recordEventSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await Campaign.findOne({
        _id: req.body.campaignId,
        businessId: req.user!.businessId,
      }).lean();
      if (!campaign) throw new AppError('Campaign not found.', 404, 'CAMPAIGN_NOT_FOUND');

      const occurredAt = req.body.occurredAt ? new Date(req.body.occurredAt) : new Date();
      const event = await CampaignEvent.create({
        businessId: req.user!.businessId,
        campaignId: campaign._id,
        eventType: req.body.eventType,
        platform: req.body.platform,
        value: req.body.value,
        revenueAmount: req.body.revenueAmount ?? null,
        source: req.body.source,
        occurredAt,
      });

      // Mirror event into daily CampaignMetric aggregate so analytics stay unified
      const dayStart = new Date(occurredAt);
      dayStart.setUTCHours(0, 0, 0, 0);

      const incFields: Record<string, number> = {};
      if (req.body.eventType === 'impression') incFields.impressions = req.body.value;
      if (req.body.eventType === 'click') incFields.clicks = req.body.value;
      if (req.body.eventType === 'conversion') incFields.conversions = req.body.value;
      if (req.body.eventType === 'engagement') incFields.engagement = req.body.value;
      if (req.body.eventType === 'spend') incFields.spend = req.body.value;
      if (req.body.revenueAmount != null && req.body.revenueAmount > 0) {
        incFields.revenue = req.body.revenueAmount;
      }

      await CampaignMetric.findOneAndUpdate(
        {
          businessId: req.user!.businessId,
          campaignId: campaign._id,
          platform: req.body.platform,
          date: dayStart,
        },
        {
          $inc: incFields,
          $setOnInsert: {
            productId: campaign.productId || null,
            source: req.body.source,
          },
        },
        { upsert: true, returnDocument: 'after' }
      );

      res.status(201).json({ success: true, data: { event } });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/import-csv',
  validateBody(
    z.object({
      campaignId: z.string().min(1),
      csvText: z.string().min(5).max(300000),
    })
  ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await Campaign.findOne({
        _id: req.body.campaignId,
        businessId: req.user!.businessId,
      }).lean();
      if (!campaign) throw new AppError('Campaign not found.', 404, 'CAMPAIGN_NOT_FOUND');

      const records = parse(req.body.csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Array<Record<string, string>>;

      if (!records.length) {
        throw new AppError('CSV file has no metric rows.', 400, 'EMPTY_CSV');
      }
      if (records.length > 1000) {
        throw new AppError('Maximum 1,000 metric rows per CSV import.', 400, 'CSV_TOO_LARGE');
      }

      const docsToInsert = [];
      const errors: Array<{ row: number; message: string }> = [];

      for (let i = 0; i < records.length; i++) {
        const r = records[i];
        const normalized = {
          campaignId: req.body.campaignId,
          platform: r.platform || r.Platform || campaign.platforms[0] || 'Instagram',
          date: r.date || r.Date || new Date().toISOString().slice(0, 10),
          impressions: r.impressions ?? r.Impressions ?? 0,
          clicks: r.clicks ?? r.Clicks ?? 0,
          conversions: r.conversions ?? r.Conversions ?? 0,
          engagement: r.engagement ?? r.Engagement ?? 0,
          spend: r.spend ?? r.Spend ?? 0,
          revenue:
            r.revenue !== undefined && r.revenue !== ''
              ? r.revenue
              : r.Revenue !== undefined && r.Revenue !== ''
                ? r.Revenue
                : null,
          source: 'imported' as const,
          notes: r.notes || r.Notes || 'CSV import',
        };

        const parsed = recordMetricSchema.safeParse(normalized);
        if (!parsed.success) {
          errors.push({
            row: i + 2,
            message: parsed.error.issues.map((iss) => iss.message).join('; '),
          });
          continue;
        }

        docsToInsert.push({
          businessId: req.user!.businessId,
          campaignId: campaign._id,
          productId: campaign.productId || null,
          platform: parsed.data.platform,
          date: new Date(parsed.data.date),
          impressions: parsed.data.impressions,
          clicks: parsed.data.clicks,
          conversions: parsed.data.conversions,
          engagement: parsed.data.engagement,
          spend: parsed.data.spend,
          revenue: parsed.data.revenue ?? null,
          source: 'imported' as const,
          notes: parsed.data.notes,
        });
      }

      const importedCount = docsToInsert.length;
      if (importedCount > 0) {
        await CampaignMetric.insertMany(docsToInsert, { ordered: false });
        await logActivity({
          businessId: req.user!.businessId,
          userId: req.user!.id,
          action: 'metrics_imported',
          entityType: 'CampaignMetric',
          entityId: String(campaign._id),
          details: `Imported ${importedCount} performance rows for "${campaign.name}"`,
        });
      }

      res.status(201).json({
        success: true,
        data: { importedCount, skippedCount: errors.length, errors: errors.slice(0, 20) },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/metrics/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await CampaignMetric.findOneAndDelete({
      _id: req.params.id,
      businessId: req.user!.businessId,
    }).lean();
    if (!deleted) throw new AppError('Metric record not found.', 404, 'NOT_FOUND');
    res.json({ success: true, data: { message: 'Metric record deleted.' } });
  } catch (err) {
    next(err);
  }
});

export default router;
