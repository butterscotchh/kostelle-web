import React from 'react';
import {
  Bell,
  Building2,
  ClipboardList,
  Home,
  LayoutDashboard,
  Receipt,
  Search,
  User,
} from 'lucide-react';
import { AppRoute, UserRole } from '../types/kostelle';
import { useKostella } from '../context/KostellaContext';
import { KostelleLogoMark } from './SharedWidgets';

interface NavTab {
  routeName: AppRoute['name'];
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface AppNavigationProps {
  role: UserRole;
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  userName?: string;
  isGuest?: boolean;
  unpaidCount?: number;
  pendingAppCount?: number;
}

export const AppNavigation: React.FC<AppNavigationProps> = ({
  role,
  currentRoute,
  onNavigate,
  userName,
  isGuest,
  unpaidCount = 0,
  pendingAppCount = 0,
}) => {
  const { searchQuery, setSearchQuery } = useKostella();

  const tenantTabs: NavTab[] = [
    { routeName: 'search', label: 'Cari Kos', icon: Search },
    { routeName: 'rentalStatus', label: 'Sewa Saya', icon: Home },
    {
      routeName: 'notifications',
      label: 'Tagihan',
      icon: Bell,
      badgeCount: unpaidCount > 0 ? unpaidCount : undefined,
    },
    { routeName: 'account', label: 'Akun', icon: User },
  ];

  const ownerTabs: NavTab[] = [
    {
      routeName: 'ownerDashboard',
      label: 'Ringkasan',
      icon: LayoutDashboard,
      badgeCount: pendingAppCount > 0 ? pendingAppCount : undefined,
    },
    { routeName: 'ownerManageRooms', label: 'Kelola Kamar', icon: Building2 },
    {
      routeName: 'ownerBilling',
      label: 'Tagihan & Kas',
      icon: Receipt,
      badgeCount: unpaidCount > 0 ? unpaidCount : undefined,
    },
    { routeName: 'ownerAccount', label: 'Akun', icon: User },
  ];

  const tabs = role === 'OWNER' ? ownerTabs : tenantTabs;

  const isTabActive = (tabName: AppRoute['name']) => {
    if (currentRoute.name === tabName) return true;
    if (tabName === 'search' && (currentRoute.name === 'detail' || currentRoute.name === 'application')) {
      return true;
    }
    if (tabName === 'notifications' && currentRoute.name === 'payment') {
      return true;
    }
    return false;
  };

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentRoute.name !== 'search') {
      onNavigate({ name: 'search' });
    }
  };

  return (
    <>
      {/* Desktop Storefront Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Lockup */}
          <button
            type="button"
            onClick={() =>
              onNavigate(role === 'OWNER' ? { name: 'ownerDashboard' } : { name: 'search' })
            }
            className="flex items-center gap-2.5 text-left shrink-0 group"
          >
            <KostelleLogoMark size={36} />
            <span className="font-display text-[21px] font-extrabold tracking-tight text-[#4B3F35] group-hover:text-[#3A3028] transition-colors whitespace-nowrap">
              Kostelle
            </span>
          </button>

          {/* Zone 2: Inline Search (Tenant Discovery) + Navigation */}
          <div className="hidden md:flex items-center gap-6 flex-1 justify-center max-w-3xl">
            {role !== 'OWNER' && (
              <form onSubmit={handleHeaderSearchSubmit} className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (currentRoute.name !== 'search') {
                      onNavigate({ name: 'search' });
                    }
                  }}
                  placeholder="Cari nama kos, kawasan UGM, Pogung..."
                  className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] text-sm text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:bg-white focus:border-[#4B3F35] transition-colors"
                />
              </form>
            )}

            <nav className="flex items-center gap-1" aria-label="Navigasi utama">
              {tabs.map((tab) => {
                const active = isTabActive(tab.routeName);
                return (
                  <button
                    key={tab.routeName}
                    type="button"
                    onClick={() => onNavigate({ name: tab.routeName } as AppRoute)}
                    className={`relative px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      active
                        ? 'text-[#4B3F35] bg-[#F4F2EE]'
                        : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.badgeCount !== undefined && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#10B981] text-white leading-none tabular-nums">
                        {tab.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Zone 3: Auth / Account Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isGuest ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'login', role: 'TENANT' })}
                  className="px-3.5 py-2 rounded-lg border border-[#D1D5DB] text-[#111827] hover:bg-[#F9FAFB] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'register', role: 'TENANT' })}
                  className="hidden sm:inline-flex px-4 py-2 rounded-lg bg-[#4B3F35] hover:bg-[#3A3028] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Daftar
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onNavigate(role === 'OWNER' ? { name: 'ownerAccount' } : { name: 'account' })
                }
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] transition-colors whitespace-nowrap shrink-0"
              >
                <div className="w-7 h-7 rounded-md bg-[#4B3F35] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {(userName || 'K').charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline text-sm font-semibold text-[#111827] max-w-[140px] truncate">
                  {userName || 'Pengguna'}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Compact Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E5E7EB] px-2 py-1"
        aria-label="Navigasi bawah"
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = isTabActive(tab.routeName);
            return (
              <button
                key={tab.routeName}
                type="button"
                onClick={() => onNavigate({ name: tab.routeName } as AppRoute)}
                className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-lg transition-colors ${
                  active ? 'text-[#4B3F35] bg-[#F4F2EE]' : 'text-[#6B7280]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-4 h-4" />
                  {tab.badgeCount !== undefined && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-3.5 px-1 rounded-full bg-[#10B981] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {tab.badgeCount}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold mt-0.5 whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export const TenantBreadcrumb: React.FC<{
  stepLabel: string;
  onBack: () => void;
}> = ({ stepLabel, onBack }) => (
  <div className="flex items-center justify-between gap-3 mb-5 pb-3 border-b border-[#E5E7EB]">
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-2 text-sm font-semibold text-[#4B3F35] hover:text-[#3A3028] transition-colors whitespace-nowrap"
    >
      <span aria-hidden="true">←</span>
      <span>Kembali</span>
    </button>
    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
      <ClipboardList className="w-3.5 h-3.5" />
      <span>{stepLabel}</span>
    </div>
  </div>
);
