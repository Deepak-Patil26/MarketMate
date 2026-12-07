import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'motion/react';
import { EASE_OUT_EXPO } from '../components/MotionPrimitives.tsx';
import {
  Plus,
  Megaphone,
  Copy,
  Trash2,
  Play,
  Pause,
  CheckCircle2,
  RefreshCw,
  X,
  Info,
  CalendarRange,
  List,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';

const OBJECTIVES = [
  'Increase sales',
  'Increase brand awareness',
  'Generate leads',
  'Promote new products',
  'Increase customer retention',
  'Increase store visits',
] as const;

const CAMPAIGN_TYPES = [
  'Festival campaign',
  'Product launch',
  'Seasonal promotion',
  'Discount campaign',
  'Weekend promotion',
  'Customer retention campaign',
] as const;

const PLATFORM_OPTIONS = [
  'Instagram',
  'Facebook',
  'WhatsApp',
  'LinkedIn',
  'X',
  'Google Business Profile',
];

const campaignSchema = z
  .object({
    name: z.string().trim().min(2, 'Campaign name is required'),
    objective: z.enum(OBJECTIVES),
    campaignType: z.enum(CAMPAIGN_TYPES),
    productId: z.string().optional().default(''),
    targetAudience: z.string().trim().min(2, 'Target audience is required'),
    platforms: z.array(z.string()).min(1, 'Select at least one platform'),
    budget: z.coerce.number().min(0, 'Budget cannot be negative'),
    startDate: z.string().min(4),
    endDate: z.string().min(4),
    tone: z.string().default('Friendly'),
    additionalInstructions: z.string().optional().default(''),
    generateWithAi: z.boolean().default(true),
  })
  .refine((d) => new Date(d.endDate) >= new Date(d.startDate), {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

type CampaignForm = z.infer<typeof campaignSchema>;

interface CampaignRecord {
  _id: string;
  name: string;
  objective: string;
  campaignType: string;
  productId?: { _id: string; name: string; price: number } | null;
  targetAudience: string;
  platforms: string[];
  budget: number;
  startDate: string;
  endDate: string;
  tone: string;
  status: 'draft' | 'active' | 'paused' | 'completed';
  managementMode: string;
  aiPlan?: {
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
  };
  performance?: {
    impressions: number;
    clicks: number;
    conversions: number;
    spend: number;
  };
}

export default function CampaignPlannerPage() {
  const { business } = useAuth();
  const { showToast } = useToast();
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [products, setProducts] = useState<Array<{ _id: string; name: string; price: number }>>([]);
  const [selected, setSelected] = useState<CampaignRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>('list');
  const [deleteTarget, setDeleteTarget] = useState<CampaignRecord | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const twoWeeks = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CampaignForm>({
    resolver: zodResolver(campaignSchema) as any,
    defaultValues: {
      name: '',
      objective: 'Increase sales',
      campaignType: 'Seasonal promotion',
      productId: '',
      targetAudience: business?.targetAudience || '',
      platforms: ['Instagram', 'WhatsApp'],
      budget: business?.monthlyBudget ? Math.round(business.monthlyBudget * 0.4) : 150,
      startDate: today,
      endDate: twoWeeks,
      tone: 'Friendly',
      additionalInstructions: '',
      generateWithAi: true,
    },
  });

  const selectedPlatforms = watch('platforms') || [];

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [campRes, prodRes] = await Promise.all([
        apiClient.get('/campaigns', { params: { status: statusFilter || undefined } }),
        apiClient.get('/products?limit=50'),
      ]);
      const items = campRes.data.data.items || [];
      setCampaigns(items);
      setProducts(prodRes.data.data.items || []);
      if (items.length > 0) {
        setSelected((prev) =>
          prev && items.some((c: CampaignRecord) => c._id === prev._id)
            ? items.find((c: CampaignRecord) => c._id === prev._id)
            : items[0]
        );
      } else {
        setSelected(null);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const togglePlatform = (p: string) => {
    const next = selectedPlatforms.includes(p)
      ? selectedPlatforms.filter((x) => x !== p)
      : [...selectedPlatforms, p];
    setValue('platforms', next, { shouldValidate: true });
  };

  const onCreate = async (values: CampaignForm) => {
    try {
      const res = await apiClient.post('/campaigns', {
        ...values,
        productId: values.productId || null,
        status: 'draft',
      });
      const created = res.data.data.campaign as CampaignRecord;
      setCampaigns((prev) => [created, ...prev]);
      setSelected(created);
      setModalOpen(false);
      reset();
      showToast('Campaign plan created!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const updateStatus = async (camp: CampaignRecord, status: CampaignRecord['status']) => {
    try {
      const res = await apiClient.patch(`/campaigns/${camp._id}/status`, { status });
      const updated = { ...camp, status: res.data.data.campaign.status };
      setCampaigns((prev) => prev.map((c) => (c._id === camp._id ? updated : c)));
      if (selected?._id === camp._id) setSelected(updated);
      showToast(`Campaign marked as ${status} in MarketMate.`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const regeneratePlan = async (camp: CampaignRecord) => {
    setRegenerating(true);
    try {
      const res = await apiClient.post(`/campaigns/${camp._id}/regenerate-plan`);
      const updated = { ...camp, aiPlan: res.data.data.campaign.aiPlan };
      setCampaigns((prev) => prev.map((c) => (c._id === camp._id ? updated : c)));
      setSelected(updated);
      showToast('Campaign strategy regenerated with Gemini AI.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setRegenerating(false);
    }
  };

  const copyCampaignBrief = async (camp: CampaignRecord) => {
    const lines = [
      `CAMPAIGN: ${camp.name} (${camp.status.toUpperCase()})`,
      `Objective: ${camp.objective} | Type: ${camp.campaignType}`,
      `Platforms: ${camp.platforms.join(', ')} | Budget: ${business?.currency} ${camp.budget}`,
      `Dates: ${new Date(camp.startDate).toLocaleDateString()} - ${new Date(camp.endDate).toLocaleDateString()}`,
      '',
      `STRATEGY:\n${camp.aiPlan?.strategy || 'N/A'}`,
      '',
      `EXECUTION STEPS:\n${(camp.aiPlan?.executionSteps || []).map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
      '',
      `CONTENT IDEAS:\n${(camp.aiPlan?.contentIdeas || []).map((c) => `[${c.platform}] ${c.hook}\n${c.caption}\nCTA: ${c.cta}`).join('\n\n')}`,
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    showToast('Full campaign brief copied to clipboard.', 'success');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(`/campaigns/${deleteTarget._id}`);
      const remaining = campaigns.filter((c) => c._id !== deleteTarget._id);
      setCampaigns(remaining);
      if (selected?._id === deleteTarget._id) setSelected(remaining[0] || null);
      setDeleteTarget(null);
      showToast('Campaign deleted.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  // Timeline bounds calculation
  const timestamps = campaigns.flatMap((c) => [
    new Date(c.startDate).getTime(),
    new Date(c.endDate).getTime(),
  ]);
  const minTime = timestamps.length ? Math.min(...timestamps) : Date.now();
  const maxTime = timestamps.length ? Math.max(...timestamps) : Date.now() + 86400000 * 14;
  const totalSpan = Math.max(maxTime - minTime, 86400000);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-[#E4DFD6] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171717]">
            Campaign Planner
          </h1>
          <p className="text-sm text-[#52504C] mt-1">
            Organize multi-channel schedules, channel budget splits, and ready-to-post copy briefs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] text-white text-xs font-semibold rounded-lg whitespace-nowrap self-start sm:self-auto shadow-[0_6px_16px_rgba(49,91,219,0.2)]"
        >
          <Plus className="w-4 h-4" />
          <span>Plan Campaign</span>
        </button>
      </div>

      {/* Publishing Boundary Note */}
      <div className="bg-[#ECE8DF]/75 border border-[#E4DFD6] rounded-xl px-4 py-2.5 flex items-start gap-2.5 text-xs text-[#52504C]">
        <Info className="w-4 h-4 text-[#315BDB] shrink-0 mt-0.5" />
        <p>
          Campaigns activated here are managed and tracked inside MarketMate. Use{' '}
          <span className="font-semibold text-[#171717]">Copy Brief</span> to publish approved posts to external ad managers and social accounts.
        </p>
      </div>

      {/* Toolbar: Status Tabs + List / Timeline Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 border border-[#E4DFD6] bg-white p-1 rounded-xl">
          {['', 'draft', 'active', 'paused', 'completed'].map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st || 'all'}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`relative px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                  active ? 'text-white' : 'text-[#52504C] hover:text-[#171717]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="campaign-status-tab"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="absolute inset-0 bg-[#315BDB] rounded-lg"
                  />
                )}
                <span className="relative z-10">{st || 'All'}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 border border-[#E4DFD6] bg-white p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              viewMode === 'list'
                ? 'bg-[#ECE8DF] text-[#171717]'
                : 'text-[#76726A] hover:text-[#171717]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Workspace</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              viewMode === 'timeline'
                ? 'bg-[#ECE8DF] text-[#171717]'
                : 'text-[#76726A] hover:text-[#171717]'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Timeline</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-64 bg-white border border-[#E4DFD6] rounded-xl animate-pulse" />
      ) : campaigns.length === 0 ? (
        <div className="bg-white border border-[#E4DFD6] rounded-xl p-12 text-center space-y-3">
          <Megaphone className="w-7 h-7 text-[#76726A] mx-auto" />
          <h2 className="text-base font-bold text-[#171717]">No campaigns planned yet</h2>
          <p className="text-sm text-[#52504C] max-w-md mx-auto">
            Create your first campaign to generate an execution roadmap, posting cadence, and budget split.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] text-white text-xs font-semibold rounded-lg"
          >
            Create Campaign Plan
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Timeline View */}
          {viewMode === 'timeline' && (
            <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-[#E4DFD6] bg-[#F5F2EB]/70 flex items-center justify-between text-xs text-[#76726A]">
                <span className="font-semibold text-[#171717]">Campaign Schedule Window</span>
                <span className="font-mono tabular-nums">
                  {new Date(minTime).toLocaleDateString()} — {new Date(maxTime).toLocaleDateString()}
                </span>
              </div>
              <div className="divide-y divide-[#ECE8DF]">
                {campaigns.map((camp, idx) => {
                  const start = new Date(camp.startDate).getTime();
                  const end = Math.max(new Date(camp.endDate).getTime(), start + 86400000);
                  const leftPct = Math.max(0, Math.min(92, ((start - minTime) / totalSpan) * 100));
                  const widthPct = Math.max(8, Math.min(100 - leftPct, ((end - start) / totalSpan) * 100));
                  const isSelected = selected?._id === camp._id;
                  return (
                    <button
                      key={camp._id}
                      type="button"
                      onClick={() => setSelected(camp)}
                      className={`w-full text-left px-5 py-3.5 grid sm:grid-cols-12 gap-4 items-center transition-colors ${
                        isSelected ? 'bg-[#F5F2EB]' : 'hover:bg-[#F5F2EB]/60'
                      }`}
                    >
                      <div className="sm:col-span-4 min-w-0">
                        <p className="text-sm font-semibold text-[#171717] truncate">{camp.name}</p>
                        <p className="text-xs text-[#76726A] capitalize">
                          {camp.status} · {business?.currency} {camp.budget}
                        </p>
                      </div>
                      <div className="sm:col-span-8">
                        <div className="h-6 bg-[#ECE8DF] rounded-md relative overflow-hidden">
                          <motion.div
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{
                              duration: 0.45,
                              delay: Math.min(idx * 0.05, 0.3),
                              ease: EASE_OUT_EXPO,
                            }}
                            style={{
                              left: `${leftPct}%`,
                              width: `${widthPct}%`,
                              transformOrigin: 'left',
                            }}
                            className={`absolute top-1 bottom-1 rounded flex items-center px-2 text-[10px] font-mono text-white truncate ${
                              camp.status === 'active'
                                ? 'bg-[#315BDB]'
                                : camp.status === 'completed'
                                  ? 'bg-[#292929]'
                                  : 'bg-[#76726A]'
                            }`}
                          >
                            {new Date(camp.startDate).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}{' '}
                            –{' '}
                            {new Date(camp.endDate).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </motion.div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Master-Detail Split */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Campaign List */}
            <div className="lg:col-span-4 bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#ECE8DF] overflow-hidden">
              {campaigns.map((camp) => {
                const isSelected = selected?._id === camp._id;
                return (
                  <button
                    key={camp._id}
                    type="button"
                    onClick={() => setSelected(camp)}
                    className={`w-full text-left px-4 py-3.5 space-y-1 transition-colors border-l-2 ${
                      isSelected
                        ? 'bg-[#F5F2EB] border-l-[#315BDB]'
                        : 'border-l-transparent hover:bg-[#F5F2EB]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`capitalize font-semibold ${
                          camp.status === 'active' ? 'text-[#315BDB]' : 'text-[#76726A]'
                        }`}
                      >
                        {camp.status} · {camp.campaignType}
                      </span>
                      <span className="font-mono text-[#52504C] tabular-nums">
                        {business?.currency} {camp.budget}
                      </span>
                    </div>
                    <p className="font-semibold text-[#171717] text-sm truncate">{camp.name}</p>
                    <p className="text-xs text-[#76726A] truncate">{camp.platforms.join(', ')}</p>
                  </button>
                );
              })}
            </div>

            {/* Right Campaign Inspector */}
            <AnimatePresence mode="wait">
              {selected && (
                <motion.div
                  key={selected._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  className="lg:col-span-8 bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#E4DFD6]"
                >
                {/* Inspector Header */}
                <div className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-[#76726A]">
                      {selected.objective} · {selected.campaignType}
                    </p>
                    <h2 className="text-xl font-bold text-[#171717]">{selected.name}</h2>
                    <p className="text-xs font-mono text-[#52504C] tabular-nums pt-0.5">
                      {new Date(selected.startDate).toLocaleDateString()} –{' '}
                      {new Date(selected.endDate).toLocaleDateString()} · Budget:{' '}
                      {business?.currency} {selected.budget}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {selected.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(selected, 'active')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Activate</span>
                      </button>
                    )}
                    {selected.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(selected, 'paused')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#92400E] bg-[#FEF3C7]/70 border border-[#F59E0B]/40 rounded-lg"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </button>
                    )}
                    {selected.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(selected, 'completed')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#171717] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#52504C]" />
                        <span>Complete</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyCampaignBrief(selected)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#171717] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#52504C]" />
                      <span>Copy Brief</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(selected)}
                      className="p-1.5 text-[#76726A] hover:text-[#B91C1C]"
                      aria-label="Delete campaign"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {selected.aiPlan?.strategy ? (
                  <>
                    {/* Strategy & Positioning */}
                    <div className="p-6 space-y-5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#171717]">Campaign Strategy</h3>
                        <button
                          type="button"
                          onClick={() => regeneratePlan(selected)}
                          disabled={regenerating}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#315BDB] hover:underline"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`}
                          />
                          <span>{regenerating ? 'Regenerating...' : 'Regenerate AI Plan'}</span>
                        </button>
                      </div>

                      <p className="text-sm text-[#52504C] leading-relaxed">
                        {selected.aiPlan.strategy}
                      </p>

                      <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-[#E4DFD6]">
                        <div>
                          <h4 className="text-[11px] font-semibold text-[#76726A] uppercase tracking-wider">
                            Audience Focus
                          </h4>
                          <p className="text-sm text-[#171717] mt-1 leading-relaxed">
                            {selected.aiPlan.audienceRecommendation}
                          </p>
                        </div>
                        <div>
                          <h4 className="text-[11px] font-semibold text-[#76726A] uppercase tracking-wider">
                            Primary Call to Action
                          </h4>
                          <p className="text-sm font-semibold text-[#315BDB] mt-1">
                            {selected.aiPlan.cta}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Budget Allocation Table */}
                    {selected.aiPlan.budgetAllocation?.length > 0 && (
                      <div className="p-6 space-y-3">
                        <h4 className="text-sm font-bold text-[#171717]">Budget Allocation</h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs sm:text-sm">
                            <thead>
                              <tr className="border-b border-[#E4DFD6] text-[11px] font-semibold uppercase tracking-wider text-[#76726A]">
                                <th className="py-2 pr-4">Channel</th>
                                <th className="py-2 pr-4">Share</th>
                                <th className="py-2 pr-4">Amount</th>
                                <th className="py-2">Rationale</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#ECE8DF]">
                              {selected.aiPlan.budgetAllocation.map((b, i) => (
                                <tr key={i}>
                                  <td className="py-2.5 pr-4 font-semibold text-[#171717]">
                                    {b.channel}
                                  </td>
                                  <td className="py-2.5 pr-4 font-mono tabular-nums text-[#52504C]">
                                    {b.percentage}%
                                  </td>
                                  <td className="py-2.5 pr-4 font-mono tabular-nums text-[#171717]">
                                    {business?.currency} {b.amount}
                                  </td>
                                  <td className="py-2.5 text-[#52504C]">{b.rationale}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Posting Schedule */}
                    {selected.aiPlan.postingSchedule?.length > 0 && (
                      <div className="p-6 space-y-3">
                        <h4 className="text-sm font-bold text-[#171717]">Posting Schedule</h4>
                        <div className="divide-y divide-[#ECE8DF] border border-[#E4DFD6] rounded-lg">
                          {selected.aiPlan.postingSchedule.map((s, i) => (
                            <div
                              key={i}
                              className="px-4 py-2.5 text-sm flex flex-col sm:flex-row sm:gap-4"
                            >
                              <span className="font-mono text-xs text-[#315BDB] font-semibold sm:w-40 shrink-0">
                                {s.dayOrWindow} · {s.platform}
                              </span>
                              <span className="text-[#52504C] text-xs sm:text-sm">{s.action}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Content Ideas */}
                    {selected.aiPlan.contentIdeas?.length > 0 && (
                      <div className="p-6 space-y-3">
                        <h4 className="text-sm font-bold text-[#171717]">
                          Channel Content Concepts
                        </h4>
                        <div className="grid sm:grid-cols-2 border border-[#E4DFD6] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E4DFD6]">
                          {selected.aiPlan.contentIdeas.map((idea, i) => (
                            <div
                              key={i}
                              className={`p-4 space-y-1.5 ${
                                i >= 2 ? 'border-t border-[#E4DFD6]' : ''
                              }`}
                            >
                              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#315BDB]">
                                {idea.platform}
                              </p>
                              <p className="text-sm font-semibold text-[#171717]">{idea.hook}</p>
                              <p className="text-xs text-[#52504C] leading-relaxed">
                                {idea.caption}
                              </p>
                              <p className="text-xs font-semibold text-[#171717] pt-1">
                                CTA: {idea.cta}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Expected KPIs & Execution Checklist */}
                    <div className="p-6 grid sm:grid-cols-2 gap-8">
                      <div className="space-y-3">
                        <h4 className="text-sm font-bold text-[#171717]">
                          Planning Targets
                        </h4>
                        <div className="divide-y divide-[#ECE8DF] text-xs sm:text-sm">
                          {(selected.aiPlan.expectedKpis || []).map((k, i) => (
                            <div key={i} className="py-2 first:pt-0">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-semibold text-[#171717]">{k.metric}</span>
                                <span className="font-mono text-[#315BDB] font-semibold">
                                  {k.target}
                                </span>
                              </div>
                              <p className="text-xs text-[#76726A] mt-0.5">{k.note}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h4 className="text-sm font-bold text-[#171717]">
                          Execution Checklist
                        </h4>
                        <ol className="space-y-2 text-sm text-[#52504C]">
                          {(selected.aiPlan.executionSteps || []).map((step, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="font-mono text-xs text-[#315BDB] font-semibold mt-0.5 shrink-0">
                                0{i + 1}
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-10 text-center space-y-3">
                    <p className="text-sm text-[#52504C]">
                      This campaign draft does not have an AI strategy plan yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => regeneratePlan(selected)}
                      disabled={regenerating}
                      className="px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] text-white text-xs font-semibold rounded-lg"
                    >
                      {regenerating ? 'Generating...' : 'Generate AI Campaign Plan'}
                    </button>
                  </div>
                )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Create Campaign Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-[#171717]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="campaign-modal-title"
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="bg-white border border-[#E4DFD6] rounded-2xl max-w-2xl w-full p-6 space-y-5 my-8 shadow-xl"
            >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD6]">
              <h2 id="campaign-modal-title" className="text-lg font-bold text-[#171717]">
                Plan New Marketing Campaign
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#76726A] hover:text-[#171717]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onCreate)} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">Campaign Name</label>
                  <input
                    {...register('name')}
                    placeholder="Weekend Morning Coffee Bundle"
                    className="mm-input"
                  />
                  {errors.name && <p className="text-xs text-[#B91C1C]">{errors.name.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">
                    Featured Product (optional)
                  </label>
                  <select {...register('productId')} className="mm-input">
                    <option value="">All Products / Brand Campaign</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">Objective</label>
                  <select {...register('objective')} className="mm-input">
                    {OBJECTIVES.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">Campaign Type</label>
                  <select {...register('campaignType')} className="mm-input">
                    {CAMPAIGN_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Platforms</label>
                <div className="flex flex-wrap gap-2">
                  {PLATFORM_OPTIONS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                        selectedPlatforms.includes(p)
                          ? 'bg-[#315BDB] text-white border-[#315BDB]'
                          : 'bg-white text-[#52504C] border-[#D6D0C4] hover:border-[#171717]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                {errors.platforms && (
                  <p className="text-xs text-[#B91C1C]">{errors.platforms.message}</p>
                )}
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">
                    Budget ({business?.currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    {...register('budget')}
                    className="mm-input tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">Start Date</label>
                  <input type="date" {...register('startDate')} className="mm-input" />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">End Date</label>
                  <input type="date" {...register('endDate')} className="mm-input" />
                  {errors.endDate && (
                    <p className="text-xs text-[#B91C1C]">{errors.endDate.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Target Audience</label>
                <input {...register('targetAudience')} className="mm-input" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">
                  Additional Instructions (optional)
                </label>
                <textarea
                  rows={2}
                  {...register('additionalInstructions')}
                  className="mm-input resize-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#52504C]">
                <input
                  type="checkbox"
                  {...register('generateWithAi')}
                  className="rounded border-[#D6D0C4] accent-[#315BDB]"
                />
                <span>Generate AI strategy, posting schedule, and budget plan with Gemini</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E4DFD6]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#52504C] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg"
                >
                  {isSubmitting ? 'Creating Plan...' : 'Create Campaign'}
                </button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete campaign?"
        message={`This will permanently delete "${deleteTarget?.name}" and its recorded campaign metrics.`}
        confirmLabel="Delete Campaign"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
