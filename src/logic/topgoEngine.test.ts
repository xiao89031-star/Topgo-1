import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkCategoryDeletionGuard,
  checkSubcategoryDeletionGuard,
  computePublicReviewTagsForMerchant,
  computeRecommendedMerchants,
  computeWordCount,
  filterAndSortMerchants,
  generateWhyThisSummary,
  getActiveFilterCount,
  getInvalidSubcategoriesForNewMainCategory,
  getMerchantDistanceKm,
  haversineKm,
  isBannerLive,
  isFeaturedShopLive,
  runAskAiDiscovery,
  validateSubcategoryName,
} from './topgoEngine';
import { INITIAL_TOPGO_STATE } from '../data/seed';
import { ExploreFilterState } from '../types/topgo';

const defaultFilters: ExploreFilterState = {
  search: '',
  city: 'All Cities',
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
};

test('filterAndSortMerchants filters by multiple price levels, distance, availability, and payment method IDs', () => {
  const results = filterAndSortMerchants({
    merchants: INITIAL_TOPGO_STATE.merchants,
    categories: INITIAL_TOPGO_STATE.categories,
    subcategories: INITIAL_TOPGO_STATE.subcategories,
    reviews: INITIAL_TOPGO_STATE.reviews,
    reviewTags: INITIAL_TOPGO_STATE.reviewTags,
    merchantTags: INITIAL_TOPGO_STATE.merchantTags,
    paymentMethods: INITIAL_TOPGO_STATE.paymentMethods,
    sortingOptions: INITIAL_TOPGO_STATE.sortingOptions,
    recommendationSettings: INITIAL_TOPGO_STATE.recommendationSettings,
    filters: {
      ...defaultFilters,
      priceLevels: [1, 2],
      maxDistanceKm: 4,
      openNow: true,
      paymentMethodIds: ['pm_aba', 'pm_bakong'],
      sortKey: 'nearest',
    },
  });

  assert.ok(results.length > 0, 'Expected matching affordable nearby shops');
  for (const m of results) {
    assert.ok(m.priceLevel === 1 || m.priceLevel === 2);
    assert.ok(m.distanceKm <= 4);
    assert.equal(m.isOpenNow, true);
    assert.ok(m.paymentMethodIds.includes('pm_aba'));
    assert.ok(m.paymentMethodIds.includes('pm_bakong'));
  }
  for (let i = 1; i < results.length; i++) {
    assert.ok(results[i].distanceKm >= results[i - 1].distanceKm, 'Should be sorted nearest first');
  }
});

test('getActiveFilterCount accurately totals all active criteria', () => {
  assert.equal(getActiveFilterCount(defaultFilters), 0);
  assert.equal(
    getActiveFilterCount({
      ...defaultFilters,
      priceLevels: [1, 2],
      maxDistanceKm: 5,
      openNow: true,
      reviewerTagKeywords: ['Quiet', 'Outdoor'],
      paymentMethodIds: ['pm_aba'],
    }),
    7
  );
});

test('computePublicReviewTagsForMerchant enforces minimum mention threshold and approved status', () => {
  const highThreshold = computePublicReviewTagsForMerchant(
    'm_malis',
    INITIAL_TOPGO_STATE.reviews,
    INITIAL_TOPGO_STATE.reviewTags,
    10
  );
  assert.equal(highThreshold.length, 0, 'Should hide review tags below threshold');

  const normalThreshold = computePublicReviewTagsForMerchant(
    'm_malis',
    INITIAL_TOPGO_STATE.reviews,
    INITIAL_TOPGO_STATE.reviewTags,
    2
  );
  assert.ok(normalThreshold.length > 0, 'Should surface review tags meeting threshold');
  for (const tag of normalThreshold) {
    assert.ok(tag.count >= 2);
  }
});

test('computeRecommendedMerchants separates manual pins from automatic weight ranking', () => {
  const res = computeRecommendedMerchants(
    INITIAL_TOPGO_STATE.merchants,
    INITIAL_TOPGO_STATE.recommendationSettings
  );
  assert.ok(res.manual.length > 0);
  assert.ok(res.automatic.length > 0);
  const manualIds = new Set(res.manual.map((m) => m.id));
  for (const autoShop of res.automatic) {
    assert.equal(manualIds.has(autoShop.id), false, 'Automatic list must not duplicate manual pins');
  }
  assert.equal(res.combined[0].id, res.manual[0].id, 'Manual pins take priority first');
});

test('validateSubcategoryName prevents duplicate names under same parent but allows under different parent', () => {
  const dup = validateSubcategoryName(
    'cat_food',
    'Khmer Cuisine',
    INITIAL_TOPGO_STATE.subcategories
  );
  assert.equal(dup.valid, false);

  const uniqueSameParent = validateSubcategoryName(
    'cat_food',
    'Cambodian BBQ',
    INITIAL_TOPGO_STATE.subcategories
  );
  assert.equal(uniqueSameParent.valid, true);

  const sameNameDifferentParent = validateSubcategoryName(
    'cat_hotels',
    'Khmer Cuisine',
    INITIAL_TOPGO_STATE.subcategories
  );
  assert.equal(sameNameDifferentParent.valid, true);
});

