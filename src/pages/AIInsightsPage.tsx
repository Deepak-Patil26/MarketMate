import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Lightbulb, Trash2, ArrowRight, AlertCircle, Plus } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { EASE_OUT_EXPO } from '../components/MotionPrimitives.tsx';
import { useToast } from '../context/ToastContext.tsx';

interface RecommendationItem {
  _id: string;
  campaignId?: { _id: string; name: string } | null;
  title: string;
  summary: string;
  dataSufficient: boolean;
  missingDataGuidance: string;
  strengths: string[];
  weaknesses: string[];
  underperformingPlatforms: Array<{
    platform: string;
    observation: string;
    recommendation: string;
  }>;
  audienceInsights: string[];
  contentSuggestions: string[];
  budgetOptimization: string[];
  nextSteps: string[];
  alternativeContent: Array<{
    platform: string;
    headline: string;
    body: string;
    cta: string;
  }>;
  futureCampaigns: Array<{
    name: string;
    objective: string;
    campaignType: string;
    platforms: string[];
    rationale: string;
  }>;
  appliedCampaignId?: string | null;
  createdAt: string;
}

export default function AIInsightsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState<Array<{ _id: string; name: string }>>([]);
  const [items, setItems] = useState<RecommendationItem[]>([]);
  const [selected, setSelected] = useState<RecommendationItem | null>(null);
  const [campaignId, setCampaignId] = useState('');
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [applying, setApplying] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [campRes, insRes] = await Promise.all([
        apiClient.get('/campaigns'),
        apiClient.get('/insights'),
      ]);
      setCampaigns(campRes.data.data.items || []);
      const list = insRes.data.data.items || [];
      setItems(list);
      if (list.length > 0) setSelected((prev) => prev || list[0]);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await apiClient.post('/insights/analyze', {
        campaignId: campaignId || null,
      });
      const rec = res.data.data.recommendation as RecommendationItem;
      setItems((prev) => [rec, ...prev]);
      setSelected(rec);
      showToast(
        rec.dataSufficient
          ? 'AI campaign analysis generated.'
          : 'Insufficient metric data detected — review guidance below.',
        rec.dataSufficient ? 'success' : 'info'
      );
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const applyAsDraft = async (rec: RecommendationItem, futureIndex = 0) => {
    setApplying(true);
    try {
      await apiClient.post(`/insights/${rec._id}/apply`, { futureCampaignIndex: futureIndex });
      showToast('Created a new campaign draft from this AI recommendation!', 'success');
      navigate('/dashboard/campaigns');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setApplying(false);
    }
  };

  const deleteRec = async (id: string) => {
    try {
      await apiClient.delete(`/insights/${id}`);
      const next = items.filter((i) => i._id !== id);
      setItems(next);
      if (selected?._id === id) setSelected(next[0] || null);
      showToast('Recommendation deleted.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const combinedActionSteps = useMemo(
    () => (selected ? [...selected.contentSuggestions, ...selected.nextSteps] : []),
    [selected]
  );

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E4DFD6] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#171717]">
            AI Insights
          </h1>
          <p className="text-sm text-[#52504C] mt-1">
            Data-grounded diagnostics identifying campaign strengths, weak channels, and draft next campaigns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value)}
            className="mm-input sm:w-56"
          >
            <option value="">Compare All Campaigns</option>
            {campaigns.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={runAnalysis}
            disabled={analyzing}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-50 text-white text-xs font-semibold rounded-lg whitespace-nowrap transition-colors"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>{analyzing ? 'Analyzing Metrics...' : 'Generate Analysis'}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-64 bg-white border border-[#E4DFD6] rounded-xl animate-pulse" />
      ) : items.length === 0 ? (
        <div className="bg-white border border-[#E4DFD6] rounded-xl p-12 text-center space-y-3">
          <Lightbulb className="w-7 h-7 text-[#315BDB] mx-auto" />
          <h2 className="font-display text-base font-bold text-[#171717]">
            No campaign analyses yet
          </h2>
          <p className="text-sm text-[#52504C] max-w-md mx-auto">
            Click Generate Analysis to inspect your recorded campaign metrics and receive structured optimization guidance.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#E4DFD6] overflow-hidden">
            {items.map((item) => {
              const isSelected = selected?._id === item._id;
              return (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setSelected(item)}
                  className={`w-full text-left px-4 py-3.5 space-y-1 transition-colors border-l-2 ${
                    isSelected
                      ? 'bg-[#F5F2EB] border-l-[#315BDB]'
                      : 'border-l-transparent hover:bg-[#F5F2EB]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={
                        item.dataSufficient
                          ? 'font-medium text-[#315BDB]'
                          : 'font-medium text-[#E78B58]'
                      }
                    >
                      {item.dataSufficient ? 'Data-Backed' : 'More Data Needed'}
                    </span>
                    <span className="font-mono text-[#76726A] tabular-nums">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#171717] truncate">{item.title}</p>
                  <p className="text-xs text-[#76726A] truncate">
                    {item.campaignId?.name || 'All campaigns'}
                  </p>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {selected && (
              <motion.div
                key={selected._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                className="lg:col-span-8 bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#E4DFD6]"
              >
              <div className="p-6 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-[#76726A]">
                      Scope: {selected.campaignId?.name || 'Cross-Campaign Portfolio'} ·{' '}
                      <span className="font-mono tabular-nums">
                        {new Date(selected.createdAt).toLocaleString()}
                      </span>
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#171717]">
                      {selected.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteRec(selected._id)}
                    className="p-1.5 text-[#76726A] hover:text-rose-700"
                    aria-label="Delete recommendation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-[#52504C] leading-relaxed">{selected.summary}</p>
              </div>

              {!selected.dataSufficient ? (
                <div className="p-6">
                  <div className="bg-[#E78B58]/10 border border-[#E78B58]/40 rounded-xl p-4 space-y-2 text-sm text-[#171717]">
                    <p className="font-semibold flex items-center gap-2 text-xs uppercase tracking-wider">
                      <AlertCircle className="w-4 h-4 text-[#E78B58]" />
                      <span>Additional Information Needed</span>
                    </p>
                    <p className="text-sm text-[#52504C] leading-relaxed">
                      {selected.missingDataGuidance}
                    </p>
                    <ul className="list-disc list-inside text-xs text-[#52504C] space-y-1 pt-1">
                      {selected.nextSteps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#E4DFD6]">
                    <div className="p-6 space-y-2.5">
                      <h3 className="text-xs font-medium uppercase tracking-wider text-[#315BDB]">
                        Campaign Strengths
                      </h3>
                      <ul className="space-y-1.5 text-sm text-[#171717]">
                        {selected.strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="font-mono text-xs text-[#315BDB] mt-0.5">+</span>
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-6 space-y-2.5">
                      <h3 className="text-xs font-medium uppercase tracking-wider text-rose-800">
                        Weaknesses & Friction
                      </h3>
                      <ul className="space-y-1.5 text-sm text-[#52504C]">
                        {selected.weaknesses.map((w, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="font-mono text-xs text-rose-700 mt-0.5">−</span>
                            <span>{w}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {selected.underperformingPlatforms.length > 0 && (
                    <div className="p-6 space-y-3">
                      <h3 className="font-display text-sm font-bold text-[#171717]">
                        Channel Diagnostics & Fixes
                      </h3>
                      <div className="divide-y divide-[#E4DFD6] border border-[#E4DFD6] rounded-lg">
                        {selected.underperformingPlatforms.map((p, i) => (
                          <div key={i} className="p-4 text-xs sm:text-sm space-y-1">
                            <p className="font-semibold text-[#171717]">{p.platform}</p>
                            <p className="text-[#52504C]">{p.observation}</p>
                            <p className="text-[#315BDB] font-medium pt-0.5">
                              Fix: {p.recommendation}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-6 grid sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium uppercase tracking-wider text-[#76726A]">
                        Audience Insights
                      </h3>
                      <ul className="list-disc list-inside text-sm text-[#52504C] space-y-1">
                        {selected.audienceInsights.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium uppercase tracking-wider text-[#76726A]">
                        Budget Reallocation
                      </h3>
                      <ul className="list-disc list-inside text-sm text-[#52504C] space-y-1">
                        {selected.budgetOptimization.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-6 space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-[#171717]">
                      Copy Adjustments & Action Steps
                    </h3>
                    <ol className="space-y-1.5 text-sm text-[#52504C]">
                      {combinedActionSteps.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-[#315BDB] mt-0.5 shrink-0">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {selected.alternativeContent.length > 0 && (
                    <div className="p-6 space-y-3">
                      <h3 className="font-display text-sm font-bold text-[#171717]">
                        Alternative Copy Drafts
                      </h3>
                      <div className="grid sm:grid-cols-2 border border-[#E4DFD6] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E4DFD6]">
                        {selected.alternativeContent.map((alt, i) => (
                          <div
                            key={i}
                            className={`p-4 space-y-1.5 text-xs ${
                              i >= 2 ? 'border-t border-[#E4DFD6]' : ''
                            }`}
                          >
                            <p className="font-medium uppercase tracking-wider text-[11px] text-[#315BDB]">
                              {alt.platform}
                            </p>
                            <p className="font-semibold text-sm text-[#171717]">{alt.headline}</p>
                            <p className="text-[#52504C] leading-relaxed">{alt.body}</p>
                            <p className="font-medium text-[#171717] pt-1">CTA: {alt.cta}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selected.futureCampaigns.length > 0 && (
                    <div className="p-6 space-y-3 bg-[#F5F2EB]">
                      <h3 className="font-display text-sm font-bold text-[#171717]">
                        Recommended Next Campaigns
                      </h3>
                      <div className="divide-y divide-[#E4DFD6] bg-white border border-[#E4DFD6] rounded-lg">
                        {selected.futureCampaigns.map((fc, idx) => (
                          <div
                            key={idx}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <p className="text-sm font-semibold text-[#171717]">{fc.name}</p>
                              <p className="text-xs text-[#76726A]">
                                {fc.objective} · {fc.campaignType} · {fc.platforms.join(', ')}
                              </p>
                              <p className="text-xs text-[#52504C]">{fc.rationale}</p>
                            </div>
                            <button
                              type="button"
                              disabled={applying}
                              onClick={() => applyAsDraft(selected, idx)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg whitespace-nowrap shrink-0 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Apply as Draft</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
