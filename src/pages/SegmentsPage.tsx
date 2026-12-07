import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { RefreshCw, PieChart as PieIcon, ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { AnimatedCount, EASE_OUT_EXPO, RevealBlock } from '../components/MotionPrimitives.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

interface SegmentItem {
  _id: string;
  code: string;
  name: string;
  description: string;
  criteriaSummary: string;
  suggestedCampaignAngle: string;
  customerCount: number;
  totalRevenue: number;
  averageSpend: number;
}

const TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E4DFD6',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#171717',
};

export default function SegmentsPage() {
  const { business } = useAuth();
  const { showToast } = useToast();
  const [segments, setSegments] = useState<SegmentItem[]>([]);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [consentedCount, setConsentedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);

  const loadSegments = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/segments');
      setSegments(res.data.data.segments || []);
      setTotalCustomers(res.data.data.totalCustomers || 0);
      setConsentedCount(res.data.data.consentedCount || 0);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSegments();
  }, []);

  const recompute = async () => {
    setRecomputing(true);
    try {
      const res = await apiClient.post('/segments/recompute');
      setSegments(res.data.data.segments || []);
      showToast('Segments recomputed from stored customer records.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setRecomputing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-[#E4DFD6] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171717]">
            Customer Segments
          </h1>
          <p className="text-sm text-[#52504C] mt-1">
            Transparent rule-based groups calculated directly from recorded spend, recency, and discount usage.
          </p>
        </div>

        <button
          type="button"
          onClick={recompute}
          disabled={recomputing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#171717] bg-white border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#315BDB] ${recomputing ? 'animate-spin' : ''}`} />
          <span>{recomputing ? 'Recomputing...' : 'Recompute Segments'}</span>
        </button>
      </div>

      {/* Unified 3-Column Inline Summary */}
      <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
        <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E4DFD6]">
          <div className="p-5">
            <p className="text-xs text-[#76726A]">Customers Segmented</p>
            <p className="text-2xl font-bold text-[#171717] tabular-nums mt-1">
              <AnimatedCount value={totalCustomers} />
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#76726A]">Marketing Opt-In Consent</p>
            <p className="text-2xl font-bold text-[#171717] tabular-nums mt-1">
              <AnimatedCount value={consentedCount} />{' '}
              <span className="text-xs font-mono font-normal text-[#76726A]">
                ({totalCustomers > 0 ? Math.round((consentedCount / totalCustomers) * 100) : 0}%)
              </span>
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#76726A]">Classification Method</p>
            <p className="text-sm font-bold text-[#315BDB] mt-2">
              Deterministic RFM & Discount Rules
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-64 bg-white border border-[#E4DFD6] rounded-xl animate-pulse" />
      ) : totalCustomers === 0 ? (
        <div className="bg-white border border-[#E4DFD6] rounded-xl p-12 text-center space-y-3">
          <PieIcon className="w-7 h-7 text-[#76726A] mx-auto" />
          <h2 className="text-base font-bold text-[#171717]">
            Add customers to view segment distribution
          </h2>
          <p className="text-sm text-[#52504C] max-w-md mx-auto">
            MarketMate never invents customer groups. Import a CSV or add customer records first.
          </p>
          <Link
            to="/dashboard/customers"
            className="inline-block px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Go to Customers
          </Link>
        </div>
      ) : (
        <>
          {/* Segment Distribution Chart */}
          <RevealBlock
            direction="scale"
            className="bg-white border border-[#E4DFD6] rounded-xl p-6 space-y-4"
          >
            <div>
              <h2 className="text-sm font-bold text-[#171717]">
                Audience Size & Total Revenue by Segment
              </h2>
              <p className="text-xs text-[#76726A]">
                Compare buyer count against attributed spend across segments
              </p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={segments}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#76726A' }} stroke="#E4DFD6" />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#76726A' }} stroke="#E4DFD6" />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11, fill: '#76726A' }}
                    stroke="#E4DFD6"
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    yAxisId="left"
                    dataKey="customerCount"
                    name="Customers"
                    fill="#315BDB"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="totalRevenue"
                    name={`Revenue (${business?.currency})`}
                    fill="#292929"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </RevealBlock>

          {/* Hairline 2-Column Segment Directory */}
          <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
            <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E4DFD6]">
              {segments.map((seg, index) => (
                <motion.div
                  key={seg.code}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-30px' }}
                  transition={{ duration: 0.4, delay: (index % 4) * 0.05, ease: EASE_OUT_EXPO }}
                  className={`p-6 flex flex-col justify-between gap-4 hover:bg-[#F5F2EB]/45 transition-colors ${
                    index >= 2 ? 'border-t border-[#E4DFD6]' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-bold text-[#171717]">{seg.name}</h3>
                      <span className="text-xs font-mono font-semibold text-[#315BDB] tabular-nums">
                        {seg.customerCount} customers
                      </span>
                    </div>
                    <p className="text-sm text-[#52504C] leading-relaxed">{seg.description}</p>
                    <p className="text-xs text-[#52504C] bg-[#F5F2EB] border border-[#E4DFD6] rounded-lg px-3 py-2">
                      <span className="font-semibold text-[#171717]">Rule:</span>{' '}
                      {seg.criteriaSummary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E4DFD6] space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-mono text-[#76726A] tabular-nums">
                      <span>
                        Revenue: {business?.currency} {seg.totalRevenue.toFixed(2)}
                      </span>
                      <span>
                        Avg Spend: {business?.currency} {seg.averageSpend.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-[#52504C]">
                      <span className="font-semibold text-[#171717]">Recommended Angle:</span>{' '}
                      {seg.suggestedCampaignAngle}
                    </p>
                    <div className="flex items-center gap-5 pt-1">
                      <Link
                        to="/dashboard/offers"
                        className="text-xs font-semibold text-[#315BDB] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Create Segment Offer</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        to="/dashboard/campaigns"
                        className="text-xs font-semibold text-[#171717] hover:text-[#315BDB] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Plan Campaign</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
