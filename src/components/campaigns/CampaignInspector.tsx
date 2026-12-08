import { motion } from 'motion/react';
import { CheckCircle2, Copy, Pause, Play, RefreshCw, Trash2 } from 'lucide-react';
import { EASE_OUT_EXPO } from '../MotionPrimitives.tsx';

export interface CampaignRecord {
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

interface CampaignInspectorProps {
  campaign: CampaignRecord;
  currency?: string;
  regenerating: boolean;
  onUpdateStatus: (camp: CampaignRecord, status: CampaignRecord['status']) => void;
  onCopyBrief: (camp: CampaignRecord) => void;
  onRegeneratePlan: (camp: CampaignRecord) => void;
  onRequestDelete: (camp: CampaignRecord) => void;
}

export function CampaignInspector({
  campaign,
  currency,
  regenerating,
  onUpdateStatus,
  onCopyBrief,
  onRegeneratePlan,
  onRequestDelete,
}: CampaignInspectorProps) {
  return (
    <motion.div
      key={campaign._id}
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
            {campaign.objective} · {campaign.campaignType}
          </p>
          <h2 className="text-xl font-bold text-[#171717]">{campaign.name}</h2>
          <p className="text-xs font-mono text-[#52504C] tabular-nums pt-0.5">
            {new Date(campaign.startDate).toLocaleDateString()} –{' '}
            {new Date(campaign.endDate).toLocaleDateString()} · Budget: {currency}{' '}
            {campaign.budget}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {campaign.status !== 'active' && (
            <button
              type="button"
              onClick={() => onUpdateStatus(campaign, 'active')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Activate</span>
            </button>
          )}
          {campaign.status === 'active' && (
            <button
              type="button"
              onClick={() => onUpdateStatus(campaign, 'paused')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#92400E] bg-[#FEF3C7]/70 border border-[#F59E0B]/40 rounded-lg"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          )}
          {campaign.status !== 'completed' && (
            <button
              type="button"
              onClick={() => onUpdateStatus(campaign, 'completed')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#171717] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#52504C]" />
              <span>Complete</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onCopyBrief(campaign)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#171717] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
          >
            <Copy className="w-3.5 h-3.5 text-[#52504C]" />
            <span>Copy Brief</span>
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(campaign)}
            className="p-1.5 text-[#76726A] hover:text-[#B91C1C]"
            aria-label="Delete campaign"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {campaign.aiPlan?.strategy ? (
        <>
          {/* Strategy & Positioning */}
          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#171717]">Campaign Strategy</h3>
              <button
                type="button"
                onClick={() => onRegeneratePlan(campaign)}
                disabled={regenerating}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#315BDB] hover:underline"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                <span>{regenerating ? 'Regenerating...' : 'Regenerate AI Plan'}</span>
              </button>
            </div>

            <p className="text-sm text-[#52504C] leading-relaxed">{campaign.aiPlan.strategy}</p>

            <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-[#E4DFD6]">
              <div>
                <h4 className="text-[11px] font-semibold text-[#76726A] uppercase tracking-wider">
                  Audience Focus
                </h4>
                <p className="text-sm text-[#171717] mt-1 leading-relaxed">
                  {campaign.aiPlan.audienceRecommendation}
                </p>
              </div>
              <div>
                <h4 className="text-[11px] font-semibold text-[#76726A] uppercase tracking-wider">
                  Primary Call to Action
                </h4>
                <p className="text-sm font-semibold text-[#315BDB] mt-1">
                  {campaign.aiPlan.cta}
                </p>
              </div>
            </div>
          </div>

          {/* Budget Allocation Table */}
          {campaign.aiPlan.budgetAllocation?.length > 0 && (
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
                    {campaign.aiPlan.budgetAllocation.map((b, i) => (
                      <tr key={i}>
                        <td className="py-2.5 pr-4 font-semibold text-[#171717]">{b.channel}</td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-[#52504C]">
                          {b.percentage}%
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-[#171717]">
                          {currency} {b.amount}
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
          {campaign.aiPlan.postingSchedule?.length > 0 && (
            <div className="p-6 space-y-3">
              <h4 className="text-sm font-bold text-[#171717]">Posting Schedule</h4>
              <div className="divide-y divide-[#ECE8DF] border border-[#E4DFD6] rounded-lg">
                {campaign.aiPlan.postingSchedule.map((s, i) => (
                  <div key={i} className="px-4 py-2.5 text-sm flex flex-col sm:flex-row sm:gap-4">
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
          {campaign.aiPlan.contentIdeas?.length > 0 && (
            <div className="p-6 space-y-3">
              <h4 className="text-sm font-bold text-[#171717]">Channel Content Concepts</h4>
              <div className="grid sm:grid-cols-2 border border-[#E4DFD6] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E4DFD6]">
                {campaign.aiPlan.contentIdeas.map((idea, i) => (
                  <div
                    key={i}
                    className={`p-4 space-y-1.5 ${i >= 2 ? 'border-t border-[#E4DFD6]' : ''}`}
                  >
                    <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#315BDB]">
                      {idea.platform}
                    </p>
                    <p className="text-sm font-semibold text-[#171717]">{idea.hook}</p>
                    <p className="text-xs text-[#52504C] leading-relaxed">{idea.caption}</p>
                    <p className="text-xs font-semibold text-[#171717] pt-1">CTA: {idea.cta}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Expected KPIs & Execution Checklist */}
          <div className="p-6 grid sm:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-[#171717]">Planning Targets</h4>
              <div className="divide-y divide-[#ECE8DF] text-xs sm:text-sm">
                {(campaign.aiPlan.expectedKpis || []).map((k, i) => (
                  <div key={i} className="py-2 first:pt-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#171717]">{k.metric}</span>
                      <span className="font-mono text-[#315BDB] font-semibold">{k.target}</span>
                    </div>
                    <p className="text-xs text-[#76726A] mt-0.5">{k.note}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-bold text-[#171717]">Execution Checklist</h4>
              <ol className="space-y-2 text-sm text-[#52504C]">
                {(campaign.aiPlan.executionSteps || []).map((step, i) => (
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
            onClick={() => onRegeneratePlan(campaign)}
            disabled={regenerating}
            className="px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] text-white text-xs font-semibold rounded-lg"
          >
            {regenerating ? 'Generating...' : 'Generate AI Campaign Plan'}
          </button>
        </div>
      )}
    </motion.div>
  );
}
