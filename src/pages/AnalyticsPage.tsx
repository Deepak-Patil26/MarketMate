import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, Upload, BarChart3, X } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { AnimatedCount, EASE_OUT_EXPO, RevealBlock } from '../components/MotionPrimitives.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

interface AnalyticsSummary {
  hasMetricData: boolean;
  campaigns: { total: number; active: number; completed: number; paused: number; draft: number };
  kpis: {
    totalImpressions: number;
    totalClicks: number;
    ctr: number;
    totalConversions: number;
    conversionRate: number;
    totalEngagement: number;
    totalSpend: number;
    totalRevenue: number | null;
    hasRevenueData: boolean;
    roas: number | null;
  };
  bestPerformingCampaign: { campaignName: string; conversions: number; ctr: number } | null;
  bestPerformingPlatform: { platform: string; conversions: number; ctr: number } | null;
  timeSeries: Array<{
    date: string;
    impressions: number;
    clicks: number;
    conversions: number;
    spend: number;
  }>;
  platformPerformance: Array<{
    platform: string;
    impressions: number;
    clicks: number;
    conversions: number;
    spend: number;
    ctr: number;
  }>;
  campaignComparison: Array<{
    campaignId: string;
    campaignName: string;
    budget: number;
    spend: number;
    impressions: number;
    clicks: number;
    conversions: number;
  }>;
  sourceBreakdown: { manual: number; imported: number };
  recentActivities: Array<{ _id: string; details: string; createdAt: string }>;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E4DFD6',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#171717',
  boxShadow: '0 8px 24px rgba(23, 23, 23, 0.08)',
};

