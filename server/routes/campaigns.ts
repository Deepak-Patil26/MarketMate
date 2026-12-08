import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Business } from '../models/Business.ts';
import { Product } from '../models/Product.ts';
import { Campaign } from '../models/Campaign.ts';
import { CampaignMetric } from '../models/CampaignMetric.ts';
import { CampaignEvent } from '../models/CampaignEvent.ts';
import { authenticate, requireBusiness } from '../middleware/auth.ts';
import { aiRateLimiter } from '../middleware/rateLimit.ts';
import { validateBody } from '../middleware/validate.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { getAIProvider } from '../services/aiProvider.ts';
import { logActivity } from '../services/activityService.ts';
import { assertWithinAiQuota, recordAiQuotaUsage } from '../services/quotaService.ts';

const router = Router();

const campaignInputSchema = z
  .object({
    name: z.string().trim().min(2, 'Campaign name is required').max(160),
    objective: z.enum([
      'Increase sales',
      'Increase brand awareness',
      'Generate leads',
      'Promote new products',
      'Increase customer retention',
      'Increase store visits',
    ]),
    campaignType: z.enum([
      'Festival campaign',
      'Product launch',
      'Seasonal promotion',
      'Discount campaign',
      'Weekend promotion',
      'Customer retention campaign',
    ]),
    productId: z.string().optional().nullable(),
    targetAudience: z.string().trim().min(2, 'Target audience is required').max(500),
    platforms: z.array(z.string().trim()).min(1, 'Select at least one platform'),
    budget: z.coerce.number().min(0, 'Budget cannot be negative'),
    startDate: z.string().min(4),
    endDate: z.string().min(4),
    tone: z.string().trim().default('Friendly'),
    additionalInstructions: z.string().trim().max(800).optional().default(''),
    generateWithAi: z.boolean().optional().default(true),
    status: z.enum(['draft', 'active', 'paused', 'completed']).optional().default('draft'),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: 'End date must be on or after start date.',
    path: ['endDate'],
  });

const statusUpdateSchema = z.object({
  status: z.enum(['draft', 'active', 'paused', 'completed']),
});

function createEmptyAiPlan(platforms: string[]) {
  return {
    strategy: '',
    audienceRecommendation: '',
    suggestedPlatforms: platforms,
    contentIdeas: [] as Array<{ platform: string; hook: string; caption: string; cta: string }>,
    postingSchedule: [] as Array<{ dayOrWindow: string; platform: string; action: string }>,
    budgetAllocation: [] as Array<{
      channel: string;
      percentage: number;
      amount: number;
      rationale: string;
    }>,
    expectedKpis: [] as Array<{ metric: string; target: string; note: string }>,
    cta: '',
    executionSteps: [] as string[],
  };
}

function formatAiPlan(generated: {
  strategy: string;
  audienceRecommendation: string;
  suggestedPlatforms: string[];
  contentIdeas: Array<{ platform: string; hook: string; caption: string; cta: string }>;
  postingSchedule: Array<{ dayOrWindow: string; platform: string; action: string }>;
  budgetAllocation: Array<{
    channel: string;
    percentage: number;
    amount: number;
    rationale: string;
  }>;
  expectedKpis: Array<{ metric: string; target: string; note: string }>;
  cta: string;
  executionSteps: string[];
}) {
  return {
    strategy: generated.strategy,
    audienceRecommendation: generated.audienceRecommendation,
    suggestedPlatforms: generated.suggestedPlatforms,
    contentIdeas: generated.contentIdeas,
    postingSchedule: generated.postingSchedule,
    budgetAllocation: generated.budgetAllocation,
    expectedKpis: generated.expectedKpis,
    cta: generated.cta,
    executionSteps: generated.executionSteps,
  };
}

