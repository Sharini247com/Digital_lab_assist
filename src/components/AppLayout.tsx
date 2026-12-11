import {
  ArrowLeftRight,
  Boxes,
  ClockAlert,
  Cpu,
  Database,
  History,
  LayoutDashboard,
  Menu,
  PackageMinus,
  PackagePlus,
  Settings,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useLab } from '../context/LabContext';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
  badgeTone?: 'danger' | 'info';
}

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'Dashboard',
    subtitle: 'Real-time overview of laboratory stock, active issues, and returns',
  },
  '/inventory': {
    title: 'Equipment Inventory',
    subtitle: 'Manage lab equipment catalog, RFID tag UIDs, and stock levels',
  },
  '/issue': {
    title: 'Issue Equipment',
    subtitle: 'Assign equipment to students manually or via RFID tag simulation',
  },
  '/return': {
    title: 'Return Equipment',
    subtitle: 'Process partial or complete equipment returns and update stock',
  },
  '/pending': {
    title: 'Pending & Overdue Returns',
    subtitle: 'Monitor unreturned equipment, due dates, and overdue alerts',
  },
  '/history': {
    title: 'Transaction History',
    subtitle: 'Complete audit log of additions, stock edits, issues, and returns',
  },
  '/settings': {
    title: 'Settings & Integration',
    subtitle: 'Supabase PostgreSQL setup and future ESP32 + RC522 RFID configuration',
  },
};

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { metrics, isSupabaseMode } = useLab();
  const location = useLocation();

  const currentMeta = PAGE_META[location.pathname] ?? {
    title: 'LabAssist',
    subtitle: 'Smart Laboratory Equipment Management System',
  };

  const navItems: NavItem[] = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/inventory', label: 'Equipment Inventory', icon: Boxes },
    { to: '/issue', label: 'Issue Equipment', icon: PackageMinus },
    { to: '/return', label: 'Return Equipment', icon: PackagePlus },
    {
      to: '/pending',
      label: 'Pending Returns',
      icon: ClockAlert,
      badge: metrics.overdueReturnsCount > 0 ? metrics.overdueReturnsCount : metrics.pendingReturnsCount,
      badgeTone: metrics.overdueReturnsCount > 0 ? 'danger' : 'info',
    },
    { to: '/history', label: 'Transaction History', icon: History },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[#356CF6] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] transition-colors ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.badgeTone === 'danger'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-[#356CF6]/25 text-[#DCE8FF]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Navy Blue Sidebar */}
      <aside className="hidden w-68 shrink-0 flex-col bg-[#111B36] text-white lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#356CF6] text-white shadow-xs">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <span className="block font-display text-base font-bold tracking-tight text-white">
              LabAssist
            </span>
            <span className="block text-[11px] text-slate-400">
              Smart Lab Inventory
            </span>
          </div>
        </div>

        {renderNavLinks()}

        {/* Sidebar Footer Status */}
        <div className="m-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
            <Database className="h-3.5 w-3.5 text-[#356CF6]" />
            <span>{isSupabaseMode ? 'Supabase Connected' : 'Local Demo Storage'}</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            {isSupabaseMode
              ? 'Persistent PostgreSQL database active.'
              : 'Data saves in browser. Connect Supabase in Settings anytime.'}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#111B36]/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#111B36] text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#356CF6] text-white">
                  <Cpu className="h-5 w-5" />
                </div>
                <span className="font-display text-base font-bold">LabAssist</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean White Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-[#EAF2FF] hover:text-[#111B36] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-[#111B36] sm:text-lg">
                {currentMeta.title}
              </h1>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              to="/settings"
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition md:inline-flex ${
                isSupabaseMode
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'border-[#DCE8FF] bg-[#EAF2FF] text-[#356CF6] hover:bg-[#DCE8FF]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSupabaseMode ? 'bg-emerald-500' : 'bg-[#356CF6]'
                }`}
              />
              {isSupabaseMode ? 'Supabase Live' : 'Demo Mode'}
            </Link>

            <Link
              to="/return"
              className="hidden items-center gap-1.5 rounded-xl border border-[#DCE8FF] bg-[#EAF2FF] px-3 py-2 text-xs font-semibold text-[#111B36] transition hover:bg-[#DCE8FF] sm:inline-flex"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-[#356CF6]" />
              Return
            </Link>

            <Link
              to="/issue"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#356CF6] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2557D6]"
            >
              <PackageMinus className="h-3.5 w-3.5" />
              Issue Equipment
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
