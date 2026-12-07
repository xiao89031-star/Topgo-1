import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Flame,
  Grid2x2,
  Heart,
  MapPin,
  MessageCircle,
  Package,
  Search,
  Sparkles,
  Star,
  Tag,
  TrendingUp,
  X,
} from 'lucide-react';
import { useLoyaltyPrototype } from '../../context/LoyaltyPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { getLocalizedName, t } from '../../logic/i18n';
import {
  computeRecommendedMerchants,
  getMerchantDistanceKm,
  isBannerLive,
  isFeaturedShopLive,
} from '../../logic/topgoEngine';
import {
  ExploreFilterState,
  HomepageSectionConfig,
  HomepageSectionId,
  Merchant,
} from '../../types/topgo';
import { CategoryVisual, SafeImage, formatPriceLevel } from '../shared/TopGoBrand';

const REQUIRED_HOME_SECTIONS: {
  id: HomepageSectionId;
  defaultOrder: number;
  title: { en: string; zh: string; km: string };
}[] = [
  { id: 'banners', defaultOrder: 1, title: { en: 'Promotional Banners', zh: '首页轮播横幅', km: 'បដាផ្សព្វផ្សាយ' } },
  { id: 'categories', defaultOrder: 2, title: { en: 'Shop Categories', zh: '商户分类', km: 'ប្រភេទហាង' } },
  { id: 'featured', defaultOrder: 3, title: { en: 'Featured Shops', zh: '精选商户', km: 'ហាងពិសេស' } },
  { id: 'nearby', defaultOrder: 4, title: { en: 'Nearby Shops', zh: '附近好店', km: 'ហាងនៅជិតអ្នក' } },
  { id: 'top_rated', defaultOrder: 5, title: { en: 'Top Rated This Week', zh: '本周高分精选', km: 'ពិន្ទុខ្ពស់បំផុតប្រចាំសប្តាហ៍' } },
  { id: 'top_value', defaultOrder: 6, title: { en: 'Top Value · Under $10', zh: '高性价比 · $10以下', km: 'តម្លៃសមរម្យ ក្រោម $10' } },
  { id: 'most_popular', defaultOrder: 7, title: { en: 'Most Popular This Week', zh: '本周最受欢迎', km: 'ពេញនិយមបំផុតប្រចាំសប្តាហ៍' } },
  { id: 'group_deals', defaultOrder: 8, title: { en: 'Best Deals Near You', zh: '附近超值团购', km: 'ការបញ្ចុះតម្លៃល្អបំផុតជិតអ្នក' } },
  { id: 'open_near_you', defaultOrder: 9, title: { en: 'Open Near You', zh: '附近营业中', km: 'កំពុងបើកជិតអ្នក' } },
  { id: 'community_preview', defaultOrder: 10, title: { en: 'Community Highlights', zh: '社区精选动态', km: 'ការបង្ហោះសហគមន៍' } },
  { id: 'recommended', defaultOrder: 11, title: { en: 'Recommended For You', zh: '猜你喜欢', km: 'ណែនាំសម្រាប់អ្នក' } },
];

