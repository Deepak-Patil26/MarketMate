import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Business } from '../models/Business.ts';
import { Campaign } from '../models/Campaign.ts';
import { AIRecommendation } from '../models/AIRecommendation.ts';
import { authenticate, requireBusiness } from '../middleware/auth.ts';
import { aiRateLimiter } from '../middleware/rateLimit.ts';
import { validateBody } from '../middleware/validate.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { getAnalyticsSummary } from '../services/analyticsService.ts';
import { getAIProvider } from '../services/aiProvider.ts';
import { logActivity } from '../services/activityService.ts';
import { assertWithinAiQuota, recordAiQuotaUsage } from '../services/quotaService.ts';

const router = Router();

const analyzeSchema = z.object({
  campaignId: z.string().optional().nullable(),
});

router.use(authenticate, requireBusiness);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await AIRecommendation.find({ businessId: req.user!.businessId })
      .populate('campaignId', 'name status')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/analyze',
  aiRateLimiter,
  validateBody(analyzeSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const business = await Business.findById(req.user!.businessId).lean();
      if (!business) throw new AppError('Business not found.', 404, 'NOT_FOUND');

      const campaignId = req.body.campaignId || undefined;
      if (campaignId) {
        const exists = await Campaign.findOne({
          _id: campaignId,
          businessId: req.user!.businessId,
        }).lean();
        if (!exists) throw new AppError('Selected campaign not found.', 404, 'CAMPAIGN_NOT_FOUND');
      }

      const analytics = await getAnalyticsSummary({
        businessId: req.user!.businessId!,
        campaignId,
      });

      const hasSufficientData =
        analytics.hasMetricData &&
        (analytics.kpis.totalImpressions > 0 ||
          analytics.kpis.totalClicks > 0 ||
          analytics.kpis.totalSpend > 0);

      if (!hasSufficientData) {
        const insufficientDoc = await AIRecommendation.create({
          businessId: req.user!.businessId,
          userId: req.user!.id,
          campaignId: campaignId || null,
          title: 'Insufficient Campaign Performance Data',
          summary:
            'MarketMate AI needs recorded campaign metrics (impressions, clicks, conversions, or spend) before generating performance conclusions.',
          dataSufficient: false,
          missingDataGuidance:
            'Please record at least one day of campaign impressions, clicks, conversions, or spend in Analytics or Campaign Details (manual entry or CSV import) and re-run this analysis.',
          strengths: [],
          weaknesses: [],
          underperformingPlatforms: [],
          audienceInsights: [],
          contentSuggestions: [],
          budgetOptimization: [],
          nextSteps: [
            'Create or select an active campaign in Campaign Planner.',
            'Log actual impressions, clicks, conversions, and spend in Analytics > Log Performance.',
            'Re-run AI Insights once at least 1 metric record is stored.',
          ],
          alternativeContent: [],
          futureCampaigns: [],
          dataSnapshot: analytics.kpis,
          isFallback: false,
        });

        return res.status(201).json({
          success: true,
          data: { recommendation: insufficientDoc },
        });
      }

      const campaignSummary = analytics.campaignComparison
        .map(
          (c) =>
            `- ${c.campaignName} (${c.status}): Budget ${business.currency} ${c.budget}, Spend ${business.currency} ${c.spend}, Impressions ${c.impressions}, Clicks ${c.clicks} (CTR ${c.ctr}%), Conversions ${c.conversions} (Conv Rate ${c.conversionRate}%)${c.revenue != null ? `, Revenue ${business.currency} ${c.revenue}` : ''}`
        )
        .join('\n');

      const metricsSummary = [
        `Total Campaigns: ${analytics.campaigns.total} (Active: ${analytics.campaigns.active}, Completed: ${analytics.campaigns.completed})`,
        `Impressions: ${analytics.kpis.totalImpressions}, Clicks: ${analytics.kpis.totalClicks}, CTR: ${analytics.kpis.ctr}%`,
        `Conversions: ${analytics.kpis.totalConversions}, Conversion Rate: ${analytics.kpis.conversionRate}%`,
        `Engagement: ${analytics.kpis.totalEngagement}, Spend: ${business.currency} ${analytics.kpis.totalSpend}`,
        analytics.kpis.hasRevenueData
          ? `Attributed Revenue: ${business.currency} ${analytics.kpis.totalRevenue}, ROAS: ${analytics.kpis.roas ?? 'N/A'}`
          : 'Revenue: Not yet recorded.',
      ].join('\n');

      const platformBreakdown = analytics.platformPerformance
        .map(
          (p) =>
            `- ${p.platform}: Impressions ${p.impressions}, Clicks ${p.clicks} (CTR ${p.ctr}%), Conversions ${p.conversions} (Conv Rate ${p.conversionRate}%), Spend ${business.currency} ${p.spend}`
        )
        .join('\n');

      await assertWithinAiQuota(req.user!.businessId!);

      const analysis = await getAIProvider().analyzeCampaignPerformance({
        businessName: business.name,
        businessCategory: business.category,
        currency: business.currency,
        campaignSummary,
        metricsSummary,
        platformBreakdown,
        hasSufficientData: true,
      });

      const recommendation = await AIRecommendation.create({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        campaignId: campaignId || null,
        title: analysis.title,
        summary: analysis.summary,
        dataSufficient: true,
        missingDataGuidance: '',
        strengths: analysis.strengths,
        weaknesses: analysis.weaknesses,
        underperformingPlatforms: analysis.underperformingPlatforms,
        audienceInsights: analysis.audienceInsights,
        contentSuggestions: analysis.contentSuggestions,
        budgetOptimization: analysis.budgetOptimization,
        nextSteps: analysis.nextSteps,
        alternativeContent: analysis.alternativeContent,
        futureCampaigns: analysis.futureCampaigns,
        dataSnapshot: {
          kpis: analytics.kpis,
          platformPerformance: analytics.platformPerformance,
        },
        isFallback: false,
      });

      await recordAiQuotaUsage(req.user!.businessId!);

      await logActivity({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        action: 'ai_insights_generated',
        entityType: 'AIRecommendation',
        entityId: String(recommendation._id),
        details: `Generated campaign performance analysis: "${recommendation.title}"`,
      });

      res.status(201).json({ success: true, data: { recommendation } });
    } catch (err) {
      next(err);
    }
  }
);

