import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Wand2,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Sparkles,
  Plus,
} from 'lucide-react';
import { apiClient } from '../api/client.ts';
import { AnimatedCount } from '../components/MotionPrimitives.tsx';
import { useAuth } from '../context/AuthContext.tsx';

interface OverviewData {
  analytics: {
    hasMetricData: boolean;
    campaigns: { total: number; active: number; completed: number; draft: number };
    kpis: {
      totalImpressions: number;
      totalClicks: number;
      ctr: number;
      totalConversions: number;
      totalSpend: number;
    };
    recentActivities: Array<{
      _id: string;
      action: string;
      details: string;
      createdAt: string;
    }>;
  };
  campaigns: Array<{
    _id: string;
    name: string;
    status: string;
    objective: string;
    platforms: string[];
    startDate: string;
    endDate: string;
    budget: number;
  }>;
  totalCustomers: number;
  totalProducts: number;
  latestRecommendation: {
    _id: string;
    title: string;
    summary: string;
    nextSteps: string[];
  } | null;
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function OverviewPage() {
  const { user, business, subscription } = useAuth();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [analyticsRes, campaignsRes, customersRes, productsRes, insightsRes] =
          await Promise.all([
            apiClient.get('/analytics/summary'),
            apiClient.get('/campaigns'),
            apiClient.get('/customers?limit=1'),
            apiClient.get('/products?limit=1'),
            apiClient.get('/insights'),
          ]);

        if (!active) return;
        setData({
          analytics: analyticsRes.data.data,
          campaigns: campaignsRes.data.data.items || [],
          totalCustomers: customersRes.data.data.pagination?.total || 0,
          totalProducts: productsRes.data.data.pagination?.total || 0,
          latestRecommendation: insightsRes.data.data.items?.[0] || null,
        });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const prioritizedCampaigns = useMemo(() => {
    const campaigns = data?.campaigns || [];
    const now = Date.now();
    const active: typeof campaigns = [];
    const upcoming: typeof campaigns = [];
    for (const c of campaigns) {
      if (c.status === 'active') {
        active.push(c);
      } else if (c.status === 'draft' || new Date(c.startDate).getTime() > now) {
        upcoming.push(c);
      }
    }
    return [...active, ...upcoming].slice(0, 6);
  }, [data?.campaigns]);

  const checklist = useMemo(
    () => [
      {
        label: 'Add products or services to your catalog',
        done: (data?.totalProducts ?? 0) > 0,
        to: '/dashboard/products',
        meta: data ? `${data.totalProducts} listed` : '',
      },
      {
        label: 'Import or record customer contacts',
        done: (data?.totalCustomers ?? 0) > 0,
        to: '/dashboard/customers',
        meta: data ? `${data.totalCustomers} contacts` : '',
      },
      {
        label: 'Plan your first marketing campaign',
        done: (data?.analytics.campaigns.total ?? 0) > 0,
        to: '/dashboard/campaigns',
        meta: data ? `${data.analytics.campaigns.total} total` : '',
      },
      {
        label: 'Record campaign performance metrics',
        done: Boolean(data?.analytics.hasMetricData),
        to: '/dashboard/analytics',
        meta: data?.analytics.hasMetricData ? 'Live data tracked' : 'Not logged yet',
      },
      {
        label: 'Run AI Insights diagnostic report',
        done: Boolean(data?.latestRecommendation),
        to: '/dashboard/insights',
        meta: data?.latestRecommendation ? 'Report ready' : 'Pending',
      },
    ],
    [data]
  );

  const completedSteps = useMemo(
    () => checklist.reduce((count, item) => count + (item.done ? 1 : 0), 0),
    [checklist]
  );
  const greeting = useMemo(() => getTimeGreeting(), []);

  return (
    <div className="space-y-8">
      {/* Header Command Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DFD6]">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#315BDB]">
            {business?.category} · {business?.location}
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#171717]">
            {greeting}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-[#52504C] max-w-2xl">
            {business?.description ||
              'Your daily workspace for catalog management, customer segmentation, and campaign execution.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/dashboard/campaigns"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D6D0C4] bg-white hover:bg-[#ECE8DF] text-xs font-semibold text-[#171717] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#52504C]" />
            <span>New Campaign</span>
          </Link>
          <Link
            to="/dashboard/content-studio"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shadow-[0_6px_16px_rgba(49,91,219,0.2)]"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Open Content Studio</span>
          </Link>
        </div>
      </div>

      {/* Unified Inline Performance Strip */}
      <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden shadow-[0_2px_8px_rgba(23,23,23,0.03)]">
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4DFD6]">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-5 space-y-2.5">
                <div className="h-3 w-24 bg-[#ECE8DF] rounded animate-pulse" />
                <div className="h-7 w-16 bg-[#ECE8DF] rounded animate-pulse" />
                <div className="h-3 w-28 bg-[#ECE8DF] rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4DFD6]">
            <Link
              to="/dashboard/campaigns"
              className="p-5 hover:bg-[#F5F2EB]/60 transition-colors block"
            >
              <p className="text-xs font-medium text-[#76726A]">Active Campaigns</p>
              <p className="text-2xl font-bold text-[#171717] mt-1.5 tabular-nums">
                <AnimatedCount value={data?.analytics.campaigns.active ?? 0} />
              </p>
              <p className="text-xs text-[#52504C] mt-1 tabular-nums">
                {data?.analytics.campaigns.total ?? 0} total planned ·{' '}
                {data?.analytics.campaigns.draft ?? 0} draft
              </p>
            </Link>

            <Link
              to="/dashboard/analytics"
              className="p-5 hover:bg-[#F5F2EB]/60 transition-colors block"
            >
              <p className="text-xs font-medium text-[#76726A]">Recorded Clicks</p>
              <p className="text-2xl font-bold text-[#171717] mt-1.5 tabular-nums">
                <AnimatedCount value={data?.analytics.kpis.totalClicks ?? 0} />
              </p>
              <p className="text-xs text-[#52504C] mt-1 tabular-nums">
                {data?.analytics.hasMetricData
                  ? `${data.analytics.kpis.ctr}% CTR · ${data.analytics.kpis.totalConversions} conv.`
                  : 'No campaign metrics logged yet'}
              </p>
            </Link>

            <Link
              to="/dashboard/customers"
              className="p-5 hover:bg-[#F5F2EB]/60 transition-colors block"
            >
              <p className="text-xs font-medium text-[#76726A]">Customer Directory</p>
              <p className="text-2xl font-bold text-[#171717] mt-1.5 tabular-nums">
                <AnimatedCount value={data?.totalCustomers ?? 0} />
              </p>
              <p className="text-xs text-[#52504C] mt-1">
                Classified via rule-based segments
              </p>
            </Link>

            <Link
              to="/dashboard/products"
              className="p-5 hover:bg-[#F5F2EB]/60 transition-colors block"
            >
              <p className="text-xs font-medium text-[#76726A]">Catalog & Credits</p>
              <p className="text-2xl font-bold text-[#171717] mt-1.5 tabular-nums">
                <AnimatedCount value={data?.totalProducts ?? 0} />{' '}
                <span className="text-sm font-normal text-[#76726A]">items</span>
              </p>
              <p className="text-xs text-[#315BDB] mt-1 font-mono tabular-nums">
                {subscription
                  ? `${subscription.aiGenerationsUsed}/${subscription.monthlyAiLimit} AI credits used`
                  : 'Ready for promotion'}
              </p>
            </Link>
          </div>
        )}
      </div>

      {/* Main Editorial Workspace Grid */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left 8 Columns: Campaign Ledger + AI Brief */}
        <div className="lg:col-span-8 space-y-8">
          {/* Campaign Ledger */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#171717]">Campaign Activity</h2>
                <p className="text-xs text-[#76726A]">
                  Active and upcoming schedules managed in MarketMate
                </p>
              </div>
              <Link
                to="/dashboard/campaigns"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#315BDB] hover:underline"
              >
                <span>Open Planner</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
              {loading ? (
                <div className="p-6 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-10 bg-[#ECE8DF] rounded animate-pulse" />
                  ))}
                </div>
              ) : prioritizedCampaigns.length === 0 ? (
                <div className="p-8 text-center space-y-2.5">
                  <p className="text-sm font-semibold text-[#171717]">No active or draft campaigns</p>
                  <p className="text-xs text-[#76726A] max-w-md mx-auto">
                    Create a campaign plan to organize channels, budget splits, and weekly posting schedules.
                  </p>
                  <div className="pt-1">
                    <Link
                      to="/dashboard/campaigns"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg"
                    >
                      Plan First Campaign
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[540px]">
                    <thead>
                      <tr className="border-b border-[#E4DFD6] bg-[#F5F2EB]/70 text-[11px] font-semibold uppercase tracking-wider text-[#76726A]">
                        <th className="py-2.5 px-4">Campaign</th>
                        <th className="py-2.5 px-4">Channels</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4 text-right">Budget</th>
                        <th className="py-2.5 px-4 text-right">Window</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE8DF] text-sm">
                      {prioritizedCampaigns.map((camp) => (
                        <tr key={camp._id} className="hover:bg-[#F5F2EB]/55 transition-colors">
                          <td className="py-3 px-4">
                            <Link
                              to="/dashboard/campaigns"
                              className="font-semibold text-[#171717] hover:text-[#315BDB] block truncate max-w-[220px]"
                            >
                              {camp.name}
                            </Link>
                            <span className="text-xs text-[#76726A] truncate block">
                              {camp.objective}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#52504C]">
                            {camp.platforms.slice(0, 2).join(', ')}
                            {camp.platforms.length > 2 ? ` +${camp.platforms.length - 2}` : ''}
                          </td>
                          <td className="py-3 px-4 text-xs capitalize">
                            <span
                              className={
                                camp.status === 'active'
                                  ? 'text-[#315BDB] font-semibold'
                                  : 'text-[#52504C] font-medium'
                              }
                            >
                              {camp.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs text-[#171717] tabular-nums">
                            {business?.currency} {camp.budget.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs text-[#76726A] tabular-nums">
                            {new Date(camp.startDate).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* Editorial AI Guidance Brief */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#315BDB]" />
                <h2 className="text-base font-bold text-[#171717]">Latest AI Brief</h2>
              </div>
              <Link
                to="/dashboard/insights"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#315BDB] hover:underline"
              >
                <span>Open AI Insights</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white border border-[#E4DFD6] rounded-xl p-6"
            >
              {data?.latestRecommendation ? (
                <div className="space-y-3">
                  <h3 className="text-base font-bold text-[#171717]">
                    {data.latestRecommendation.title}
                  </h3>
                  <p className="text-sm text-[#52504C] leading-relaxed">
                    {data.latestRecommendation.summary}
                  </p>
                  {data.latestRecommendation.nextSteps?.length > 0 && (
                    <div className="pt-3 border-t border-[#E4DFD6] space-y-1.5">
                      <p className="text-xs font-semibold text-[#76726A] uppercase tracking-wider">
                        Recommended Next Steps
                      </p>
                      <ul className="space-y-1 text-sm text-[#171717]">
                        {data.latestRecommendation.nextSteps.slice(0, 3).map((step, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-mono text-xs text-[#315BDB] font-semibold mt-0.5">
                              0{idx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#171717]">
                      No diagnostic brief generated yet
                    </p>
                    <p className="text-xs text-[#76726A] max-w-lg">
                      Add products and record campaign metrics first so Gemini can ground its analysis in your actual performance numbers.
                    </p>
                  </div>
                  <Link
                    to="/dashboard/insights"
                    className="px-3.5 py-2 border border-[#D6D0C4] hover:bg-[#ECE8DF] text-xs font-semibold text-[#171717] rounded-lg whitespace-nowrap self-start sm:self-center"
                  >
                    Run Diagnostics
                  </Link>
                </div>
              )}
            </motion.div>
          </section>
        </div>

        {/* Right 4 Columns: Setup / Action Checklist + Recent Activity */}
        <div className="lg:col-span-4 space-y-8">
          {/* Dynamic Workspace Checklist */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#171717]">Workspace Readiness</h2>
              <span className="text-xs font-mono text-[#315BDB] font-semibold tabular-nums">
                {completedSteps}/{checklist.length}
              </span>
            </div>

            <div className="h-1.5 w-full bg-[#E4DFD6] rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.round((completedSteps / checklist.length) * 100)}%` }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="h-full bg-[#315BDB] rounded-full"
              />
            </div>

            <div className="bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#ECE8DF]">
              {checklist.map((item, idx) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.28, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link
                    to={item.to}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-[#F5F2EB]/60 transition-colors"
                  >
                    {item.done ? (
                      <CheckCircle2 className="w-4 h-4 text-[#315BDB] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#D6D0C4] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm leading-snug ${
                          item.done ? 'text-[#52504C]' : 'text-[#171717] font-semibold'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-[#76726A] mt-0.5 font-mono tabular-nums">
                        {item.meta}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Activity Timeline */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#171717]">Recent Activity</h2>

            <div className="bg-white border border-[#E4DFD6] rounded-xl p-4">
              {!data?.analytics.recentActivities?.length ? (
                <p className="text-xs text-[#76726A] py-4 text-center">
                  Your recent product, campaign, and content actions will appear here.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {data.analytics.recentActivities.slice(0, 7).map((act, index) => (
                    <div
                      key={act._id}
                      className={`space-y-0.5 ${
                        index > 0 ? 'pt-3 border-t border-[#ECE8DF]' : ''
                      }`}
                    >
                      <p className="text-xs font-medium text-[#171717] leading-snug">
                        {act.details}
                      </p>
                      <p className="text-[11px] font-mono text-[#76726A] tabular-nums">
                        {new Date(act.createdAt).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