export const UserHome: React.FC<{
  onOpenAskAi: () => void;
  onOpenLocation: () => void;
  onSelectCategory: (categoryId: string) => void;
  onOpenMerchant: (merchantId: string) => void;
  onOpenProduct: (productId: string) => void;
  onOpenExplore: (preset: Partial<ExploreFilterState>, view?: 'list' | 'map') => void;
  onOpenExploreProducts: () => void;
  onOpenDeal: (dealId: string) => void;
  onOpenCommunity: () => void;
  onOpenLoyaltySection?: (subView: 'checkin' | 'rewards' | 'points_history' | 'my_rewards') => void;
}> = ({
  onOpenAskAi,
  onOpenLocation,
  onSelectCategory,
  onOpenMerchant,
  onOpenProduct,
  onOpenExplore,
  onOpenExploreProducts,
  onOpenDeal,
  onOpenCommunity,
  onOpenLoyaltySection,
}) => {
  const {
    state,
    language,
    selectedCity,
    userCoordinates,
    communityFeedPosts,
    toggleSavedShop,
  } = useTopGo();
  const { pointsSettings, earningMethods, activeLoyaltyUser } = useLoyaltyPrototype();
  const dailyCheckinPts =
    earningMethods.find((m) => m.methodKey === 'daily_checkin')?.pointsAmount ?? 5;

  const [searchText, setSearchText] = useState('');
  const [bannerIdx, setBannerIdx] = useState(0);
  const [moreCategoriesOpen, setMoreCategoriesOpen] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  const savedSet = new Set(currentUser?.savedShopIds ?? []);

  const searchConfig = state.platformSettings.searchConfig;
  const defaultRadiusKm = searchConfig?.defaultNearbyRadiusKm ?? 2;
  const topValueThreshold = searchConfig?.topValuePriceThresholdUsd ?? 10;

  const activeCategories = useMemo(
    () =>
      state.categories
        .filter((c) => c.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.categories]
  );

  const homepageCategories = useMemo(
    () =>
      activeCategories
        .filter((c) => c.showOnHomepage)
        .sort((a, b) => a.homepageOrder - b.homepageOrder),
    [activeCategories]
  );

  const activeCategorySet = useMemo(
    () => new Set(activeCategories.map((c) => c.id)),
    [activeCategories]
  );

  const cityMerchants = useMemo(() => {
    return state.merchants.filter(
      (m) =>
        m.status === 'active' &&
        activeCategorySet.has(m.mainCategoryId) &&
        (selectedCity === 'All Cities' || m.city === selectedCity)
    );
  }, [state.merchants, activeCategorySet, selectedCity]);

  const activeBanners = useMemo(
    () =>
      state.banners
        .filter((b) => isBannerLive(b, today))
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.banners, today]
  );

  const featuredMerchants = useMemo(() => {
    const byId = new Map(cityMerchants.map((m) => [m.id, m]));
    return state.featuredShops
      .filter((fs) => isFeaturedShopLive(fs, today))
      .sort((a, b) => a.displayPosition - b.displayPosition)
      .map((fs) => byId.get(fs.merchantId))
      .filter((m): m is Merchant => Boolean(m));
  }, [state.featuredShops, cityMerchants, today]);

  const nearbyMerchants = useMemo(() => {
    const withDist = cityMerchants
      .map((m) => ({ m, dist: getMerchantDistanceKm(m, userCoordinates) }))
      .sort((a, b) => a.dist - b.dist);
    const withinRadius = withDist.filter((x) => x.dist <= defaultRadiusKm);
    return (withinRadius.length > 0 ? withinRadius : withDist.slice(0, 6)).map((x) => x.m);
  }, [cityMerchants, userCoordinates, defaultRadiusKm]);

  const topRatedMerchants = useMemo(
    () =>
      [...cityMerchants]
        .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
        .slice(0, 6),
    [cityMerchants]
  );

  const mostPopularMerchants = useMemo(
    () =>
      [...cityMerchants]
        .sort((a, b) => b.popularityScore - a.popularityScore || b.views - a.views)
        .slice(0, 6),
    [cityMerchants]
  );

  const openNearYouMerchants = useMemo(
    () =>
      [...cityMerchants]
        .filter((m) => m.isOpenNow)
        .sort(
          (a, b) =>
            getMerchantDistanceKm(a, userCoordinates) -
            getMerchantDistanceKm(b, userCoordinates)
        )
        .slice(0, 6),
    [cityMerchants, userCoordinates]
  );

  const topValueProducts = useMemo(() => {
    const activeMerchantMap = new Map(cityMerchants.map((m) => [m.id, m]));
    return state.products
      .filter(
        (p) =>
          p.status === 'published' &&
          p.price <= topValueThreshold &&
          activeMerchantMap.has(p.merchantId)
      )
      .sort((a, b) => a.price - b.price)
      .slice(0, 6);
  }, [state.products, cityMerchants, topValueThreshold]);

  const topValueMerchants = useMemo(
    () =>
      [...cityMerchants]
        .filter((m) => m.avgPriceUsd <= topValueThreshold)
        .sort((a, b) => a.avgPriceUsd - b.avgPriceUsd)
        .slice(0, 6),
    [cityMerchants, topValueThreshold]
  );

  const activeDeals = useMemo(() => {
    const activeMerchantMap = new Map(cityMerchants.map((m) => [m.id, m]));
    return state.groupDeals
      .filter(
        (d) =>
          d.status === 'active' &&
          d.stock > 0 &&
          (!d.validFrom || today >= d.validFrom) &&
          (!d.validTo || today <= d.validTo) &&
          activeMerchantMap.has(d.merchantId)
      )
      .slice(0, 6);
  }, [state.groupDeals, cityMerchants, today]);

  const recommendedMerchants = useMemo(
    () => computeRecommendedMerchants(cityMerchants, state.recommendationSettings).combined.slice(0, 6),
    [cityMerchants, state.recommendationSettings]
  );

  // Merge CMS configured homepageSections with any missing Phase 4 sections
  const orderedSections = useMemo(() => {
    const byId = new Map<HomepageSectionId, HomepageSectionConfig>(
      state.homepageSections.map((s) => [s.id, s])
    );
    const merged: HomepageSectionConfig[] = [];

    for (const req of REQUIRED_HOME_SECTIONS) {
      const configured = byId.get(req.id);
      if (configured) {
        merged.push(configured);
      } else {
        merged.push({
          id: req.id,
          title: req.title,
          displayOrder: req.defaultOrder + 20,
          visible: true,
        });
      }
    }
    return merged.filter((s) => s.visible).sort((a, b) => a.displayOrder - b.displayOrder);
  }, [state.homepageSections]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenExplore({
      search: searchText,
      maxDistanceKm: searchConfig?.maxNearbyRadiusKm ?? 25,
    });
  };

  const renderMerchantCard = (merchant: Merchant, badgeLabel?: string) => {
    const cover =
      merchant.photos.find((p) => p.id === merchant.coverPhotoId)?.url ??
      merchant.photos[0]?.url;
    const cat = state.categories.find((c) => c.id === merchant.mainCategoryId);
    const distKm = getMerchantDistanceKm(merchant, userCoordinates);
    const isSaved = savedSet.has(merchant.id);

    return (
      <div
        key={merchant.id}
        className="w-60 shrink-0 snap-start rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs flex flex-col"
      >
        <div className="relative h-32 bg-slate-100">
          <button
            type="button"
            onClick={() => onOpenMerchant(merchant.id)}
            className="w-full h-full block cursor-pointer"
          >
            <SafeImage src={cover} alt={merchant.name} fallbackTitle={merchant.name} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleSavedShop(merchant.id);
            }}
            aria-label={isSaved ? 'Remove from saved' : 'Save shop'}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 shadow-sm flex items-center justify-center cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`}
            />
          </button>
          <span
            className={`absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold ${
              merchant.isOpenNow
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800/85 text-white'
            }`}
          >
            {merchant.isOpenNow ? t(language, 'openNow') : t(language, 'closed')}
          </span>
          {badgeLabel && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-orange-500 text-white">
              {badgeLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenMerchant(merchant.id)}
          className="p-3 text-left flex-1 flex flex-col justify-between cursor-pointer"
        >
          <div>
            <div className="flex items-start justify-between gap-1.5">
              <h3 className="font-display font-bold text-sm text-slate-900 line-clamp-1">
                {merchant.name}
              </h3>
              <span className="inline-flex items-center gap-0.5 text-xs font-bold text-slate-900 tabular-nums shrink-0">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {merchant.rating.toFixed(1)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              {cat ? getLocalizedName(cat.name, language) : ''} · {merchant.district}
            </p>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-600 mt-2.5 pt-2 border-t border-slate-100 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 text-green-600" />
              {distKm.toFixed(1)} km
            </span>
            <span>
              ~${merchant.avgPriceUsd} · {formatPriceLevel(merchant.priceLevel)}
            </span>
          </div>
        </button>
      </div>
    );
  };

  return (
    <div className="px-3.5 pt-3 space-y-5">
      {/* Mobile Search + Ask AI */}
      <div className="space-y-2.5">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t(language, 'searchPlaceholder')}
              aria-label={t(language, 'searchPlaceholder')}
              className="w-full h-11 pl-9 pr-3 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>
          <button
            type="button"
            onClick={onOpenAskAi}
            className="h-11 px-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-green-400" />
            <span>{t(language, 'askAi')}</span>
          </button>
        </form>

        {/* Quick GPS / City context pill */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
          <button
            type="button"
            onClick={onOpenLocation}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-green-700 font-medium cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-green-600" />
            <span>
              {userCoordinates ? userCoordinates.label : selectedCity} · Radius{' '}
              {defaultRadiusKm} km
            </span>
          </button>
          <button
            type="button"
            onClick={() => onOpenExplore({ sortKey: 'nearest' }, 'map')}
            className="font-semibold text-green-700 hover:underline cursor-pointer"
          >
            Map View
          </button>
        </div>

        {/* Loyalty Points & Daily Check-in Strip */}
        {onOpenLoyaltySection && (
          <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-green-700 text-white px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-xs">
            <button
              type="button"
              onClick={() => onOpenLoyaltySection('points_history')}
              className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Coins className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-extrabold text-xs tabular-nums truncate">
                  {activeLoyaltyUser.availablePoints.toLocaleString()} {pointsSettings.pointsName}
                </p>
                <p className="text-[10px] text-emerald-100 truncate tabular-nums">
                  {activeLoyaltyUser.consecutiveDays}-day streak ·{' '}
                  {activeLoyaltyUser.checkedInToday
                    ? 'Checked in today'
                    : `+${dailyCheckinPts} pts ready`}
                </p>
              </div>
            </button>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenLoyaltySection('checkin')}
                className="px-2.5 py-1.5 rounded-xl bg-white text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-emerald-50 cursor-pointer"
              >
                <CalendarCheck className="w-3.5 h-3.5" />
                <span>{activeLoyaltyUser.checkedInToday ? 'Streak' : 'Check In'}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLoyaltySection('rewards')}
                className="px-2.5 py-1.5 rounded-xl bg-white/15 border border-white/25 text-white text-[11px] font-bold hover:bg-white/25 cursor-pointer"
              >
                Rewards
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CMS Ordered Homepage Discovery Sections */}
      {orderedSections.map((section) => {
        if (section.id === 'banners') {
          if (activeBanners.length === 0) return null;
          const current = activeBanners[bannerIdx % activeBanners.length];
          return (
            <section key={section.id} aria-label={getLocalizedName(section.title, language)}>
              <div className="relative rounded-3xl overflow-hidden bg-slate-900 aspect-[16/9] shadow-sm">
                <SafeImage
                  src={current.image}
                  alt={current.title}
                  className="w-full h-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
                <div className="absolute inset-x-4 bottom-3.5 text-white">
                  <p className="font-display font-extrabold text-base leading-snug line-clamp-1">
                    {current.title}
                  </p>
                  <p className="text-xs text-slate-200 line-clamp-2 mt-0.5">
                    {current.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (current.linkType === 'merchant') onOpenMerchant(current.targetId);
                      else if (current.linkType === 'category') onSelectCategory(current.targetId);
                      else if (current.linkType === 'deal') onOpenDeal(current.targetId);
                      else onOpenExplore({});
                    }}
                    className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-700 text-xs font-bold text-white cursor-pointer"
                  >
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {activeBanners.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setBannerIdx((i) => (i - 1 + activeBanners.length) % activeBanners.length)
                      }
                      aria-label="Previous banner"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBannerIdx((i) => (i + 1) % activeBanners.length)}
                      aria-label="Next banner"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="absolute top-3 right-3 flex gap-1">
                      {activeBanners.map((b, idx) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setBannerIdx(idx)}
                          aria-label={`Banner ${idx + 1}`}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            idx === bannerIdx % activeBanners.length
                              ? 'w-4 bg-white'
                              : 'w-1.5 bg-white/50'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </section>
          );
        }

        if (section.id === 'categories') {
          const visibleGridCats = homepageCategories.slice(0, 7);
          return (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900">
                  {getLocalizedName(section.title, language)}
                </h2>
                <button
                  type="button"
                  onClick={() => setMoreCategoriesOpen(true)}
                  className="text-xs font-semibold text-green-700 cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {visibleGridCats.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl bg-white border border-slate-200 hover:border-green-500 cursor-pointer transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl bg-green-50 text-green-700 flex items-center justify-center overflow-hidden">
                      <CategoryVisual
                        icon={cat.icon}
                        imageUrl={cat.imageUrl}
                        alt={getLocalizedName(cat.name, language)}
                        iconClassName="w-5 h-5"
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-800 text-center line-clamp-2 leading-tight">
                      {getLocalizedName(cat.name, language)}
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setMoreCategoriesOpen(true)}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl bg-slate-100 border border-slate-200 hover:border-green-500 cursor-pointer transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-white text-slate-700 flex items-center justify-center">
                    <Grid2x2 className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-700 text-center">
                    {t(language, 'more')}
                  </span>
                </button>
              </div>
            </section>
          );
        }

        if (section.id === 'featured') {
          if (featuredMerchants.length === 0) return null;
          return (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900">
                  {getLocalizedName(section.title, language)}
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenExplore({ sortKey: 'recommended' })}
                  className="text-xs font-semibold text-green-700 cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                {featuredMerchants.map((m) => renderMerchantCard(m, 'Featured'))}
              </div>
            </section>
          );
        }

        if (section.id === 'nearby') {
          if (nearbyMerchants.length === 0) return null;
          return (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900">
                  {getLocalizedName(section.title, language)}
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenExplore({ sortKey: 'nearest' })}
                  className="text-xs font-semibold text-green-700 cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                {nearbyMerchants.map((m) => renderMerchantCard(m))}
              </div>
            </section>
          );
        }

        if (section.id === 'top_rated') {
          if (topRatedMerchants.length === 0) return null;
          return (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>{t(language, 'topRated')}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenExplore({ sortKey: 'top_rated' })}
                  className="text-xs font-semibold text-green-700 cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                {topRatedMerchants.map((m) => renderMerchantCard(m))}
              </div>
            </section>
          );
        }

        if (section.id === 'top_value') {
          if (topValueProducts.length === 0 && topValueMerchants.length === 0) return null;
          return (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-green-600" />
                  <span>{t(language, 'topValue')}</span>
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    topValueProducts.length > 0
                      ? onOpenExploreProducts()
                      : onOpenExplore({ sortKey: 'price_asc', under20: true })
                  }
                  className="text-xs font-semibold text-green-700 cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                {topValueProducts.map((p) => {
                  const shop = state.merchants.find((m) => m.id === p.merchantId);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onOpenProduct(p.id)}
                      className="w-48 shrink-0 snap-start rounded-2xl bg-white border border-slate-200 overflow-hidden text-left cursor-pointer shadow-xs"
                    >
                      <div className="h-28 bg-slate-100 relative">
                        <SafeImage src={p.images[0]} alt={p.name} />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-green-600 text-white text-[10px] font-bold tabular-nums">
                          ${p.price.toFixed(2)}
                        </span>
                      </div>
                      <div className="p-2.5">
                        <p className="font-display font-bold text-xs text-slate-900 line-clamp-1">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {shop?.name ?? 'TopGo Shop'}
                        </p>
                      </div>
                    </button>
                  );
                })}
                {topValueMerchants.map((m) => renderMerchantCard(m, `~$${m.avgPriceUsd}`))}
              </div>
            </section>
          );
        }

        if (section.id === 'most_popular') {
          if (mostPopularMerchants.length === 0) return null;
          return (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-orange-500" />
                  <span>{t(language, 'mostPopular')}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenExplore({ sortKey: 'most_popular' })}
                  className="text-xs font-semibold text-green-700 cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                {mostPopularMerchants.map((m) =>
                  renderMerchantCard(m, `${m.views.toLocaleString()} views`)
                )}
              </div>
            </section>
          );
        }

        if (section.id === 'group_deals') {
          if (activeDeals.length === 0) return null;
          return (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-500" />
                  <span>{t(language, 'groupDeals')}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenDeal('')}
                  className="text-xs font-semibold text-green-700 cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                {activeDeals.map((deal) => {
                  const shop = state.merchants.find((m) => m.id === deal.merchantId);
                  const pct =
                    deal.originalPrice > 0
                      ? Math.round(((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100)
                      : 0;
                  return (
                    <button
                      key={deal.id}
                      type="button"
                      onClick={() => onOpenDeal(deal.id)}
                      className="w-60 shrink-0 snap-start rounded-2xl bg-white border border-slate-200 overflow-hidden text-left cursor-pointer shadow-xs"
                    >
                      <div className="h-28 bg-slate-100 relative">
                        <SafeImage src={deal.image} alt={deal.title} />
                        {pct > 0 && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-orange-500 text-white text-[10px] font-bold">
                            -{pct}%
                          </span>
                        )}
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-semibold tabular-nums">
                          {deal.stock} left
                        </span>
                      </div>
                      <div className="p-3">
                        <p className="font-display font-bold text-xs text-slate-900 line-clamp-1">
                          {deal.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {shop?.name}
                        </p>
                        <div className="flex items-baseline gap-1.5 mt-2 tabular-nums">
                          <span className="font-display font-extrabold text-sm text-green-700">
                            ${deal.dealPrice}
                          </span>
                          <span className="text-xs text-slate-400 line-through">
                            ${deal.originalPrice}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        }

        if (section.id === 'open_near_you') {
          if (openNearYouMerchants.length === 0) return null;
          return (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  <span>{t(language, 'openNearYou')}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenExplore({ openNow: true, sortKey: 'nearest' })}
                  className="text-xs font-semibold text-green-700 cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                {openNearYouMerchants.map((m) => renderMerchantCard(m))}
              </div>
            </section>
          );
        }

        if (section.id === 'community_preview') {
          if (communityFeedPosts.length === 0) return null;
          return (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-green-600" />
                  <span>{t(language, 'communityPreview')}</span>
                </h2>
                <button
                  type="button"
                  onClick={onOpenCommunity}
                  className="text-xs font-semibold text-green-700 cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                {communityFeedPosts.slice(0, 6).map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={onOpenCommunity}
                    className="w-60 shrink-0 snap-start rounded-2xl bg-white border border-slate-200 overflow-hidden text-left cursor-pointer shadow-xs"
                  >
                    {post.media[0] && (
                      <div className="h-28 bg-slate-100 relative">
                        <SafeImage
                          src={post.media[0].thumbnailUrl || post.media[0].url}
                          alt={post.title}
                        />
                        {post.authorType === 'merchant' && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-green-600 text-white text-[10px] font-bold">
                            {t(language, 'merchantOfficial')}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="p-3 space-y-1">
                      <p className="font-display font-bold text-xs text-slate-900 line-clamp-1">
                        {post.title}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-2">{post.content}</p>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                        <span className="truncate">{post.authorName}</span>
                        <span className="tabular-nums shrink-0">
                          ♥ {post.likesCount} · 💬 {post.commentsCount}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          );
        }

        if (section.id === 'recommended') {
          if (recommendedMerchants.length === 0) return null;
          return (
            <section key={section.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900">
                  {t(language, 'recommendedShops')}
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenExplore({ sortKey: 'recommended' })}
                  className="text-xs font-semibold text-green-700 cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                {recommendedMerchants.map((m) => renderMerchantCard(m))}
              </div>
            </section>
          );
        }

        return null;
      })}

      {/* Quick Link to Published Products Catalog */}
      <div className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-green-50 text-green-700 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">
              Browse Published {t(language, 'products')}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              Separate Product Categories managed by Platform CMS
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenExploreProducts}
          className="px-3 py-1.5 rounded-xl bg-green-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
        >
          Browse
        </button>
      </div>

      {/* All Shop Categories & Subcategories Sheet */}
      {moreCategoriesOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={t(language, 'allCategories')}
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[82vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900">
                {t(language, 'allCategories')}
              </h3>
              <button
                type="button"
                onClick={() => setMoreCategoriesOpen(false)}
                aria-label="Close categories"
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3">
              {activeCategories.map((cat) => {
                const subs = state.subcategories
                  .filter((s) => s.parentCategoryId === cat.id && s.status === 'active')
                  .sort((a, b) => a.displayOrder - b.displayOrder);
                return (
                  <div
                    key={cat.id}
                    className="rounded-2xl border border-slate-200 p-3.5 space-y-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMoreCategoriesOpen(false);
                        onSelectCategory(cat.id);
                      }}
                      className="w-full flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-green-50 text-green-700 flex items-center justify-center overflow-hidden">
                          <CategoryVisual
                            icon={cat.icon}
                            imageUrl={cat.imageUrl}
                            alt={getLocalizedName(cat.name, language)}
                            iconClassName="w-4 h-4"
                          />
                        </span>
                        <span className="font-display font-bold text-sm text-slate-900">
                          {getLocalizedName(cat.name, language)}
                        </span>
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </button>

                    {subs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {subs.map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setMoreCategoriesOpen(false);
                              onOpenExplore({
                                mainCategoryId: cat.id,
                                subcategoryId: sub.id,
                                maxDistanceKm: searchConfig?.maxNearbyRadiusKm ?? 25,
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-green-50 text-xs font-medium text-slate-700 hover:text-green-800 cursor-pointer"
                          >
                            {getLocalizedName(sub.name, language)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
