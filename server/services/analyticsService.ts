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

interface StatusCounts {
  total: number;
  active: number;
  completed: number;
  paused: number;
  draft: number;
}

interface MetricAggRow {
  impressions: number;
  clicks: number;
  conversions: number;
  engagement: number;
  spend: number;
  revenue: number;
}

function toRate(numerator: number, denominator: number): number {
  return denominator > 0 ? Number(((numerator / denominator) * 100).toFixed(2)) : 0;
}

function buildCampaignMatch(businessId: mongoose.Types.ObjectId, filters: AnalyticsFilters) {
  const match: Record<string, unknown> = { businessId };
  if (filters.campaignId && mongoose.Types.ObjectId.isValid(filters.campaignId)) {
    match._id = new mongoose.Types.ObjectId(filters.campaignId);
  }
  if (filters.productId && mongoose.Types.ObjectId.isValid(filters.productId)) {
    match.productId = new mongoose.Types.ObjectId(filters.productId);
  }
  if (filters.platform) {
    match.platforms = filters.platform;
  }
  return match;
}

function buildMetricMatch(businessId: mongoose.Types.ObjectId, filters: AnalyticsFilters) {
  const match: Record<string, unknown> = { businessId };
  if (filters.campaignId && mongoose.Types.ObjectId.isValid(filters.campaignId)) {
    match.campaignId = new mongoose.Types.ObjectId(filters.campaignId);
  }
  if (filters.productId && mongoose.Types.ObjectId.isValid(filters.productId)) {
    match.productId = new mongoose.Types.ObjectId(filters.productId);
  }
  if (filters.platform) {
    match.platform = filters.platform;
  }
  if (filters.startDate || filters.endDate) {
    const dateRange: Record<string, Date> = {};
    if (filters.startDate) dateRange.$gte = new Date(filters.startDate);
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      dateRange.$lte = end;
    }
    match.date = dateRange;
  }
  return match;
}

function countCampaignStatuses(campaigns: Array<{ status?: string }>): StatusCounts {
  const counts: StatusCounts = {
    total: campaigns.length,
    active: 0,
    completed: 0,
    paused: 0,
    draft: 0,
  };
  for (const c of campaigns) {
    if (c.status === 'active') counts.active += 1;
    else if (c.status === 'completed') counts.completed += 1;
    else if (c.status === 'paused') counts.paused += 1;
    else if (c.status === 'draft') counts.draft += 1;
  }
  return counts;
}

function buildMetricGroupFields() {
  return {
    impressions: { $sum: '$impressions' },
    clicks: { $sum: '$clicks' },
    conversions: { $sum: '$conversions' },
    engagement: { $sum: '$engagement' },
    spend: { $sum: '$spend' },
    revenue: { $sum: { $ifNull: ['$revenue', 0] } },
  };
}

function formatCampaignComparison(
  campaignAgg: Array<MetricAggRow & { _id: unknown }>,
  campaignMap: Map<string, { name?: string; status?: string; budget?: number }>,
  hasRevenueData: boolean
) {
  return campaignAgg.map((row) => {
    const id = String(row._id);
    const camp = campaignMap.get(id);
    return {
      campaignId: id,
      campaignName: camp?.name || 'Campaign',
      status: camp?.status || 'draft',
      budget: camp?.budget || 0,
      impressions: row.impressions,
      clicks: row.clicks,
      conversions: row.conversions,
      engagement: row.engagement,
      spend: Number(row.spend.toFixed(2)),
      revenue: hasRevenueData ? Number(row.revenue.toFixed(2)) : null,
      ctr: toRate(row.clicks, row.impressions),
      conversionRate: toRate(row.conversions, row.clicks),
    };
  });
}

function formatPlatformPerformance(platformAgg: Array<MetricAggRow & { _id: string }>) {
  return platformAgg.map((row) => ({
    platform: row._id,
    impressions: row.impressions,
    clicks: row.clicks,
    conversions: row.conversions,
    engagement: row.engagement,
    spend: Number(row.spend.toFixed(2)),
    ctr: toRate(row.clicks, row.impressions),
    conversionRate: toRate(row.conversions, row.clicks),
  }));
}

