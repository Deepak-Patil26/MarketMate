import { useCallback, useEffect, useState } from 'react';
import { useDebouncedValue } from '../hooks/useDebouncedValue.ts';
import { Copy, Trash2, Bookmark, Search, Check } from 'lucide-react';
import { motion } from 'motion/react';
import { EASE_OUT_EXPO } from '../components/MotionPrimitives.tsx';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { useToast } from '../context/ToastContext.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';

interface LibraryItem {
  _id: string;
  platform: string;
  contentType: string;
  tone: string;
  language: string;
  objective: string;
  isSaved: boolean;
  createdAt: string;
  variations: Array<{ title: string; body: string; hashtags: string[]; cta: string }>;
}

export default function ContentLibraryPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedOnly, setSavedOnly] = useState(true);
  const [platform, setPlatform] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [copiedId, setCopiedId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<LibraryItem | null>(null);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/content', {
        params: {
          saved: savedOnly ? 'true' : undefined,
          platform: platform || undefined,
          search: debouncedSearch || undefined,
        },
      });
      setItems(res.data.data.items || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [savedOnly, platform, debouncedSearch, showToast]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const copyItem = async (item: LibraryItem) => {
    const first = item.variations[0];
    if (!first) return;
    const text = `${first.body}\n\n${first.cta}\n\n${first.hashtags.join(' ')}`.trim();
    await navigator.clipboard.writeText(text);
    setCopiedId(item._id);
    showToast('Copied primary variation.', 'success');
    setTimeout(() => setCopiedId(''), 2000);
  };

  const toggleSave = async (item: LibraryItem) => {
    try {
      await apiClient.patch(`/content/${item._id}`, { isSaved: !item.isSaved });
      loadLibrary();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(`/content/${deleteTarget._id}`);
      showToast('Content deleted.', 'success');
      setDeleteTarget(null);
      loadLibrary();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E4DFD6] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#171717]">
            Content Library
          </h1>
          <p className="text-sm text-[#52504C] mt-1">
            Curated archive of saved marketing copy and drafts produced in Content Studio.
          </p>
        </div>

        <div className="flex items-center gap-1 border border-[#E4DFD6] bg-white p-1 rounded-lg self-start sm:self-auto">
          {(
            [
              { key: true, label: 'Saved Only' },
              { key: false, label: 'All Generated' },
            ] as const
          ).map((opt) => {
            const active = savedOnly === opt.key;
            return (
              <button
                key={String(opt.key)}
                type="button"
                onClick={() => setSavedOnly(opt.key)}
                className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  active ? 'text-white' : 'text-[#52504C] hover:text-[#171717]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="library-filter-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-[#315BDB] rounded-md"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#76726A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved copy or objective..."
            className="mm-input pl-9"
          />
        </div>
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          className="mm-input sm:w-52"
        >
          <option value="">All Platforms</option>
          <option value="Instagram">Instagram</option>
          <option value="Facebook">Facebook</option>
          <option value="WhatsApp">WhatsApp</option>
          <option value="LinkedIn">LinkedIn</option>
          <option value="X">X</option>
          <option value="Google Business Profile">Google Business Profile</option>
        </select>
      </div>

      {loading ? (
        <div className="h-48 bg-white border border-[#E4DFD6] rounded-xl animate-pulse" />
      ) : items.length === 0 ? (
        <div className="bg-white border border-[#E4DFD6] rounded-xl p-12 text-center space-y-2.5">
          <Bookmark className="w-7 h-7 text-[#76726A] mx-auto" />
          <p className="font-display text-base font-bold text-[#171717]">
            No content items found
          </p>
          <p className="text-sm text-[#52504C] max-w-md mx-auto">
            Draft copy in Content Studio and click Save to build your reusable library.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
          <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E4DFD6]">
            {items.map((item, idx) => (
              <motion.div
                key={item._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx * 0.035, 0.24),
                  ease: EASE_OUT_EXPO,
                }}
                className={`p-6 flex flex-col justify-between gap-4 hover:bg-[#F5F2EB]/40 transition-colors ${
                  idx >= 2 ? 'border-t border-[#E4DFD6]' : ''
                }`}
              >
                <div className="space-y-2">
                  <p className="text-xs text-[#76726A]">
                    {item.platform} · {item.contentType} · {item.tone} · {item.language}
                  </p>
                  <h3 className="font-display text-sm font-bold text-[#171717]">
                    {item.variations[0]?.title}
                  </h3>
                  <p className="text-sm text-[#52504C] whitespace-pre-line line-clamp-4 leading-relaxed">
                    {item.variations[0]?.body}
                  </p>
                  {item.variations[0]?.hashtags?.length > 0 && (
                    <p className="text-xs font-mono text-[#315BDB] pt-1">
                      {item.variations[0].hashtags.join(' ')}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#E4DFD6]">
                  <span className="text-xs font-mono text-[#76726A] tabular-nums">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyItem(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#171717] border border-[#D6D0C4] rounded-md hover:bg-[#ECE8DF]"
                    >
                      {copiedId === item._id ? (
                        <Check className="w-3.5 h-3.5 text-[#315BDB]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#52504C]" />
                      )}
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSave(item)}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#315BDB] border border-[#D6D0C4] rounded-md hover:bg-[#ECE8DF]"
                    >
                      {item.isSaved ? 'Unsave' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 text-[#76726A] hover:text-rose-700"
                      aria-label="Delete saved content"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete content?"
        message="This will permanently remove this generated content item from your library."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
