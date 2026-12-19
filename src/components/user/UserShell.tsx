import React, { useEffect, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Compass,
  Globe,
  Home,
  MapPin,
  Tag,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { LANGUAGE_LABELS, t } from '../../logic/i18n';
import { ExploreFilterState, Language } from '../../types/topgo';
import { TopGoLogo } from '../shared/TopGoBrand';
import { AskAiDrawer } from './AskAiDrawer';
import { LocationSelectorModal } from './LocationSelectorModal';
import { UserBookings } from './UserBookings';
import {
  UserBoostRankSheet,
  UserCampaignDetailView,
  UserCampaignLeaderboardView,
} from './UserCampaignFlows';
import { UserCommunity } from './UserCommunity';
import { UserDeals } from './UserDeals';
import { UserExplore } from './UserExplore';
import { UserHome } from './UserHome';
import { UserProductDetail } from './UserProductDetail';
import { UserProfile } from './UserProfile';
import { UserShopDetail } from './UserShopDetail';

export type UserRoute =
  | 'home'
  | 'nearby'
  | 'community'
  | 'deals'
  | 'profile'
  | 'shop'
  | 'product'
  | 'bookings'
  | 'campaign'
  | 'campaign_leaderboard';

const DEFAULT_EXPLORE_FILTERS: ExploreFilterState = {
  search: '',
  city: 'Phnom Penh',
  mainCategoryId: 'all',
  subcategoryId: 'all',
  priceLevels: [],
  maxDistanceKm: 2,
  openNow: false,
  openLate: false,
  under20: false,
  reviewerTagKeywords: [],
  paymentMethodIds: [],
  sortKey: 'nearest',
};

export const UserShell: React.FC = () => {
  const {
    state,
    language,
    setLanguage,
    selectedCity,
    userCoordinates,
    userSession,
    userMeData,
    markNotificationRead,
    markAllNotificationsRead,
  } = useTopGo();

  const [route, setRoute] = useState<UserRoute>('home');
  const [selectedMerchantId, setSelectedMerchantId] = useState<string>('m_malis');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [dealsInitialTab, setDealsInitialTab] = useState<'browse' | 'wallet'>('browse');
  const [highlightedDealId, setHighlightedDealId] = useState<string | null>(null);
  const [nearbyInitialMode, setNearbyInitialMode] = useState<'shops' | 'products'>('shops');
  const [nearbyInitialView, setNearbyInitialView] = useState<'list' | 'map'>('list');
  const [profileInitialSubView, setProfileInitialSubView] = useState<string>('overview');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('camp_coffee_week');
  const [boostCampaignId, setBoostCampaignId] = useState<string | null>(null);

  const [askAiOpen, setAskAiOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const [exploreFilters, setExploreFilters] = useState<ExploreFilterState>({
    ...DEFAULT_EXPLORE_FILTERS,
    city: selectedCity,
    maxDistanceKm: state.platformSettings.searchConfig?.defaultNearbyRadiusKm ?? 2,
  });

  // Sync city changes into explore filters
  useEffect(() => {
    setExploreFilters((prev) => ({ ...prev, city: selectedCity }));
  }, [selectedCity]);

  const userNotifications = userMeData?.notifications ?? state.notifications;
  const announcements = userMeData?.platformAnnouncements ?? [];
  const unreadCount = userNotifications.filter((n) => !n.read).length;

  const openShop = (merchantId: string) => {
    setSelectedMerchantId(merchantId);
    setRoute('shop');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProduct = (productId: string) => {
    setSelectedProductId(productId);
    setRoute('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openExploreWithCategory = (categoryId: string, subcategoryId = 'all') => {
    setNearbyInitialMode('shops');
    setNearbyInitialView('list');
    setExploreFilters((prev) => ({
      ...prev,
      city: selectedCity,
      mainCategoryId: categoryId,
      subcategoryId,
      maxDistanceKm: state.platformSettings.searchConfig?.maxNearbyRadiusKm ?? 25,
    }));
    setRoute('nearby');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openNearbyWithPreset = (preset: Partial<ExploreFilterState>, view: 'list' | 'map' = 'list') => {
    setNearbyInitialMode('shops');
    setNearbyInitialView(view);
    setExploreFilters({
      ...DEFAULT_EXPLORE_FILTERS,
      city: selectedCity,
      maxDistanceKm: state.platformSettings.searchConfig?.defaultNearbyRadiusKm ?? 2,
      ...preset,
    });
    setRoute('nearby');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDeal = (dealId?: string) => {
    setHighlightedDealId(dealId ?? null);
    setDealsInitialTab('browse');
    setRoute('deals');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openWallet = () => {
    setHighlightedDealId(null);
    setDealsInitialTab('wallet');
    setRoute('deals');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProfileSection = (subView: string) => {
    setProfileInitialSubView(subView);
    setRoute('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const locationDisplayLabel = userCoordinates?.label || selectedCity;

  const bottomNavItems: {
    id: 'home' | 'nearby' | 'community' | 'deals' | 'profile';
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'home', label: t(language, 'home'), icon: <Home className="w-5 h-5" /> },
    { id: 'nearby', label: t(language, 'nearby'), icon: <Compass className="w-5 h-5" /> },
    { id: 'community', label: t(language, 'community'), icon: <Users className="w-5 h-5" /> },
    { id: 'deals', label: t(language, 'bestDeal'), icon: <Tag className="w-5 h-5" /> },
    { id: 'profile', label: t(language, 'profile'), icon: <UserIcon className="w-5 h-5" /> },
  ];

  const openCampaign = (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    setRoute('campaign');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isNavActive = (id: string) => {
    if (route === id) return true;
    if (route === 'bookings' && id === 'profile') return true;
    if ((route === 'campaign' || route === 'campaign_leaderboard') && id === 'home') return true;
    if ((route === 'shop' || route === 'product') && id === 'nearby') return true;
    return false;
  };

  const isKhmerFont = userMeData?.preferences?.fontPreference === 'khmer';

  return (
    <div
      className={`min-h-[calc(100vh-44px)] bg-slate-200/70 flex justify-center ${
        isKhmerFont ? 'font-mode-khmer' : ''
      }`}
    >
      {/* Centered Mobile Viewport Container */}
      <div className="w-full max-w-md min-h-[calc(100vh-44px)] bg-slate-50 shadow-xl border-x border-slate-200 relative flex flex-col">
        {/* Sticky Mobile Header */}
        <header className="sticky top-[44px] z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3.5 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setRoute('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label="Go to TopGo Home"
              className="cursor-pointer shrink-0"
            >
              <TopGoLogo variant="green" compact />
            </button>

            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              aria-label={t(language, 'locationSelector')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-xs font-semibold text-slate-800 max-w-[148px] cursor-pointer transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-green-600 shrink-0" />
              <span className="truncate">{locationDisplayLabel}</span>
              <ChevronDown className="w-3 h-3 text-slate-500 shrink-0" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Language Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-label="Change language"
                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-slate-500" />
                <span>{language.toUpperCase()}</span>
              </button>
              {langMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-32 bg-white rounded-2xl shadow-xl border border-slate-200 py-1 z-40">
                  {state.platformSettings.enabledLanguages.map((lng: Language) => (
                    <button
                      key={lng}
                      type="button"
                      onClick={() => {
                        setLanguage(lng);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs font-medium flex items-center justify-between cursor-pointer ${
                        language === lng
                          ? 'bg-green-50 text-green-700 font-bold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{LANGUAGE_LABELS[lng]}</span>
                      <span className="text-[10px] uppercase text-slate-400">{lng}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={t(language, 'notifications')}
              className="relative w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 pb-24">
          {route === 'home' && (
            <UserHome
              onOpenAskAi={() => setAskAiOpen(true)}
              onOpenLocation={() => setLocationModalOpen(true)}
              onSelectCategory={(catId) => openExploreWithCategory(catId)}
              onOpenMerchant={openShop}
              onOpenProduct={openProduct}
              onOpenExplore={openNearbyWithPreset}
              onOpenExploreProducts={() => {
                setNearbyInitialMode('products');
                setRoute('nearby');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenDeal={openDeal}
              onOpenCommunity={() => {
                setRoute('community');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenLoyaltySection={openProfileSection}
              onOpenCampaign={openCampaign}
              onOpenBoostCampaign={(id) => setBoostCampaignId(id)}
              onOpenCampaignProfileSection={(sub) => openProfileSection(sub)}
            />
          )}

          {route === 'nearby' && (
            <UserExplore
              filters={exploreFilters}
              setFilters={setExploreFilters}
              initialMode={nearbyInitialMode}
              initialViewMode={nearbyInitialView}
              onOpenLocation={() => setLocationModalOpen(true)}
              onOpenMerchant={openShop}
              onOpenProduct={openProduct}
              onOpenAskAi={() => setAskAiOpen(true)}
            />
          )}

          {route === 'community' && (
            <UserCommunity onOpenMerchant={openShop} />
          )}

          {route === 'shop' && (
            <UserShopDetail
              merchantId={selectedMerchantId}
              onBack={() => setRoute('nearby')}
              onOpenDeals={() => openDeal()}
              onOpenProduct={openProduct}
              onOpenBookings={() => setRoute('bookings')}
            />
          )}

          {route === 'product' && (
            <UserProductDetail
              productId={selectedProductId}
              onBack={() => setRoute('nearby')}
              onOpenMerchant={openShop}
              onOpenProduct={openProduct}
              onOpenDeal={openDeal}
            />
          )}

          {route === 'deals' && (
            <UserDeals
              initialTab={dealsInitialTab}
              highlightedDealId={highlightedDealId}
              onOpenMerchant={openShop}
            />
          )}

          {route === 'bookings' && (
            <UserBookings
              onOpenMerchant={openShop}
              onExplore={() => openNearbyWithPreset({ sortKey: 'recommended' })}
            />
          )}

          {route === 'campaign' && (
            <UserCampaignDetailView
              campaignId={selectedCampaignId}
              onBack={() => setRoute('home')}
              onOpenLeaderboard={(id) => {
                setSelectedCampaignId(id);
                setRoute('campaign_leaderboard');
              }}
              onOpenBoost={(id) => setBoostCampaignId(id)}
              onOpenEarnScores={() => openProfileSection('earn_scores')}
              onOpenMerchantShop={openShop}
            />
          )}

          {route === 'campaign_leaderboard' && (
            <UserCampaignLeaderboardView
              campaignId={selectedCampaignId}
              onBack={() => setRoute('campaign')}
              onOpenBoost={(id) => setBoostCampaignId(id)}
            />
          )}

          {route === 'profile' && (
            <UserProfile
              initialSubView={profileInitialSubView}
              onOpenMerchant={openShop}
              onOpenBookings={() => setRoute('bookings')}
              onOpenWallet={openWallet}
              onOpenCommunity={() => setRoute('community')}
              onExploreShops={() => setRoute('nearby')}
              onOpenCampaign={openCampaign}
              onOpenBoostCampaign={(id) => setBoostCampaignId(id)}
            />
          )}
        </main>

        {/* Fixed 5-Tab Mobile Bottom Navigation */}
        <nav
          aria-label="User Mobile Bottom Navigation"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 px-1"
        >
          {bottomNavItems.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'deals') setDealsInitialTab('browse');
                  if (item.id === 'profile') setProfileInitialSubView('overview');
                  setRoute(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                  active ? 'text-green-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span
                  className={`flex items-center justify-center transition-transform ${
                    active && item.id === 'community'
                      ? 'w-9 h-9 rounded-full bg-green-100 text-green-700 -mt-1'
                      : active
                      ? 'scale-105'
                      : ''
                  }`}
                >
                  {item.icon}
                </span>
                <span className="truncate max-w-[72px]">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Notifications Mobile Sheet */}
        {notifOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
            role="dialog"
            aria-modal="true"
            aria-label={t(language, 'notifications')}
          >
            <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[80vh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-base text-slate-900">
                    {t(language, 'notifications')}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {userSession ? `Signed in as ${userSession.user.name}` : 'Guest view'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
                    >
                      {t(language, 'markAllRead')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-4 overflow-y-auto space-y-2.5">
                {announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-orange-700">
                        Platform Announcement
                      </span>
                      <span className="text-[10px] text-slate-500">{ann.createdAt}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 mt-1">{ann.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{ann.body}</p>
                  </div>
                ))}

                {userNotifications.length === 0 && announcements.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    No notifications yet.
                  </div>
                ) : (
                  userNotifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        if (n.type === 'booking') setRoute('bookings');
                        if (n.type === 'deal') openWallet();
                      }}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                        n.read
                          ? 'bg-white border-slate-200'
                          : 'bg-green-50/60 border-green-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">{n.title}</p>
                        {!n.read && (
                          <span className="w-2 h-2 rounded-full bg-green-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.body}</p>
                      <p className="text-[10px] text-slate-400 mt-1">{n.createdAt}</p>
                    </button>
                  ))
                )}

                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    openProfileSection('notifications');
                  }}
                  className="w-full py-2.5 text-xs font-semibold text-green-700 hover:bg-green-50 rounded-xl cursor-pointer"
                >
                  Open Notification Preferences
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modals */}
        <LocationSelectorModal
          open={locationModalOpen}
          onClose={() => setLocationModalOpen(false)}
        />
        <AskAiDrawer
          open={askAiOpen}
          onClose={() => setAskAiOpen(false)}
          onSelectMerchant={openShop}
          onSelectProduct={openProduct}
          onOpenDeal={(dealId) => openDeal(dealId)}
        />
        <UserBoostRankSheet
          campaignId={boostCampaignId}
          onClose={() => setBoostCampaignId(null)}
          onOpenEarnScores={() => openProfileSection('earn_scores')}
        />
      </div>
    </div>
  );
};
