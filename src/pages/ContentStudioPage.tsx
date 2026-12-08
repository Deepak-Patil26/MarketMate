import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'motion/react';
import {
  Wand2,
  Copy,
  Bookmark,
  RefreshCw,
  Trash2,
  Check,
  AlertCircle,
  Pencil,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

const PLATFORMS = [
  'Instagram',
  'Facebook',
  'WhatsApp',
  'LinkedIn',
  'X',
  'Google Business Profile',
] as const;

const CONTENT_TYPES = [
  'Social media captions',
  'Promotional advertisements',
  'Product descriptions',
  'Festival promotions',
  'WhatsApp promotional messages',
  'Hashtag suggestions',
  'Call-to-action messages',
  'Short marketing slogans',
  'Content calendar ideas',
] as const;

const TONES = ['Professional', 'Friendly', 'Creative', 'Funny', 'Premium', 'Persuasive'] as const;

const contentSchema = z.object({
  productId: z.string().optional().default(''),
  targetAudience: z.string().trim().min(2, 'Target audience is required'),
  objective: z.string().trim().min(2, 'Objective is required'),
  platform: z.enum(PLATFORMS),
  contentType: z.enum(CONTENT_TYPES),
  tone: z.enum(TONES),
  language: z.string().trim().min(2),
  promotionalOffer: z.string().trim().optional().default(''),
  additionalInstructions: z.string().trim().optional().default(''),
});

type ContentForm = z.infer<typeof contentSchema>;

interface ContentRecord {
  _id: string;
  platform: string;
  contentType: string;
  tone: string;
  language: string;
  objective: string;
  isSaved: boolean;
  editedText?: string;
  modelUsed: string;
  createdAt: string;
  variations: Array<{
    title: string;
    body: string;
    hashtags: string[];
    cta: string;
  }>;
}

export default function ContentStudioPage() {
  const { business } = useAuth();
  const { showToast } = useToast();
  const [products, setProducts] = useState<Array<{ _id: string; name: string; price: number }>>([]);
  const [history, setHistory] = useState<ContentRecord[]>([]);
  const [activeContent, setActiveContent] = useState<ContentRecord | null>(null);
  const [selectedVariation, setSelectedVariation] = useState(0);
  const [isEditingInline, setIsEditingInline] = useState(false);
  const [draftBody, setDraftBody] = useState('');
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [historyExpanded, setHistoryExpanded] = useState(true);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ContentForm>({
    resolver: zodResolver(contentSchema) as any,
    defaultValues: {
      productId: '',
      targetAudience: business?.targetAudience || '',
      objective: 'Increase sales and walk-in visits',
      platform: 'Instagram',
      contentType: 'Social media captions',
      tone: 'Friendly',
      language: business?.preferredLanguage || 'English',
      promotionalOffer: '',
      additionalInstructions: '',
    },
  });

  const loadData = useCallback(async () => {
    try {
      const [prodRes, histRes] = await Promise.all([
        apiClient.get('/products?limit=50'),
        apiClient.get('/content'),
      ]);
      setProducts(prodRes.data.data.items || []);
      const items = histRes.data.data.items || [];
      setHistory(items);
      if (items.length > 0) {
        setActiveContent((prev) => prev || items[0]);
      }
    } catch {
      // handled quietly
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    setSelectedVariation(0);
    setIsEditingInline(false);
  }, [activeContent?._id]);

  const generateContent = async (values: ContentForm) => {
    setGenerating(true);
    setAiError('');
    try {
      const res = await apiClient.post('/content/generate', {
        ...values,
        productId: values.productId || null,
      });
      const created = res.data.data.content as ContentRecord;
      setActiveContent(created);
      setSelectedVariation(0);
      setIsEditingInline(false);
      setHistory((prev) => [created, ...prev]);
      showToast('AI content variations generated.', 'success');
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setAiError(msg);
      showToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = () => {
    generateContent(getValues());
  };

  const handleCopy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copied to clipboard.', 'success');
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const handleToggleSave = async (record: ContentRecord) => {
    try {
      const res = await apiClient.patch(`/content/${record._id}`, {
        isSaved: !record.isSaved,
      });
      const updated = res.data.data.content as ContentRecord;
      setActiveContent(updated);
      setHistory((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
      showToast(
        updated.isSaved ? 'Saved to Content Library.' : 'Removed from saved library.',
        'success'
      );
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleSaveVariationEdit = async (idx: number) => {
    if (!activeContent) return;
    const nextVariations = activeContent.variations.map((v, i) =>
      i === idx ? { ...v, body: draftBody } : v
    );
    try {
      const res = await apiClient.patch(`/content/${activeContent._id}`, {
        variations: nextVariations,
        editedText: draftBody,
      });
      const updated = res.data.data.content as ContentRecord;
      setActiveContent(updated);
      setHistory((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
      setIsEditingInline(false);
      showToast('Variation edit saved.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiClient.delete(`/content/${id}`);
      const remaining = history.filter((h) => h._id !== id);
      setHistory(remaining);
      if (activeContent?._id === id) {
        setActiveContent(remaining[0] || null);
      }
      showToast('Deleted from history.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const currentVar = activeContent?.variations?.[selectedVariation];
  const fullText = useMemo(
    () =>
      currentVar
        ? `${currentVar.body}\n\n${currentVar.cta}\n\n${currentVar.hashtags.join(' ')}`.trim()
        : '',
    [currentVar]
  );
  const activeKey = activeContent ? `${activeContent._id}-${selectedVariation}` : '';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="pb-5 border-b border-[#E4DFD6] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171717]">Content Studio</h1>
          <p className="text-sm text-[#52504C] mt-1">
            Compose tailored captions, WhatsApp promos, and product copy with direct inline editing.
          </p>
        </div>
        {activeContent && (
          <div className="text-xs font-mono text-[#76726A] tabular-nums">
            Model: {activeContent.modelUsed}
          </div>
        )}
      </div>

      {/* 2-Column Writing Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Configuration Rail */}
        <form
          onSubmit={handleSubmit(generateContent)}
          className="lg:col-span-5 bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#E4DFD6]"
        >
          <div className="p-5 space-y-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#315BDB]">
              Brief & Channel
            </p>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">
                Product or Service
              </label>
              <select {...register('productId')} className="mm-input">
                <option value="">General Business Promotion</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({business?.currency} {p.price})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Platform</label>
                <select {...register('platform')} className="mm-input">
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Format</label>
                <select {...register('contentType')} className="mm-input">
                  {CONTENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Voice Tone</label>
                <select {...register('tone')} className="mm-input">
                  {TONES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Language</label>
                <input
                  {...register('language')}
                  className="mm-input"
                  placeholder="English, Hindi, Spanish..."
                />
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#315BDB]">
              Targeting & Offer
            </p>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">
                Marketing Objective
              </label>
              <input {...register('objective')} className="mm-input" />
              {errors.objective && (
                <p className="text-xs text-[#B91C1C]">{errors.objective.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">Target Audience</label>
              <input {...register('targetAudience')} className="mm-input" />
              {errors.targetAudience && (
                <p className="text-xs text-[#B91C1C]">{errors.targetAudience.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">
                Promotional Offer (optional)
              </label>
              <input
                {...register('promotionalOffer')}
                placeholder="e.g. 20% off morning combos before 11 AM"
                className="mm-input"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">
                Additional Guidance (optional)
              </label>
              <textarea
                rows={2}
                {...register('additionalInstructions')}
                placeholder="Mention neighborhood delivery or weekend hours..."
                className="mm-input resize-none"
              />
            </div>
          </div>

          <div className="p-5 bg-[#F5F2EB]/60">
            <button
              type="submit"
              disabled={generating}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors shadow-[0_8px_20px_rgba(49,91,219,0.2)]"
            >
              <Wand2 className="w-4 h-4" />
              <span>{generating ? 'Composing 3 Variations...' : 'Generate 3 Variations'}</span>
            </button>
          </div>
        </form>

        {/* Right: Document-Style Editor & History */}
        <div className="lg:col-span-7 space-y-6">
          {aiError && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 flex items-start gap-3 text-sm text-[#991B1B]">
              <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-xs uppercase tracking-wider">Generation Error</p>
                <p className="text-sm">{aiError}</p>
              </div>
            </div>
          )}

          {generating ? (
            <div className="bg-white border border-[#E4DFD6] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#315BDB]">
                  Drafting 3 variations in your selected voice...
                </span>
                <span className="text-xs font-mono text-[#76726A]">Gemini AI</span>
              </div>
              <div className="space-y-3 pt-2">
                <div className="h-5 w-1/3 bg-[#ECE8DF] rounded animate-pulse" />
                <div className="h-4 w-full bg-[#ECE8DF] rounded animate-pulse" />
                <div className="h-4 w-5/6 bg-[#ECE8DF] rounded animate-pulse" />
                <div className="h-4 w-2/3 bg-[#ECE8DF] rounded animate-pulse" />
              </div>
            </div>
          ) : activeContent && currentVar ? (
            <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
              {/* Document Header & Actions */}
              <div className="px-6 py-4 border-b border-[#E4DFD6] bg-[#F5F2EB]/60 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#76726A]">
                    {activeContent.platform} · {activeContent.contentType} · {activeContent.tone} ·{' '}
                    {activeContent.language}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRegenerate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#171717] bg-white border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF] whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#52504C]" />
                    <span>Regenerate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleSave(activeContent)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap transition-colors ${
                      activeContent.isSaved
                        ? 'bg-[#DCD7F5]/60 border-[#315BDB]/35 text-[#315BDB]'
                        : 'bg-white border-[#D6D0C4] text-[#171717] hover:bg-[#ECE8DF]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{activeContent.isSaved ? 'Saved' : 'Save to Library'}</span>
                  </button>
                </div>
              </div>

              {/* Variation Selector Tabs */}
              <div className="px-6 border-b border-[#E4DFD6] flex items-center justify-between gap-4 overflow-x-auto">
                <div className="flex items-center gap-1">
                  {activeContent.variations.map((v, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedVariation(idx);
                        setIsEditingInline(false);
                      }}
                      className={`relative px-3 py-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                        selectedVariation === idx
                          ? 'text-[#315BDB]'
                          : 'text-[#76726A] hover:text-[#171717]'
                      }`}
                    >
                      <span>
                        Option {idx + 1}: {v.title}
                      </span>
                      {selectedVariation === idx && (
                        <motion.span
                          layoutId="studio-variation-underline"
                          className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#315BDB]"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Document Canvas with Direct Inline Editing */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeContent._id}-${selectedVariation}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="p-6 sm:p-8 space-y-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-base font-bold text-[#171717]">{currentVar.title}</h2>
                    <div className="flex items-center gap-2">
                      {!isEditingInline && (
                        <button
                          type="button"
                          onClick={() => {
                            setDraftBody(currentVar.body);
                            setIsEditingInline(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#52504C] hover:text-[#171717] border border-[#E4DFD6] rounded-md hover:bg-[#F5F2EB]"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopy(fullText, activeKey)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-md"
                      >
                        {copiedKey === activeKey ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === activeKey ? 'Copied' : 'Copy Post'}</span>
                      </button>
                    </div>
                  </div>

                  {isEditingInline ? (
                    <div className="space-y-3">
                      <textarea
                        rows={7}
                        value={draftBody}
                        onChange={(e) => setDraftBody(e.target.value)}
                        autoFocus
                        className="w-full rounded-lg border border-[#315BDB] bg-[#F5F2EB]/40 p-4 text-[15px] leading-relaxed text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#315BDB]/20"
                      />
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-mono text-[#76726A] tabular-nums">
                          {draftBody.length} characters
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setIsEditingInline(false)}
                            className="px-3 py-1.5 text-xs font-medium text-[#52504C] border border-[#D6D0C4] rounded-md hover:bg-[#ECE8DF]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveVariationEdit(selectedVariation)}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-md"
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label="Edit marketing copy inline"
                      onClick={() => {
                        setDraftBody(currentVar.body);
                        setIsEditingInline(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setDraftBody(currentVar.body);
                          setIsEditingInline(true);
                        }
                      }}
                      title="Click or press Enter to edit inline"
                      className="group relative rounded-lg p-4 -mx-4 hover:bg-[#F5F2EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BDB] transition-colors cursor-text"
                    >
                      <p className="text-[15px] text-[#171717] whitespace-pre-line leading-relaxed">
                        {currentVar.body}
                      </p>
                      <span className="block mt-3 text-[11px] font-mono text-[#76726A] tabular-nums">
                        {currentVar.body.length} chars · Click text to edit inline
                      </span>
                    </div>
                  )}

                  {/* CTA & Hashtags Footer */}
                  <div className="pt-5 border-t border-[#E4DFD6] grid sm:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <span className="uppercase tracking-wider text-[11px] font-semibold text-[#76726A]">
                        Call to Action
                      </span>
                      <p className="text-sm font-medium text-[#171717]">{currentVar.cta}</p>
                    </div>

                    {currentVar.hashtags.length > 0 && (
                      <div className="space-y-1">
                        <span className="uppercase tracking-wider text-[11px] font-semibold text-[#76726A]">
                          Suggested Hashtags
                        </span>
                        <p className="text-xs font-mono text-[#315BDB] leading-relaxed">
                          {currentVar.hashtags.join(' ')}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          ) : (
            <div className="bg-white border border-[#E4DFD6] rounded-xl p-12 text-center space-y-2.5">
              <Wand2 className="w-6 h-6 text-[#315BDB] mx-auto" />
              <h2 className="text-base font-bold text-[#171717]">Document canvas ready</h2>
              <p className="text-sm text-[#52504C] max-w-md mx-auto">
                Configure your product, channel, and voice on the left to draft 3 ready-to-edit copy variations.
              </p>
            </div>
          )}

          {/* Compact Collapsible History Ledger */}
          {history.length > 0 && (
            <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setHistoryExpanded((v) => !v)}
                className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#F5F2EB]/60 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#171717]">Recent Drafts</span>
                  <span className="text-xs font-mono text-[#76726A] tabular-nums">
                    ({history.length})
                  </span>
                </div>
                {historyExpanded ? (
                  <ChevronUp className="w-4 h-4 text-[#76726A]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#76726A]" />
                )}
              </button>

              <AnimatePresence initial={false}>
                {historyExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden border-t border-[#E4DFD6] divide-y divide-[#ECE8DF]"
                  >
                    {history.slice(0, 8).map((item) => {
                      const isSelected = activeContent?._id === item._id;
                      return (
                        <div
                          key={item._id}
                          className={`px-5 py-3 flex items-center justify-between gap-3 transition-colors ${
                            isSelected ? 'bg-[#F5F2EB]' : 'hover:bg-[#F5F2EB]/60'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setActiveContent(item)}
                            className="text-left min-w-0 flex-1"
                          >
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-[#171717] truncate">
                                {item.contentType} · {item.platform}
                              </p>
                              {item.isSaved && (
                                <span className="text-[11px] font-semibold text-[#315BDB]">Saved</span>
                              )}
                            </div>
                            <p className="text-xs text-[#76726A] truncate mt-0.5">
                              {item.tone} · {item.language} ·{' '}
                              <span className="font-mono tabular-nums">
                                {new Date(item.createdAt).toLocaleDateString()}
                              </span>
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item._id)}
                            className="p-1.5 text-[#76726A] hover:text-[#B91C1C]"
                            aria-label="Delete history item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
