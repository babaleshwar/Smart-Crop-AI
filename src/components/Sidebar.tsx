import { useState } from 'react';
import {
  BookOpen,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Sprout,
  UserCheck,
  X,
} from 'lucide-react';
import type { ActivePage, AuthSession } from '../types/crop';

interface SidebarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  onLogout: () => void;
  session: AuthSession;
  backendConnected: boolean;
  cropCount: number;
}

interface NavItem {
  id: ActivePage;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Overview & recent tests',
    icon: LayoutDashboard,
  },
  {
    id: 'analysis',
    label: 'Soil Analysis',
    description: 'Predict optimal crop',
    icon: FlaskConical,
  },
  {
    id: 'catalog',
    label: 'Crop Catalog',
    description: '16 crops & compare',
    icon: BookOpen,
  },
];

export function Sidebar({
  activePage,
  onNavigate,
  onLogout,
  session,
  backendConnected,
  cropCount,
}: SidebarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = NAV_ITEMS.map((item) =>
    item.id === 'catalog'
      ? { ...item, description: `${cropCount} dataset crops & compare` }
      : item
  );

  const handleSelect = (page: ActivePage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Mobile / Tablet Top Navbar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-emerald-100 shadow-xs">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shadow-xs">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-bold text-slate-900 text-base block leading-tight">
                Smart Crop AI
              </span>
              <span className="text-[11px] text-emerald-700 font-medium">
                {backendConnected ? 'SQLite API Connected' : 'Local Browser Mode'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 flex items-center justify-center transition cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-primary-nav"
            aria-label="Primary"
            className="border-t border-emerald-100 bg-white px-4 py-3 space-y-1.5 animate-fade-slide-up"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isCurrent = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition cursor-pointer ${
                    isCurrent
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-600 px-1">
                <UserCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">{session.username}</strong> •{' '}
                  {session.role}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Logout
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 bg-white border-r border-emerald-100 min-h-dvh sticky top-0 h-dvh justify-between p-5">
        <div>
          {/* Brand */}
          <div className="flex items-center gap-3 px-2 pb-6 border-b border-emerald-100">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white flex items-center justify-center shadow-sm">
              <Sprout className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold text-slate-900 text-lg leading-tight">
                Smart Crop AI
              </p>
              <p className="text-xs text-emerald-700 font-medium">
                Precision Crop Advisor
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Primary" className="mt-6 space-y-1.5">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Workspace
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isCurrent = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`w-full group flex items-center gap-3 rounded-xl px-3.5 py-3 text-left transition cursor-pointer border ${
                    isCurrent
                      ? 'bg-emerald-700 border-emerald-700 text-white shadow-sm shadow-emerald-900/10'
                      : 'bg-transparent border-transparent text-slate-700 hover:bg-emerald-50 hover:border-emerald-100 hover:text-emerald-950'
                  }`}
                >
                  <div
                    className={`h-9 w-9 rounded-lg flex items-center justify-center transition ${
                      isCurrent
                        ? 'bg-white/15 text-white'
                        : 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold leading-tight">
                      {item.label}
                    </span>
                    <span
                      className={`block text-xs mt-0.5 ${
                        isCurrent ? 'text-emerald-100' : 'text-slate-500'
                      }`}
                    >
                      {item.description}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User & System Status Card */}
        <div className="space-y-3 pt-4 border-t border-emerald-100">
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-700">Engine Mode</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                {backendConnected ? 'API + SQLite' : 'Offline Ready'}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              {session.avatarUrl ? (
                <img
                  src={session.avatarUrl}
                  alt={session.fullName || session.username}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover border border-emerald-200 shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-emerald-700 text-white text-xs font-bold flex items-center justify-center uppercase shrink-0">
                  {(session.fullName || session.username).slice(0, 2)}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {session.fullName || session.username}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {session.email ?? session.role}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-700 text-sm font-semibold px-4 py-2.5 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
