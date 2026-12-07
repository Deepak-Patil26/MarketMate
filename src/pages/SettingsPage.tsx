import { useEffect, useState } from 'react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

export default function SettingsPage() {
  const { user, business, subscription, refreshBusiness, refreshSession } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [preferredLanguage, setPreferredLanguage] = useState(business?.preferredLanguage || 'English');
  const [currency, setCurrency] = useState(business?.currency || 'USD');
  const [monthlyBudget, setMonthlyBudget] = useState(String(business?.monthlyBudget ?? 0));
  const [maxDiscountPercent, setMaxDiscountPercent] = useState(
    String(business?.maxDiscountPercent ?? 40)
  );

  const [integrations, setIntegrations] = useState<{
    geminiApiConfigured: boolean;
    persistentDatabaseConfigured?: boolean;
    smtpConfigured: boolean;
    socialPublishingConnected: boolean;
    paymentGatewayConnected: boolean;
  } | null>(null);

  useEffect(() => {
    apiClient
      .get('/settings')
      .then((res) => {
        setIntegrations(res.data.data.integrations);
      })
      .catch(() => {});
  }, []);

  const updateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.patch('/users/profile', { name });
      await refreshSession();
      showToast('Account name updated.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/users/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password changed successfully.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const updatePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.patch('/settings/preferences', {
        preferredLanguage,
        currency,
        monthlyBudget: Number(monthlyBudget || 0),
        maxDiscountPercent: Number(maxDiscountPercent || 40),
      });
      await refreshBusiness();
      showToast('Marketing preferences updated.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const switchDemoPlan = async (planTier: 'free' | 'starter' | 'professional') => {
    try {
      await apiClient.patch('/businesses/me/subscription-demo', { planTier });
      await refreshBusiness();
      showToast(`Demo plan switched to ${planTier}.`, 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-5 border-b border-[#E4DFD6]">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#171717]">Settings</h1>
        <p className="text-sm text-[#52504C] mt-1">
          Account credentials, marketing preferences, demo quota preview, and system integrations.
        </p>
      </div>

      <div className="bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#E4DFD6]">
        <form onSubmit={updateProfile} className="p-6 space-y-4">
          <div>
            <h2 className="font-display text-sm font-bold text-[#171717]">Account Profile</h2>
            <p className="text-xs text-[#76726A]">Owner name and login email</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="mm-input" />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">Email</label>
              <input disabled value={user?.email || ''} className="mm-input" />
            </div>
          </div>
          <div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg transition-colors"
            >
              Update Account Name
            </button>
          </div>
        </form>

        {business && (
          <form onSubmit={updatePreferences} className="p-6 space-y-4">
            <div>
              <h2 className="font-display text-sm font-bold text-[#171717]">
                Business & Guardrail Preferences
              </h2>
              <p className="text-xs text-[#76726A]">
                Default language, currency, budget, and offer discount cap
              </p>
            </div>
            <div className="grid sm:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Language</label>
                <input
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="mm-input"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Currency</label>
                <input
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  className="mm-input uppercase"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Monthly Budget</label>
                <input
                  type="number"
                  min={0}
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                  className="mm-input tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Max Discount %</label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={maxDiscountPercent}
                  onChange={(e) => setMaxDiscountPercent(e.target.value)}
                  className="mm-input tabular-nums"
                />
              </div>
            </div>
            <div>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg transition-colors"
              >
                Save Preferences
              </button>
            </div>
          </form>
        )}

        {subscription && (
          <div className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-bold text-[#171717]">
                  Plan Quota Preview (Demo Mode)
                </h2>
                <p className="text-xs text-[#76726A] mt-0.5">
                  No payment gateway is connected. Switch tiers freely to preview monthly AI generation allowances.
                </p>
              </div>
              <p className="text-xs font-mono text-[#171717] tabular-nums">
                Usage: {subscription.aiGenerationsUsed}/{subscription.monthlyAiLimit} AI calls
              </p>
            </div>
            <div className="grid sm:grid-cols-3 border border-[#E4DFD6] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E4DFD6] overflow-hidden">
              {(['free', 'starter', 'professional'] as const).map((tier) => {
                const active = subscription.planTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => switchDemoPlan(tier)}
                    className={`p-4 text-left space-y-1 transition-colors ${
                      active
                        ? 'bg-[#DCD7F5]/45 ring-1 ring-inset ring-[#315BDB]'
                        : 'bg-white hover:bg-[#F5F2EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#171717] capitalize">
                        {tier} Plan
                      </p>
                      {active && (
                        <span className="text-[11px] font-semibold text-[#315BDB]">Active</span>
                      )}
                    </div>
                    <p className="text-xs text-[#52504C]">
                      {tier === 'free'
                        ? '25 AI calls / month'
                        : tier === 'starter'
                          ? '150 AI calls / month (Demo)'
                          : '600 AI calls / month (Demo)'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <form onSubmit={changePassword} className="p-6 space-y-4">
          <div>
            <h2 className="font-display text-sm font-bold text-[#171717]">Security & Password</h2>
            <p className="text-xs text-[#76726A]">Rotate your account password</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mm-input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mm-input"
              />
            </div>
          </div>
          <div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#171717] hover:bg-[#292929] rounded-lg transition-colors"
            >
              Update Password
            </button>
          </div>
        </form>

        {integrations && (
          <div className="p-6 space-y-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#171717]">
                External Integration Boundaries
              </h2>
              <p className="text-xs text-[#76726A]">Live status of connected services</p>
            </div>
            <div className="divide-y divide-[#E4DFD6] text-xs sm:text-sm border border-[#E4DFD6] rounded-lg">
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-[#171717]">Google Gemini API (Server-side)</span>
                <span
                  className={`text-xs font-medium ${
                    integrations.geminiApiConfigured ? 'text-[#315BDB]' : 'text-[#E78B58]'
                  }`}
                >
                  {integrations.geminiApiConfigured ? 'Configured' : 'API Key Not Configured'}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-[#171717]">MongoDB Persistence Layer</span>
                <span
                  className={`text-xs font-medium ${
                    integrations.persistentDatabaseConfigured ? 'text-[#315BDB]' : 'text-[#76726A]'
                  }`}
                >
                  {integrations.persistentDatabaseConfigured
                    ? 'External MONGODB_URI (Persistent)'
                    : 'Embedded Container MongoDB (Set MONGODB_URI for cloud persistence)'}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-[#171717]">Direct Social Auto-Publishing (Meta / X)</span>
                <span className="text-xs text-[#76726A]">
                  Not connected (Copy & Export workflow active)
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-[#171717]">Outbound Email (SMTP)</span>
                <span className="text-xs text-[#76726A]">
                  {integrations.smtpConfigured ? 'Configured' : 'Not configured'}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <span className="text-[#171717]">Payment Gateway (Stripe / Razorpay)</span>
                <span className="text-xs text-[#76726A]">
                  Not connected (Demo billing mode)
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