function formatTimeSeries(timeSeriesAgg: Array<MetricAggRow & { _id: string }>) {
  return timeSeriesAgg.map((row) => ({
    date: row._id,
    impressions: row.impressions,
    clicks: row.clicks,
    conversions: row.conversions,
    engagement: row.engagement,
    spend: Number(row.spend.toFixed(2)),
    ctr: toRate(row.clicks, row.impressions),
  }));
}

function buildSourceBreakdown(sourceAgg: Array<{ _id: string; count: number }>) {
  const sourceMap = new Map(sourceAgg.map((s) => [s._id, s.count]));
  return {
    manual: sourceMap.get('manual') || 0,
    imported: sourceMap.get('imported') || 0,
  };
}

export async function getAnalyticsSummary(filters: AnalyticsFilters) {
  const bId = new mongoose.Types.ObjectId(filters.businessId);
  const campaignMatch = buildCampaignMatch(bId, filters);
  const metricMatch = buildMetricMatch(bId, filters);
  const groupFields = buildMetricGroupFields();

  const [campaigns, metricFacets, recentActivities] = await Promise.all([
    Campaign.find(campaignMatch).select('_id name status budget').lean(),
    CampaignMetric.aggregate([
      { $match: metricMatch },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                records: { $sum: 1 },
                ...groupFields,
                revenueRecords: { $sum: { $cond: [{ $ne: ['$revenue', null] }, 1, 0] } },
              },
            },
          ],
          timeSeries: [
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
                ...groupFields,
              },
            },
            { $sort: { _id: 1 } },
          ],
          platform: [
            { $group: { _id: '$platform', ...groupFields, records: { $sum: 1 } } },
            { $sort: { conversions: -1, clicks: -1 } },
          ],
          campaign: [
            { $group: { _id: '$campaignId', ...groupFields, records: { $sum: 1 } } },
            { $sort: { conversions: -1, clicks: -1 } },
          ],
          source: [{ $group: { _id: '$source', count: { $sum: 1 } } }],
        },
      },
    ]),
    ActivityLog.find({ businessId: bId }).sort({ createdAt: -1 }).limit(12).lean(),
  ]);

  const facet = metricFacets[0] || {
    totals: [],
    timeSeries: [],
    platform: [],
    campaign: [],
    source: [],
  };

  const totals = facet.totals[0] || {
    records: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    engagement: 0,
    spend: 0,
    revenueRecords: 0,
    revenue: 0,
  };

  const hasRevenueData = totals.revenueRecords > 0;
  const roas =
    hasRevenueData && totals.spend > 0
      ? Number((totals.revenue / totals.spend).toFixed(2))
      : null;

  const campaignMap = new Map(campaigns.map((c) => [String(c._id), c]));
  const campaignComparison = formatCampaignComparison(facet.campaign, campaignMap, hasRevenueData);
  const platformPerformance = formatPlatformPerformance(facet.platform);

  return {
    hasMetricData: totals.records > 0,
    campaigns: countCampaignStatuses(campaigns),
    kpis: {
      totalImpressions: totals.impressions,
      totalClicks: totals.clicks,
      ctr: toRate(totals.clicks, totals.impressions),
      totalConversions: totals.conversions,
      conversionRate: toRate(totals.conversions, totals.clicks),
      totalEngagement: totals.engagement,
      totalSpend: Number(totals.spend.toFixed(2)),
      totalRevenue: hasRevenueData ? Number(totals.revenue.toFixed(2)) : null,
      hasRevenueData,
      roas,
    },
    bestPerformingCampaign: campaignComparison[0] ?? null,
    bestPerformingPlatform: platformPerformance[0] ?? null,
    timeSeries: formatTimeSeries(facet.timeSeries),
    platformPerformance,
    campaignComparison,
    sourceBreakdown: buildSourceBreakdown(facet.source),
    recentActivities,
  };
}
