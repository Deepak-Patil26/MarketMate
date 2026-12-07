import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutGrid,
  Package,
  PenTool,
  Megaphone,
  Users,
  PieChart,
  Tag,
  BarChart2,
  Sparkles,
  Bookmark,
  Settings,
  Menu,
  X,
  LogOut,
  Shield,
  ChevronsUpDown,
  Search,
  Bell,
  ChevronDown,
  Building2,
  FileCode,
  ArrowRight,
  Check,
} from 'lucide-react';
import { apiClient } from '../api/client.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { BrandMark } from './BrandMark.tsx';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const PRIMARY_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/dashboard/products', label: 'Products', icon: Package },
  { to: '/dashboard/content-studio', label: 'Content Studio', icon: PenTool },
  { to: '/dashboard/campaigns', label: 'Campaigns', icon: Megaphone },
  { to: '/dashboard/customers', label: 'Customers', icon: Users },
  { to: '/dashboard/segments', label: 'Segments', icon: PieChart },
  { to: '/dashboard/offers', label: 'Offers', icon: Tag },
  { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart2 },
  { to: '/dashboard/insights', label: 'AI Insights', icon: Sparkles },
  { to: '/dashboard/library', label: 'Content Library', icon: Bookmark },
];

const SECONDARY_NAV: NavItem[] = [
  { to: '/dashboard/business', label: 'Business Profile', icon: Building2 },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

interface ActivityItem {
  _id: string;
  action: string;
  details: string;
  createdAt: string;
}

interface SearchHit {
  id: string;
  type: 'Page' | 'Product' | 'Campaign' | 'Customer';
  title: string;
  subtitle: string;
  to: string;
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, business, subscription, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [hasUnreadNotif, setHasUnreadNotif] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const switcherRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const allNav = [...PRIMARY_NAV, ...SECONDARY_NAV];
  const currentNav = allNav.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  // Close popovers on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (switcherRef.current && !switcherRef.current.contains(target)) setSwitcherOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Keyboard shortcut Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setSwitcherOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Focus search input when modal opens
  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  // Fetch recent real workspace activity for notifications
  useEffect(() => {
    let active = true;
    apiClient
      .get('/analytics/summary')
      .then((res) => {
        if (!active) return;
        const list: ActivityItem[] = res.data?.data?.recentActivities || [];
        setActivities(list);
        if (list.length > 0) {
          const seenId = sessionStorage.getItem('mm_seen_activity_id');
          setHasUnreadNotif(seenId !== list[0]._id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  // Live workspace search across pages + real API entities
  useEffect(() => {
    if (!searchOpen) return;
    const q = searchQuery.trim().toLowerCase();
    const routeHits: SearchHit[] = allNav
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
            subtitle: `${p.category} · ${business?.currency || ''} ${p.price}`,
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
  }, [searchOpen, searchQuery, business?.currency]);

  const handleOpenNotifs = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setUserMenuOpen(false);
    if (next && activities.length > 0) {
      sessionStorage.setItem('mm_seen_activity_id', activities[0]._id);
      setHasUnreadNotif(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={() => setMobileOpen(false)}
        className={({ isActive }) =>
          `relative group flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
            isActive
              ? 'text-[#171717] font-semibold'
              : 'text-[#52504C] hover:text-[#171717] hover:bg-[#E4DFD6]/50'
          }`
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.span
                layoutId="sidebar-active-item"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 bg-white border border-[#E4DFD6] rounded-lg shadow-[0_2px_6px_rgba(23,23,23,0.05)]"
              />
            )}
            <Icon
              className={`relative z-10 w-4 h-4 shrink-0 transition-colors ${
                isActive ? 'text-[#315BDB]' : 'text-[#76726A] group-hover:text-[#171717]'
              }`}
            />
            <span className="relative z-10 truncate">{item.label}</span>
          </>
        )}
      </NavLink>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#EFECE4] border-r border-[#E4DFD6]">
      {/* Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between shrink-0">
        <Link
          to="/dashboard"
          className="flex items-center gap-2.5 text-[15px] font-bold tracking-tight text-[#171717] whitespace-nowrap font-display"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark className="w-6 h-6 shrink-0" />
          <span>MarketMate</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-[#76726A] hover:text-[#171717] rounded-md"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Business Switcher */}
      {business && (
        <div className="px-3 pb-3 relative" ref={switcherRef}>
          <button
            type="button"
            onClick={() => setSwitcherOpen((o) => !o)}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white border border-[#E4DFD6] hover:border-[#315BDB]/50 text-left transition-colors shadow-[0_1px_2px_rgba(23,23,23,0.03)]"
            aria-expanded={switcherOpen}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {business.logoUrl ? (
                <img
                  src={business.logoUrl}
                  alt={business.name}
                  className="w-6 h-6 rounded-md object-cover border border-[#E4DFD6] shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="w-6 h-6 rounded-md bg-[#171717] text-[#F5F2EB] text-[10px] font-bold flex items-center justify-center shrink-0">
                  {business.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#171717] truncate leading-tight">
                  {business.name}
                </p>
                <p className="text-[11px] text-[#76726A] truncate leading-tight mt-0.5">
                  {business.category} · {business.currency}
                </p>
              </div>
            </div>
            <ChevronsUpDown className="w-3.5 h-3.5 text-[#76726A] shrink-0" />
          </button>

          <AnimatePresence>
            {switcherOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="absolute left-3 right-3 top-full mt-1 z-40 bg-white border border-[#E4DFD6] rounded-xl shadow-[0_14px_34px_rgba(23,23,23,0.12)] p-1.5 space-y-0.5"
              >
                <div className="px-2.5 py-1.5 flex items-center justify-between text-xs text-[#171717] bg-[#F5F2EB] rounded-lg">
                  <span className="font-semibold truncate">{business.name}</span>
                  <Check className="w-3.5 h-3.5 text-[#315BDB] shrink-0" />
                </div>
                {subscription && (
                  <p className="px-2.5 py-1 text-[11px] text-[#76726A] tabular-nums">
                    Plan: <span className="capitalize text-[#171717] font-medium">{subscription.planTier}</span> ·{' '}
                    {subscription.aiGenerationsUsed}/{subscription.monthlyAiLimit} AI calls
                  </p>
                )}
                <div className="border-t border-[#E4DFD6] my-1" />
                <Link
                  to="/dashboard/business"
                  onClick={() => {
                    setSwitcherOpen(false);
                    setMobileOpen(false);
                  }}
                  className="block px-2.5 py-1.5 text-xs text-[#52504C] hover:text-[#171717] hover:bg-[#F5F2EB] rounded-lg"
                >
                  Edit Business Profile
                </Link>
                <Link
                  to="/business-model"
                  onClick={() => {
                    setSwitcherOpen(false);
                    setMobileOpen(false);
                  }}
                  className="block px-2.5 py-1.5 text-xs text-[#52504C] hover:text-[#171717] hover:bg-[#F5F2EB] rounded-lg"
                >
                  Plans & Business Model
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Navigation Links */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5"
        aria-label="Dashboard navigation"
      >
        {PRIMARY_NAV.map(renderNavItem)}

        <div className="pt-3 mt-3 border-t border-[#E4DFD6] space-y-0.5">
          {SECONDARY_NAV.map(renderNavItem)}

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#315BDB] hover:bg-white transition-colors whitespace-nowrap"
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span>Admin Console</span>
            </Link>
          )}
        </div>
      </nav>

      {/* Bottom Quota & Account Summary */}
      <div className="p-3 border-t border-[#E4DFD6] shrink-0 space-y-2.5">
        {subscription && (
          <div className="px-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#76726A]">
              <span>Monthly AI Usage</span>
              <span className="font-mono tabular-nums text-[#171717] font-medium">
                {subscription.aiGenerationsUsed}/{subscription.monthlyAiLimit}
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#E4DFD6] rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      (subscription.aiGenerationsUsed / Math.max(1, subscription.monthlyAiLimit)) *
                        100
                    )
                  )}%`,
                }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="h-full bg-[#315BDB] rounded-full"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 px-2 py-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-full bg-[#171717] text-[#F5F2EB] text-[10px] font-semibold flex items-center justify-center shrink-0">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#171717] truncate">{user?.name}</p>
              <p className="text-[11px] text-[#76726A] truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="p-1.5 text-[#76726A] hover:text-[#B91C1C] rounded-md hover:bg-white transition-colors shrink-0"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F2EB] flex">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:bg-[#315BDB] focus:text-white focus:rounded-lg focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-[#171717]/40"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-64 max-w-[85vw] h-full z-10"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Minimal Top Navigation: Breadcrumbs | Search | Notifications | User Menu */}
        <header className="h-14 bg-white/90 backdrop-blur-md border-b border-[#E4DFD6] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-[#52504C] hover:text-[#171717] rounded-md"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] min-w-0">
              <Link
                to="/dashboard"
                className="hidden sm:inline text-[#76726A] hover:text-[#171717] transition-colors truncate max-w-[160px]"
              >
                {business?.name || 'Workspace'}
              </Link>
              <span className="hidden sm:inline text-[#D6D0C4]" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#171717] truncate">
                {currentNav?.label || 'Overview'}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Search Command Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#76726A] hover:text-[#171717] bg-[#F5F2EB] hover:bg-[#ECE8DF] border border-[#E4DFD6] rounded-lg transition-colors whitespace-nowrap"
              aria-label="Search workspace"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Search...</span>
              <kbd className="hidden md:inline font-mono text-[10px] text-[#76726A] px-1 py-0.2 bg-white border border-[#E4DFD6] rounded">
                ⌘K
              </kbd>
            </button>

            {/* Real Activity Notifications Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleOpenNotifs}
                className="relative p-1.5 text-[#52504C] hover:text-[#171717] hover:bg-[#ECE8DF] rounded-lg transition-colors"
                aria-label="Workspace notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="w-4 h-4" />
                {hasUnreadNotif && (
                  <span
                    className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#315BDB]"
                    aria-label="Unread activity"
                  />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-full mt-2 w-80 bg-white border border-[#E4DFD6] rounded-xl shadow-[0_14px_34px_rgba(23,23,23,0.12)] z-40 overflow-hidden"
                  >
                    <div className="px-4 py-2.5 border-b border-[#E4DFD6] flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#171717]">Recent Activity</span>
                      <span className="text-[11px] text-[#76726A] tabular-nums">
                        {activities.length} events
                      </span>
                    </div>
                    {activities.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#76726A]">
                        Workspace events will appear here as you create products, campaigns, and
                        customer records.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#ECE8DF] max-h-72 overflow-y-auto">
                        {activities.slice(0, 6).map((act) => (
                          <div key={act._id} className="px-4 py-2.5 space-y-0.5">
                            <p className="text-xs text-[#171717] leading-snug">{act.details}</p>
                            <p className="text-[11px] font-mono text-[#76726A] tabular-nums">
                              {new Date(act.createdAt).toLocaleString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-lg hover:bg-[#ECE8DF] transition-colors"
                aria-expanded={userMenuOpen}
                aria-label="Account menu"
              >
                <span className="w-6 h-6 rounded-full bg-[#315BDB] text-white text-[10px] font-semibold flex items-center justify-center">
                  {initials}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#76726A]" />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-full mt-2 w-56 bg-white border border-[#E4DFD6] rounded-xl shadow-[0_14px_34px_rgba(23,23,23,0.12)] z-40 p-1.5"
                  >
                    <div className="px-2.5 py-2 border-b border-[#ECE8DF] mb-1">
                      <p className="text-xs font-semibold text-[#171717] truncate">{user?.name}</p>
                      <p className="text-[11px] text-[#76726A] truncate">{user?.email}</p>
                    </div>
                    <Link
                      to="/dashboard/business"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#52504C] hover:text-[#171717] hover:bg-[#F5F2EB] rounded-lg"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Business Profile</span>
                    </Link>
                    <Link
                      to="/dashboard/settings"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#52504C] hover:text-[#171717] hover:bg-[#F5F2EB] rounded-lg"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Preferences & Security</span>
                    </Link>
                    <a
                      href="/api/docs"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#52504C] hover:text-[#171717] hover:bg-[#F5F2EB] rounded-lg"
                    >
                      <FileCode className="w-3.5 h-3.5" />
                      <span>API Documentation</span>
                    </a>
                    <div className="border-t border-[#ECE8DF] my-1" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main
          id="dashboard-main"
          className="flex-1 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 max-w-[1320px] w-full mx-auto"
        >
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Command / Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 bg-[#171717]/40 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] px-4"
            onClick={() => setSearchOpen(false)}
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
                  onClick={() => setSearchOpen(false)}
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
                        setSearchOpen(false);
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
    </div>
  );
}
