import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Tag, Wand2, Trash2, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { EASE_OUT_EXPO } from '../components/MotionPrimitives.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

interface OfferRecord {
  _id: string;
  title: string;
  offerType: string;
  description: string;
  targetSegment: string;
  discountType: string;
  discountValue: number;
  suggestedDiscountLabel: string;
  basePrice: number;
  discountedPrice: number;
  profitMarginPercent?: number | null;
  remainingMarginPercent?: number | null;
  objective: string;
  reason: string;
  estimatedImpact: string;
  isEstimate: boolean;
  status: 'draft' | 'active' | 'archived';
  productId?: { _id: string; name: string; price: number } | null;
}

const SEGMENTS = [
  'New customers',
  'Returning customers',
  'Loyal customers',
  'High-value customers',
  'Inactive customers',
  'Potential customers',
  'Price-sensitive customers',
];

export default function OffersPage() {
  const { business } = useAuth();
  const { showToast } = useToast();
  const [products, setProducts] = useState<
    Array<{ _id: string; name: string; price: number; profitMargin?: number | null }>
  >([]);
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [productId, setProductId] = useState('');
  const [targetSegment, setTargetSegment] = useState('New customers');
  const [objective, setObjective] = useState('Increase repeat purchases without eroding margin');
  const [budget, setBudget] = useState('100');
  const [guardrailNotice, setGuardrailNotice] = useState<string[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, offRes] = await Promise.all([
        apiClient.get('/products?limit=50'),
        apiClient.get('/offers'),
      ]);
      const prods = prodRes.data.data.items || [];
      setProducts(prods);
      if (prods.length > 0 && !productId) setProductId(prods[0]._id);
      setOffers(offRes.data.data.items || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) {
      showToast('Add a product first before generating offers.', 'error');
      return;
    }
    setGenerating(true);
    setGuardrailNotice([]);
    try {
      const res = await apiClient.post('/offers/generate', {
        productId,
        targetSegment,
        objective,
        budget: Number(budget || 0),
      });
      const created = res.data.data.offers || [];
      setOffers((prev) => [...created, ...prev]);
      setGuardrailNotice(res.data.data.filteredByGuardrails || []);
      showToast(`Generated ${created.length} margin-validated offer(s).`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setGenerating(false);
    }
  };

  const toggleStatus = async (offer: OfferRecord, status: OfferRecord['status']) => {
    try {
      const res = await apiClient.patch(`/offers/${offer._id}/status`, { status });
      setOffers((prev) => prev.map((o) => (o._id === offer._id ? res.data.data.offer : o)));
      showToast(`Offer marked as ${status}.`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const deleteOffer = async (id: string) => {
    try {
      await apiClient.delete(`/offers/${id}`);
      setOffers((prev) => prev.filter((o) => o._id !== id));
      showToast('Offer deleted.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const selectedProduct = products.find((p) => p._id === productId);
  const maxDiscount = business?.maxDiscountPercent ?? 40;
  const maxFloorPrice = selectedProduct
    ? selectedProduct.price * (1 - maxDiscount / 100)
    : null;

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E4DFD6]">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#171717]">
          Offers & Margin Guardrails
        </h1>
        <p className="text-sm text-[#52504C] mt-1">
          Recommend promotions validated against your{' '}
          <span className="font-mono text-[#171717]">{maxDiscount}%</span> maximum discount ceiling and private unit margins.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-4 bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#E4DFD6]"
        >
          <div className="p-5 space-y-4">
            <h2 className="font-display text-sm font-bold text-[#171717]">Offer Builder</h2>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">
                Product or Service
              </label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="mm-input"
              >
                {products.length === 0 && <option value="">No products available</option>}
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({business?.currency} {p.price})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">
                Target Customer Segment
              </label>
              <select
                value={targetSegment}
                onChange={(e) => setTargetSegment(e.target.value)}
                className="mm-input"
              >
                {SEGMENTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">
                Marketing Objective
              </label>
              <input
                required
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="mm-input"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">
                Promotion Budget ({business?.currency})
              </label>
              <input
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="mm-input tabular-nums"
              />
            </div>
          </div>

          {selectedProduct && (
            <div className="p-5 bg-[#F5F2EB] space-y-2 text-xs">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#76726A]">
                Guardrail Boundary
              </p>
              <div className="flex justify-between">
                <span className="text-[#52504C]">Unit Price</span>
                <span className="font-mono text-[#171717] tabular-nums">
                  {business?.currency} {selectedProduct.price.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52504C]">Private Profit Margin</span>
                <span className="font-mono text-[#171717] tabular-nums">
                  {selectedProduct.profitMargin != null
                    ? `${selectedProduct.profitMargin}%`
                    : 'Not recorded'}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-[#E4DFD6]">
                <span className="text-[#52504C]">Min Safe Offer Price ({maxDiscount}% cap)</span>
                <span className="font-mono font-semibold text-[#315BDB] tabular-nums">
                  {business?.currency} {maxFloorPrice?.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          <div className="p-5">
            <button
              type="submit"
              disabled={generating || products.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{generating ? 'Evaluating Guardrails...' : 'Recommend Safe Offers'}</span>
            </button>
          </div>
        </form>

        <div className="lg:col-span-8 space-y-4">
          {guardrailNotice.length > 0 && (
            <div className="bg-[#E78B58]/10 border border-[#E78B58]/40 rounded-xl p-4 text-xs text-[#171717] space-y-1">
              <p className="font-semibold flex items-center gap-1.5 text-[#171717]">
                <ShieldAlert className="w-4 h-4 text-[#E78B58]" />
                <span>Guardrail Filter Applied</span>
              </p>
              {guardrailNotice.map((msg, i) => (
                <p key={i} className="text-[#52504C]">
                  {msg}
                </p>
              ))}
            </div>
          )}

          {loading ? (
            <div className="h-48 bg-white border border-[#E4DFD6] rounded-xl animate-pulse" />
          ) : offers.length === 0 ? (
            <div className="bg-white border border-[#E4DFD6] rounded-xl p-12 text-center space-y-2.5">
              <Tag className="w-7 h-7 text-[#76726A] mx-auto" />
              <h2 className="font-display text-base font-bold text-[#171717]">
                No offers created yet
              </h2>
              <p className="text-sm text-[#52504C] max-w-md mx-auto">
                Select a product and customer segment on the left to generate margin-safe promotional deals.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#E4DFD6]">
              {offers.map((offer, idx) => (
                <motion.div
                  key={offer._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(idx, 6) * 0.05, ease: EASE_OUT_EXPO }}
                  className="p-5 sm:p-6 space-y-3.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs text-[#76726A]">
                        {offer.targetSegment} ·{' '}
                        <span className="capitalize">{offer.offerType.replace(/_/g, ' ')}</span> ·{' '}
                        <span
                          className={`capitalize font-medium ${
                            offer.status === 'active' ? 'text-[#315BDB]' : 'text-[#52504C]'
                          }`}
                        >
                          {offer.status}
                        </span>
                      </p>
                      <h3 className="font-display text-base font-bold text-[#171717]">
                        {offer.title}
                      </h3>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <p className="text-sm font-semibold text-[#315BDB]">
                        {offer.suggestedDiscountLabel}
                      </p>
                      <p className="text-xs font-mono text-[#52504C] tabular-nums mt-0.5">
                        {business?.currency} {offer.basePrice.toFixed(2)} →{' '}
                        <span className="font-semibold text-[#171717]">
                          {business?.currency} {offer.discountedPrice.toFixed(2)}
                        </span>
                      </p>
                      {offer.remainingMarginPercent != null && (
                        <p className="text-[11px] font-mono text-[#76726A] tabular-nums">
                          Remaining margin: {offer.remainingMarginPercent}%
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-[#52504C] leading-relaxed">{offer.description}</p>

                  <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-[#E4DFD6] text-xs">
                    <div>
                      <span className="font-medium text-[#171717]">Why this works: </span>
                      <span className="text-[#52504C]">{offer.reason}</span>
                    </div>
                    <div>
                      <span className="font-medium text-[#171717]">
                        Projected Impact (Estimate):{' '}
                      </span>
                      <span className="text-[#52504C]">{offer.estimatedImpact}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    {offer.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => toggleStatus(offer, 'active')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Activate Offer</span>
                      </button>
                    )}
                    {offer.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => toggleStatus(offer, 'archived')}
                        className="px-3 py-1.5 text-xs font-medium text-[#171717] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                      >
                        Archive
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteOffer(offer._id)}
                      className="p-1.5 text-[#76726A] hover:text-rose-700"
                      aria-label="Delete offer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
