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
  const tenantTabs: NavTab[] = [
    { routeName: 'search', label: 'Cari', icon: Search },
    { routeName: 'rentalStatus', label: 'Sewa', icon: Home },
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
      label: 'Beranda',
      icon: LayoutDashboard,
      badgeCount: pendingAppCount > 0 ? pendingAppCount : undefined,
    },
    { routeName: 'ownerManageRooms', label: 'Kamar', icon: Building2 },
    {
      routeName: 'ownerBilling',
      label: 'Tagihan',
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

  return (
    <>
      {/* Desktop Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() =>
              onNavigate(role === 'OWNER' ? { name: 'ownerDashboard' } : { name: 'search' })
            }
            className="flex items-center gap-2.5 text-left shrink-0"
          >
            <KostelleLogoMark size={34} />
            <div>
              <span className="text-lg font-extrabold tracking-tight text-[#1E293B] block leading-none">
                Kostelle
              </span>
              <span className="text-[11px] font-medium text-[#64748B] block mt-0.5">
                {role === 'OWNER' ? 'Portal Pemilik Kos' : 'Marketplace Kos'}
              </span>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1" aria-label="Navigasi utama">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = isTabActive(tab.routeName);
              return (
                <button
                  key={tab.routeName}
                  type="button"
                  onClick={() => onNavigate({ name: tab.routeName } as AppRoute)}
                  className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#EFEAE4] text-[#534538]'
                      : 'text-[#64748B] hover:text-[#1E293B] hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                  {tab.badgeCount !== undefined && (
                    <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-[#B91C1C] text-white leading-none tabular-nums">
                      {tab.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {isGuest ? (
              <button
                type="button"
                onClick={() => onNavigate({ name: 'login', role: 'TENANT' })}
                className="px-4 py-2 rounded-xl bg-[#6F5E4E] hover:bg-[#534538] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Masuk / Daftar
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onNavigate(role === 'OWNER' ? { name: 'ownerAccount' } : { name: 'account' })
                }
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-[#6F5E4E] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {(userName || 'K').charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline text-sm font-semibold text-[#1E293B] max-w-[140px] truncate">
                  {userName || 'Pengguna'}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E2E8F0] px-2 py-1.5"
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
                className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors ${
                  active ? 'text-[#6F5E4E] bg-[#EFEAE4]/60' : 'text-[#64748B]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {tab.badgeCount !== undefined && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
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
  <div className="flex items-center justify-between gap-3 mb-5">
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-2 text-sm font-semibold text-[#6F5E4E] hover:text-[#534538] transition-colors whitespace-nowrap"
    >
      <span aria-hidden="true">←</span>
      <span>Kembali</span>
    </button>
    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
      <ClipboardList className="w-3.5 h-3.5" />
      <span>{stepLabel}</span>
    </div>
  </div>
);