// Apply a recommended future campaign as a new Campaign draft
router.post('/:id/apply', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rec = await AIRecommendation.findOne({
      _id: req.params.id,
      businessId: req.user!.businessId,
    });
    if (!rec) throw new AppError('Recommendation not found.', 404, 'NOT_FOUND');

    const business = await Business.findById(req.user!.businessId).lean();
    if (!business) throw new AppError('Business not found.', 404, 'NOT_FOUND');

    const suggestionIndex = Number(req.body?.futureCampaignIndex ?? 0);
    const future = rec.futureCampaigns?.[suggestionIndex] || rec.futureCampaigns?.[0];

    const startDate = new Date();
    const endDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const draftCampaign = await Campaign.create({
      businessId: req.user!.businessId,
      userId: req.user!.id,
      name: future?.name || `Follow-up: ${rec.title}`,
      objective: future?.objective || 'Increase sales',
      campaignType: future?.campaignType || 'Seasonal promotion',
      targetAudience: business.targetAudience,
      platforms:
        future?.platforms && future.platforms.length > 0 ? future.platforms : ['Instagram'],
      budget: business.monthlyBudget > 0 ? Math.round(business.monthlyBudget * 0.5) : 100,
      startDate,
      endDate,
      tone: 'Friendly',
      additionalInstructions: future?.rationale || rec.summary,
      status: 'draft',
      managementMode: 'planned_in_marketmate',
      aiPlan: {
        strategy: future?.rationale || rec.summary,
        audienceRecommendation: rec.audienceInsights.join(' '),
        suggestedPlatforms: future?.platforms || ['Instagram'],
        contentIdeas: rec.alternativeContent.map(
          (c: { platform: string; headline: string; body: string; cta: string }) => ({
            platform: c.platform,
            hook: c.headline,
            caption: c.body,
            cta: c.cta,
          })
        ),
        postingSchedule: [],
        budgetAllocation: [],
        expectedKpis: [],
        cta: rec.alternativeContent[0]?.cta || 'Learn more today',
        executionSteps: rec.nextSteps,
      },
      isFallbackPlan: false,
    });

    rec.appliedCampaignId = draftCampaign._id;
    await rec.save();

    await logActivity({
      businessId: req.user!.businessId,
      userId: req.user!.id,
      action: 'recommendation_applied',
      entityType: 'Campaign',
      entityId: String(draftCampaign._id),
      details: `Created draft campaign "${draftCampaign.name}" from AI insights`,
    });

    res.status(201).json({
      success: true,
      data: { campaign: draftCampaign, recommendation: rec },
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await AIRecommendation.findOneAndDelete({
      _id: req.params.id,
      businessId: req.user!.businessId,
    }).lean();
    if (!deleted) throw new AppError('Recommendation not found.', 404, 'NOT_FOUND');
    res.json({ success: true, data: { message: 'Recommendation deleted.' } });
  } catch (err) {
    next(err);
  }
});

export default router;
