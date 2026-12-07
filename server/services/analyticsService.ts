import mongoose from 'mongoose';
import { Campaign } from '../models/Campaign.ts';
import { CampaignMetric } from '../models/CampaignMetric.ts';
import { ActivityLog } from '../models/ActivityLog.ts';

export interface AnalyticsFilters {
  businessId: string;
  startDate?: string;
  endDate?: string;
  campaignId?: string;
  platform?: string;
  productId?: string;
}

export async function getAnalyticsSummary(filters: AnalyticsFilters) {
  const bId = new mongoose.Types.ObjectId(filters.businessId);

  const campaignMatch: Record<string, unknown> = { businessId: bId };
  if (filters.campaignId && mongoose.Types.ObjectId.isValid(filters.campaignId)) {
    campaignMatch._id = new mongoose.Types.ObjectId(filters.campaignId);
  }
  if (filters.productId && mongoose.Types.ObjectId.isValid(filters.productId)) {
    campaignMatch.productId = new mongoose.Types.ObjectId(filters.productId);
  }
  if (filters.platform) {
    campaignMatch.platforms = filters.platform;
  }

  const campaigns = await Campaign.find(campaignMatch).lean();

  const statusCounts = {
    total: campaigns.length,
    active: campaigns.filter((c) => c.status === 'active').length,
    completed: campaigns.filter((c) => c.status === 'completed').length,
    paused: campaigns.filter((c) => c.status === 'paused').length,
    draft: campaigns.filter((c) => c.status === 'draft').length,
  };

  const metricMatch: Record<string, unknown> = { businessId: bId };
  if (filters.campaignId && mongoose.Types.ObjectId.isValid(filters.campaignId)) {
    metricMatch.campaignId = new mongoose.Types.ObjectId(filters.campaignId);
  }
  if (filters.productId && mongoose.Types.ObjectId.isValid(filters.productId)) {
    metricMatch.productId = new mongoose.Types.ObjectId(filters.productId);
  }
  if (filters.platform) {
    metricMatch.platform = filters.platform;
  }
  if (filters.startDate || filters.endDate) {
    const dateRange: Record<string, Date> = {};
    if (filters.startDate) dateRange.$gte = new Date(filters.startDate);
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      dateRange.$lte = end;
    }
    metricMatch.date = dateRange;
  }

  const [totalsAgg, timeSeriesAgg, platformAgg, campaignAgg, sourceAgg, recentActivities] =
    await Promise.all([
      CampaignMetric.aggregate([
        { $match: metricMatch },
        {
          $group: {
            _id: null,
            records: { $sum: 1 },
            impressions: { $sum: '$impressions' },
            clicks: { $sum: '$clicks' },
            conversions: { $sum: '$conversions' },
            engagement: { $sum: '$engagement' },
            spend: { $sum: '$spend' },
            revenueRecords: {
              $sum: { $cond: [{ $ne: ['$revenue', null] }, 1, 0] },
            },
            revenue: {
              $sum: { $ifNull: ['$revenue', 0] },
            },
          },
        },
      ]),
      CampaignMetric.aggregate([
        { $match: metricMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            impressions: { $sum: '$impressions' },
            clicks: { $sum: '$clicks' },
            conversions: { $sum: '$conversions' },
            engagement: { $sum: '$engagement' },
            spend: { $sum: '$spend' },
            revenue: { $sum: { $ifNull: ['$revenue', 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      CampaignMetric.aggregate([
        { $match: metricMatch },
        {
          $group: {
            _id: '$platform',
            impressions: { $sum: '$impressions' },
            clicks: { $sum: '$clicks' },
            conversions: { $sum: '$conversions' },
            engagement: { $sum: '$engagement' },
            spend: { $sum: '$spend' },
            revenue: { $sum: { $ifNull: ['$revenue', 0] } },
            records: { $sum: 1 },
          },
        },
        { $sort: { conversions: -1, clicks: -1 } },
      ]),
      CampaignMetric.aggregate([
        { $match: metricMatch },
        {
          $group: {
            _id: '$campaignId',
            impressions: { $sum: '$impressions' },
            clicks: { $sum: '$clicks' },
            conversions: { $sum: '$conversions' },
            engagement: { $sum: '$engagement' },
            spend: { $sum: '$spend' },
            revenue: { $sum: { $ifNull: ['$revenue', 0] } },
            records: { $sum: 1 },
          },
        },
        { $sort: { conversions: -1, clicks: -1 } },
      ]),
      CampaignMetric.aggregate([
        { $match: metricMatch },
        {
          $group: {
            _id: '$source',
            count: { $sum: 1 },
          },
        },
      ]),
      ActivityLog.find({ businessId: bId }).sort({ createdAt: -1 }).limit(12).lean(),
    ]);

  const totals = totalsAgg[0] || {
    records: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    engagement: 0,
    spend: 0,
    revenueRecords: 0,
    revenue: 0,
  };

  const ctr =
    totals.impressions > 0
      ? Number(((totals.clicks / totals.impressions) * 100).toFixed(2))
      : 0;
  const conversionRate =
    totals.clicks > 0 ? Number(((totals.conversions / totals.clicks) * 100).toFixed(2)) : 0;

  const hasRevenueData = totals.revenueRecords > 0;
  const roas =
    hasRevenueData && totals.spend > 0
      ? Number((totals.revenue / totals.spend).toFixed(2))
      : null;

  const campaignMap = new Map(campaigns.map((c) => [String(c._id), c]));

  const campaignComparison = campaignAgg.map((row) => {
    const camp = campaignMap.get(String(row._id));
    const rowCtr =
      row.impressions > 0 ? Number(((row.clicks / row.impressions) * 100).toFixed(2)) : 0;
    const rowConvRate =
      row.clicks > 0 ? Number(((row.conversions / row.clicks) * 100).toFixed(2)) : 0;
    return {
      campaignId: String(row._id),
      campaignName: camp?.name || 'Campaign',
      status: camp?.status || 'draft',
      budget: camp?.budget || 0,
      impressions: row.impressions,
      clicks: row.clicks,
      conversions: row.conversions,
      engagement: row.engagement,
      spend: Number(row.spend.toFixed(2)),
      revenue: hasRevenueData ? Number(row.revenue.toFixed(2)) : null,
      ctr: rowCtr,
      conversionRate: rowConvRate,
    };
  });

  const platformPerformance = platformAgg.map((row) => ({
    platform: row._id,
    impressions: row.impressions,
    clicks: row.clicks,
    conversions: row.conversions,
    engagement: row.engagement,
    spend: Number(row.spend.toFixed(2)),
    ctr: row.impressions > 0 ? Number(((row.clicks / row.impressions) * 100).toFixed(2)) : 0,
    conversionRate:
      row.clicks > 0 ? Number(((row.conversions / row.clicks) * 100).toFixed(2)) : 0,
  }));

  const bestPerformingCampaign =
    campaignComparison.length > 0 ? campaignComparison[0] : null;
  const bestPerformingPlatform =
    platformPerformance.length > 0 ? platformPerformance[0] : null;

  const timeSeries = timeSeriesAgg.map((row) => ({
    date: row._id,
    impressions: row.impressions,
    clicks: row.clicks,
    conversions: row.conversions,
    engagement: row.engagement,
    spend: Number(row.spend.toFixed(2)),
    ctr: row.impressions > 0 ? Number(((row.clicks / row.impressions) * 100).toFixed(2)) : 0,
  }));

  const sourceBreakdown = {
    manual: sourceAgg.find((s) => s._id === 'manual')?.count || 0,
    imported: sourceAgg.find((s) => s._id === 'imported')?.count || 0,
  };

  return {
    hasMetricData: totals.records > 0,
    campaigns: statusCounts,
    kpis: {
      totalImpressions: totals.impressions,
      totalClicks: totals.clicks,
      ctr,
      totalConversions: totals.conversions,
      conversionRate,
      totalEngagement: totals.engagement,
      totalSpend: Number(totals.spend.toFixed(2)),
      totalRevenue: hasRevenueData ? Number(totals.revenue.toFixed(2)) : null,
      hasRevenueData,
      roas,
    },
    bestPerformingCampaign,
    bestPerformingPlatform,
    timeSeries,
    platformPerformance,
    campaignComparison,
    sourceBreakdown,
    recentActivities,
  };
}
