import React, { useState } from 'react';
import {
  CalendarCheck,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Settings,
  Store,
  Tag,
  Ticket,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { StatusLabel, TopGoLogo } from '../shared/TopGoBrand';
import { MerchantAssetsFinance } from './MerchantAssetsFinance';
import { MerchantMenuPrototype } from './MerchantMenuPrototype';
import { MerchantOperations } from './MerchantOperations';
import { MerchantOverview } from './MerchantOverview';
import { MerchantProfile } from './MerchantProfile';

type MerchantTab =
  | 'overview'
  | 'profile'
  | 'menu'
  | 'deals'
  | 'bookings'
  | 'reviews'
  | 'photos'
  | 'vouchers'
  | 'finance'
  | 'settings';

interface MerchantNavItem {
  id: MerchantTab;
  label: string;
  icon: React.ReactNode;
}

const MERCHANT_NAV_ITEMS: MerchantNavItem[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'profile', label: 'Shop Profile', icon: <Store className="w-4 h-4" /> },
  { id: 'menu', label: 'Menu Management', icon: <UtensilsCrossed className="w-4 h-4" /> },
  { id: 'deals', label: 'Deals & Promotions', icon: <Tag className="w-4 h-4" /> },
  { id: 'bookings', label: 'Booking Management', icon: <CalendarCheck className="w-4 h-4" /> },
  { id: 'reviews', label: 'Review Management', icon: <MessageSquareText className="w-4 h-4" /> },
  { id: 'photos', label: 'Photos Management', icon: <ImageIcon className="w-4 h-4" /> },
  { id: 'vouchers', label: 'Shop Vouchers', icon: <Ticket className="w-4 h-4" /> },
  { id: 'finance', label: 'Finance / Wallet', icon: <Wallet className="w-4 h-4" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
];

export const MerchantShell: React.FC = () => {
  const { state, activeMerchantId, setActiveSystem, showToast } = useTopGo();
  const [activeTab, setActiveTab] = useState<MerchantTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const merchant =
    state.merchants.find((m) => m.id === activeMerchantId) || state.merchants[0];

  if (!merchant) {
    return (
      <div className="min-h-[calc(100vh-44px)] bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center max-w-md">
          <p className="text-sm font-semibold text-slate-900">No merchant store available</p>
          <p className="text-xs text-slate-500 mt-1">
            Add or activate a merchant store in Platform CMS to open Merchant CMS.
          </p>
        </div>
      </div>
    );
  }

  const pendingBookingCount = state.bookings.filter(
    (b) => b.merchantId === merchant.id && b.status === 'pending'
  ).length;

  const unrepliedReviewCount = state.reviews.filter(
    (r) => r.merchantId === merchant.id && r.status === 'approved' && !r.merchantReply
  ).length;

  const activeNavLabel =
    MERCHANT_NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Overview';

  const handleNavigate = (tab: string) => {
    const valid = MERCHANT_NAV_ITEMS.some((item) => item.id === tab);
    if (valid) {
      setActiveTab(tab as MerchantTab);
      setMobileMenuOpen(false);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 h-14 border-b border-slate-200 flex items-center justify-between shrink-0">
        <TopGoLogo variant="orange" subtitle="Merchant Store CMS" compact />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close merchant sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Store identity summary */}
      <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/70">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Managing Store
        </p>
        <p className="text-sm font-bold text-slate-900 truncate mt-0.5">{merchant.name}</p>
        <div className="flex items-center justify-between gap-2 mt-1.5">
          <span className="text-xs text-slate-500 truncate">{merchant.district}</span>
          <StatusLabel status={merchant.status} />
        </div>
      </div>

      <nav
        aria-label="Merchant CMS sidebar"
        className="flex-1 overflow-y-auto p-3 space-y-0.5"
      >
        {MERCHANT_NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const badgeCount =
            item.id === 'bookings'
              ? pendingBookingCount
              : item.id === 'reviews'
              ? unrepliedReviewCount
              : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span
                  className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-orange-100 text-orange-700'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 bg-slate-50/50">
        <button
          type="button"
          onClick={() => {
            setActiveSystem('user');
            showToast(`Viewing live User App — check ${merchant.name} updates`);
          }}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5 text-orange-600" />
          <span>View Live in User App</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-44px)] bg-slate-100/75 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-[calc(100vh-44px)]">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/45">
          <div className="w-72 h-full">{sidebarContent}</div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open Merchant CMS menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-slate-500 truncate">
              Merchant CMS / {merchant.name} / {activeNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-500">
              Store ID:{' '}
              <span className="font-mono text-slate-700">{merchant.id}</span>
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-500 text-white font-display font-bold text-xs flex items-center justify-center">
              {merchant.name.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <MerchantOverview merchant={merchant} onNavigate={handleNavigate} />
          )}

          {activeTab === 'profile' && <MerchantProfile merchant={merchant} />}

          {activeTab === 'menu' && <MerchantMenuPrototype merchant={merchant} />}

          {(activeTab === 'deals' ||
            activeTab === 'bookings' ||
            activeTab === 'reviews') && (
            <MerchantOperations merchant={merchant} section={activeTab} />
          )}

          {(activeTab === 'photos' ||
            activeTab === 'vouchers' ||
            activeTab === 'finance' ||
            activeTab === 'settings') && (
            <MerchantAssetsFinance merchant={merchant} section={activeTab} />
          )}
        </main>
      </div>
    </div>
  );
};
