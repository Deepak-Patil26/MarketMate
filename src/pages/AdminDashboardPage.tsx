import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AnimatedCount, EASE_OUT_EXPO } from '../components/MotionPrimitives.tsx';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { BrandMark } from '../components/BrandMark.tsx';

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalBusinesses: number;
  totalCampaigns: number;
  activeCampaigns: number;
  totalCustomers: number;
  totalContentGenerations: number;
  totalOffers: number;
  totalInsights: number;
  totalAiCalls: number;
}

interface AdminBusiness {
  _id: string;
  name: string;
  category: string;
  location: string;
  currency: string;
  ownerId?: { name: string; email: string; isActive: boolean };
  subscription?: { planTier: string; aiGenerationsUsed: number; monthlyAiLimit: number } | null;
  createdAt: string;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  business?: { name: string; category: string } | null;
  lastLoginAt?: string | null;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [businesses, setBusinesses] = useState<AdminBusiness[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<
    Array<{ _id: string; action: string; details: string; status: string; createdAt: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'businesses' | 'users' | 'logs'>('businesses');

  const loadAdmin = async () => {
    setLoading(true);
    try {
      const [statsRes, bizRes, usrRes] = await Promise.all([
        apiClient.get('/admin/stats'),
        apiClient.get('/admin/businesses'),
        apiClient.get('/admin/users'),
      ]);
      setStats(statsRes.data.data.stats);
      setLogs(statsRes.data.data.recentLogs || []);
      setBusinesses(bizRes.data.data.items || []);
      setUsers(usrRes.data.data.items || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  const toggleUserStatus = async (target: AdminUser) => {
    try {
      await apiClient.patch(`/admin/users/${target.id}/status`, { isActive: !target.isActive });
      showToast(
        `${target.email} ${target.isActive ? 'suspended' : 'reactivated'}.`,
        'success'
      );
      loadAdmin();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#171717]">
      <header className="bg-[#171717] text-white border-b border-[#292929] px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandMark inverted />
          <span className="text-xs font-medium text-[#A7A29A] border-l border-[#292929] pl-3">
            Platform Admin
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <Link
            to="/"
            className="text-[#A7A29A] hover:text-white inline-flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
          <span className="text-[#A7A29A] hidden sm:inline font-mono">{user?.email}</span>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/admin/login');
            }}
            className="inline-flex items-center gap-1 font-medium text-[#E78B58] hover:underline"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="pb-4 border-b border-[#E4DFD6]">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#171717]">
            Platform Oversight
          </h1>
          <p className="text-sm text-[#52504C] mt-1">
            Monitor registered small businesses, user accounts, and Gemini API activity across the workspace.
          </p>
        </div>

        {loading ? (
          <div className="h-48 bg-white border border-[#E4DFD6] rounded-xl animate-pulse" />
        ) : (
          <>
            <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
              <div className="grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-[#E4DFD6]">
                <div className="p-4">
                  <p className="text-xs text-[#76726A]">Registered Businesses</p>
                  <p className="font-display text-2xl font-bold text-[#171717] tabular-nums mt-1">
                    <AnimatedCount value={stats?.totalBusinesses ?? 0} />
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#76726A]">Business Owners</p>
                  <p className="font-display text-2xl font-bold text-[#171717] tabular-nums mt-1">
                    <AnimatedCount value={stats?.totalUsers ?? 0} />{' '}
                    <span className="font-sans text-xs text-[#315BDB] font-medium">
                      (<AnimatedCount value={stats?.activeUsers ?? 0} /> active)
                    </span>
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#76726A]">Total Campaigns</p>
                  <p className="font-display text-2xl font-bold text-[#171717] tabular-nums mt-1">
                    <AnimatedCount value={stats?.totalCampaigns ?? 0} />
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#76726A]">Customer Records</p>
                  <p className="font-display text-2xl font-bold text-[#171717] tabular-nums mt-1">
                    <AnimatedCount value={stats?.totalCustomers ?? 0} />
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#76726A]">Total AI Calls</p>
                  <p className="font-display text-2xl font-bold text-[#315BDB] tabular-nums mt-1">
                    <AnimatedCount value={stats?.totalAiCalls ?? 0} />
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-white border border-[#E4DFD6] rounded-lg w-fit">
              {(
                [
                  { key: 'businesses', label: 'Registered Businesses' },
                  { key: 'users', label: 'User Accounts' },
                  { key: 'logs', label: 'AI & Activity Logs' },
                ] as const
              ).map((t) => {
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={`relative px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      active ? 'text-white' : 'text-[#52504C] hover:text-[#171717]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-tab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-[#315BDB] rounded-md"
                      />
                    )}
                    <span className="relative z-10">{t.label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {tab === 'businesses' && (
                <motion.div
                  key="businesses"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  className="bg-white border border-[#E4DFD6] rounded-xl overflow-x-auto"
                >
                <table className="w-full text-left border-collapse min-w-[720px] text-sm">
                  <thead>
                    <tr className="border-b border-[#E4DFD6] bg-[#F5F2EB] text-[11px] font-medium uppercase tracking-wider text-[#76726A]">
                      <th className="py-2.5 px-4">Business</th>
                      <th className="py-2.5 px-4">Owner</th>
                      <th className="py-2.5 px-4">Location</th>
                      <th className="py-2.5 px-4">Plan Tier</th>
                      <th className="py-2.5 px-4 text-right">AI Usage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DFD6]">
                    {businesses.map((b) => (
                      <tr key={b._id} className="hover:bg-[#F5F2EB]/60">
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#171717]">{b.name}</p>
                          <p className="text-xs text-[#76726A]">{b.category}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-[#171717]">{b.ownerId?.name}</p>
                          <p className="text-xs text-[#76726A]">{b.ownerId?.email}</p>
                        </td>
                        <td className="py-3 px-4 text-[#52504C]">{b.location}</td>
                        <td className="py-3 px-4 capitalize text-xs font-semibold text-[#315BDB]">
                          {b.subscription?.planTier || 'free'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-[#171717]">
                          {b.subscription?.aiGenerationsUsed ?? 0} /{' '}
                          {b.subscription?.monthlyAiLimit ?? 25}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </motion.div>
              )}

              {tab === 'users' && (
                <motion.div
                  key="users"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  className="bg-white border border-[#E4DFD6] rounded-xl overflow-x-auto"
                >
                <table className="w-full text-left border-collapse min-w-[720px] text-sm">
                  <thead>
                    <tr className="border-b border-[#E4DFD6] bg-[#F5F2EB] text-[11px] font-medium uppercase tracking-wider text-[#76726A]">
                      <th className="py-2.5 px-4">User</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 px-4">Business</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DFD6]">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-[#F5F2EB]/60">
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#171717]">{u.name}</p>
                          <p className="text-xs text-[#76726A]">{u.email}</p>
                        </td>
                        <td className="py-3 px-4 capitalize text-xs font-medium text-[#52504C]">
                          {u.role}
                        </td>
                        <td className="py-3 px-4 text-[#52504C]">{u.business?.name || '—'}</td>
                        <td className="py-3 px-4 text-xs">
                          <span
                            className={
                              u.isActive ? 'text-[#315BDB] font-medium' : 'text-rose-700 font-medium'
                            }
                          >
                            {u.isActive ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {u.id !== user?.id && (
                            <button
                              type="button"
                              onClick={() => toggleUserStatus(u)}
                              className="px-3 py-1 text-xs font-medium text-[#171717] border border-[#D6D0C4] rounded-md hover:bg-[#ECE8DF]"
                            >
                              {u.isActive ? 'Suspend' : 'Reactivate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </motion.div>
              )}

              {tab === 'logs' && (
                <motion.div
                  key="logs"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  className="bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#E4DFD6]"
                >
                  {logs.map((log) => (
                    <div key={log._id} className="p-4 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-medium text-[#171717]">{log.details}</p>
                        <p className="text-xs font-mono text-[#76726A]">{log.action}</p>
                      </div>
                      <span className="text-xs font-mono text-[#76726A] tabular-nums shrink-0">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </main>
    </div>
  );
}