export default function AnalyticsPage() {
  const { business } = useAuth();
  const { showToast } = useToast();

  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [campaigns, setCampaigns] = useState<
    Array<{ _id: string; name: string; platforms: string[] }>
  >([]);
  const [products, setProducts] = useState<Array<{ _id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [campaignId, setCampaignId] = useState('');
  const [platform, setPlatform] = useState('');
  const [productId, setProductId] = useState('');

  // Log metric modal
  const [logOpen, setLogOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [mCampaignId, setMCampaignId] = useState('');
  const [mPlatform, setMPlatform] = useState('Instagram');
  const [mDate, setMDate] = useState(new Date().toISOString().slice(0, 10));
  const [mImpressions, setMImpressions] = useState('1200');
  const [mClicks, setMClicks] = useState('64');
  const [mConversions, setMConversions] = useState('9');
  const [mEngagement, setMEngagement] = useState('110');
  const [mSpend, setMSpend] = useState('40');
  const [mRevenue, setMRevenue] = useState('');
  const [savingMetric, setSavingMetric] = useState(false);

  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, campRes, prodRes] = await Promise.all([
        apiClient.get('/analytics/summary', {
          params: {
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            campaignId: campaignId || undefined,
            platform: platform || undefined,
            productId: productId || undefined,
          },
        }),
        apiClient.get('/campaigns'),
        apiClient.get('/products?limit=50'),
      ]);

      setSummary(sumRes.data.data);
      const camps = campRes.data.data.items || [];
      setCampaigns(camps);
      setProducts(prodRes.data.data.items || []);
      if (camps.length > 0 && !mCampaignId) setMCampaignId(camps[0]._id);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, campaignId, platform, productId, showToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    if (!logOpen && !csvOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (csvOpen) setCsvOpen(false);
        else if (logOpen) setLogOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [logOpen, csvOpen]);

  const handleLogMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMetric(true);
    try {
      await apiClient.post('/analytics/metrics', {
        campaignId: mCampaignId,
        platform: mPlatform,
        date: mDate,
        impressions: Number(mImpressions),
        clicks: Number(mClicks),
        conversions: Number(mConversions),
        engagement: Number(mEngagement),
        spend: Number(mSpend),
        revenue: mRevenue !== '' ? Number(mRevenue) : null,
        source: 'manual',
      });
      showToast('Campaign metric recorded.', 'success');
      setLogOpen(false);
      loadAnalytics();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSavingMetric(false);
    }
  };

  const handleImportCsv = async () => {
    if (!mCampaignId || !csvText.trim()) return;
    setImportingCsv(true);
    try {
      const res = await apiClient.post('/analytics/import-csv', {
        campaignId: mCampaignId,
        csvText,
      });
      showToast(`Imported ${res.data.data.importedCount} performance row(s).`, 'success');
      setCsvOpen(false);
      setCsvText('');
      loadAnalytics();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setImportingCsv(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-[#E4DFD6] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171717]">Analytics</h1>
          <p className="text-sm text-[#52504C] mt-1">
            Aggregated strictly from stored campaign metrics. Manual entries and CSV imports are attributed separately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCsvOpen(true)}
            disabled={campaigns.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#171717] bg-white border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF] disabled:opacity-50 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[#52504C]" />
            <span>Import CSV Metrics</span>
          </button>
          <button
            type="button"
            onClick={() => setLogOpen(true)}
            disabled={campaigns.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg disabled:opacity-50 whitespace-nowrap shadow-[0_6px_16px_rgba(49,91,219,0.2)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Metrics</span>
          </button>
        </div>
      </div>

      {/* Inline Filters */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="mm-input"
          aria-label="Start date"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="mm-input"
          aria-label="End date"
        />
        <select
          value={campaignId}
          onChange={(e) => setCampaignId(e.target.value)}
          className="mm-input"
        >
          <option value="">All Campaigns</option>
          {campaigns.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          className="mm-input"
        >
          <option value="">All Platforms</option>
          <option value="Instagram">Instagram</option>
          <option value="Facebook">Facebook</option>
          <option value="WhatsApp">WhatsApp</option>
          <option value="LinkedIn">LinkedIn</option>
          <option value="X">X</option>
          <option value="Google Business Profile">Google Business Profile</option>
        </select>
        <select
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="mm-input"
        >
          <option value="">All Products</option>
          {products.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-72 bg-white border border-[#E4DFD6] rounded-xl animate-pulse" />
      ) : !summary?.hasMetricData ? (
        <div className="bg-white border border-[#E4DFD6] rounded-xl p-12 text-center space-y-3">
          <BarChart3 className="w-7 h-7 text-[#76726A] mx-auto" />
          <h2 className="text-base font-bold text-[#171717]">
            No recorded campaign performance data yet
          </h2>
          <p className="text-sm text-[#52504C] max-w-lg mx-auto">
            MarketMate never fabricates analytics numbers. Plan a campaign first, then click{' '}
            <span className="font-semibold text-[#171717]">Log Metrics</span> or{' '}
            <span className="font-semibold text-[#171717]">Import CSV Metrics</span> to inspect real trends.
          </p>
          {campaigns.length > 0 && (
            <button
              type="button"
              onClick={() => setLogOpen(true)}
              className="px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] text-white text-xs font-semibold rounded-lg"
            >
              Log First Metric Entry
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Source Attribution Line */}
          <div className="text-xs text-[#52504C] flex flex-wrap items-center justify-between gap-2 bg-[#ECE8DF]/75 border border-[#E4DFD6] rounded-xl px-4 py-2.5">
            <span>
              Provenance:{' '}
              <strong className="font-mono text-[#171717] tabular-nums">
                {summary.sourceBreakdown.manual}
              </strong>{' '}
              manual entry ·{' '}
              <strong className="font-mono text-[#171717] tabular-nums">
                {summary.sourceBreakdown.imported}
              </strong>{' '}
              CSV imported
            </span>
            <span className="font-mono tabular-nums">
              {summary.campaigns.total} campaigns ({summary.campaigns.active} active,{' '}
              {summary.campaigns.completed} completed)
            </span>
          </div>

          {/* Unified Inline KPI Summary Strip */}
          <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4DFD6]">
              <div className="p-5">
                <p className="text-xs text-[#76726A]">Total Impressions</p>
                <p className="text-2xl font-bold text-[#171717] tabular-nums mt-1">
                  <AnimatedCount value={summary.kpis.totalImpressions} />
                </p>
                <p className="text-xs text-[#52504C] mt-1 tabular-nums">
                  {summary.kpis.totalEngagement.toLocaleString()} engagements
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-[#76726A]">Clicks & CTR</p>
                <p className="text-2xl font-bold text-[#171717] tabular-nums mt-1">
                  <AnimatedCount value={summary.kpis.totalClicks} />
                </p>
                <p className="text-xs font-mono text-[#315BDB] font-semibold mt-1 tabular-nums">
                  {summary.kpis.ctr}% click-through rate
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-[#76726A]">Conversions</p>
                <p className="text-2xl font-bold text-[#171717] tabular-nums mt-1">
                  <AnimatedCount value={summary.kpis.totalConversions} />
                </p>
                <p className="text-xs font-mono text-[#315BDB] font-semibold mt-1 tabular-nums">
                  {summary.kpis.conversionRate}% conversion rate
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-[#76726A]">Recorded Spend & ROAS</p>
                <p className="text-2xl font-bold text-[#171717] tabular-nums mt-1">
                  {business?.currency}{' '}
                  <AnimatedCount value={summary.kpis.totalSpend} decimals={2} />
                </p>
                <p className="text-xs text-[#52504C] mt-1 tabular-nums">
                  {summary.kpis.hasRevenueData
                    ? `Rev: ${business?.currency} ${summary.kpis.totalRevenue?.toFixed(2)} · ROAS ${summary.kpis.roas ?? 'N/A'}x`
                    : 'Revenue not logged (ROAS omitted)'}
                </p>
              </div>
            </div>

            {/* Best Performers Footer Row */}
            <div className="border-t border-[#E4DFD6] bg-[#F5F2EB]/60 grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#E4DFD6]">
              <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#76726A]">
                    Top Campaign
                  </p>
                  <p className="text-sm font-bold text-[#171717] mt-0.5">
                    {summary.bestPerformingCampaign?.campaignName || '—'}
                  </p>
                </div>
                {summary.bestPerformingCampaign && (
                  <p className="text-xs font-mono text-[#315BDB] font-semibold tabular-nums shrink-0">
                    {summary.bestPerformingCampaign.conversions} conv ·{' '}
                    {summary.bestPerformingCampaign.ctr}% CTR
                  </p>
                )}
              </div>

              <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#76726A]">
                    Top Channel
                  </p>
                  <p className="text-sm font-bold text-[#171717] mt-0.5">
                    {summary.bestPerformingPlatform?.platform || '—'}
                  </p>
                </div>
                {summary.bestPerformingPlatform && (
                  <p className="text-xs font-mono text-[#315BDB] font-semibold tabular-nums shrink-0">
                    {summary.bestPerformingPlatform.conversions} conv ·{' '}
                    {summary.bestPerformingPlatform.ctr}% CTR
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Roomy Recharts Grid (Cobalt, Ink/Graphite, Muted Orange, Soft Lavender) */}
          <div className="grid lg:grid-cols-2 gap-6">
            <RevealBlock
              direction="up"
              className="bg-white border border-[#E4DFD6] rounded-xl p-6 space-y-4"
            >
              <div>
                <h2 className="text-sm font-bold text-[#171717]">
                  Reach & Traffic Over Time
                </h2>
                <p className="text-xs text-[#76726A]">Daily impressions vs recorded clicks</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={summary.timeSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD6" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#76726A' }} stroke="#E4DFD6" />
                    <YAxis tick={{ fontSize: 11, fill: '#76726A' }} stroke="#E4DFD6" />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area
                      type="monotone"
                      dataKey="impressions"
                      stroke="#292929"
                      fill="#ECE8DF"
                      strokeWidth={2}
                      name="Impressions"
                    />
                    <Area
                      type="monotone"
                      dataKey="clicks"
                      stroke="#315BDB"
                      fill="#DCD7F5"
                      strokeWidth={2.2}
                      name="Clicks"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </RevealBlock>

            <RevealBlock
              direction="up"
              delay={0.08}
              className="bg-white border border-[#E4DFD6] rounded-xl p-6 space-y-4"
            >
              <div>
                <h2 className="text-sm font-bold text-[#171717]">
                  Conversion & Spend Trajectory
                </h2>
                <p className="text-xs text-[#76726A]">Conversions alongside recorded spend</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={summary.timeSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD6" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#76726A' }} stroke="#E4DFD6" />
                    <YAxis tick={{ fontSize: 11, fill: '#76726A' }} stroke="#E4DFD6" />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="conversions"
                      stroke="#315BDB"
                      strokeWidth={2.4}
                      dot={{ r: 3.5, fill: '#315BDB' }}
                      name="Conversions"
                    />
                    <Line
                      type="monotone"
                      dataKey="spend"
                      stroke="#E78B58"
                      strokeWidth={2.2}
                      dot={{ r: 3.5, fill: '#E78B58' }}
                      name={`Spend (${business?.currency})`}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </RevealBlock>

            <RevealBlock
              direction="up"
              delay={0.04}
              className="bg-white border border-[#E4DFD6] rounded-xl p-6 space-y-4"
            >
              <div>
                <h2 className="text-sm font-bold text-[#171717]">Channel Breakdown</h2>
                <p className="text-xs text-[#76726A]">Clicks and conversions by platform</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.platformPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD6" vertical={false} />
                    <XAxis
                      dataKey="platform"
                      tick={{ fontSize: 11, fill: '#76726A' }}
                      stroke="#E4DFD6"
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#76726A' }} stroke="#E4DFD6" />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="clicks" fill="#292929" name="Clicks" radius={[4, 4, 0, 0]} />
                    <Bar
                      dataKey="conversions"
                      fill="#315BDB"
                      name="Conversions"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </RevealBlock>

            <RevealBlock
              direction="up"
              delay={0.12}
              className="bg-white border border-[#E4DFD6] rounded-xl p-6 space-y-4"
            >
              <div>
                <h2 className="text-sm font-bold text-[#171717]">
                  Campaign Budget vs Recorded Spend
                </h2>
                <p className="text-xs text-[#76726A]">Planned allocation compared with logged spend</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.campaignComparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD6" vertical={false} />
                    <XAxis
                      dataKey="campaignName"
                      tick={{ fontSize: 11, fill: '#76726A' }}
                      stroke="#E4DFD6"
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#76726A' }} stroke="#E4DFD6" />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      dataKey="budget"
                      fill="#A7A29A"
                      name={`Planned Budget (${business?.currency})`}
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="spend"
                      fill="#315BDB"
                      name={`Recorded Spend (${business?.currency})`}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </RevealBlock>
          </div>
        </div>
      )}

      {/* Log Metric Modal */}
      <AnimatePresence>
        {logOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-[#171717]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="log-metrics-modal-title"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="bg-white border border-[#E4DFD6] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD6]">
                <h2 id="log-metrics-modal-title" className="text-lg font-bold text-[#171717]">
                  Log Campaign Metrics
                </h2>
                <button
                  type="button"
                  onClick={() => setLogOpen(false)}
                  className="text-[#76726A] hover:text-[#171717]"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleLogMetric} className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Campaign</label>
                  <select
                    value={mCampaignId}
                    onChange={(e) => setMCampaignId(e.target.value)}
                    className="mm-input"
                  >
                    {campaigns.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#171717]">Platform</label>
                    <select
                      value={mPlatform}
                      onChange={(e) => setMPlatform(e.target.value)}
                      className="mm-input"
                    >
                      <option value="Instagram">Instagram</option>
                      <option value="Facebook">Facebook</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="LinkedIn">LinkedIn</option>
                      <option value="X">X</option>
                      <option value="Google Business Profile">Google Business Profile</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#171717]">Date</label>
                    <input
                      type="date"
                      value={mDate}
                      onChange={(e) => setMDate(e.target.value)}
                      className="mm-input"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#171717]">Impressions</label>
                    <input
                      type="number"
                      min={0}
                      value={mImpressions}
                      onChange={(e) => setMImpressions(e.target.value)}
                      className="mm-input tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#171717]">Clicks</label>
                    <input
                      type="number"
                      min={0}
                      value={mClicks}
                      onChange={(e) => setMClicks(e.target.value)}
                      className="mm-input tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#171717]">Conversions</label>
                    <input
                      type="number"
                      min={0}
                      value={mConversions}
                      onChange={(e) => setMConversions(e.target.value)}
                      className="mm-input tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#171717]">Engagement</label>
                    <input
                      type="number"
                      min={0}
                      value={mEngagement}
                      onChange={(e) => setMEngagement(e.target.value)}
                      className="mm-input tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#171717]">
                      Spend ({business?.currency})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={mSpend}
                      onChange={(e) => setMSpend(e.target.value)}
                      className="mm-input tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#171717]">
                      Revenue (optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={mRevenue}
                      onChange={(e) => setMRevenue(e.target.value)}
                      placeholder="Leave blank if unknown"
                      className="mm-input tabular-nums"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-[#E4DFD6]">
                  <button
                    type="button"
                    onClick={() => setLogOpen(false)}
                    className="px-4 py-2 text-xs font-medium text-[#52504C] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingMetric}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg"
                  >
                    {savingMetric ? 'Saving...' : 'Save Metric'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CSV Metrics Import Modal */}
      <AnimatePresence>
        {csvOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-[#171717]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="csv-metrics-modal-title"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="bg-white border border-[#E4DFD6] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD6]">
                <h2 id="csv-metrics-modal-title" className="text-lg font-bold text-[#171717]">
                  Import Campaign Metrics CSV
                </h2>
                <button
                  type="button"
                  onClick={() => setCsvOpen(false)}
                  className="text-[#76726A] hover:text-[#171717]"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <select
                value={mCampaignId}
                onChange={(e) => setMCampaignId(e.target.value)}
                className="mm-input"
              >
                {campaigns.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  setCsvText(
                    'platform,date,impressions,clicks,conversions,engagement,spend,revenue\nInstagram,2026-12-01,1500,82,11,140,35,275\nWhatsApp,2026-12-02,420,95,18,160,15,410'
                  )
                }
                className="text-xs font-semibold text-[#315BDB] hover:underline"
              >
                Load sample metrics CSV
              </button>
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="mm-input font-mono text-xs"
                placeholder="platform,date,impressions,clicks,conversions,engagement,spend,revenue"
              />
              <div className="flex justify-end gap-2 pt-3 border-t border-[#E4DFD6]">
                <button
                  type="button"
                  onClick={() => setCsvOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#52504C] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleImportCsv}
                  disabled={importingCsv || !csvText.trim()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-50 rounded-lg"
                >
                  {importingCsv ? 'Importing...' : 'Import Metrics'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
