import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Megaphone, Info, CalendarRange, List } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { EASE_OUT_EXPO } from '../components/MotionPrimitives.tsx';
import { CampaignInspector, type CampaignRecord } from '../components/campaigns/CampaignInspector.tsx';
import {
  CreateCampaignModal,
  type CampaignFormValues,
} from '../components/campaigns/CreateCampaignModal.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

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

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [campRes, prodRes] = await Promise.all([
        apiClient.get('/campaigns', { params: { status: statusFilter || undefined } }),
        apiClient.get('/products?limit=50'),
      ]);
      const items = (campRes.data.data.items || []) as CampaignRecord[];
      setCampaigns(items);
      setProducts(prodRes.data.data.items || []);
      if (items.length > 0) {
        setSelected((prev) =>
          (prev && items.find((c) => c._id === prev._id)) || items[0]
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

  const handleCreateCampaign = useCallback(
    async (values: CampaignFormValues) => {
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
        showToast('Campaign plan created!', 'success');
        return true;
      } catch (err) {
        showToast(getApiErrorMessage(err), 'error');
        return false;
      }
    },
    [showToast]
  );

  const updateStatus = useCallback(
    async (camp: CampaignRecord, status: CampaignRecord['status']) => {
      try {
        const res = await apiClient.patch(`/campaigns/${camp._id}/status`, { status });
        const updated = { ...camp, status: res.data.data.campaign.status };
        setCampaigns((prev) => prev.map((c) => (c._id === camp._id ? updated : c)));
        setSelected((prev) => (prev?._id === camp._id ? updated : prev));
        showToast(`Campaign marked as ${status} in MarketMate.`, 'success');
      } catch (err) {
        showToast(getApiErrorMessage(err), 'error');
      }
    },
    [showToast]
  );

  const regeneratePlan = useCallback(
    async (camp: CampaignRecord) => {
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
    },
    [showToast]
  );

  const copyCampaignBrief = useCallback(
    async (camp: CampaignRecord) => {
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
    },
    [business?.currency, showToast]
  );

  const confirmDelete = useCallback(async () => {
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
  }, [deleteTarget, campaigns, selected?._id, showToast]);

  const { minTime, maxTime, totalSpan } = useMemo(() => {
    if (campaigns.length === 0) {
      const now = Date.now();
      return { minTime: now, maxTime: now + 86400000 * 14, totalSpan: 86400000 * 14 };
    }
    let min = Infinity;
    let max = -Infinity;
    for (const c of campaigns) {
      const start = new Date(c.startDate).getTime();
      const end = new Date(c.endDate).getTime();
      if (start < min) min = start;
      if (end > max) max = end;
    }
    return {
      minTime: min,
      maxTime: max,
      totalSpan: Math.max(max - min, 86400000),
    };
  }, [campaigns]);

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
                <CampaignInspector
                  campaign={selected}
                  currency={business?.currency}
                  regenerating={regenerating}
                  onUpdateStatus={updateStatus}
                  onCopyBrief={copyCampaignBrief}
                  onRegeneratePlan={regeneratePlan}
                  onRequestDelete={setDeleteTarget}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      <CreateCampaignModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        products={products}
        currency={business?.currency}
        defaultAudience={business?.targetAudience || ''}
        defaultBudget={business?.monthlyBudget ? Math.round(business.monthlyBudget * 0.4) : 150}
        onCreateCampaign={handleCreateCampaign}
      />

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
