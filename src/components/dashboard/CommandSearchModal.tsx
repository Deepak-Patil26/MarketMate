import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Search } from 'lucide-react';
import { apiClient } from '../../api/client.ts';

export interface SearchNavItem {
  to: string;
  label: string;
}

interface SearchHit {
  id: string;
  type: 'Page' | 'Product' | 'Campaign' | 'Customer';
  title: string;
  subtitle: string;
  to: string;
}

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  navItems: SearchNavItem[];
  currency?: string;
}

export function CommandSearchModal({
  open,
  onClose,
  navItems,
  currency = '',
}: CommandSearchModalProps) {
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => clearTimeout(timer);
    }
    setSearchQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const q = searchQuery.trim().toLowerCase();
    const routeHits: SearchHit[] = navItems
      .filter((n) => !q || n.label.toLowerCase().includes(q))
      .map((n) => ({
        id: `route-${n.to}`,
        type: 'Page',
        title: n.label,
        subtitle: n.to,
        to: n.to,
      }));

    if (q.length < 2) {
      setSearchHits(routeHits.slice(0, 6));
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const [prodRes, campRes, custRes] = await Promise.all([
          apiClient.get('/products', { params: { search: q, limit: 4 } }),
          apiClient.get('/campaigns'),
          apiClient.get('/customers', { params: { search: q, limit: 4 } }),
        ]);
        if (cancelled) return;

        const productHits: SearchHit[] = (prodRes.data?.data?.items || []).map(
          (p: { _id: string; name: string; category: string; price: number }) => ({
            id: `prod-${p._id}`,
            type: 'Product',
            title: p.name,
            subtitle: `${p.category} · ${currency} ${p.price}`,
            to: '/dashboard/products',
          })
        );

        const campaignHits: SearchHit[] = (campRes.data?.data?.items || [])
          .filter((c: { name: string; objective: string }) =>
            `${c.name} ${c.objective}`.toLowerCase().includes(q)
          )
          .slice(0, 4)
          .map((c: { _id: string; name: string; status: string }) => ({
            id: `camp-${c._id}`,
            type: 'Campaign',
            title: c.name,
            subtitle: `Campaign · ${c.status}`,
            to: '/dashboard/campaigns',
          }));

        const customerHits: SearchHit[] = (custRes.data?.data?.items || []).map(
          (cu: { _id: string; name: string; email?: string; segmentCode: string }) => ({
            id: `cust-${cu._id}`,
            type: 'Customer',
            title: cu.name,
            subtitle: cu.email || cu.segmentCode,
            to: '/dashboard/customers',
          })
        );

        setSearchHits([...productHits, ...campaignHits, ...customerHits, ...routeHits].slice(0, 10));
      } catch {
        if (!cancelled) setSearchHits(routeHits);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, searchQuery, navItems, currency]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 bg-[#171717]/40 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] px-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Workspace search"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E4DFD6] rounded-2xl max-w-lg w-full shadow-[0_24px_56px_rgba(23,23,23,0.18)] overflow-hidden"
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E4DFD6]">
              <Search className="w-4 h-4 text-[#315BDB] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to a page, product, campaign, or customer..."
                className="flex-1 text-sm text-[#171717] placeholder:text-[#A7A29A] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="text-[11px] font-mono text-[#76726A] px-1.5 py-0.5 border border-[#E4DFD6] rounded"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-[#ECE8DF]">
              {searching ? (
                <div className="px-4 py-6 text-xs text-[#76726A] text-center">
                  Searching workspace...
                </div>
              ) : searchHits.length === 0 ? (
                <div className="px-4 py-6 text-xs text-[#76726A] text-center">
                  No matching workspace items found.
                </div>
              ) : (
                searchHits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(hit.to);
                    }}
                    className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F2EB] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#171717] truncate">{hit.title}</p>
                      <p className="text-xs text-[#76726A] truncate">
                        {hit.type} · {hit.subtitle}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#315BDB] shrink-0" />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
