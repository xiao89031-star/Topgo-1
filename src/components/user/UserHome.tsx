import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  MapPin,
  Search,
  Sparkles,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { getLocalizedName, t } from '../../logic/i18n';
import { computeRecommendedMerchants } from '../../logic/topgoEngine';
import { Merchant } from '../../types/topgo';
import { CategoryVisual, formatPriceLevel, SafeImage } from '../shared/TopGoBrand';

interface UserHomeProps {
  onSelectCategory: (categoryId: string) => void;
  onSelectMerchant: (merchantId: string) => void;
  onSearchSubmit: (query: string) => void;
  onOpenExplore: () => void;
  onOpenDeals: (dealId?: string) => void;
  onOpenAskAi: () => void;
}

export const UserHome: React.FC<UserHomeProps> = ({
  onSelectCategory,
  onSelectMerchant,
  onSearchSubmit,
  onOpenExplore,
  onOpenDeals,
  onOpenAskAi,
}) => {
  const { state, language, selectedCity, setSelectedCity } = useTopGo();
  const [searchInput, setSearchInput] = useState('');
  const [bannerIndex, setBannerIndex] = useState(0);
  const [moreCategoriesOpen, setMoreCategoriesOpen] = useState(false);

  const mobileCities = [
    'All Cities',
    ...state.platformSettings.locations
      .filter((l) => l.status === 'active')
      .map((l) => l.city),
  ];

  const activeBanners = useMemo(
    () =>
      state.banners
        .filter((b) => b.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.banners]
  );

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
        .sort((a, b) => a.homepageOrder - b.homepageOrder)
        .slice(0, 8),
    [activeCategories]
  );

  const cityMerchants = useMemo(() => {
    const active = state.merchants.filter((m) => m.status === 'active');
    if (selectedCity === 'All Cities') return active;
    const matched = active.filter((m) => m.city === selectedCity);
    return matched.length > 0 ? matched : active;
  }, [state.merchants, selectedCity]);

  const featuredList = useMemo(() => {
    const byId = new Map(cityMerchants.map((m) => [m.id, m]));
    return state.featuredShops
      .filter((fs) => fs.status === 'active')
      .sort((a, b) => a.displayPosition - b.displayPosition)
      .map((fs) => byId.get(fs.merchantId))
      .filter((m): m is Merchant => Boolean(m));
  }, [state.featuredShops, cityMerchants]);

  const topRatedList = useMemo(
    () => [...cityMerchants].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount).slice(0, 4),
    [cityMerchants]
  );

  const nearbyList = useMemo(
    () => [...cityMerchants].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 4),
    [cityMerchants]
  );

  const recommended = useMemo(
    () => computeRecommendedMerchants(cityMerchants, state.recommendationSettings),
    [cityMerchants, state.recommendationSettings]
  );

  const activeDeals = useMemo(
    () => state.groupDeals.filter((d) => d.status === 'active' && d.stock > 0).slice(0, 4),
    [state.groupDeals]
  );

  const orderedSections = useMemo(
    () =>
      [...state.homepageSections]
        .filter((s) => s.visible)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.homepageSections]
  );

  const safeBannerIdx = activeBanners.length > 0 ? bannerIndex % activeBanners.length : 0;
  const currentBanner = activeBanners[safeBannerIdx];

  const categoryNameById = useMemo(
    () => new Map(state.categories.map((c) => [c.id, getLocalizedName(c.name, language)])),
    [state.categories, language]
  );

  const handleBannerAction = () => {
    if (!currentBanner) return;
    if (currentBanner.linkType === 'merchant') {
      onSelectMerchant(currentBanner.targetId);
    } else if (currentBanner.linkType === 'category') {
      onSelectCategory(currentBanner.targetId);
    } else if (currentBanner.linkType === 'deal') {
      onOpenDeals(currentBanner.targetId);
    } else {
      onOpenExplore();
    }
  };

  const renderShopCard = (merchant: Merchant, highlightText?: string) => {
    const cover =
      merchant.photos.find((p) => p.id === merchant.coverPhotoId)?.url ??
      merchant.photos[0]?.url;
    const catLabel = categoryNameById.get(merchant.mainCategoryId) ?? '';

    return (
      <button
        key={merchant.id}
        type="button"
        onClick={() => onSelectMerchant(merchant.id)}
        className="group text-left bg-white rounded-2xl border border-slate-200/90 overflow-hidden hover:border-green-500/70 hover:shadow-md transition-all flex flex-col cursor-pointer"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
          <SafeImage
            src={cover}
            alt={merchant.name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-xs font-medium">
            <span className="truncate">{merchant.district}</span>
            <span className="tabular-nums shrink-0">{merchant.distanceKm.toFixed(1)} km</span>
          </div>
        </div>
        <div className="p-4 flex-1 flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display font-bold text-slate-900 text-[15px] leading-snug line-clamp-1 group-hover:text-green-700 transition-colors">
                {merchant.name}
              </h3>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 tabular-nums shrink-0">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {merchant.rating.toFixed(1)}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 truncate">
              {catLabel}
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{formatPriceLevel(merchant.priceLevel)}</span>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">${merchant.avgPriceUsd}/pp</span>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{merchant.reviewCount} reviews</span>
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span
              className={`font-medium ${
                merchant.isOpenNow ? 'text-green-700' : 'text-slate-500'
              }`}
            >
              {merchant.isOpenNow ? t(language, 'openNow') : t(language, 'closed')}
            </span>
            <span className="text-slate-500 truncate max-w-[60%]">
              {highlightText || merchant.rankingLabel}
            </span>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-8 pb-24 md:pb-12">
      {/* Search + Ask AI Discovery Bar */}
      <section aria-label="Search and Ask AI" className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit(searchInput);
            }}
            className="relative flex-1"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t(language, 'searchPlaceholder')}
              aria-label={t(language, 'searchPlaceholder')}
              className="w-full h-12 pl-11 pr-24 bg-white border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600 shadow-2xs"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 bottom-1.5 px-4 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              {t(language, 'explore')}
            </button>
          </form>

          <div className="flex items-center gap-2 sm:contents">
            <label className="sm:hidden flex-1 h-11 flex items-center gap-1.5 bg-white border border-slate-200 rounded-2xl px-3 text-xs font-semibold text-slate-800 shadow-2xs">
              <MapPin className="w-3.5 h-3.5 text-green-600 shrink-0" />
              <select
                aria-label="Mobile current location"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                {mobileCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onOpenAskAi}
              className="h-11 sm:h-12 px-4 sm:px-5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-green-400" />
              <span>{t(language, 'askAi')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Dynamic Ordered Homepage Sections configured in Platform CMS */}
      {orderedSections.map((section) => {
        if (section.id === 'banners' && currentBanner) {
          return (
            <section key="banners" aria-label="Promotional Banners">
              <div className="relative rounded-3xl overflow-hidden bg-slate-900 aspect-[16/10] sm:aspect-[21/8] max-h-[340px] w-full">
                <SafeImage
                  src={currentBanner.image}
                  alt={currentBanner.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-slate-950/20" />
                <div className="absolute inset-0 p-5 sm:p-10 flex flex-col justify-end sm:justify-center max-w-xl">
                  <p className="text-xs font-semibold text-green-300 mb-1.5 sm:mb-2">
                    {selectedCity} · Valid until {currentBanner.endDate}
                  </p>
                  <h1 className="font-display font-bold text-white text-2xl sm:text-4xl leading-tight text-balance">
                    {currentBanner.title}
                  </h1>
                  <p className="text-slate-200 text-sm sm:text-base mt-2.5 line-clamp-2 max-w-md">
                    {currentBanner.subtitle}
                  </p>
                  <div className="mt-5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleBannerAction}
                      className="px-5 py-2.5 bg-green-600 hover:bg-green-500 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Explore Offer
                    </button>
                    {activeBanners.length > 1 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setBannerIndex(
                              (prev) => (prev - 1 + activeBanners.length) % activeBanners.length
                            )
                          }
                          aria-label="Previous banner"
                          className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setBannerIndex((prev) => (prev + 1) % activeBanners.length)
                          }
                          aria-label="Next banner"
                          className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {activeBanners.length > 1 && (
                  <div className="absolute bottom-4 right-5 flex items-center gap-1.5">
                    {activeBanners.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-label={`View banner ${idx + 1}: ${b.title}`}
                        onClick={() => setBannerIndex(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === safeBannerIdx ? 'w-6 bg-white' : 'w-2 bg-white/45'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        }

        if (section.id === 'categories') {
          return (
            <section key="categories" aria-label="Main Categories">
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5 sm:gap-3">
                {homepageCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className="group flex flex-col items-center justify-center gap-2 p-3.5 bg-white rounded-2xl border border-slate-200/80 hover:border-green-500 hover:bg-green-50/40 transition-all min-h-[88px] cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-green-50 text-green-700 group-hover:bg-green-600 group-hover:text-white flex items-center justify-center overflow-hidden transition-colors">
                      <CategoryVisual
                        icon={cat.icon}
                        imageUrl={cat.imageUrl}
                        alt={getLocalizedName(cat.name, language)}
                        iconClassName="w-5 h-5"
                        emptyFallback={
                          <span className="text-xs font-display font-bold uppercase">
                            {cat.name.en.slice(0, 2)}
                          </span>
                        }
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-800 text-center leading-tight line-clamp-1">
                      {getLocalizedName(cat.name, language)}
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setMoreCategoriesOpen(true)}
                  className="group flex flex-col items-center justify-center gap-2 p-3.5 bg-slate-100 hover:bg-slate-200/80 rounded-2xl border border-slate-200/80 transition-all min-h-[88px] cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-white text-slate-700 flex items-center justify-center">
                    <Grid2x2 className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800 text-center leading-tight">
                    {t(language, 'more')}
                  </span>
                </button>
              </div>
            </section>
          );
        }

        if (section.id === 'featured' && featuredList.length > 0) {
          return (
            <section key="featured" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-xl">
                    {t(language, 'featuredShops')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Curated highlights managed via Platform CMS
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenExplore}
                  className="text-sm font-semibold text-green-700 hover:text-green-800 whitespace-nowrap cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {featuredList.map((m) => renderShopCard(m))}
              </div>
            </section>
          );
        }

        if (section.id === 'group_deals' && activeDeals.length > 0) {
          return (
            <section key="group_deals" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-xl">
                    {t(language, 'groupDeals')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Instant voucher savings redeemable in-store
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDeals()}
                  className="text-sm font-semibold text-green-700 hover:text-green-800 whitespace-nowrap cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {activeDeals.map((deal) => {
                  const shop = state.merchants.find((m) => m.id === deal.merchantId);
                  const pct = Math.round(
                    ((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100
                  );
                  return (
                    <button
                      key={deal.id}
                      type="button"
                      onClick={() => onOpenDeals(deal.id)}
                      className="group text-left bg-white rounded-2xl border border-slate-200/90 overflow-hidden hover:border-green-500 transition-all flex flex-col cursor-pointer"
                    >
                      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                        <SafeImage
                          src={deal.image}
                          alt={deal.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <div className="absolute top-2.5 left-2.5 bg-green-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg tabular-nums">
                          {pct}% OFF
                        </div>
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                        <div>
                          <p className="text-xs text-slate-500 truncate">
                            {shop?.name ?? 'TopGo Partner'}
                          </p>
                          <h3 className="font-display font-bold text-slate-900 text-sm mt-0.5 line-clamp-2">
                            {deal.title}
                          </h3>
                        </div>
                        <div className="flex items-baseline justify-between pt-2 border-t border-slate-100 tabular-nums">
                          <div className="flex items-baseline gap-2">
                            <span className="font-display font-bold text-green-700 text-lg">
                              ${deal.dealPrice}
                            </span>
                            <span className="text-xs text-slate-400 line-through">
                              ${deal.originalPrice}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500">
                            {deal.stock} left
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

        if (section.id === 'top_rated') {
          return (
            <section key="top_rated" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <h2 className="font-display font-bold text-slate-900 text-xl">
                  {t(language, 'topRated')}
                </h2>
                <button
                  type="button"
                  onClick={onOpenExplore}
                  className="text-sm font-semibold text-green-700 hover:text-green-800 whitespace-nowrap cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {topRatedList.map((m) => renderShopCard(m))}
              </div>
            </section>
          );
        }

        if (section.id === 'nearby') {
          return (
            <section key="nearby" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-bold text-slate-900 text-xl">
                    {t(language, 'nearbyShops')}
                  </h2>
                  <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-green-600" />
                    {selectedCity}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenExplore}
                  className="text-sm font-semibold text-green-700 hover:text-green-800 whitespace-nowrap cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {nearbyList.map((m) => renderShopCard(m, `${m.distanceKm.toFixed(1)} km away`))}
              </div>
            </section>
          );
        }

        if (section.id === 'recommended' && recommended.combined.length > 0) {
          return (
            <section key="recommended" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-xl">
                    {t(language, 'recommendedShops')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Combines Editor Picks ({recommended.manual.length}) & weighted auto-ranking
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenExplore}
                  className="text-sm font-semibold text-green-700 hover:text-green-800 whitespace-nowrap cursor-pointer"
                >
                  {t(language, 'viewAll')}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {recommended.combined.slice(0, 4).map((m) => {
                  const isManual = recommended.manual.some((man) => man.id === m.id);
                  return renderShopCard(
                    m,
                    isManual ? 'Editor Pick' : 'TopGo Auto-Ranked'
                  );
                })}
              </div>
            </section>
          );
        }

        return null;
      })}

      {/* More Categories Modal — shows ALL active Main Categories created by Platform Admin */}
      {moreCategoriesOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t(language, 'allCategories')}
        >
          <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-lg">
                  {t(language, 'allCategories')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Synced live with Platform CMS Categories ({activeCategories.length} active)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoreCategoriesOpen(false)}
                aria-label="Close categories modal"
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[70vh] overflow-y-auto">
              {activeCategories.map((cat) => {
                const count = state.merchants.filter(
                  (m) => m.status === 'active' && m.mainCategoryId === cat.id
                ).length;
                const subCount = state.subcategories.filter(
                  (s) => s.status === 'active' && s.parentCategoryId === cat.id
                ).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setMoreCategoriesOpen(false);
                      onSelectCategory(cat.id);
                    }}
                    className="flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200 hover:border-green-500 hover:bg-green-50/40 text-left transition-colors cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-green-50 text-green-700 flex items-center justify-center overflow-hidden shrink-0">
                      <CategoryVisual
                        icon={cat.icon}
                        imageUrl={cat.imageUrl}
                        alt={getLocalizedName(cat.name, language)}
                        iconClassName="w-5 h-5"
                        emptyFallback={
                          <span className="text-xs font-display font-bold uppercase">
                            {cat.name.en.slice(0, 2)}
                          </span>
                        }
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-sm text-slate-900 truncate">
                        {getLocalizedName(cat.name, language)}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {count} shops · {subCount} sub
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                Add new categories in Platform CMS to see them appear here immediately.
              </span>
              <button
                type="button"
                onClick={() => setMoreCategoriesOpen(false)}
                className="font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
