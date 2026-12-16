import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Heart,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Package,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { getLocalizedName, t } from '../../logic/i18n';
import {
  CITY_COORDINATES,
  computePublicReviewTagsForMerchant,
  filterAndSortMerchants,
  getActiveFilterCount,
  getMerchantDistanceKm,
} from '../../logic/topgoEngine';
import { ExploreFilterState, SortKey } from '../../types/topgo';
import { SafeImage, formatPriceLevel } from '../shared/TopGoBrand';

export const UserExplore: React.FC<{
  filters: ExploreFilterState;
  setFilters: React.Dispatch<React.SetStateAction<ExploreFilterState>>;
  initialMode?: 'shops' | 'products';
  initialViewMode?: 'list' | 'map';
  onOpenLocation: () => void;
  onOpenMerchant: (merchantId: string) => void;
  onOpenProduct: (productId: string) => void;
  onOpenAskAi: () => void;
}> = ({
  filters,
  setFilters,
  initialMode = 'shops',
  initialViewMode = 'list',
  onOpenLocation,
  onOpenMerchant,
  onOpenProduct,
  onOpenAskAi,
}) => {
  const { state, language, selectedCity, userCoordinates, toggleSavedShop } = useTopGo();

  const [catalogMode, setCatalogMode] = useState<'shops' | 'products'>(initialMode);
  const [viewMode, setViewMode] = useState<'list' | 'map'>(initialViewMode);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [selectedPinMerchantId, setSelectedPinMerchantId] = useState<string | null>(null);
  const [mapZoom, setMapZoom] = useState(1);

  // Separate Product Category filters (never mixed with Shop Categories)
  const [productCatId, setProductCatId] = useState<string>('all');
  const [productSubId, setProductSubId] = useState<string>('all');
  const [productSort, setProductSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');

  const searchConfig = state.platformSettings.searchConfig;
  const minRadius = searchConfig?.minNearbyRadiusKm ?? 0.5;
  const maxRadius = searchConfig?.maxNearbyRadiusKm ?? 25;
  const defaultRadius = searchConfig?.defaultNearbyRadiusKm ?? 2;
  const userAdjustableDistance = searchConfig?.userAdjustableDistance ?? true;

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  const savedSet = new Set(currentUser?.savedShopIds ?? []);

  const activeShopCategories = useMemo(
    () =>
      state.categories
        .filter((c) => c.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.categories]
  );

  const contextualShopSubcategories = useMemo(() => {
    if (filters.mainCategoryId === 'all') return [];
    return state.subcategories
      .filter((s) => s.parentCategoryId === filters.mainCategoryId && s.status === 'active')
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [state.subcategories, filters.mainCategoryId]);

  const activeProductCategories = useMemo(
    () =>
      state.productCategories
        .filter((c) => c.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.productCategories]
  );

  const contextualProductSubcategories = useMemo(() => {
    if (productCatId === 'all') return [];
    return state.productSubcategories
      .filter((s) => s.parentCategoryId === productCatId && s.status === 'active')
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [state.productSubcategories, productCatId]);

  const activeSortingOptions = useMemo(() => {
    const base = state.sortingOptions
      .filter((s) => s.status === 'active')
      .sort((a, b) => a.displayOrder - b.displayOrder);
    const hasPriceAsc = base.some((s) => s.sortKey === 'price_asc');
    const hasPriceDesc = base.some((s) => s.sortKey === 'price_desc');
    return [
      ...base,
      ...(!hasPriceAsc
        ? [
            {
              id: 'sort_price_asc_builtin',
              displayName: { en: 'Price: Low to High', zh: '价格从低到高', km: 'តម្លៃ៖ ទាបទៅខ្ពស់' },
              sortKey: 'price_asc' as SortKey,
              direction: 'asc' as const,
              displayOrder: 90,
              status: 'active' as const,
            },
          ]
        : []),
      ...(!hasPriceDesc
        ? [
            {
              id: 'sort_price_desc_builtin',
              displayName: { en: 'Price: High to Low', zh: '价格从高到低', km: 'តម្លៃ៖ ខ្ពស់ទៅទាប' },
              sortKey: 'price_desc' as SortKey,
              direction: 'desc' as const,
              displayOrder: 91,
              status: 'active' as const,
            },
          ]
        : []),
    ];
  }, [state.sortingOptions]);

  const activePaymentMethods = useMemo(
    () =>
      state.paymentMethods
        .filter((pm) => pm.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.paymentMethods]
  );

  const approvedReviewTags = useMemo(
    () =>
      state.reviewTags
        .filter((rt) => rt.status === 'approved')
        .sort((a, b) => b.mentionCount - a.mentionCount),
    [state.reviewTags]
  );

  const activeMerchantTags = useMemo(
    () =>
      state.merchantTags
        .filter((mt) => mt.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.merchantTags]
  );

  const filteredMerchants = useMemo(
    () =>
      filterAndSortMerchants({
        merchants: state.merchants,
        categories: state.categories,
        subcategories: state.subcategories,
        reviews: state.reviews,
        reviewTags: state.reviewTags,
        merchantTags: state.merchantTags,
        paymentMethods: state.paymentMethods,
        sortingOptions: state.sortingOptions,
        recommendationSettings: state.recommendationSettings,
        filters,
        userCoordinates,
      }),
    [state, filters, userCoordinates]
  );

  const filteredProducts = useMemo(() => {
    const activeMerchantMap = new Map(
      state.merchants
        .filter((m) => m.status === 'active' && (selectedCity === 'All Cities' || m.city === selectedCity))
        .map((m) => [m.id, m])
    );
    const activeProdCatSet = new Set(activeProductCategories.map((c) => c.id));
    const q = filters.search.trim().toLowerCase();

    const list = state.products.filter((p) => {
      if (p.status !== 'published') return false;
      const shop = activeMerchantMap.get(p.merchantId);
      if (!shop) return false;
      if (!activeProdCatSet.has(p.productCategoryId)) return false;
      if (productCatId !== 'all' && p.productCategoryId !== productCatId) return false;
      if (productSubId !== 'all' && p.productSubcategoryId !== productSubId) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${shop.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (productSort === 'price_asc') return a.price - b.price;
      if (productSort === 'price_desc') return b.price - a.price;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [
    state.products,
    state.merchants,
    selectedCity,
    activeProductCategories,
    productCatId,
    productSubId,
    filters.search,
    productSort,
  ]);

  const activeFiltersOrdered = useMemo(
    () =>
      state.filters
        .filter((f) => f.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.filters]
  );

  const isCategoryFilterEnabled = activeFiltersOrdered.some((f) => f.group === 'category');
  const isAvailabilityFilterEnabled = activeFiltersOrdered.some((f) => f.group === 'availability');

  const activeFilterCount = getActiveFilterCount(filters);

  const resetFilters = () => {
    setFilters({
      search: '',
      city: selectedCity,
      mainCategoryId: 'all',
      subcategoryId: 'all',
      priceLevels: [],
      maxDistanceKm: defaultRadius,
      openNow: false,
      openLate: false,
      under20: false,
      reviewerTagKeywords: [],
      paymentMethodIds: [],
      sortKey: 'nearest',
    });
    setProductCatId('all');
    setProductSubId('all');
  };

  // Interactive SVG coordinate map projection centered on user coords or city center
  const mapCenter = useMemo(() => {
    if (userCoordinates) return { lat: userCoordinates.lat, lng: userCoordinates.lng };
    if (selectedCity !== 'All Cities' && CITY_COORDINATES[selectedCity]) {
      return CITY_COORDINATES[selectedCity];
    }
    return CITY_COORDINATES['Phnom Penh'];
  }, [userCoordinates, selectedCity]);

  const mapMarkers = useMemo(() => {
    const span = 0.045 / mapZoom;
    return filteredMerchants.map((m) => {
      const dx = (m.lng - mapCenter.lng) / span;
      const dy = (mapCenter.lat - m.lat) / span;
      const xPct = Math.max(8, Math.min(92, 50 + dx * 40));
      const yPct = Math.max(12, Math.min(86, 50 + dy * 40));
      return { merchant: m, xPct, yPct };
    });
  }, [filteredMerchants, mapCenter, mapZoom]);

  const activeMapMerchantId = selectedPinMerchantId ?? filteredMerchants[0]?.id ?? null;

  return (
    <div className="px-3.5 pt-3 space-y-3">
      {/* Sticky Search + Location + View Toggle */}
      <div className="space-y-2.5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder={t(language, 'searchPlaceholder')}
              aria-label={t(language, 'searchPlaceholder')}
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenAskAi}
            aria-label={t(language, 'askAi')}
            className="h-10 px-3 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-green-400" />
            <span>AI</span>
          </button>
        </div>

        {/* Mode Tabs (Shops vs Products) + List/Map Switch */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-200/80">
            <button
              type="button"
              onClick={() => setCatalogMode('shops')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                catalogMode === 'shops'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>{t(language, 'shops')}</span>
            </button>
            <button
              type="button"
              onClick={() => setCatalogMode('products')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                catalogMode === 'products'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>{t(language, 'products')}</span>
            </button>
          </div>

          {catalogMode === 'shops' && (
            <div className="inline-flex p-1 rounded-xl bg-slate-200/80">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                  viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>{t(language, 'listView')}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                  viewMode === 'map' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>{t(language, 'mapView')}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SHOPS DISCOVERY MODE */}
      {catalogMode === 'shops' && (
        <>
          {/* Shop Categories Strip (synced with CMS Business Category filter status) */}
          {isCategoryFilterEnabled && (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    mainCategoryId: 'all',
                    subcategoryId: 'all',
                  }))
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border ${
                  filters.mainCategoryId === 'all'
                    ? 'bg-green-600 border-green-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                All
              </button>
              {activeShopCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      mainCategoryId: cat.id,
                      subcategoryId: 'all',
                    }))
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border ${
                    filters.mainCategoryId === cat.id
                      ? 'bg-green-600 border-green-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  {getLocalizedName(cat.name, language)}
                </button>
              ))}
            </div>
          )}

          {/* Contextual Shop Subcategories Strip */}
          {isCategoryFilterEnabled && contextualShopSubcategories.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, subcategoryId: 'all' }))}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                  filters.subcategoryId === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                All Subcategories
              </button>
              {contextualShopSubcategories.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, subcategoryId: sub.id }))}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                    filters.subcategoryId === sub.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {getLocalizedName(sub.name, language)}
                </button>
              ))}
            </div>
          )}

          {/* Sort + Distance + Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setFilterDrawerOpen(true)}
              className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                activeFilterCount > 0
                  ? 'border-green-600 bg-green-50 text-green-800'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t(language, 'filters')}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-green-600 text-white text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="relative shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={filters.sortKey}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, sortKey: e.target.value as SortKey }))
                }
                aria-label="Sort shops"
                className="h-9 pl-8 pr-6 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                {activeSortingOptions.map((s) => (
                  <option key={s.id} value={s.sortKey}>
                    {getLocalizedName(s.displayName, language)}
                  </option>
                ))}
              </select>
            </div>

            {isAvailabilityFilterEnabled && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, openNow: !prev.openNow }))}
                className={`h-9 px-3 rounded-xl border text-xs font-semibold shrink-0 cursor-pointer ${
                  filters.openNow
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {t(language, 'openNow')}
              </button>
            )}

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-rose-600 shrink-0 cursor-pointer"
              >
                Clear
              </button>
            )}

            <button
              type="button"
              onClick={onOpenLocation}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <LocateFixed className="w-3.5 h-3.5 text-green-600" />
              <span>{filters.maxDistanceKm} km</span>
            </button>
          </div>

          {/* Result Count + Expand Radius Helper */}
          <div className="flex items-center justify-between text-xs text-slate-500 px-0.5">
            <span className="tabular-nums font-medium">
              {filteredMerchants.length} {t(language, 'results')} ({filters.city}, ≤
              {filters.maxDistanceKm} km)
            </span>
            {filters.maxDistanceKm < maxRadius && userAdjustableDistance && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, maxDistanceKm: maxRadius }))}
                className="text-green-700 font-semibold hover:underline cursor-pointer"
              >
                Expand to {maxRadius} km
              </button>
            )}
          </div>

          {/* MAP VIEW WITH HORIZONTAL CARD CAROUSEL */}
          {viewMode === 'map' && (
            <div className="space-y-3">
              {!userCoordinates || userCoordinates.source === 'manual' ? (
                <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-center justify-between gap-2">
                  <span>
                    Centered on {userCoordinates?.label ?? selectedCity}. Tap GPS for live coordinates.
                  </span>
                  <button
                    type="button"
                    onClick={onOpenLocation}
                    className="font-bold underline shrink-0 cursor-pointer"
                  >
                    Location
                  </button>
                </div>
              ) : null}

              <div className="relative h-72 rounded-3xl border border-slate-200 bg-emerald-50/60 overflow-hidden shadow-inner">
                {/* Stylized Interactive Vector Map Grid */}
                <svg
                  className="w-full h-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-label="Interactive nearby shop map"
                >
                  <rect width="100" height="100" fill="#eef6f1" />
                  <path
                    d="M 78 0 Q 74 35, 82 62 T 76 100 L 100 100 L 100 0 Z"
                    fill="#cfe8f7"
                    opacity="0.75"
                  />
                  <line x1="0" y1="25" x2="100" y2="25" stroke="#dce6df" strokeWidth="0.6" />
                  <line x1="0" y1="50" x2="100" y2="50" stroke="#cbd5e1" strokeWidth="1.2" />
                  <line x1="0" y1="75" x2="100" y2="75" stroke="#dce6df" strokeWidth="0.6" />
                  <line x1="25" y1="0" x2="25" y2="100" stroke="#dce6df" strokeWidth="0.6" />
                  <line x1="50" y1="0" x2="50" y2="100" stroke="#cbd5e1" strokeWidth="1.2" />
                  <line x1="70" y1="0" x2="70" y2="100" stroke="#dce6df" strokeWidth="0.6" />
                </svg>

                {/* User Location Center Pin */}
                <div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  title="Your Location"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <div className="w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white shadow" />
                  </div>
                </div>

                {/* Merchant Pins */}
                {mapMarkers.map(({ merchant, xPct, yPct }) => {
                  const isSelected = activeMapMerchantId === merchant.id;
                  return (
                    <button
                      key={merchant.id}
                      type="button"
                      onClick={() => setSelectedPinMerchantId(merchant.id)}
                      style={{ left: `${xPct}%`, top: `${yPct}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-full px-2 py-1 rounded-xl text-[11px] font-bold shadow-md transition-all cursor-pointer inline-flex items-center gap-1 ${
                        isSelected
                          ? 'bg-green-600 text-white scale-110 z-20 ring-2 ring-white'
                          : 'bg-white text-slate-900 border border-slate-300 z-10 hover:scale-105'
                      }`}
                    >
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="max-w-[90px] truncate">{merchant.name}</span>
                    </button>
                  );
                })}

                {/* Zoom Controls */}
                <div className="absolute right-2.5 top-2.5 flex flex-col gap-1 z-20">
                  <button
                    type="button"
                    onClick={() => setMapZoom((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))))}
                    aria-label="Zoom in"
                    className="w-8 h-8 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapZoom((z) => Math.max(0.5, Number((z - 0.5).toFixed(1))))}
                    aria-label="Zoom out"
                    className="w-8 h-8 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Map Synchronized Horizontal Shop Card Carousel (Card 2 peeking) */}
              {filteredMerchants.length > 0 ? (
                <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
                  {filteredMerchants.map((m) => {
                    const cover =
                      m.photos.find((p) => p.id === m.coverPhotoId)?.url ?? m.photos[0]?.url;
                    const distKm = getMerchantDistanceKm(m, userCoordinates);
                    const isFocused = activeMapMerchantId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedPinMerchantId(m.id);
                          onOpenMerchant(m.id);
                        }}
                        className={`w-[78%] shrink-0 snap-center rounded-2xl bg-white border p-2.5 flex gap-3 text-left cursor-pointer shadow-xs transition-colors ${
                          isFocused ? 'border-green-600 ring-1 ring-green-600' : 'border-slate-200'
                        }`}
                      >
                        <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                          <SafeImage src={cover} alt={m.name} />
                        </div>
                        <div className="min-w-0 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-1">
                              <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                                {m.name}
                              </h3>
                              <span className="inline-flex items-center gap-0.5 text-xs font-bold shrink-0">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                {m.rating.toFixed(1)}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {m.district} · {m.businessHours}
                            </p>
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 tabular-nums">
                            <span className="text-green-700">{distKm.toFixed(1)} km away</span>
                            <span>~${m.avgPriceUsd}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-2">
                  <p className="text-xs text-slate-600">{t(language, 'noResults')}</p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {t(language, 'clearFilters')}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* LIST VIEW */}
          {viewMode === 'list' && (
            <div className="space-y-3">
              {filteredMerchants.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
                  <p className="text-sm text-slate-600">{t(language, 'noResults')}</p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {t(language, 'clearFilters')}
                  </button>
                </div>
              ) : (
                filteredMerchants.map((merchant) => {
                  const cover =
                    merchant.photos.find((p) => p.id === merchant.coverPhotoId)?.url ??
                    merchant.photos[0]?.url;
                  const cat = state.categories.find((c) => c.id === merchant.mainCategoryId);
                  const distKm = getMerchantDistanceKm(merchant, userCoordinates);
                  const isSaved = savedSet.has(merchant.id);
                  const reviewTags = computePublicReviewTagsForMerchant(
                    merchant.id,
                    state.reviews,
                    state.reviewTags,
                    state.recommendationSettings.minReviewTagThreshold
                  ).slice(0, 2);

                  return (
                    <div
                      key={merchant.id}
                      className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs"
                    >
                      <div className="flex gap-3 p-3">
                        <button
                          type="button"
                          onClick={() => onOpenMerchant(merchant.id)}
                          className="w-24 h-24 rounded-xl overflow-hidden bg-slate-100 shrink-0 relative cursor-pointer"
                        >
                          <SafeImage src={cover} alt={merchant.name} />
                          <span
                            className={`absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              merchant.isOpenNow
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-800/85 text-white'
                            }`}
                          >
                            {merchant.isOpenNow ? t(language, 'openNow') : t(language, 'closed')}
                          </span>
                        </button>

                        <div className="min-w-0 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenMerchant(merchant.id)}
                                className="font-display font-bold text-sm text-slate-900 text-left line-clamp-1 cursor-pointer"
                              >
                                {merchant.name}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleSavedShop(merchant.id)}
                                aria-label="Save shop"
                                className="shrink-0 cursor-pointer"
                              >
                                <Heart
                                  className={`w-4 h-4 ${
                                    isSaved ? 'fill-rose-500 text-rose-500' : 'text-slate-400'
                                  }`}
                                />
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5 text-xs mt-0.5 tabular-nums">
                              <span className="inline-flex items-center gap-0.5 font-bold text-slate-900">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                {merchant.rating.toFixed(1)}
                              </span>
                              <span className="text-slate-400">({merchant.reviewCount})</span>
                              <span className="text-slate-300">·</span>
                              <span className="text-slate-600 truncate">
                                {cat ? getLocalizedName(cat.name, language) : ''}
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-500 mt-1 truncate">
                              {merchant.district} · {distKm.toFixed(1)} km · ~${merchant.avgPriceUsd}{' '}
                              ({formatPriceLevel(merchant.priceLevel)})
                            </p>
                          </div>

                          {reviewTags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {reviewTags.map((rt) => (
                                <span
                                  key={rt.keyword}
                                  className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-medium text-slate-600"
                                >
                                  {getLocalizedName(rt.label, language)} ({rt.count})
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      {/* PRODUCTS DISCOVERY MODE (Strictly Separated Product Categories) */}
      {catalogMode === 'products' && (
        <div className="space-y-3">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setProductCatId('all');
                setProductSubId('all');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border ${
                productCatId === 'all'
                  ? 'bg-green-600 border-green-600 text-white'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              All Product Categories
            </button>
            {activeProductCategories.map((pcat) => (
              <button
                key={pcat.id}
                type="button"
                onClick={() => {
                  setProductCatId(pcat.id);
                  setProductSubId('all');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border ${
                  productCatId === pcat.id
                    ? 'bg-green-600 border-green-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {getLocalizedName(pcat.name, language)}
              </button>
            ))}
          </div>

          {contextualProductSubcategories.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setProductSubId('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                  productSubId === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                All Subcategories
              </button>
              {contextualProductSubcategories.map((psub) => (
                <button
                  key={psub.id}
                  type="button"
                  onClick={() => setProductSubId(psub.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                    productSubId === psub.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {getLocalizedName(psub.name, language)}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="tabular-nums font-medium">
              {filteredProducts.length} published {t(language, 'products').toLowerCase()}
            </span>
            <select
              value={productSort}
              onChange={(e) => setProductSort(e.target.value as 'newest' | 'price_asc' | 'price_desc')}
              aria-label="Sort products"
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">{t(language, 'priceLowHigh')}</option>
              <option value="price_desc">{t(language, 'priceHighLow')}</option>
            </select>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
              <p className="text-sm text-slate-600">No published products match your filter.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold cursor-pointer"
              >
                {t(language, 'reset')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {filteredProducts.map((product) => {
                const shop = state.merchants.find((m) => m.id === product.merchantId);
                const pcat = state.productCategories.find((c) => c.id === product.productCategoryId);
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => onOpenProduct(product.id)}
                    className="rounded-2xl bg-white border border-slate-200 overflow-hidden text-left cursor-pointer shadow-xs flex flex-col"
                  >
                    <div className="h-28 bg-slate-100 relative">
                      <SafeImage src={product.images[0]} alt={product.name} />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/85 text-white text-[11px] font-bold tabular-nums">
                        ${product.price.toFixed(2)}
                      </span>
                    </div>
                    <div className="p-2.5 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="font-display font-bold text-xs text-slate-900 line-clamp-2">
                          {product.name}
                        </p>
                        <p className="text-[10px] text-green-700 font-semibold mt-0.5 truncate">
                          {pcat ? getLocalizedName(pcat.name, language) : ''}
                        </p>
                      </div>
                      <p className="text-[10px] text-slate-500 truncate mt-1.5">
                        {shop?.name ?? 'TopGo Shop'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Filter Bottom Sheet Modal */}
      {filterDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={t(language, 'filters')}
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                {t(language, 'filters')}
              </h2>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                aria-label="Close filters"
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              {activeFiltersOrdered.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  All search filters are currently disabled in Platform CMS.
                </p>
              ) : (
                activeFiltersOrdered.map((flt) => {
                  if (flt.group === 'category') {
                    return (
                      <div key={flt.id} className="space-y-2">
                        <p className="text-xs font-semibold text-slate-800">{flt.name}</p>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setFilters((prev) => ({
                                ...prev,
                                mainCategoryId: 'all',
                                subcategoryId: 'all',
                              }))
                            }
                            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                              filters.mainCategoryId === 'all'
                                ? 'bg-green-600 border-green-600 text-white'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            All Verticals
                          </button>
                          {activeShopCategories.map((cat) => {
                            const active = filters.mainCategoryId === cat.id;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    mainCategoryId: active ? 'all' : cat.id,
                                    subcategoryId: 'all',
                                  }))
                                }
                                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                                  active
                                    ? 'bg-green-600 border-green-600 text-white'
                                    : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              >
                                {getLocalizedName(cat.name, language)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  if (flt.group === 'distance') {
                    return (
                      <div key={flt.id} className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                          <span>{flt.name}</span>
                          <span className="tabular-nums text-green-700">
                            {filters.maxDistanceKm} km
                          </span>
                        </div>
                        <input
                          type="range"
                          min={minRadius}
                          max={maxRadius}
                          step={0.5}
                          disabled={!userAdjustableDistance}
                          value={filters.maxDistanceKm}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              maxDistanceKm: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-green-600"
                        />
                        <div className="flex justify-between text-[10px] text-slate-400 tabular-nums">
                          <span>{minRadius} km</span>
                          <span>{maxRadius} km</span>
                        </div>
                      </div>
                    );
                  }

                  if (flt.group === 'price') {
                    return (
                      <div key={flt.id} className="space-y-2">
                        <p className="text-xs font-semibold text-slate-800">{flt.name}</p>
                        <div className="grid grid-cols-4 gap-2">
                          {([1, 2, 3, 4] as const).map((lvl) => {
                            const active = filters.priceLevels.includes(lvl);
                            return (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    priceLevels: active
                                      ? prev.priceLevels.filter((x) => x !== lvl)
                                      : [...prev.priceLevels, lvl],
                                  }))
                                }
                                className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                                  active
                                    ? 'bg-green-600 border-green-600 text-white'
                                    : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              >
                                {formatPriceLevel(lvl)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  if (flt.group === 'availability') {
                    return (
                      <div key={flt.id} className="space-y-2">
                        <p className="text-xs font-semibold text-slate-800">{flt.name}</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setFilters((prev) => ({ ...prev, openNow: !prev.openNow }))
                            }
                            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                              filters.openNow
                                ? 'bg-green-600 border-green-600 text-white'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            {t(language, 'openNow')}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setFilters((prev) => ({ ...prev, openLate: !prev.openLate }))
                            }
                            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                              filters.openLate
                                ? 'bg-green-600 border-green-600 text-white'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            {t(language, 'openLate')}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setFilters((prev) => ({ ...prev, under20: !prev.under20 }))
                            }
                            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                              filters.under20
                                ? 'bg-green-600 border-green-600 text-white'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            {t(language, 'under20')}
                          </button>
                        </div>
                      </div>
                    );
                  }

                  if (flt.group === 'payment_methods') {
                    return (
                      <div key={flt.id} className="space-y-2">
                        <p className="text-xs font-semibold text-slate-800">{flt.name}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {activePaymentMethods.map((pm) => {
                            const active = filters.paymentMethodIds.includes(pm.id);
                            return (
                              <button
                                key={pm.id}
                                type="button"
                                onClick={() =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    paymentMethodIds: active
                                      ? prev.paymentMethodIds.filter((id) => id !== pm.id)
                                      : [...prev.paymentMethodIds, pm.id],
                                  }))
                                }
                                className={`px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                                  active
                                    ? 'bg-green-600 border-green-600 text-white'
                                    : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              >
                                {pm.labels ? getLocalizedName(pm.labels, language) : pm.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  if (flt.group === 'reviewer_tags' || flt.group === 'merchant_tags') {
                    return (
                      <div key={flt.id} className="space-y-2">
                        <p className="text-xs font-semibold text-slate-800">{flt.name}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {flt.group === 'reviewer_tags' &&
                            approvedReviewTags.map((rt) => {
                              const active = filters.reviewerTagKeywords.includes(rt.keyword);
                              return (
                                <button
                                  key={rt.id}
                                  type="button"
                                  onClick={() =>
                                    setFilters((prev) => ({
                                      ...prev,
                                      reviewerTagKeywords: active
                                        ? prev.reviewerTagKeywords.filter(
                                            (k) => k !== rt.keyword
                                          )
                                        : [...prev.reviewerTagKeywords, rt.keyword],
                                    }))
                                  }
                                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                                    active
                                      ? 'bg-slate-900 border-slate-900 text-white'
                                      : 'bg-white border-slate-200 text-slate-700'
                                  }`}
                                >
                                  {getLocalizedName(rt.label, language)}
                                </button>
                              );
                            })}
                          {activeMerchantTags.map((mt) => {
                            const active = filters.reviewerTagKeywords.includes(mt.name.en);
                            return (
                              <button
                                key={mt.id}
                                type="button"
                                onClick={() =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    reviewerTagKeywords: active
                                      ? prev.reviewerTagKeywords.filter(
                                          (k) => k !== mt.name.en
                                        )
                                      : [...prev.reviewerTagKeywords, mt.name.en],
                                  }))
                                }
                                className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                                  active
                                    ? 'bg-slate-900 border-slate-900 text-white'
                                    : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              >
                                {getLocalizedName(mt.name, language)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  return null;
                })
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 flex gap-2.5 bg-slate-50">
              <button
                type="button"
                onClick={resetFilters}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer"
              >
                {t(language, 'reset')}
              </button>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
              >
                {t(language, 'apply')} ({filteredMerchants.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