router.use(authenticate, requireBusiness);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = String(req.query.status || '').trim();
    const filter: Record<string, unknown> = { businessId: req.user!.businessId };
    if (status) filter.status = status;

    const campaigns = await Campaign.find(filter)
      .populate('productId', 'name price category')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    const campaignIds = campaigns.map((c) => c._id);
    const metricsAgg =
      campaignIds.length > 0
        ? await CampaignMetric.aggregate([
            {
              $match: {
                businessId: campaigns[0].businessId,
                campaignId: { $in: campaignIds },
              },
            },
            {
              $group: {
                _id: '$campaignId',
                impressions: { $sum: '$impressions' },
                clicks: { $sum: '$clicks' },
                conversions: { $sum: '$conversions' },
                spend: { $sum: '$spend' },
                revenue: { $sum: { $ifNull: ['$revenue', 0] } },
              },
            },
          ])
        : [];

    const metricMap = new Map(metricsAgg.map((m) => [String(m._id), m]));
    const items = campaigns.map((c) => ({
      ...c,
      performance: metricMap.get(String(c._id)) || {
        impressions: 0,
        clicks: 0,
        conversions: 0,
        spend: 0,
        revenue: 0,
      },
    }));

    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const campaign = await Campaign.findOne({
      _id: req.params.id,
      businessId: req.user!.businessId,
    })
      .populate('productId', 'name price category description')
      .lean();

    if (!campaign) throw new AppError('Campaign not found.', 404, 'NOT_FOUND');

    const [metrics, events] = await Promise.all([
      CampaignMetric.find({
        businessId: req.user!.businessId,
        campaignId: campaign._id,
      })
        .sort({ date: -1 })
        .lean(),
      CampaignEvent.find({
        businessId: req.user!.businessId,
        campaignId: campaign._id,
      })
        .sort({ occurredAt: -1 })
        .limit(30)
        .lean(),
    ]);

    res.json({ success: true, data: { campaign, metrics, events } });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  aiRateLimiter,
  validateBody(campaignInputSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const business = await Business.findById(req.user!.businessId).lean();
      if (!business) throw new AppError('Business profile not found.', 404, 'NOT_FOUND');

      let product = null;
      if (req.body.productId) {
        product = await Product.findOne({
          _id: req.body.productId,
          businessId: req.user!.businessId,
          isDeleted: false,
        }).lean();
        if (!product) throw new AppError('Selected product was not found.', 404, 'PRODUCT_NOT_FOUND');
      }

      let aiPlan = createEmptyAiPlan(req.body.platforms);

      if (req.body.generateWithAi) {
        await assertWithinAiQuota(req.user!.businessId!);
        const generated = await getAIProvider().generateCampaignPlan({
          businessName: business.name,
          businessCategory: business.category,
          currency: business.currency,
          campaignName: req.body.name,
          objective: req.body.objective,
          campaignType: req.body.campaignType,
          productName: product?.name,
          productDescription: product?.description,
          productPrice: product?.price,
          targetAudience: req.body.targetAudience,
          platforms: req.body.platforms,
          budget: req.body.budget,
          startDate: req.body.startDate,
          endDate: req.body.endDate,
          tone: req.body.tone,
          additionalInstructions: req.body.additionalInstructions,
        });

        aiPlan = formatAiPlan(generated);
        await recordAiQuotaUsage(req.user!.businessId!);
      }

      const campaign = await Campaign.create({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        name: req.body.name,
        objective: req.body.objective,
        campaignType: req.body.campaignType,
        productId: product?._id || null,
        targetAudience: req.body.targetAudience,
        platforms: req.body.platforms,
        budget: req.body.budget,
        startDate: new Date(req.body.startDate),
        endDate: new Date(req.body.endDate),
        tone: req.body.tone,
        additionalInstructions: req.body.additionalInstructions,
        status: req.body.status,
        managementMode: 'planned_in_marketmate',
        aiPlan,
        isFallbackPlan: false,
      });

      await logActivity({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        action: 'campaign_created',
        entityType: 'Campaign',
        entityId: String(campaign._id),
        details: `Created campaign "${campaign.name}" (${campaign.status})`,
      });

      res.status(201).json({ success: true, data: { campaign } });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  validateBody(campaignInputSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = await Campaign.findOne({
        _id: req.params.id,
        businessId: req.user!.businessId,
      });
      if (!existing) throw new AppError('Campaign not found.', 404, 'NOT_FOUND');

      existing.name = req.body.name;
      existing.objective = req.body.objective;
      existing.campaignType = req.body.campaignType;
      existing.productId = req.body.productId || null;
      existing.targetAudience = req.body.targetAudience;
      existing.platforms = req.body.platforms;
      existing.budget = req.body.budget;
      existing.startDate = new Date(req.body.startDate);
      existing.endDate = new Date(req.body.endDate);
      existing.tone = req.body.tone;
      existing.additionalInstructions = req.body.additionalInstructions;
      if (req.body.status) existing.status = req.body.status;

      await existing.save();

      await logActivity({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        action: 'campaign_updated',
        entityType: 'Campaign',
        entityId: String(existing._id),
        details: `Updated campaign "${existing.name}"`,
      });

      res.json({ success: true, data: { campaign: existing } });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/:id/regenerate-plan', aiRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const campaign = await Campaign.findOne({
      _id: req.params.id,
      businessId: req.user!.businessId,
    });
    if (!campaign) throw new AppError('Campaign not found.', 404, 'NOT_FOUND');

    const business = await Business.findById(req.user!.businessId).lean();
    if (!business) throw new AppError('Business profile not found.', 404, 'NOT_FOUND');

    const product = campaign.productId
      ? await Product.findOne({ _id: campaign.productId, businessId: req.user!.businessId }).lean()
      : null;

    await assertWithinAiQuota(req.user!.businessId!);

    const generated = await getAIProvider().generateCampaignPlan({
      businessName: business.name,
      businessCategory: business.category,
      currency: business.currency,
      campaignName: campaign.name,
      objective: campaign.objective,
      campaignType: campaign.campaignType,
      productName: product?.name,
      productDescription: product?.description,
      productPrice: product?.price,
      targetAudience: campaign.targetAudience,
      platforms: campaign.platforms,
      budget: campaign.budget,
      startDate: campaign.startDate.toISOString().slice(0, 10),
      endDate: campaign.endDate.toISOString().slice(0, 10),
      tone: campaign.tone,
      additionalInstructions: campaign.additionalInstructions,
    });

    campaign.aiPlan = formatAiPlan(generated);
    campaign.isFallbackPlan = false;
    await campaign.save();

    await recordAiQuotaUsage(req.user!.businessId!);

    res.json({ success: true, data: { campaign } });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/status',
  validateBody(statusUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await Campaign.findOneAndUpdate(
        { _id: req.params.id, businessId: req.user!.businessId },
        { $set: { status: req.body.status } },
        { returnDocument: 'after' }
      ).lean();

      if (!campaign) throw new AppError('Campaign not found.', 404, 'NOT_FOUND');

      await logActivity({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        action: `campaign_${req.body.status}`,
        entityType: 'Campaign',
        entityId: String(campaign._id),
        details: `Changed campaign "${campaign.name}" status to ${req.body.status} (managed in MarketMate)`,
      });

      res.json({ success: true, data: { campaign } });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const campaign = await Campaign.findOneAndDelete({
      _id: req.params.id,
      businessId: req.user!.businessId,
    }).lean();
    if (!campaign) throw new AppError('Campaign not found.', 404, 'NOT_FOUND');

    await Promise.all([
      CampaignMetric.deleteMany({ campaignId: campaign._id, businessId: req.user!.businessId }),
      CampaignEvent.deleteMany({ campaignId: campaign._id, businessId: req.user!.businessId }),
    ]);

    await logActivity({
      businessId: req.user!.businessId,
      userId: req.user!.id,
      action: 'campaign_deleted',
      entityType: 'Campaign',
      entityId: String(campaign._id),
      details: `Deleted campaign "${campaign.name}" and its metrics`,
    });

    res.json({ success: true, data: { message: 'Campaign deleted.' } });
  } catch (err) {
    next(err);
  }
});

export default router;
