import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Crown,
  Flame,
  Gift,
  Grid2x2,
  Heart,
  MapPin,
  MessageCircle,
  Package,
  Play,
  Search,
  Sparkles,
  Star,
  Tag,
  TrendingUp,
  X,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { useLoyaltyPrototype } from '../../context/LoyaltyPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { useVisualHomepageBuilder } from '../../context/VisualHomepageBuilderContext';
import { getLocalizedName, t } from '../../logic/i18n';
import {
  computeRecommendedMerchants,
  getMerchantDistanceKm,
  isBannerLive,
  isFeaturedShopLive,
} from '../../logic/topgoEngine';
import { ExploreFilterState, Merchant } from '../../types/topgo';
import { VisualHomepageComponent } from '../../types/visualHomepageBuilder';
import { CategoryVisual, SafeImage, formatPriceLevel } from '../shared/TopGoBrand';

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
  onOpenCampaign?: (campaignId: string) => void;
  onOpenBoostCampaign?: (campaignId: string) => void;
  onOpenCampaignProfileSection?: (
    subView: 'earn_scores' | 'invite_friends' | 'my_campaigns' | 'my_scores' | 'my_comments' | 'campaign_rewards'
  ) => void;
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
  onOpenCampaign,
  onOpenBoostCampaign,
  onOpenCampaignProfileSection,
}) => {
  const {
    state,
    language,
    selectedCity,
    userCoordinates,
    communityFeedPosts,
    toggleSavedShop,
  } = useTopGo();
  const { pointsSettings, checkinConfig, activeLoyaltyUser } = useLoyaltyPrototype();
  const { publishedComponents, resolveComponentItems } = useVisualHomepageBuilder();
  const {
    campaigns,
    currentUser: campaignUser,
    scoreRules,
    cooldownSecondsLeft,
    coupons,
    getUserParticipation,
    getCampaignLeaderboard,
    joinCampaign,
  } = useCampaignRewards();

  const liveCampaigns = useMemo(
    () => campaigns.filter((c) => c.status === 'active'),
    [campaigns]
  );
  const myAvailableCampaignCoupons = coupons.filter(
    (c) => c.userId === campaignUser.id && c.status === 'available'
  ).length;

  const dailyCheckinPts = checkinConfig.streakEnabled
    ? checkinConfig.dayRewards[
        activeLoyaltyUser.consecutiveDays >= 7
          ? 0
          : Math.max(0, activeLoyaltyUser.consecutiveDays)
      ] ?? 0
    : checkinConfig.dayRewards[0] ?? 0;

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

  const publishedBodyComponents = useMemo(
    () =>
      publishedComponents
        .filter(
          (c) =>
            !c.lockedPosition &&
            c.type !== 'search_ask_ai' &&
            c.content.visibility === 'enabled'
        )
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [publishedComponents]
  );

  const searchComp = publishedComponents.find((c) => c.type === 'search_ask_ai');
  const showSearchBar = !searchComp || searchComp.content.visibility === 'enabled';
  const showAskAi = searchComp?.content.showAskAiButton !== false;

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

  const resolveMerchantsForComp = (comp: VisualHomepageComponent): Merchant[] => {
    const { type, content } = comp;
    const limit = Math.max(1, content.maxItems || 4);

    if (content.contentSource === 'manual' && content.selectedIds.length > 0) {
      const byId = new Map(cityMerchants.map((m) => [m.id, m]));
      return content.selectedIds
        .map((id) => byId.get(id))
        .filter((m): m is Merchant => Boolean(m))
        .slice(0, limit);
    }

    if (type === 'featured_shops' && content.contentSource === 'linked_collection') {
      const byId = new Map(cityMerchants.map((m) => [m.id, m]));
      const liveFeatured = state.featuredShops
        .filter((fs) => isFeaturedShopLive(fs, today))
        .sort((a, b) => a.displayPosition - b.displayPosition)
        .map((fs) => byId.get(fs.merchantId))
        .filter((m): m is Merchant => Boolean(m));
      if (liveFeatured.length > 0) return liveFeatured.slice(0, limit);
      return computeRecommendedMerchants(cityMerchants, state.recommendationSettings).combined.slice(
        0,
        limit
      );
    }

    let pool = [...cityMerchants];
    if (content.categoryFilterId) {
      pool = pool.filter((m) => m.mainCategoryId === content.categoryFilterId);
    }
    if (content.openNowOnly) {
      pool = pool.filter((m) => m.isOpenNow);
    }
    if (content.minRating) {
      pool = pool.filter((m) => m.rating >= (content.minRating ?? 0));
    }
    if (content.maxPriceUsd !== undefined) {
      pool = pool.filter((m) => m.avgPriceUsd <= (content.maxPriceUsd ?? Infinity));
    }
    if (type === 'nearby_shops' && content.distanceKm) {
      const within = pool.filter(
        (m) => getMerchantDistanceKm(m, userCoordinates) <= (content.distanceKm ?? 5)
      );
      if (within.length > 0) pool = within;
    }

    if (type === 'nearby_shops' || content.sortBy === 'distance_asc') {
      pool.sort(
        (a, b) =>
          getMerchantDistanceKm(a, userCoordinates) -
          getMerchantDistanceKm(b, userCoordinates)
      );
    } else if (type === 'top_rated_shops' || content.sortBy === 'rating_desc') {
      pool.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    } else if (type === 'new_shops' || content.sortBy === 'recent_desc') {
      pool.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else {
      pool.sort((a, b) => b.popularityScore - a.popularityScore || b.views - a.views);
    }
    return pool.slice(0, limit);
  };

  const renderSection = (comp: VisualHomepageComponent) => {
    const { type, content, style } = comp;
    const limit = Math.max(1, content.maxItems || 4);

    if (type === 'points_summary') {
      if (!onOpenLoyaltySection) return null;
      return (
        <div
          key={comp.id}
          className="rounded-2xl bg-gradient-to-r from-emerald-700 to-green-700 text-white px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-xs"
        >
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
              {content.showPointsStreak !== false && (
                <p className="text-[10px] text-emerald-100 truncate tabular-nums">
                  {activeLoyaltyUser.consecutiveDays}-day streak ·{' '}
                  {activeLoyaltyUser.checkedInToday
                    ? 'Checked in today'
                    : `+${dailyCheckinPts} pts ready`}
                </p>
              )}
            </div>
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            {content.showCheckInButton !== false && (
              <button
                type="button"
                onClick={() => onOpenLoyaltySection('checkin')}
                className="px-2.5 py-1.5 rounded-xl bg-white text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-emerald-50 cursor-pointer"
              >
                <CalendarCheck className="w-3.5 h-3.5" />
                <span>{activeLoyaltyUser.checkedInToday ? 'Streak' : 'Check In'}</span>
              </button>
            )}
            {content.showRewardsButton !== false && (
              <button
                type="button"
                onClick={() => onOpenLoyaltySection('rewards')}
                className="px-2.5 py-1.5 rounded-xl bg-white/15 border border-white/25 text-white text-[11px] font-bold hover:bg-white/25 cursor-pointer"
              >
                Rewards
              </button>
            )}
          </div>
        </div>
      );
    }

    if (type === 'promotional_banner' || type === 'custom_promotion_banner') {
      const customSlides =
        type === 'promotional_banner' && content.slides && content.slides.length > 0
          ? content.slides.map((s) => ({
              id: s.id,
              image: s.image,
              title: s.title,
              subtitle: s.subtitle,
              buttonText: s.buttonText || 'Explore',
              linkType: 'explore' as const,
              targetId: s.clickDestination || '',
            }))
          : type === 'custom_promotion_banner'
          ? [
              {
                id: comp.id,
                image: content.bannerImage || state.banners[0]?.image || '',
                title: content.bannerTitle || content.sectionName,
                subtitle: content.bannerSubtitle || content.subtitle,
                buttonText: content.buttonText || 'Explore',
                linkType: 'deals' as const,
                targetId: '',
              },
            ]
          : activeBanners.map((b) => ({
              id: b.id,
              image: b.image,
              title: b.title,
              subtitle: b.subtitle,
              buttonText: 'Explore',
              linkType: b.linkType,
              targetId: b.targetId,
            }));

      if (customSlides.length === 0) return null;
      const current = customSlides[bannerIdx % customSlides.length];

      return (
        <section key={comp.id} aria-label={content.sectionName}>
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
              <p className="text-xs text-slate-200 line-clamp-2 mt-0.5">{current.subtitle}</p>
              <button
                type="button"
                onClick={() => {
                  if (current.linkType === 'merchant') onOpenMerchant(current.targetId);
                  else if (current.linkType === 'category') onSelectCategory(current.targetId);
                  else if (current.linkType === 'deal' || current.linkType === 'deals')
                    onOpenDeal(current.targetId);
                  else onOpenExplore({});
                }}
                className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-700 text-xs font-bold text-white cursor-pointer"
              >
                <span>{current.buttonText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {customSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setBannerIdx((i) => (i - 1 + customSlides.length) % customSlides.length)
                  }
                  aria-label="Previous banner"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setBannerIdx((i) => (i + 1) % customSlides.length)}
                  aria-label="Next banner"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="absolute top-3 right-3 flex gap-1">
                  {customSlides.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBannerIdx(idx)}
                      aria-label={`Banner ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === bannerIdx % customSlides.length ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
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

    if (type === 'main_categories') {
      const catPool =
        content.contentSource === 'manual' && content.selectedCategoryIds?.length
          ? content.selectedCategoryIds
              .map((id) => activeCategories.find((c) => c.id === id))
              .filter((c): c is NonNullable<typeof c> => Boolean(c))
          : homepageCategories;
      const visibleGridCats = catPool.slice(0, Math.min(7, limit));
      return (
        <section key={comp.id} className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-slate-900">
              {content.sectionName || t(language, 'categories')}
            </h2>
            {style.showViewAll && (
              <button
                type="button"
                onClick={() => setMoreCategoriesOpen(true)}
                className="text-xs font-semibold text-green-700 cursor-pointer"
              >
                {content.viewAllLabel || t(language, 'viewAll')}
              </button>
            )}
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

    if (
      type === 'featured_shops' ||
      type === 'top_rated_shops' ||
      type === 'popular_shops' ||
      type === 'nearby_shops' ||
      type === 'new_shops'
    ) {
      const list = resolveMerchantsForComp(comp);
      if (list.length === 0) return null;

      const sortKeyForViewAll: ExploreFilterState['sortKey'] =
        type === 'top_rated_shops'
          ? 'top_rated'
          : type === 'nearby_shops'
          ? 'nearest'
          : type === 'popular_shops'
          ? 'most_popular'
          : 'recommended';

      return (
        <section key={comp.id} className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
                {type === 'top_rated_shops' && (
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                )}
                {type === 'popular_shops' && (
                  <TrendingUp className="w-4 h-4 text-orange-500" />
                )}
                {type === 'nearby_shops' && (
                  <Clock className="w-4 h-4 text-emerald-600" />
                )}
                <span>{content.sectionName}</span>
              </h2>
              {content.subtitle && (
                <p className="text-[11px] text-slate-500 mt-0.5">{content.subtitle}</p>
              )}
            </div>
            {style.showViewAll && (
              <button
                type="button"
                onClick={() =>
                  onOpenExplore({
                    sortKey: sortKeyForViewAll,
                    openNow: Boolean(content.openNowOnly),
                  })
                }
                className="text-xs font-semibold text-green-700 shrink-0 cursor-pointer"
              >
                {content.viewAllLabel || t(language, 'viewAll')}
              </button>
            )}
          </div>
          <div
            className={
              style.layoutStyle === 'vertical_list'
                ? 'space-y-2.5'
                : 'flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1'
            }
          >
            {list.map((m) =>
              renderMerchantCard(
                m,
                type === 'featured_shops'
                  ? 'Recommended'
                  : type === 'popular_shops'
                  ? `${m.views.toLocaleString()} views`
                  : type === 'new_shops'
                  ? 'New'
                  : undefined
              )
            )}
          </div>
        </section>
      );
    }

    if (
      type === 'recommended_products' ||
      type === 'product_collection' ||
      type === 'product_grid' ||
      type === 'product_carousel'
    ) {
      const activeMerchantMap = new Map(cityMerchants.map((m) => [m.id, m]));
      const priceMax = content.maxPriceUsd ?? (type === 'recommended_products' ? topValueThreshold : undefined);
      let products =
        content.contentSource === 'manual' && content.selectedIds.length > 0
          ? content.selectedIds
              .map((id) => state.products.find((p) => p.id === id))
              .filter((p): p is NonNullable<typeof p> => Boolean(p))
          : state.products.filter(
              (p) =>
                p.status === 'published' &&
                activeMerchantMap.has(p.merchantId) &&
                (priceMax === undefined || p.price <= priceMax)
            );
      if (content.sortBy === 'price_asc') {
        products = [...products].sort((a, b) => a.price - b.price);
      }
      products = products.slice(0, limit);
      if (products.length === 0) return null;

      return (
        <section key={comp.id} className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-green-600" />
                <span>{content.sectionName}</span>
              </h2>
              {content.subtitle && (
                <p className="text-[11px] text-slate-500 mt-0.5">{content.subtitle}</p>
              )}
            </div>
            {style.showViewAll && (
              <button
                type="button"
                onClick={onOpenExploreProducts}
                className="text-xs font-semibold text-green-700 shrink-0 cursor-pointer"
              >
                {content.viewAllLabel || t(language, 'viewAll')}
              </button>
            )}
          </div>
          <div
            className={
              style.layoutStyle === 'grid'
                ? 'grid grid-cols-2 gap-2.5'
                : 'flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1'
            }
          >
            {products.map((p) => {
              const shop = state.merchants.find((m) => m.id === p.merchantId);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenProduct(p.id)}
                  className={`${
                    style.layoutStyle === 'grid' ? 'w-full' : 'w-48 shrink-0 snap-start'
                  } rounded-2xl bg-white border border-slate-200 overflow-hidden text-left cursor-pointer shadow-xs`}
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
          </div>
        </section>
      );
    }

    if (type === 'group_deals' || type === 'best_deals' || type === 'promotional_campaign') {
      const activeMerchantMap = new Map(cityMerchants.map((m) => [m.id, m]));
      const deals =
        content.contentSource === 'manual' && content.selectedIds.length > 0
          ? content.selectedIds
              .map((id) => state.groupDeals.find((d) => d.id === id && d.status === 'active'))
              .filter((d): d is NonNullable<typeof d> => Boolean(d))
              .slice(0, limit)
          : state.groupDeals
              .filter(
                (d) =>
                  d.status === 'active' &&
                  d.stock > 0 &&
                  (!d.validFrom || today >= d.validFrom) &&
                  (!d.validTo || today <= d.validTo) &&
                  activeMerchantMap.has(d.merchantId)
              )
              .slice(0, limit);

      if (deals.length === 0) return null;
      return (
        <section key={comp.id} className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-500" />
                <span>{content.sectionName}</span>
              </h2>
              {content.subtitle && (
                <p className="text-[11px] text-slate-500 mt-0.5">{content.subtitle}</p>
              )}
            </div>
            {style.showViewAll && (
              <button
                type="button"
                onClick={() => onOpenDeal('')}
                className="text-xs font-semibold text-green-700 shrink-0 cursor-pointer"
              >
                {content.viewAllLabel || t(language, 'viewAll')}
              </button>
            )}
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
            {deals.map((deal) => {
              const shop = state.merchants.find((m) => m.id === deal.merchantId);
              const pct =
                deal.originalPrice > 0
                  ? Math.round(
                      ((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100
                    )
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
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{shop?.name}</p>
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

    if (
      type === 'trending_posts' ||
      type === 'popular_videos' ||
      type === 'recommended_posts'
    ) {
      if (communityFeedPosts.length === 0) return null;
      return (
        <section key={comp.id} className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-green-600" />
                <span>{content.sectionName}</span>
              </h2>
              {content.subtitle && (
                <p className="text-[11px] text-slate-500 mt-0.5">{content.subtitle}</p>
              )}
            </div>
            {style.showViewAll && (
              <button
                type="button"
                onClick={onOpenCommunity}
                className="text-xs font-semibold text-green-700 shrink-0 cursor-pointer"
              >
                {content.viewAllLabel || t(language, 'viewAll')}
              </button>
            )}
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
            {communityFeedPosts.slice(0, limit).map((post) => (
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
                    {post.media.some((m) => m.type === 'video') && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <Play className="w-6 h-6 text-white fill-white" />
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

    if (type === 'rewards_collection') {
      const items = resolveComponentItems(comp);
      if (items.length === 0) return null;
      return (
        <section key={comp.id} className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-green-600" />
              <span>{content.sectionName}</span>
            </h2>
            {onOpenLoyaltySection && (
              <button
                type="button"
                onClick={() => onOpenLoyaltySection('rewards')}
                className="text-xs font-semibold text-green-700 cursor-pointer"
              >
                {content.viewAllLabel || 'All Rewards'}
              </button>
            )}
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenLoyaltySection?.('rewards')}
                className="w-48 shrink-0 snap-start rounded-2xl bg-white border border-slate-200 overflow-hidden text-left cursor-pointer shadow-xs"
              >
                <div className="h-24 bg-slate-100 relative">
                  <SafeImage src={item.image} alt={item.title} />
                  {item.priceLabel && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-bold">
                      {item.priceLabel}
                    </span>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="font-display font-bold text-xs text-slate-900 line-clamp-1">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      );
    }

    if (type === 'membership_benefits') {
      const items = resolveComponentItems(comp);
      if (items.length === 0) return null;
      return (
        <section key={comp.id} className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-amber-500" />
              <span>{content.sectionName}</span>
            </h2>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
            {items.map((item) => (
              <div
                key={item.id}
                className="w-52 shrink-0 rounded-2xl p-3 bg-slate-900 text-white space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{item.title}</span>
                  <span className="text-[11px] font-bold text-amber-300">{item.priceLabel}</span>
                </div>
                <p className="text-[11px] text-slate-300 line-clamp-2">{item.subtitle}</p>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (type === 'event_collection') {
      const items = resolveComponentItems(comp);
      if (items.length === 0) return null;
      return (
        <section key={comp.id} className="space-y-2.5">
          <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-green-600" />
            <span>{content.sectionName}</span>
          </h2>
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
            {items.map((evt) => (
              <button
                key={evt.id}
                type="button"
                onClick={() => onOpenExplore({})}
                className="w-56 shrink-0 snap-start rounded-2xl bg-white border border-slate-200 overflow-hidden text-left cursor-pointer shadow-xs"
              >
                <div className="h-24 bg-slate-100">
                  <SafeImage src={evt.image} alt={evt.title} />
                </div>
                <div className="p-2.5">
                  <p className="font-display font-bold text-xs text-slate-900 line-clamp-1">
                    {evt.title}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{evt.subtitle}</p>
                  <p className="text-[10px] font-semibold text-green-700 mt-1">{evt.meta}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      );
    }

    if (type === 'text_block') {
      return (
        <section key={comp.id} className="rounded-2xl bg-white border border-slate-200 p-3.5">
          <h3 className="font-display font-bold text-sm text-slate-900">{content.sectionName}</h3>
          {content.subtitle && (
            <p className="text-[11px] font-medium text-green-700 mt-0.5">{content.subtitle}</p>
          )}
          {content.bodyText && (
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{content.bodyText}</p>
          )}
        </section>
      );
    }

    if (type === 'button_block') {
      return (
        <button
          key={comp.id}
          type="button"
          onClick={() => onOpenExplore({})}
          className="w-full py-2.5 px-4 rounded-2xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>{content.buttonText || 'Explore Now'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      );
    }

    if (type === 'divider_block') {
      return (
        <div key={comp.id} className="flex items-center gap-3 py-1">
          <div className="h-px bg-slate-200 flex-1" />
          {content.dividerLabel && (
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              {content.dividerLabel}
            </span>
          )}
          <div className="h-px bg-slate-200 flex-1" />
        </div>
      );
    }

    if (type === 'spacer_block') {
      return <div key={comp.id} style={{ height: `${content.spacerHeightPx ?? 16}px` }} />;
    }

    if (type === 'image_block') {
      return (
        <div key={comp.id} className="rounded-2xl overflow-hidden border border-slate-200 aspect-[16/9]">
          <SafeImage
            src={content.bannerImage}
            alt={content.imageAlt || content.sectionName}
            className="w-full h-full object-cover"
          />
        </div>
      );
    }

    if (type === 'quick_links' || type === 'navigation_grid') {
      const links = content.quickLinks ?? [];
      return (
        <section key={comp.id} className="space-y-2">
          <h2 className="font-display font-bold text-base text-slate-900">{content.sectionName}</h2>
          <div className="grid grid-cols-2 gap-2">
            {links.map((lk) => (
              <button
                key={lk.id}
                type="button"
                onClick={() => onOpenExplore({ openNow: lk.label.toLowerCase().includes('open') })}
                className="rounded-2xl bg-white border border-slate-200 p-3 text-left hover:border-green-500 cursor-pointer"
              >
                <p className="text-xs font-bold text-slate-900 truncate">{lk.label}</p>
                {lk.subtitle && (
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{lk.subtitle}</p>
                )}
              </button>
            ))}
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div className="px-3.5 pt-3 space-y-5">
      {/* Mobile Search + Ask AI */}
      {showSearchBar && (
        <div className="space-y-2.5">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={searchComp?.content.searchPlaceholder || t(language, 'searchPlaceholder')}
                aria-label={t(language, 'searchPlaceholder')}
                className="w-full h-11 pl-9 pr-3 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>
            {showAskAi && (
              <button
                type="button"
                onClick={onOpenAskAi}
                className="h-11 px-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-green-400" />
                <span>{t(language, 'askAi')}</span>
              </button>
            )}
          </form>

          {/* Quick GPS / City context bar */}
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
        </div>
      )}

      {/* Win Free Campaigns — Connected Three-System Campaign Hub */}
      {liveCampaigns.length > 0 && (
        <section className="space-y-3">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-green-800 text-white p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-emerald-100">
                  Campaign Score Wallet
                </p>
                <p className="font-display font-extrabold text-xl tabular-nums">
                  {campaignUser.availableScore.toLocaleString()} Score
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenCampaignProfileSection?.('earn_scores')}
                  className="px-2.5 py-1.5 rounded-xl bg-white text-emerald-800 text-[11px] font-bold cursor-pointer tabular-nums"
                >
                  {cooldownSecondsLeft === 0
                    ? `Claim +${scoreRules.hourlyClaim.amount}`
                    : `Earn Scores`}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCampaignProfileSection?.('campaign_rewards')}
                  className="px-2.5 py-1.5 rounded-xl bg-white/15 border border-white/25 text-white text-[11px] font-bold cursor-pointer tabular-nums"
                >
                  Rewards ({myAvailableCampaignCoupons})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => onOpenCampaignProfileSection?.('invite_friends')}
                className="py-1.5 px-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold truncate cursor-pointer"
              >
                Invite +{scoreRules.invitation.amount}
              </button>
              <button
                type="button"
                onClick={() => onOpenCampaignProfileSection?.('my_campaigns')}
                className="py-1.5 px-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold truncate cursor-pointer"
              >
                My Campaigns
              </button>
              <button
                type="button"
                onClick={() => onOpenCampaignProfileSection?.('my_scores')}
                className="py-1.5 px-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold truncate cursor-pointer"
              >
                My Scores
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-green-600" />
              <span>Win Free Campaigns</span>
            </h2>
            <button
              type="button"
              onClick={() => onOpenCampaignProfileSection?.('my_campaigns')}
              className="text-xs font-semibold text-green-700 cursor-pointer"
            >
              My Joined
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
            {liveCampaigns.map((camp) => {
              const joined = getUserParticipation(camp.id);
              const lb = getCampaignLeaderboard(camp.id);
              const myRank = lb.find((e) => e.userId === campaignUser.id)?.rank;

              return (
                <div
                  key={camp.id}
                  className="w-64 shrink-0 snap-start rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onOpenCampaign?.(camp.id)}
                    className="relative h-28 bg-slate-100 block w-full cursor-pointer"
                  >
                    <SafeImage src={camp.coverImage} alt={camp.title} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-green-600 text-white text-[10px] font-bold">
                      {camp.category}
                    </span>
                    <span className="absolute bottom-2 left-2.5 right-2.5 text-left text-white font-display font-bold text-xs line-clamp-1">
                      {camp.title}
                    </span>
                  </button>

                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between text-xs">
                    <div>
                      <p className="text-[11px] font-semibold text-slate-500 truncate">
                        {camp.merchantName}
                      </p>
                      <p className="text-[11px] text-slate-700 mt-0.5 tabular-nums">
                        {joined
                          ? `Joined · Rank #${myRank ?? '-'} · ${joined.scoreInvested} Score`
                          : `${camp.prizeTiers.length} reward tiers · ${camp.entryScoreCost} Score entry`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenCampaign?.(camp.id)}
                        className="flex-1 py-2 rounded-xl border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Details
                      </button>
                      {joined ? (
                        <button
                          type="button"
                          onClick={() => onOpenBoostCampaign?.(camp.id)}
                          className="flex-1 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Boost Rank
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => joinCampaign(camp.id)}
                          className="flex-1 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Get Free
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Visual Homepage Builder Published Sections (Live Synced) */}
      {publishedBodyComponents.map((comp) => renderSection(comp))}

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
