import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { EASE_OUT_EXPO } from '../MotionPrimitives.tsx';

interface CampaignOption {
  _id: string;
  name: string;
}

interface LogMetricModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  campaigns: CampaignOption[];
  currency?: string;
  savingMetric: boolean;
  mCampaignId: string;
  setMCampaignId: (v: string) => void;
  mPlatform: string;
  setMPlatform: (v: string) => void;
  mDate: string;
  setMDate: (v: string) => void;
  mImpressions: string;
  setMImpressions: (v: string) => void;
  mClicks: string;
  setMClicks: (v: string) => void;
  mConversions: string;
  setMConversions: (v: string) => void;
  mEngagement: string;
  setMEngagement: (v: string) => void;
  mSpend: string;
  setMSpend: (v: string) => void;
  mRevenue: string;
  setMRevenue: (v: string) => void;
}

export function LogMetricModal({
  open,
  onClose,
  onSubmit,
  campaigns,
  currency,
  savingMetric,
  mCampaignId,
  setMCampaignId,
  mPlatform,
  setMPlatform,
  mDate,
  setMDate,
  mImpressions,
  setMImpressions,
  mClicks,
  setMClicks,
  mConversions,
  setMConversions,
  mEngagement,
  setMEngagement,
  mSpend,
  setMSpend,
  mRevenue,
  setMRevenue,
}: LogMetricModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-[#171717]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="log-metrics-modal-title"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="bg-white border border-[#E4DFD6] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD6]">
              <h2 id="log-metrics-modal-title" className="text-lg font-bold text-[#171717]">
                Log Campaign Metrics
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="text-[#76726A] hover:text-[#171717]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={onSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#171717]">Campaign</label>
                <select
                  value={mCampaignId}
                  onChange={(e) => setMCampaignId(e.target.value)}
                  className="mm-input"
                >
                  {campaigns.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Platform</label>
                  <select
                    value={mPlatform}
                    onChange={(e) => setMPlatform(e.target.value)}
                    className="mm-input"
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="Facebook">Facebook</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="X">X</option>
                    <option value="Google Business Profile">Google Business Profile</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Date</label>
                  <input
                    type="date"
                    value={mDate}
                    onChange={(e) => setMDate(e.target.value)}
                    className="mm-input"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Impressions</label>
                  <input
                    type="number"
                    min={0}
                    value={mImpressions}
                    onChange={(e) => setMImpressions(e.target.value)}
                    className="mm-input tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Clicks</label>
                  <input
                    type="number"
                    min={0}
                    value={mClicks}
                    onChange={(e) => setMClicks(e.target.value)}
                    className="mm-input tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Conversions</label>
                  <input
                    type="number"
                    min={0}
                    value={mConversions}
                    onChange={(e) => setMConversions(e.target.value)}
                    className="mm-input tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Engagement</label>
                  <input
                    type="number"
                    min={0}
                    value={mEngagement}
                    onChange={(e) => setMEngagement(e.target.value)}
                    className="mm-input tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">
                    Spend ({currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={mSpend}
                    onChange={(e) => setMSpend(e.target.value)}
                    className="mm-input tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">
                    Revenue (optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={mRevenue}
                    onChange={(e) => setMRevenue(e.target.value)}
                    placeholder="Leave blank if unknown"
                    className="mm-input tabular-nums"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#E4DFD6]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-[#52504C] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMetric}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg"
                >
                  {savingMetric ? 'Saving...' : 'Save Metric'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface CsvMetricsModalProps {
  open: boolean;
  onClose: () => void;
  campaigns: CampaignOption[];
  mCampaignId: string;
  setMCampaignId: (v: string) => void;
  csvText: string;
  setCsvText: (v: string) => void;
  importingCsv: boolean;
  onImportCsv: () => void;
}

export function CsvMetricsModal({
  open,
  onClose,
  campaigns,
  mCampaignId,
  setMCampaignId,
  csvText,
  setCsvText,
  importingCsv,
  onImportCsv,
}: CsvMetricsModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-[#171717]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="csv-metrics-modal-title"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="bg-white border border-[#E4DFD6] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD6]">
              <h2 id="csv-metrics-modal-title" className="text-lg font-bold text-[#171717]">
                Import Campaign Metrics CSV
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="text-[#76726A] hover:text-[#171717]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <select
              value={mCampaignId}
              onChange={(e) => setMCampaignId(e.target.value)}
              className="mm-input"
            >
              {campaigns.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                setCsvText(
                  'platform,date,impressions,clicks,conversions,engagement,spend,revenue\nInstagram,2026-12-01,1500,82,11,140,35,275\nWhatsApp,2026-12-02,420,95,18,160,15,410'
                )
              }
              className="text-xs font-semibold text-[#315BDB] hover:underline"
            >
              Load sample metrics CSV
            </button>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="mm-input font-mono text-xs"
              placeholder="platform,date,impressions,clicks,conversions,engagement,spend,revenue"
            />
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E4DFD6]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#52504C] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onImportCsv}
                disabled={importingCsv || !csvText.trim()}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-50 rounded-lg"
              >
                {importingCsv ? 'Importing...' : 'Import Metrics'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