test('deletion guards block deleting categories or subcategories linked to merchants', () => {
  const catGuard = checkCategoryDeletionGuard(
    'cat_food',
    INITIAL_TOPGO_STATE.merchants,
    INITIAL_TOPGO_STATE.subcategories
  );
  assert.equal(catGuard.canDeleteDirectly, false);
  assert.ok(catGuard.linkedMerchantCount > 0);

  const subGuard = checkSubcategoryDeletionGuard(
    'sub_khmer',
    INITIAL_TOPGO_STATE.merchants
  );
  assert.equal(subGuard.canDeleteDirectly, false);
  assert.ok(subGuard.linkedMerchantCount > 0);
});

test('getInvalidSubcategoriesForNewMainCategory flags subcategories that do not belong to new Main Category', () => {
  const invalid = getInvalidSubcategoriesForNewMainCategory(
    ['sub_khmer', 'sub_fine_dining'],
    'cat_coffee',
    INITIAL_TOPGO_STATE.subcategories
  );
  assert.equal(invalid.length, 2);

  const valid = getInvalidSubcategoriesForNewMainCategory(
    ['sub_khmer', 'sub_fine_dining'],
    'cat_food',
    INITIAL_TOPGO_STATE.subcategories
  );
  assert.equal(valid.length, 0);
});

test('generateWhyThisSummary and runAskAiDiscovery stay grounded in live data', () => {
  const malis = INITIAL_TOPGO_STATE.merchants.find((m) => m.id === 'm_malis')!;
  const summary = generateWhyThisSummary(
    malis,
    INITIAL_TOPGO_STATE.reviews,
    INITIAL_TOPGO_STATE.reviewTags,
    2
  );
  assert.ok(summary.includes('Malis Restaurant'));

  const aiRes = runAskAiDiscovery({
    query: 'quiet coffee with ABA Pay under $15',
    merchants: INITIAL_TOPGO_STATE.merchants,
    categories: INITIAL_TOPGO_STATE.categories,
    subcategories: INITIAL_TOPGO_STATE.subcategories,
    merchantTags: INITIAL_TOPGO_STATE.merchantTags,
    paymentMethods: INITIAL_TOPGO_STATE.paymentMethods,
    deals: INITIAL_TOPGO_STATE.groupDeals,
    reviews: INITIAL_TOPGO_STATE.reviews,
    reviewTags: INITIAL_TOPGO_STATE.reviewTags,
    minReviewTagThreshold: 2,
    lang: 'en',
  });
  assert.ok(aiRes.recommendedMerchants.length > 0);
  assert.equal(aiRes.recommendedMerchants[0].merchant.mainCategoryId, 'cat_coffee');
});

test('haversineKm and price_asc/price_desc sorting compute accurate distances and ordering', () => {
  const brown = INITIAL_TOPGO_STATE.merchants.find((m) => m.id === 'm_brown')!;
  const samePoint = haversineKm(brown.lat, brown.lng, brown.lat, brown.lng);
  assert.equal(samePoint, 0);
  assert.equal(getMerchantDistanceKm(brown, { lat: brown.lat, lng: brown.lng }), 0);

  const asc = filterAndSortMerchants({
    merchants: INITIAL_TOPGO_STATE.merchants,
    categories: INITIAL_TOPGO_STATE.categories,
    subcategories: INITIAL_TOPGO_STATE.subcategories,
    reviews: INITIAL_TOPGO_STATE.reviews,
    reviewTags: INITIAL_TOPGO_STATE.reviewTags,
    merchantTags: INITIAL_TOPGO_STATE.merchantTags,
    paymentMethods: INITIAL_TOPGO_STATE.paymentMethods,
    sortingOptions: INITIAL_TOPGO_STATE.sortingOptions,
    recommendationSettings: INITIAL_TOPGO_STATE.recommendationSettings,
    filters: { ...defaultFilters, maxDistanceKm: 25, sortKey: 'price_asc' },
  });
  assert.ok(asc.length > 2);
  for (let i = 1; i < asc.length; i++) {
    assert.ok(asc[i].avgPriceUsd >= asc[i - 1].avgPriceUsd);
  }

  const desc = filterAndSortMerchants({
    merchants: INITIAL_TOPGO_STATE.merchants,
    categories: INITIAL_TOPGO_STATE.categories,
    subcategories: INITIAL_TOPGO_STATE.subcategories,
    reviews: INITIAL_TOPGO_STATE.reviews,
    reviewTags: INITIAL_TOPGO_STATE.reviewTags,
    merchantTags: INITIAL_TOPGO_STATE.merchantTags,
    paymentMethods: INITIAL_TOPGO_STATE.paymentMethods,
    sortingOptions: INITIAL_TOPGO_STATE.sortingOptions,
    recommendationSettings: INITIAL_TOPGO_STATE.recommendationSettings,
    filters: { ...defaultFilters, maxDistanceKm: 25, sortKey: 'price_desc' },
  });
  for (let i = 1; i < desc.length; i++) {
    assert.ok(desc[i].avgPriceUsd <= desc[i - 1].avgPriceUsd);
  }
});

test('isBannerLive, isFeaturedShopLive, and computeWordCount enforce schedule and count rules', () => {
  const banner = INITIAL_TOPGO_STATE.banners[0];
  assert.equal(isBannerLive(banner, '2026-11-30'), true);
  assert.equal(isBannerLive(banner, '2027-02-01'), false);

  const fs = INITIAL_TOPGO_STATE.featuredShops[0];
  assert.equal(isFeaturedShopLive(fs, '2026-11-30'), true);
  assert.equal(isFeaturedShopLive({ ...fs, status: 'inactive' }, '2026-11-30'), false);

  assert.equal(computeWordCount('  Hello   Phnom Penh '), 3);
  assert.equal(computeWordCount('   '), 0);
});
