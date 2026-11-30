import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { getLocalizedName, t } from '../../logic/i18n';
import {
  computePublicReviewTagsForMerchant,
  filterAndSortMerchants,
  getActiveFilterCount,
} from '../../logic/topgoEngine';
import { ExploreFilterState, SortKey } from '../../types/topgo';
import { formatPriceLevel, SafeImage } from '../shared/TopGoBrand';

interface UserExploreProps {
  filters: ExploreFilterState;
  onChangeFilters: (next: ExploreFilterState) => void;
  onSelectMerchant: (merchantId: string) => void;
}

export const UserExplore: React.FC<UserExploreProps> = ({
  filters,
  onChangeFilters,
  onSelectMerchant,
}) => {
  const { state, language, selectedCity, setSelectedCity } = useTopGo();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState<ExploreFilterState>(filters);

  const activeCategories = useMemo(
    () =>
      state.categories
        .filter((c) => c.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.categories]
  );

  const activeSubcategories = useMemo(() => {
    if (filters.mainCategoryId === 'all') return [];
    return state.subcategories
      .filter(
        (s) => s.status === 'active' && s.parentCategoryId === filters.mainCategoryId
      )
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [state.subcategories, filters.mainCategoryId]);

  const activeSortOptions = useMemo(
    () =>
      state.sortingOptions
        .filter((s) => s.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.sortingOptions]
  );

  const activePaymentMethods = useMemo(
    () =>
      state.paymentMethods
        .filter((pm) => pm.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.paymentMethods]
  );

  // Reviewer Tag filter options referenced by IDs from Platform Filter Management
  const reviewerTagOptions = useMemo(() => {
    const flt = state.filters.find(
      (f) => f.group === 'reviewer_tags' && f.status === 'active'
    );
    const refIds = flt?.referencedIds;
    return state.reviewTags.filter(
      (rt) =>
        rt.status === 'approved' &&
        (!refIds || refIds.length === 0 || refIds.includes(rt.id))
    );
  }, [state.filters, state.reviewTags]);

  const effectiveFilters: ExploreFilterState = {
    ...filters,
    city: selectedCity,
  };

  const results = useMemo(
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
        filters: effectiveFilters,
      }),
    [state, effectiveFilters]
  );

  const selectedFilterCount = getActiveFilterCount(effectiveFilters);

  const openDrawer = () => {
    setDraft(effectiveFilters);
    setDrawerOpen(true);
  };

  const resetAllFilters = () => {
    const cleared: ExploreFilterState = {
      ...filters,
      priceLevels: [],
      maxDistanceKm: 15,
      openNow: false,
      openLate: false,
      under20: false,
      reviewerTagKeywords: [],
      paymentMethodIds: [],
    };
    setDraft(cleared);
    onChangeFilters(cleared);
  };

  const toggleDraftPrice = (lvl: 1 | 2 | 3 | 4) => {
    setDraft((prev) => ({
      ...prev,
      priceLevels: prev.priceLevels.includes(lvl)
        ? prev.priceLevels.filter((x) => x !== lvl)
        : [...prev.priceLevels, lvl],
    }));
  };

  const toggleDraftReviewerTag = (kw: string) => {
    setDraft((prev) => ({
      ...prev,
      reviewerTagKeywords: prev.reviewerTagKeywords.includes(kw)
        ? prev.reviewerTagKeywords.filter((x) => x !== kw)
        : [...prev.reviewerTagKeywords, kw],
    }));
  };

  const toggleDraftPayment = (pmId: string) => {
    setDraft((prev) => ({
      ...prev,
      paymentMethodIds: prev.paymentMethodIds.includes(pmId)
        ? prev.paymentMethodIds.filter((x) => x !== pmId)
        : [...prev.paymentMethodIds, pmId],
    }));
  };

  const cities = [
    'All Cities',
    ...state.platformSettings.locations
      .filter((l) => l.status === 'active')
      .map((l) => l.city),
  ];

  const categoryNameById = new Map(
    state.categories.map((c) => [c.id, getLocalizedName(c.name, language)])
  );
  const subNameById = new Map(
    state.subcategories.map((s) => [s.id, getLocalizedName(s.name, language)])
  );
  const pmNameById = new Map(state.paymentMethods.map((p) => [p.id, p.name]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 pb-24 md:pb-12">
      {/* Search + Location Row */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
            placeholder={t(language, 'searchPlaceholder')}
            aria-label="Search shops"
            className="w-full h-11 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
          />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <MapPin className="w-4 h-4 text-green-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Select city location"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="h-11 pl-9 pr-8 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-green-600"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <select
            aria-label="Sort shops"
            value={filters.sortKey}
            onChange={(e) =>
              onChangeFilters({ ...filters, sortKey: e.target.value as SortKey })
            }
            className="h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-green-600"
          >
            {activeSortOptions.map((s) => (
              <option key={s.id} value={s.sortKey}>
                {getLocalizedName(s.displayName, language)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Navigation Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() =>
            onChangeFilters({
              ...filters,
              mainCategoryId: 'all',
              subcategoryId: 'all',
            })
          }
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            filters.mainCategoryId === 'all'
              ? 'bg-green-600 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          All Shops
        </button>
        {activeCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() =>
              onChangeFilters({
                ...filters,
                mainCategoryId: cat.id,
                subcategoryId: 'all',
              })
            }
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filters.mainCategoryId === cat.id
                ? 'bg-green-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {getLocalizedName(cat.name, language)}
          </button>
        ))}
      </div>

      {/* Subcategory Navigation (Contextual to selected Main Category) */}
      {activeSubcategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onChangeFilters({ ...filters, subcategoryId: 'all' })}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filters.subcategoryId === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Subcategories
          </button>
          {activeSubcategories.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => onChangeFilters({ ...filters, subcategoryId: sub.id })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filters.subcategoryId === sub.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {getLocalizedName(sub.name, language)}
            </button>
          ))}
        </div>
      )}

      {/* Quick Filter Controls + Result Count */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-200/80">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openDrawer}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              selectedFilterCount > 0
                ? 'bg-green-50 border-green-600 text-green-800'
                : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t(language, 'filters')}</span>
            {selectedFilterCount > 0 && (
              <span className="bg-green-600 text-white px-1.5 py-0.5 rounded-md text-[11px] tabular-nums">
                {selectedFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeFilters({ ...filters, openNow: !filters.openNow })}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              filters.openNow
                ? 'bg-green-600 border-green-600 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t(language, 'openNow')}
          </button>

          <button
            type="button"
            onClick={() => onChangeFilters({ ...filters, under20: !filters.under20 })}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              filters.under20
                ? 'bg-green-600 border-green-600 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t(language, 'under20')}
          </button>

          {selectedFilterCount > 0 && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900 whitespace-nowrap cursor-pointer"
            >
              {t(language, 'reset')}
            </button>
          )}
        </div>

        <p className="text-xs font-medium text-slate-500 tabular-nums" data-testid="explore-result-count">
          {results.length} {t(language, 'results')}
        </p>
      </div>

      {/* Results Grid */}
      {results.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <p className="font-display font-semibold text-slate-900 text-base">
            {t(language, 'noResults')}
          </p>
          <p className="text-sm text-slate-500">
            Try expanding your distance radius or clearing payment and price filters.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            {t(language, 'clearFilters')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((merchant) => {
            const cover =
              merchant.photos.find((p) => p.id === merchant.coverPhotoId)?.url ??
              merchant.photos[0]?.url;
            const pubReviewTags = computePublicReviewTagsForMerchant(
              merchant.id,
              state.reviews,
              state.reviewTags,
              state.recommendationSettings.minReviewTagThreshold
            ).slice(0, 3);
            const subs = merchant.subcategoryIds
              .map((id) => subNameById.get(id))
              .filter(Boolean)
              .slice(0, 2);
            const pms = merchant.paymentMethodIds
              .filter((id) => activePaymentMethods.some((p) => p.id === id))
              .map((id) => pmNameById.get(id))
              .filter(Boolean);

            return (
              <button
                key={merchant.id}
                type="button"
                onClick={() => onSelectMerchant(merchant.id)}
                className="group text-left bg-white rounded-2xl border border-slate-200 hover:border-green-500 hover:shadow-md overflow-hidden transition-all flex flex-col cursor-pointer"
              >
                <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                  <SafeImage
                    src={cover}
                    alt={merchant.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 to-transparent" />
                  <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-white text-xs font-medium tabular-nums">
                    <span className="truncate">
                      {merchant.district}, {merchant.city}
                    </span>
                    <span className="shrink-0">{merchant.distanceKm.toFixed(1)} km</span>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-slate-900 text-base leading-snug group-hover:text-green-700 transition-colors">
                        {merchant.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 tabular-nums shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {merchant.rating.toFixed(1)}
                        <span className="font-normal text-slate-400">
                          ({merchant.reviewCount})
                        </span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      {categoryNameById.get(merchant.mainCategoryId)}
                      {subs.length > 0 && ` · ${subs.join(' / ')}`}
                    </p>

                    <p className="text-xs text-slate-600 tabular-nums">
                      {formatPriceLevel(merchant.priceLevel)} (~${merchant.avgPriceUsd}/person)
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          merchant.isOpenNow
                            ? 'text-green-700 font-medium'
                            : 'text-slate-500'
                        }
                      >
                        {merchant.isOpenNow ? t(language, 'openNow') : t(language, 'closed')}
                      </span>
                      {merchant.openLate && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>Open Late</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 space-y-1 text-xs">
                    {pubReviewTags.length > 0 && (
                      <p className="text-slate-700 truncate">
                        <span className="text-slate-400">Reviewers say: </span>
                        {pubReviewTags.map((rt) => rt.label[language] || rt.label.en).join(' · ')}
                      </p>
                    )}
                    {pms.length > 0 && (
                      <p className="text-slate-500 truncate">
                        Pay: {pms.join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Advanced Filters Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Advanced Shop Filters"
        >
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {t(language, 'filters')}
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  {getActiveFilterCount(draft)} selected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close filters drawer"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto space-y-6">
              {/* 1. Price per Person */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  1. {t(language, 'pricePerPerson')}
                </h3>
                <div className="grid grid-cols-4 gap-2">
                  {([1, 2, 3, 4] as const).map((lvl) => {
                    const active = draft.priceLevels.includes(lvl);
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => toggleDraftPrice(lvl)}
                        className={`py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-green-600 border-green-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {'$'.repeat(lvl)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Distance Slider */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    2. {t(language, 'distance')}
                  </h3>
                  <span className="text-xs font-semibold text-green-700 tabular-nums">
                    Within {draft.maxDistanceKm} km
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={15}
                  step={0.5}
                  value={draft.maxDistanceKm}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      maxDistanceKm: Number(e.target.value),
                    }))
                  }
                  aria-label="Maximum distance in kilometers"
                  className="w-full accent-green-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>1 km</span>
                  <span>5 km</span>
                  <span>10 km</span>
                  <span>15 km</span>
                </div>
              </div>

              {/* 3. Availability */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  3. {t(language, 'availability')}
                </h3>
                <div className="space-y-2">
                  <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                    <span className="text-sm text-slate-800">{t(language, 'openNow')}</span>
                    <input
                      type="checkbox"
                      checked={draft.openNow}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, openNow: e.target.checked }))
                      }
                      className="w-4 h-4 accent-green-600"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                    <span className="text-sm text-slate-800">{t(language, 'openLate')}</span>
                    <input
                      type="checkbox"
                      checked={draft.openLate}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, openLate: e.target.checked }))
                      }
                      className="w-4 h-4 accent-green-600"
                    />
                  </label>
                </div>
              </div>

              {/* 4. Reviewer Tags */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  4. {t(language, 'reviewerTags')}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {reviewerTagOptions.map((rt) => {
                    const active = draft.reviewerTagKeywords.includes(rt.keyword);
                    return (
                      <button
                        key={rt.id}
                        type="button"
                        onClick={() => toggleDraftReviewerTag(rt.keyword)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-green-600 border-green-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {getLocalizedName(rt.label, language)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Payment Methods (Referenced by Platform IDs) */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  5. {t(language, 'paymentMethods')}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {activePaymentMethods.map((pm) => {
                    const active = draft.paymentMethodIds.includes(pm.id);
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => toggleDraftPayment(pm.id)}
                        className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-green-600 border-green-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {pm.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center gap-3">
              <button
                type="button"
                onClick={resetAllFilters}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t(language, 'reset')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeFilters(draft);
                  setDrawerOpen(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold cursor-pointer"
              >
                {t(language, 'apply')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
