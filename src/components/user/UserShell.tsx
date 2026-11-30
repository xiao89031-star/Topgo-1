import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  Compass,
  Globe,
  Home,
  MapPin,
  Tag,
  User,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { LANGUAGE_LABELS, t } from '../../logic/i18n';
import { ExploreFilterState, Language } from '../../types/topgo';
import { TopGoLogo } from '../shared/TopGoBrand';
import { AskAiDrawer } from './AskAiDrawer';
import { UserBookings } from './UserBookings';
import { UserDeals } from './UserDeals';
import { UserExplore } from './UserExplore';
import { UserHome } from './UserHome';
import { UserProfile } from './UserProfile';
import { UserShopDetail } from './UserShopDetail';

type UserRoute = 'home' | 'explore' | 'deals' | 'bookings' | 'profile' | 'shop';

export const UserShell: React.FC = () => {
  const {
    state,
    language,
    setLanguage,
    selectedCity,
    setSelectedCity,
    markAllNotificationsRead,
  } = useTopGo();

  const [route, setRoute] = useState<UserRoute>('home');
  const [selectedMerchantId, setSelectedMerchantId] = useState<string | null>(null);
  const [pendingDealId, setPendingDealId] = useState<string | null>(null);
  const [askAiOpen, setAskAiOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [exploreFilters, setExploreFilters] = useState<ExploreFilterState>({
    search: '',
    city: selectedCity,
    mainCategoryId: 'all',
    subcategoryId: 'all',
    priceLevels: [],
    maxDistanceKm: 15,
    openNow: false,
    openLate: false,
    under20: false,
    reviewerTagKeywords: [],
    paymentMethodIds: [],
    sortKey: 'recommended',
  });

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const cities = [
    'All Cities',
    ...state.platformSettings.locations
      .filter((l) => l.status === 'active')
      .map((l) => l.city),
  ];

  const openMerchant = (id: string) => {
    setSelectedMerchantId(id);
    setRoute('shop');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCategoryInExplore = (categoryId: string) => {
    setExploreFilters((prev) => ({
      ...prev,
      mainCategoryId: categoryId,
      subcategoryId: 'all',
    }));
    setRoute('explore');
  };

  const openSearchInExplore = (query: string) => {
    setExploreFilters((prev) => ({
      ...prev,
      search: query,
    }));
    setRoute('explore');
  };

  const openDeals = (dealId?: string) => {
    if (dealId) setPendingDealId(dealId);
    setRoute('deals');
  };

  const navLinks: { id: Exclude<UserRoute, 'shop'>; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: t(language, 'home'), icon: <Home className="w-5 h-5" /> },
    { id: 'explore', label: t(language, 'explore'), icon: <Compass className="w-5 h-5" /> },
    { id: 'deals', label: t(language, 'deals'), icon: <Tag className="w-5 h-5" /> },
    { id: 'bookings', label: t(language, 'bookings'), icon: <Calendar className="w-5 h-5" /> },
    { id: 'profile', label: t(language, 'profile'), icon: <User className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-[calc(100vh-44px)] bg-slate-50 flex flex-col">
      {/* Clean 3-Zone Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 rounded-lg"
            aria-label="TopGo Home"
          >
            <TopGoLogo variant="green" />
          </button>

          <nav
            aria-label="Primary user navigation"
            className="hidden md:flex items-center gap-6"
          >
            {navLinks.map((link) => {
              const active =
                route === link.id || (route === 'shop' && link.id === 'explore');
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => setRoute(link.id)}
                  className={`text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                    active
                      ? 'text-green-700 border-green-600'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <label className="hidden sm:flex items-center gap-1 text-xs font-medium text-slate-700 bg-slate-100 rounded-xl px-2.5 py-1.5">
              <MapPin className="w-3.5 h-3.5 text-green-600 shrink-0" />
              <select
                aria-label="Current location"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1 text-xs font-medium text-slate-700 bg-slate-100 rounded-xl px-2.5 py-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <select
                aria-label="Language selector"
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                {(['en', 'zh', 'km'] as Language[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </label>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-green-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-slate-900">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-semibold text-green-700 cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {state.notifications.slice(0, 5).map((n) => (
                      <div
                        key={n.id}
                        className={`p-3.5 text-xs ${!n.read ? 'bg-green-50/40' : ''}`}
                      >
                        <p className="font-semibold text-slate-900">{n.title}</p>
                        <p className="text-slate-600 mt-0.5">{n.body}</p>
                        <p className="text-[11px] text-slate-400 mt-1">{n.createdAt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1">
        {route === 'home' && (
          <UserHome
            onSelectCategory={openCategoryInExplore}
            onSelectMerchant={openMerchant}
            onSearchSubmit={openSearchInExplore}
            onOpenExplore={() => setRoute('explore')}
            onOpenDeals={openDeals}
            onOpenAskAi={() => setAskAiOpen(true)}
          />
        )}

        {route === 'explore' && (
          <UserExplore
            filters={exploreFilters}
            onChangeFilters={setExploreFilters}
            onSelectMerchant={openMerchant}
          />
        )}

        {route === 'shop' && selectedMerchantId && (
          <UserShopDetail
            merchantId={selectedMerchantId}
            onBack={() => setRoute('explore')}
            onOpenDealCheckout={(dealId) => openDeals(dealId)}
            onBookingCreated={() => setRoute('bookings')}
          />
        )}

        {route === 'deals' && (
          <UserDeals
            initialDealId={pendingDealId}
            onClearInitialDeal={() => setPendingDealId(null)}
            onSelectMerchant={openMerchant}
          />
        )}

        {route === 'bookings' && <UserBookings onSelectMerchant={openMerchant} />}

        {route === 'profile' && (
          <UserProfile
            onSelectMerchant={openMerchant}
            onGoBookings={() => setRoute('bookings')}
            onGoDeals={() => setRoute('deals')}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (56px height -> well under 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 h-14"
      >
        {navLinks.map((link) => {
          const active =
            route === link.id || (route === 'shop' && link.id === 'explore');
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => setRoute(link.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-green-700' : 'text-slate-500'
              }`}
            >
              {link.icon}
              <span className="truncate max-w-full px-1">{link.label}</span>
            </button>
          );
        })}
      </nav>

      <AskAiDrawer
        open={askAiOpen}
        onClose={() => setAskAiOpen(false)}
        onSelectMerchant={openMerchant}
        onOpenDeal={(dealId) => openDeals(dealId)}
      />
    </div>
  );
};
