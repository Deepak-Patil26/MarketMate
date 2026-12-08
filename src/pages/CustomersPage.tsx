import { useCallback, useEffect, useState } from 'react';
import { useDebouncedValue } from '../hooks/useDebouncedValue.ts';
import { motion, AnimatePresence } from 'motion/react';
import { EASE_OUT_EXPO } from '../components/MotionPrimitives.tsx';
import { Plus, Upload, Download, Search, Trash2, Users, X, ShieldCheck } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';

interface CustomerRecord {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  location?: string;
  ageRange?: string;
  totalSpending: number;
  purchaseCount: number;
  lastPurchaseDate?: string | null;
  source: string;
  interests: string[];
  consentMarketing: boolean;
  segmentCode: string;
  segmentReason: string;
}

const SEGMENT_LABELS: Record<string, string> = {
  high_value: 'High-Value',
  loyal: 'Loyal',
  returning: 'Returning',
  new: 'New',
  inactive: 'Inactive',
  potential: 'Potential',
  price_sensitive: 'Price-Sensitive',
};

export default function CustomersPage() {
  const { business } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [segmentFilter, setSegmentFilter] = useState('');
  const [consentFilter, setConsentFilter] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<CustomerRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRecord | null>(null);

  // Add form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [ageRange, setAgeRange] = useState('');
  const [source, setSource] = useState('Walk-in');
  const [interestsText, setInterestsText] = useState('');
  const [purchaseCount, setPurchaseCount] = useState('1');
  const [totalSpending, setTotalSpending] = useState('45');
  const [lastPurchaseDate, setLastPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [consentMarketing, setConsentMarketing] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // CSV import state
  const [csvText, setCsvText] = useState('');
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    importedCount: number;
    skippedCount: number;
    errors: Array<{ row: number; message: string }>;
  } | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/customers', {
        params: {
          search: debouncedSearch || undefined,
          segmentCode: segmentFilter || undefined,
          consent: consentFilter || undefined,
        },
      });
      setItems(res.data.data.items || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, segmentFilter, consentFilter, showToast]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    if (!detailTarget && !addOpen && !csvOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (csvOpen) setCsvOpen(false);
        else if (addOpen) setAddOpen(false);
        else if (detailTarget) setDetailTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailTarget, addOpen, csvOpen]);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiClient.post('/customers', {
        name,
        email,
        phone,
        location,
        ageRange,
        source,
        interests: interestsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        purchaseCount: Number(purchaseCount || 0),
        totalSpending: Number(totalSpending || 0),
        lastPurchaseDate: Number(purchaseCount) > 0 && lastPurchaseDate ? lastPurchaseDate : null,
        consentMarketing,
        consentChannel: {
          email: consentMarketing && Boolean(email),
          whatsapp: consentMarketing && Boolean(phone),
          sms: false,
        },
      });
      showToast('Customer added and segmented.', 'success');
      setAddOpen(false);
      setName('');
      setEmail('');
      setPhone('');
      setLocation('');
      setInterestsText('');
      loadCustomers();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const handleImportCsv = async () => {
    if (!csvText.trim()) return;
    setImporting(true);
    setImportSummary(null);
    try {
      const res = await apiClient.post('/customers/import-csv', { csvText });
      setImportSummary(res.data.data);
      showToast(`Imported ${res.data.data.importedCount} customer(s).`, 'success');
      loadCustomers();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await apiClient.get('/customers/export', {
        params: {
          segmentCode: segmentFilter || undefined,
          consentOnly: consentFilter === 'true' ? 'true' : undefined,
        },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'marketmate-customers.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(`/customers/${deleteTarget._id}`);
      showToast('Customer record permanently deleted.', 'success');
      setDeleteTarget(null);
      if (detailTarget?._id === deleteTarget._id) setDetailTarget(null);
      loadCustomers();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-[#E4DFD6] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171717]">Customers</h1>
          <p className="text-sm text-[#52504C] mt-1">
            Contact directory with consent tracking, purchase metrics, and rule-based segments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#171717] bg-white border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#52504C]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setImportSummary(null);
              setCsvOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#171717] bg-white border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF] whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[#52504C]" />
            <span>Import CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg whitespace-nowrap shadow-[0_6px_16px_rgba(49,91,219,0.2)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* Inline Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#76726A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, or location..."
            className="mm-input pl-9"
          />
        </div>
        <select
          value={segmentFilter}
          onChange={(e) => setSegmentFilter(e.target.value)}
          className="mm-input sm:w-48"
        >
          <option value="">All Segments</option>
          {Object.entries(SEGMENT_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          value={consentFilter}
          onChange={(e) => setConsentFilter(e.target.value)}
          className="mm-input sm:w-44"
        >
          <option value="">All Consent Status</option>
          <option value="true">Opted-in only</option>
          <option value="false">Not opted-in</option>
        </select>
      </div>

      {/* CRM Directory Table */}
      {loading ? (
        <div className="h-56 bg-white border border-[#E4DFD6] rounded-xl animate-pulse" />
      ) : items.length === 0 ? (
        <div className="bg-white border border-[#E4DFD6] rounded-xl p-12 text-center space-y-3">
          <Users className="w-7 h-7 text-[#76726A] mx-auto" />
          <h2 className="text-base font-bold text-[#171717]">No customers recorded yet</h2>
          <p className="text-sm text-[#52504C] max-w-md mx-auto">
            Add customers manually or import a CSV spreadsheet to automatically classify buyers into explainable segments.
          </p>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] text-white text-xs font-semibold rounded-lg"
          >
            Add First Customer
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#E4DFD6] bg-[#F5F2EB]/70 text-[11px] font-semibold uppercase tracking-wider text-[#76726A]">
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-4">Segment</th>
                  <th className="py-2.5 px-4 text-right">Orders</th>
                  <th className="py-2.5 px-4 text-right">Total Spend</th>
                  <th className="py-2.5 px-4">Last Order</th>
                  <th className="py-2.5 px-4">Consent</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8DF] text-sm">
                {items.map((c, idx) => (
                  <motion.tr
                    key={c._id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: Math.min(idx * 0.025, 0.2),
                      ease: EASE_OUT_EXPO,
                    }}
                    className={`cursor-pointer transition-colors ${
                      detailTarget?._id === c._id
                        ? 'bg-[#F5F2EB]'
                        : 'hover:bg-[#F5F2EB]/60'
                    }`}
                    onClick={() => setDetailTarget(c)}
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#171717]">{c.name}</p>
                      <p className="text-xs text-[#76726A]">
                        {c.email || c.phone || c.location || c.source}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#315BDB]">
                      {SEGMENT_LABELS[c.segmentCode] || c.segmentCode}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#171717] tabular-nums">
                      {c.purchaseCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#171717] tabular-nums">
                      {business?.currency} {c.totalSpending.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#76726A] tabular-nums">
                      {c.lastPurchaseDate
                        ? new Date(c.lastPurchaseDate).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {c.consentMarketing ? (
                        <span className="text-[#315BDB] font-semibold">Opted in</span>
                      ) : (
                        <span className="text-[#76726A]">No consent</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        className="p-1.5 text-[#76726A] hover:text-[#B91C1C]"
                        aria-label={`Delete ${c.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Right Slide-Over Customer Profile Drawer */}
      <AnimatePresence>
        {detailTarget && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-[#171717]/35 backdrop-blur-[1px]"
              onClick={() => setDetailTarget(null)}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="customer-drawer-title"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-md bg-white border-l border-[#E4DFD6] h-full overflow-y-auto shadow-2xl flex flex-col justify-between"
            >
              <div className="divide-y divide-[#E4DFD6]">
                {/* Drawer Header */}
                <div className="p-6 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#315BDB]">
                      {SEGMENT_LABELS[detailTarget.segmentCode] || detailTarget.segmentCode} Segment
                    </p>
                    <h2 id="customer-drawer-title" className="text-xl font-bold text-[#171717] mt-0.5">
                      {detailTarget.name}
                    </h2>
                    <p className="text-xs text-[#76726A] mt-0.5">
                      Source: {detailTarget.source}
                      {detailTarget.ageRange ? ` · Age ${detailTarget.ageRange}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailTarget(null)}
                    className="p-1.5 text-[#76726A] hover:text-[#171717]"
                    aria-label="Close customer profile"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Explainable Segmentation Rule */}
                <div className="p-6 bg-[#F5F2EB]/70 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#76726A]">
                    Classification Rationale
                  </p>
                  <p className="text-sm text-[#171717] leading-relaxed">
                    {detailTarget.segmentReason}
                  </p>
                </div>

                {/* Spending & Frequency */}
                <div className="grid grid-cols-2 divide-x divide-[#E4DFD6]">
                  <div className="p-5">
                    <p className="text-xs text-[#76726A]">Lifetime Spend</p>
                    <p className="text-lg font-mono font-bold text-[#171717] mt-1 tabular-nums">
                      {business?.currency} {detailTarget.totalSpending.toFixed(2)}
                    </p>
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-[#76726A]">Recorded Orders</p>
                    <p className="text-lg font-mono font-bold text-[#171717] mt-1 tabular-nums">
                      {detailTarget.purchaseCount}
                    </p>
                  </div>
                </div>

                {/* Contact & Consent Details */}
                <dl className="p-6 space-y-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-xs text-[#76726A]">Email</dt>
                    <dd className="text-[#171717] font-medium text-right">
                      {detailTarget.email || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-xs text-[#76726A]">Phone</dt>
                    <dd className="text-[#171717] font-mono text-xs text-right">
                      {detailTarget.phone || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-xs text-[#76726A]">Location</dt>
                    <dd className="text-[#171717] text-right">{detailTarget.location || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-xs text-[#76726A]">Last Purchase</dt>
                    <dd className="text-[#171717] font-mono text-xs tabular-nums text-right">
                      {detailTarget.lastPurchaseDate
                        ? new Date(detailTarget.lastPurchaseDate).toLocaleDateString()
                        : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-xs text-[#76726A]">Marketing Consent</dt>
                    <dd className="text-[#171717] flex items-center gap-1.5 text-xs font-semibold">
                      <ShieldCheck
                        className={`w-4 h-4 ${
                          detailTarget.consentMarketing ? 'text-[#315BDB]' : 'text-[#76726A]'
                        }`}
                      />
                      <span>{detailTarget.consentMarketing ? 'Opted in' : 'Not granted'}</span>
                    </dd>
                  </div>
                </dl>

                {detailTarget.interests?.length > 0 && (
                  <div className="p-6 space-y-1.5">
                    <p className="text-xs text-[#76726A]">Recorded Interests</p>
                    <p className="text-sm text-[#171717]">{detailTarget.interests.join(', ')}</p>
                  </div>
                )}
              </div>

              <div className="p-5 border-t border-[#E4DFD6] bg-[#F5F2EB] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(detailTarget)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Customer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-[#171717] bg-white border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                >
                  Close
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Add Customer Modal */}
      <AnimatePresence>
        {addOpen && (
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
              aria-labelledby="add-customer-modal-title"
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="bg-white border border-[#E4DFD6] rounded-2xl max-w-lg w-full p-6 space-y-4 my-8 shadow-xl"
            >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD6]">
              <h2 id="add-customer-modal-title" className="text-lg font-bold text-[#171717]">
                Add Customer
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="text-[#76726A] hover:text-[#171717]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mm-input"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mm-input"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Phone</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mm-input"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Location</label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="mm-input"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Purchases</label>
                  <input
                    type="number"
                    min={0}
                    value={purchaseCount}
                    onChange={(e) => setPurchaseCount(e.target.value)}
                    className="mm-input tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">
                    Total Spend ({business?.currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={totalSpending}
                    onChange={(e) => setTotalSpending(e.target.value)}
                    className="mm-input tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Last Purchase</label>
                  <input
                    type="date"
                    value={lastPurchaseDate}
                    onChange={(e) => setLastPurchaseDate(e.target.value)}
                    className="mm-input"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Source</label>
                  <input
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="mm-input"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">
                    Age Range (optional)
                  </label>
                  <input
                    value={ageRange}
                    onChange={(e) => setAgeRange(e.target.value)}
                    placeholder="e.g. 25-34"
                    className="mm-input"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#171717]">
                  Interests (comma separated, optional)
                </label>
                <input
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  placeholder="Espresso, Sourdough"
                  className="mm-input"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#52504C]">
                <input
                  type="checkbox"
                  checked={consentMarketing}
                  onChange={(e) => setConsentMarketing(e.target.checked)}
                  className="accent-[#315BDB]"
                />
                <span>Customer gave explicit marketing communication consent</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E4DFD6]">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#52504C] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg"
                >
                  {submitting ? 'Saving...' : 'Save Customer'}
                </button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CSV Import Modal */}
      <AnimatePresence>
        {csvOpen && (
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
              aria-labelledby="csv-customer-modal-title"
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="bg-white border border-[#E4DFD6] rounded-2xl max-w-xl w-full p-6 space-y-4 my-8 shadow-xl"
            >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD6]">
              <h2 id="csv-customer-modal-title" className="text-lg font-bold text-[#171717]">
                Import Customers from CSV
              </h2>
              <button
                type="button"
                onClick={() => setCsvOpen(false)}
                className="text-[#76726A] hover:text-[#171717]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#52504C]">
              Expected columns:{' '}
              <code className="font-mono bg-[#ECE8DF] px-1.5 py-0.5 rounded text-[#171717]">
                name,email,phone,location,totalSpending,purchaseCount,lastPurchaseDate,source,interests,consentMarketing
              </code>
            </p>

            <div className="flex items-center gap-3">
              <label className="px-3.5 py-2 text-xs font-semibold text-[#171717] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF] cursor-pointer">
                <span>Choose CSV File</span>
                <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleCsvFile} />
              </label>
              <button
                type="button"
                onClick={() =>
                  setCsvText(
                    'name,email,phone,location,totalSpending,purchaseCount,lastPurchaseDate,source,interests,consentMarketing\nMaya Patel,maya@example.com,+15550101,Downtown,380,5,2026-11-28,Walk-in,Pastry;Latte,true\nLiam Chen,liam@example.com,+15550102,Midtown,45,1,2026-11-25,Instagram,Cold Brew,true'
                  )
                }
                className="text-xs font-semibold text-[#315BDB] hover:underline"
              >
                Load sample CSV format
              </button>
            </div>

            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Paste CSV content here..."
              className="mm-input font-mono text-xs"
            />

            {importSummary && (
              <div className="rounded-lg bg-[#F5F2EB] border border-[#E4DFD6] p-3 text-xs space-y-1">
                <p className="font-semibold text-[#171717]">
                  Imported {importSummary.importedCount} · Skipped {importSummary.skippedCount}
                </p>
                {importSummary.errors.map((e, i) => (
                  <p key={i} className="text-[#B91C1C]">
                    Row {e.row}: {e.message}
                  </p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E4DFD6]">
              <button
                type="button"
                onClick={() => setCsvOpen(false)}
                className="px-4 py-2 text-xs font-medium text-[#52504C] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleImportCsv}
                disabled={importing || !csvText.trim()}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-50 rounded-lg"
              >
                {importing ? 'Importing...' : 'Validate & Import'}
              </button>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Permanently delete customer record?"
        message={`This permanently removes "${deleteTarget?.name}" and their contact/consent record from MarketMate AI.`}
        confirmLabel="Delete Permanently"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
