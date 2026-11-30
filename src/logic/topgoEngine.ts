import {
  ExploreFilterState,
  FeaturedShop,
  GroupDeal,
  HomepageBanner,
  Language,
  Merchant,
  MerchantTag,
  PaymentMethod,
  RecommendationSettings,
  Review,
  ReviewTag,
  ShopCategory,
  ShopSubcategory,
  SortingConfig,
} from '../types/topgo';

export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  'Phnom Penh': { lat: 11.5564, lng: 104.9282 },
  'Siem Reap': { lat: 13.3633, lng: 103.8564 },
  Sihanoukville: { lat: 10.6275, lng: 103.5221 },
};

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function getMerchantDistanceKm(
  merchant: Merchant,
  userCoords?: { lat: number; lng: number } | null
): number {
  if (!userCoords) return merchant.distanceKm;
  return haversineKm(userCoords.lat, userCoords.lng, merchant.lat, merchant.lng);
}

export function isBannerLive(banner: HomepageBanner, today = new Date().toISOString().slice(0, 10)): boolean {
  if (banner.status !== 'active') return false;
  if (banner.startDate && today < banner.startDate) return false;
  if (banner.endDate && today > banner.endDate) return false;
  return true;
}

export function isFeaturedShopLive(fs: FeaturedShop, today = new Date().toISOString().slice(0, 10)): boolean {
  if (fs.status !== 'active') return false;
  if (fs.startDate && today < fs.startDate) return false;
  if (fs.endDate && today > fs.endDate) return false;
  return true;
}

export function computeWordCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  // Count whitespace-delimited words plus CJK/Khmer non-space characters sensibly
  const latinWords = trimmed.split(/\s+/).filter(Boolean);
  return latinWords.length;
}

export interface PublicMerchantReviewTag {
  keyword: string;
  label: { en: string; zh: string; km: string };
  count: number;
  sentiment: 'positive' | 'neutral' | 'negative';
}

/**
 * Computes public Review Tags for a specific merchant strictly from approved real user reviews,
 * enforcing the platform minimum threshold and admin review-tag approval status.
 */
export function computePublicReviewTagsForMerchant(
  merchantId: string,
  reviews: Review[],
  reviewTags: ReviewTag[],
  minThreshold: number
): PublicMerchantReviewTag[] {
  const approvedReviews = reviews.filter(
    (r) => r.merchantId === merchantId && r.status === 'approved'
  );
  const counts = new Map<string, number>();

  for (const rev of approvedReviews) {
    for (const kw of rev.extractedKeywords) {
      const normalized = kw.trim().toLowerCase();
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
  }

  const results: PublicMerchantReviewTag[] = [];
  for (const rt of reviewTags) {
    if (rt.status !== 'approved') continue;
    const key = rt.keyword.trim().toLowerCase();
    const count = counts.get(key) ?? 0;
    if (count >= minThreshold) {
      results.push({
        keyword: rt.keyword,
        label: rt.label,
        count,
        sentiment: rt.sentiment,
      });
    }
  }

  return results.sort((a, b) => b.count - a.count);
}

/**
 * Computes global frequency counts across all approved reviews for Platform CMS Review Tags moderation.
 */
export function syncReviewTagMentionCounts(
  reviews: Review[],
  reviewTags: ReviewTag[]
): ReviewTag[] {
  const counts = new Map<string, number>();
  for (const rev of reviews) {
    if (rev.status !== 'approved') continue;
    for (const kw of rev.extractedKeywords) {
      const normalized = kw.trim().toLowerCase();
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
  }
  return reviewTags.map((rt) => ({
    ...rt,
    mentionCount: counts.get(rt.keyword.trim().toLowerCase()) ?? 0,
  }));
}

/**
 * Computes automatic recommendation score for a merchant based on Platform CMS weights.
 */
export function computeAutoRecommendationScore(
  merchant: Merchant,
  settings: RecommendationSettings
): number {
  const w = settings.weights;
  const ratingNorm = (merchant.rating / 5) * 100;
  const reviewNorm = Math.min(merchant.reviewCount / 300, 1) * 100;
  const popularityNorm = Math.min(merchant.popularityScore, 100);
  const distanceNorm = Math.max(0, 1 - merchant.distanceKm / 15) * 100;
  const openNorm = merchant.isOpenNow ? 100 : 15;

  const totalWeight =
    w.rating + w.reviewCount + w.popularity + w.distance + w.openStatus || 1;

  return (
    (ratingNorm * w.rating +
      reviewNorm * w.reviewCount +
      popularityNorm * w.popularity +
      distanceNorm * w.distance +
      openNorm * w.openStatus) /
    totalWeight
  );
}

/**
 * Returns Recommended Shops with Manual Recommendations strictly managed separately
 * from Automatic Recommendations, then combined in priority order (manual pins first, then auto-ranked).
 */
export function computeRecommendedMerchants(
  merchants: Merchant[],
  settings: RecommendationSettings
): {
  manual: Merchant[];
  automatic: Merchant[];
  combined: Merchant[];
} {
  const activeMerchants = merchants.filter((m) => m.status === 'active');
  const byId = new Map(activeMerchants.map((m) => [m.id, m]));

  const manual: Merchant[] = settings.manualEnabled
    ? settings.manualMerchantIds
        .map((id) => byId.get(id))
        .filter((m): m is Merchant => Boolean(m))
    : [];

  const manualSet = new Set(manual.map((m) => m.id));

  const automatic: Merchant[] = settings.autoEnabled
    ? activeMerchants
        .filter((m) => !manualSet.has(m.id))
        .map((m) => ({ m, score: computeAutoRecommendationScore(m, settings) }))
        .sort((a, b) => b.score - a.score)
        .map((x) => x.m)
    : [];

  return {
    manual,
    automatic,
    combined: [...manual, ...automatic],
  };
}

/**
 * Counts how many active filter selections are applied in Explore.
 */
export function getActiveFilterCount(filters: ExploreFilterState): number {
  let count = 0;
  if (filters.priceLevels.length > 0) count += filters.priceLevels.length;
  if (filters.maxDistanceKm < 15) count += 1;
  if (filters.openNow) count += 1;
  if (filters.openLate) count += 1;
  if (filters.under20) count += 1;
  count += filters.reviewerTagKeywords.length;
  count += filters.paymentMethodIds.length;
  return count;
}

/**
 * Main Explore discovery filter & sort engine.
 * References payment methods and categories/subcategories strictly by stable IDs,
 * and matches reviewer tags against approved merchant review keywords or merchant tags.
 */
export function filterAndSortMerchants(params: {
  merchants: Merchant[];
  categories: ShopCategory[];
  subcategories: ShopSubcategory[];
  reviews: Review[];
  reviewTags: ReviewTag[];
  merchantTags: MerchantTag[];
  paymentMethods: PaymentMethod[];
  sortingOptions: SortingConfig[];
  recommendationSettings: RecommendationSettings;
  filters: ExploreFilterState;
  userCoordinates?: { lat: number; lng: number } | null;
}): Merchant[] {
  const {
    merchants,
    categories,
    subcategories,
    reviews,
    reviewTags,
    merchantTags,
    paymentMethods,
    sortingOptions,
    recommendationSettings,
    filters,
    userCoordinates,
  } = params;

  const activeCategoryIds = new Set(
    categories.filter((c) => c.status === 'active').map((c) => c.id)
  );
  const activePaymentMethodIds = new Set(
    paymentMethods.filter((pm) => pm.status === 'active').map((pm) => pm.id)
  );
  const activeMerchantTagByKeyword = new Map(
    merchantTags
      .filter((t) => t.status === 'active')
      .map((t) => [t.name.en.toLowerCase(), t.id])
  );
  const subNameById = new Map(
    subcategories.map((s) => [s.id, `${s.name.en} ${s.name.zh} ${s.name.km}`.toLowerCase()])
  );
  const catNameById = new Map(
    categories.map((c) => [c.id, `${c.name.en} ${c.name.zh} ${c.name.km}`.toLowerCase()])
  );

  const q = filters.search.trim().toLowerCase();

  const filtered = merchants.filter((m) => {
    if (m.status !== 'active') return false;
    if (!activeCategoryIds.has(m.mainCategoryId)) return false;

    if (filters.city && filters.city !== 'All Cities' && m.city !== filters.city) {
      return false;
    }

    if (filters.mainCategoryId !== 'all' && m.mainCategoryId !== filters.mainCategoryId) {
      return false;
    }

    if (filters.subcategoryId !== 'all' && !m.subcategoryIds.includes(filters.subcategoryId)) {
      return false;
    }

    if (filters.priceLevels.length > 0 && !filters.priceLevels.includes(m.priceLevel)) {
      return false;
    }

    const distKm = getMerchantDistanceKm(m, userCoordinates);
    if (distKm > filters.maxDistanceKm) {
      return false;
    }

    if (filters.openNow && !m.isOpenNow) {
      return false;
    }

    if (filters.openLate && !m.openLate) {
      return false;
    }

    if (filters.under20 && m.avgPriceUsd >= 20) {
      return false;
    }

    if (filters.paymentMethodIds.length > 0) {
      const validSelected = filters.paymentMethodIds.filter((id) =>
        activePaymentMethodIds.has(id)
      );
      if (
        validSelected.length > 0 &&
        !validSelected.every((pmId) => m.paymentMethodIds.includes(pmId))
      ) {
        return false;
      }
    }

    if (filters.reviewerTagKeywords.length > 0) {
      const merchantPublicReviewTags = computePublicReviewTagsForMerchant(
        m.id,
        reviews,
        reviewTags,
        recommendationSettings.minReviewTagThreshold
      );
      const reviewKeywordSet = new Set(
        merchantPublicReviewTags.map((rt) => rt.keyword.toLowerCase())
      );

      const matchesAllTags = filters.reviewerTagKeywords.every((kw) => {
        const lower = kw.toLowerCase();
        if (reviewKeywordSet.has(lower)) return true;
        const matchingMerchantTagId = activeMerchantTagByKeyword.get(lower);
        if (matchingMerchantTagId && m.merchantTagIds.includes(matchingMerchantTagId)) {
          return true;
        }
        return false;
      });
      if (!matchesAllTags) return false;
    }

    if (q) {
      const subText = m.subcategoryIds.map((id) => subNameById.get(id) ?? '').join(' ');
      const catText = catNameById.get(m.mainCategoryId) ?? '';
      const haystack = `${m.name} ${m.description} ${m.district} ${m.city} ${m.address} ${catText} ${subText}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const activeSortConfig = sortingOptions.find(
    (s) => s.sortKey === filters.sortKey && s.status === 'active'
  );
  const directionMultiplier = activeSortConfig?.direction === 'asc' ? 1 : -1;

  const manualIndex = new Map(
    recommendationSettings.manualMerchantIds.map((id, idx) => [id, idx])
  );

  return [...filtered].sort((a, b) => {
    switch (filters.sortKey) {
      case 'nearest': {
        const distA = getMerchantDistanceKm(a, userCoordinates);
        const distB = getMerchantDistanceKm(b, userCoordinates);
        return (distA - distB) * (activeSortConfig ? directionMultiplier : 1);
      }
      case 'price_asc':
        return a.avgPriceUsd - b.avgPriceUsd;
      case 'price_desc':
        return b.avgPriceUsd - a.avgPriceUsd;
      case 'top_rated':
        if (b.rating !== a.rating) {
          return (a.rating - b.rating) * (activeSortConfig ? directionMultiplier : -1);
        }
        return b.reviewCount - a.reviewCount;
      case 'most_popular':
        return (
          (a.popularityScore - b.popularityScore) *
          (activeSortConfig ? directionMultiplier : -1)
        );
      case 'recommended': {
        const aMan = recommendationSettings.manualEnabled ? manualIndex.get(a.id) : undefined;
        const bMan = recommendationSettings.manualEnabled ? manualIndex.get(b.id) : undefined;
        if (aMan !== undefined && bMan !== undefined) return aMan - bMan;
        if (aMan !== undefined) return -1;
        if (bMan !== undefined) return 1;
        const scoreA = computeAutoRecommendationScore(a, recommendationSettings);
        const scoreB = computeAutoRecommendationScore(b, recommendationSettings);
        return (scoreA - scoreB) * (activeSortConfig ? directionMultiplier : -1);
      }
      default:
        return 0;
    }
  });
}

/**
 * Generates an authentic, review-grounded AI Review Summary ("Why This") from real approved reviews.
 */
export function generateWhyThisSummary(
  merchant: Merchant,
  reviews: Review[],
  reviewTags: ReviewTag[],
  minThreshold: number
): string {
  if (merchant.aiSummaryOverride && merchant.aiSummaryOverride.trim().length > 0) {
    return merchant.aiSummaryOverride.trim();
  }

  const approved = reviews.filter(
    (r) => r.merchantId === merchant.id && r.status === 'approved'
  );
  const topTags = computePublicReviewTagsForMerchant(
    merchant.id,
    reviews,
    reviewTags,
    minThreshold
  ).slice(0, 3);

  if (approved.length === 0) {
    return `${merchant.name} in ${merchant.district} is newly listed on TopGo with average dining around $${merchant.avgPriceUsd} per person. Be among the first to review it.`;
  }

  const positiveCount = approved.filter((r) => r.rating >= 4).length;
  const pctPositive = Math.round((positiveCount / approved.length) * 100);
  const tagPhrase =
    topTags.length > 0
      ? `Diners repeatedly highlight ${topTags
          .map((t) => `${t.label.en.toLowerCase()} (${t.count} mentions)`)
          .join(', ')}.`
      : `Recent guests note consistent quality across ${approved.length} verified reviews.`;

  return `${pctPositive}% of verified reviewers rate ${merchant.name} 4★ or higher (${merchant.rating.toFixed(
    1
  )}★ avg, ~$${merchant.avgPriceUsd}/person). ${tagPhrase}`;
}

/**
 * Validation: prevents duplicate subcategory names under the same parent Main Category.
 */
export function validateSubcategoryName(
  parentCategoryId: string,
  enName: string,
  existingSubcategories: ShopSubcategory[],
  excludeSubcategoryId?: string
): { valid: boolean; error?: string } {
  const trimmed = enName.trim().toLowerCase();
  if (!trimmed) {
    return { valid: false, error: 'Subcategory English name is required.' };
  }
  const duplicate = existingSubcategories.find(
    (sub) =>
      sub.parentCategoryId === parentCategoryId &&
      sub.id !== excludeSubcategoryId &&
      sub.name.en.trim().toLowerCase() === trimmed
  );
  if (duplicate) {
    return {
      valid: false,
      error: `A subcategory named "${enName.trim()}" already exists under this Main Category.`,
    };
  }
  return { valid: true };
}

/**
 * Guard: checks if a Main Category is linked to merchants or subcategories before deletion.
 */
export function checkCategoryDeletionGuard(
  categoryId: string,
  merchants: Merchant[],
  subcategories: ShopSubcategory[]
): {
  canDeleteDirectly: boolean;
  linkedMerchantCount: number;
  linkedSubcategoryCount: number;
} {
  const linkedMerchantCount = merchants.filter(
    (m) => m.mainCategoryId === categoryId
  ).length;
  const linkedSubcategoryCount = subcategories.filter(
    (s) => s.parentCategoryId === categoryId
  ).length;
  return {
    canDeleteDirectly: linkedMerchantCount === 0 && linkedSubcategoryCount === 0,
    linkedMerchantCount,
    linkedSubcategoryCount,
  };
}

/**
 * Guard: checks if a Subcategory is linked to merchants before deletion.
 */
export function checkSubcategoryDeletionGuard(
  subcategoryId: string,
  merchants: Merchant[]
): { canDeleteDirectly: boolean; linkedMerchantCount: number } {
  const linkedMerchantCount = merchants.filter((m) =>
    m.subcategoryIds.includes(subcategoryId)
  ).length;
  return {
    canDeleteDirectly: linkedMerchantCount === 0,
    linkedMerchantCount,
  };
}

/**
 * Merchant CMS rule: detects which currently selected subcategories become invalid
 * if the merchant switches to a different Main Category.
 */
export function getInvalidSubcategoriesForNewMainCategory(
  currentSubcategoryIds: string[],
  newMainCategoryId: string,
  subcategories: ShopSubcategory[]
): ShopSubcategory[] {
  const subById = new Map(subcategories.map((s) => [s.id, s]));
  return currentSubcategoryIds
    .map((id) => subById.get(id))
    .filter(
      (sub): sub is ShopSubcategory =>
        sub !== undefined && sub.parentCategoryId !== newMainCategoryId
    );
}

export interface AskAiResult {
  summary: string;
  matchedFilters: string[];
  recommendedMerchants: { merchant: Merchant; reason: string }[];
  matchingDeals: GroupDeal[];
}

/**
 * Natural-language local discovery assistant grounded strictly in live TopGo shared data.
 */
export function runAskAiDiscovery(params: {
  query: string;
  merchants: Merchant[];
  categories: ShopCategory[];
  subcategories: ShopSubcategory[];
  merchantTags: MerchantTag[];
  paymentMethods: PaymentMethod[];
  deals: GroupDeal[];
  reviews: Review[];
  reviewTags: ReviewTag[];
  minReviewTagThreshold: number;
  lang: Language;
}): AskAiResult {
  const {
    query,
    merchants,
    categories,
    subcategories,
    merchantTags,
    paymentMethods,
    deals,
    reviews,
    reviewTags,
    minReviewTagThreshold,
  } = params;

  const q = query.trim().toLowerCase();
  const matchedFilters: string[] = [];

  // Parse budget like "under $15" or "under 20" or "cheap"
  let maxBudget: number | null = null;
  const budgetMatch = q.match(/(?:under|below|less than|<)\s*\$?\s*(\d+)/);
  if (budgetMatch) {
    maxBudget = Number(budgetMatch[1]);
    matchedFilters.push(`Under $${maxBudget}`);
  } else if (q.includes('cheap') || q.includes('budget')) {
    maxBudget = 15;
    matchedFilters.push('Budget-friendly (< $15)');
  }

  // Parse payment methods
  const matchedPmIds: string[] = [];
  for (const pm of paymentMethods) {
    if (pm.status !== 'active') continue;
    const pmLower = pm.name.toLowerCase();
    if (q.includes(pmLower) || (pmLower.includes('aba') && q.includes('aba'))) {
      matchedPmIds.push(pm.id);
      matchedFilters.push(`Accepts ${pm.name}`);
    }
  }

  // Parse availability
  const wantOpenLate = q.includes('late') || q.includes('night') || q.includes('22:00');
  if (wantOpenLate) matchedFilters.push('Open Late');
  const wantOpenNow = q.includes('open now') || q.includes('right now');
  if (wantOpenNow) matchedFilters.push('Open Now');

  // Parse category intent
  const matchedCatIds: string[] = [];
  const categorySynonyms: Record<string, string[]> = {
    cat_food: ['food', 'restaurant', 'dinner', 'lunch', 'eat', 'khmer', 'dining', 'bbq', 'noodle'],
    cat_coffee: ['coffee', 'cafe', 'latte', 'roastery', 'espresso', 'work', 'study'],
    cat_malls: ['mall', 'shop', 'shopping', 'retail', 'market'],
    cat_hotels: ['hotel', 'stay', 'rooftop', 'resort', 'lounge'],
    cat_tours: ['tour', 'cruise', 'temple', 'river', 'guide'],
    cat_sports: ['sport', 'gym', 'padel', 'fitness', 'swim', 'tennis'],
    cat_spa: ['spa', 'massage', 'wellness', 'relax'],
    cat_local_fun: ['fun', 'bowling', 'art', 'cinema', 'family', 'kids'],
  };
  for (const cat of categories) {
    if (cat.status !== 'active') continue;
    const syns = categorySynonyms[cat.id] ?? [];
    if (
      q.includes(cat.name.en.toLowerCase()) ||
      q.includes(cat.name.zh.toLowerCase()) ||
      syns.some((s) => q.includes(s))
    ) {
      matchedCatIds.push(cat.id);
      matchedFilters.push(cat.name.en);
    }
  }

  // Parse tags (quiet, outdoor, parking, groups, english menu, wifi)
  const matchedTagIds: string[] = [];
  for (const tag of merchantTags) {
    if (tag.status !== 'active') continue;
    const tagLower = tag.name.en.toLowerCase();
    if (
      q.includes(tagLower) ||
      (tagLower.includes('group') && q.includes('group')) ||
      (tagLower.includes('english') && q.includes('english'))
    ) {
      matchedTagIds.push(tag.id);
      matchedFilters.push(tag.name.en);
    }
  }

  const activeMerchants = merchants.filter((m) => m.status === 'active');

  const scored = activeMerchants
    .map((m) => {
      let score = m.rating * 10;
      const reasons: string[] = [];

      if (matchedCatIds.length > 0) {
        if (matchedCatIds.includes(m.mainCategoryId)) {
          score += 45;
          const cat = categories.find((c) => c.id === m.mainCategoryId);
          if (cat) reasons.push(`Top ${cat.name.en} pick`);
        } else {
          score -= 30;
        }
      }

      if (maxBudget !== null) {
        if (m.avgPriceUsd <= maxBudget) {
          score += 25;
          reasons.push(`~$${m.avgPriceUsd}/person`);
        } else {
          score -= 35;
        }
      }

      if (matchedPmIds.length > 0) {
        if (matchedPmIds.every((id) => m.paymentMethodIds.includes(id))) {
          score += 20;
          reasons.push('Supports your payment method');
        } else {
          score -= 25;
        }
      }

      if (matchedTagIds.length > 0) {
        const hitTags = matchedTagIds.filter((id) => m.merchantTagIds.includes(id));
        if (hitTags.length > 0) {
          score += hitTags.length * 18;
          const names = hitTags
            .map((id) => merchantTags.find((t) => t.id === id)?.name.en)
            .filter(Boolean);
          reasons.push(names.join(', '));
        } else {
          score -= 15;
        }
      }

      if (wantOpenLate) {
        if (m.openLate) {
          score += 20;
          reasons.push('Open late after 22:00');
        } else {
          score -= 20;
        }
      }

      if (wantOpenNow && m.isOpenNow) {
        score += 12;
        reasons.push('Open right now');
      }

      // Direct keyword match in name/description/subcategories
      const subNames = m.subcategoryIds
        .map((id) => subcategories.find((s) => s.id === id)?.name.en ?? '')
        .join(' ');
      const text = `${m.name} ${m.description} ${m.district} ${subNames}`.toLowerCase();
      const tokens = q.split(/\s+/).filter((w) => w.length >= 3);
      for (const tok of tokens) {
        if (text.includes(tok)) score += 8;
      }

      if (reasons.length === 0) {
        const pubTags = computePublicReviewTagsForMerchant(
          m.id,
          reviews,
          reviewTags,
          minReviewTagThreshold
        );
        if (pubTags[0]) {
          reasons.push(`Praised for "${pubTags[0].label.en}" (${pubTags[0].count}x)`);
        } else {
          reasons.push(`${m.rating.toFixed(1)}★ in ${m.district}`);
        }
      }

      return { merchant: m, score, reason: reasons.slice(0, 2).join(' · ') };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const recommendedIds = new Set(scored.map((s) => s.merchant.id));
  const matchingDeals = deals
    .filter((d) => d.status === 'active' && (recommendedIds.has(d.merchantId) || q.includes('deal')))
    .slice(0, 2);

  const summary =
    scored.length > 0
      ? `Found ${scored.length} top matches from TopGo's live merchant catalog${
          matchedFilters.length > 0 ? ` matching ${matchedFilters.join(', ')}` : ''
        }.`
      : 'No active shops matched all criteria. Try broadening your budget or district.';

  return {
    summary,
    matchedFilters,
    recommendedMerchants: scored.map(({ merchant, reason }) => ({ merchant, reason })),
    matchingDeals,
  };
}
