import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { IMG } from '../data/seed';
import { isBannerLive, isFeaturedShopLive } from '../logic/topgoEngine';
import { useTopGo } from './TopGoContext';

// ============================================================================
// Types — Modular Homepage CMS (UI Prototype Only — In-Memory React State)
// ============================================================================

export type SectionTemplateType =
  | 'banner_section'
  | 'category_section'
  | 'shop_collection'
  | 'product_collection'
  | 'deal_collection'
  | 'event_collection'
  | 'nearby_collection'
  | 'custom_collection';

export type ContentSourceType = 'manual' | 'dynamic' | 'linked_module';

export type DynamicRuleKey =
  | 'top_rated_shops'
  | 'nearby_shops'
  | 'most_popular_shops'
  | 'best_deals'
  | 'new_shops'
  | 'all_active_categories'
  | 'upcoming_events';

export type LinkedModuleKey =
  | 'banner_management'
  | 'homepage_categories'
  | 'featured_shops'
  | 'recommendation_settings'
  | 'group_deals'
  | 'product_collection'
  | 'event_collection'
  | `section:${string}`;

export type SectionLayoutStyle =
  | 'hero_carousel'
  | 'category_grid'
  | 'horizontal_carousel'
  | 'grid_cards'
  | 'compact_list'
  | 'banner_with_cards';

export type PublishingStatus = 'draft' | 'published' | 'scheduled';

export type ManualEntityKind =
  | 'shop'
  | 'product'
  | 'deal'
  | 'event'
  | 'location'
  | 'category'
  | 'banner';

export interface ManualSelectedItemRef {
  kind: ManualEntityKind;
  id: string;
}

export interface MockEventItem {
  id: string;
  title: string;
  subtitle: string;
  city: string;
  district: string;
  dateLabel: string;
  startDate: string;
  endDate: string;
  priceLabel: string;
  image: string;
  status: 'active' | 'inactive';
}

export interface MockLocationHighlight {
  id: string;
  name: string;
  city: string;
  spotsCount: number;
  tagline: string;
  image: string;
  status: 'active' | 'inactive';
}

export interface SectionTemplate {
  type: SectionTemplateType;
  name: string;
  description: string;
  detailedSummary: string;
  supportedSources: ContentSourceType[];
  supportedManualKinds: ManualEntityKind[];
  supportedDynamicRules: DynamicRuleKey[];
  supportedLinkedModules: Exclude<LinkedModuleKey, `section:${string}`>[];
  supportedLayouts: { value: SectionLayoutStyle; label: string }[];
  defaultLayout: SectionLayoutStyle;
  defaultItemsPerRow: 1 | 2 | 3 | 4;
  defaultMaxItems: number;
  supportsItemsPerRow: boolean;
  supportsViewAll: boolean;
  defaultViewAllDestination: string;
}

export interface DynamicRuleConfig {
  ruleKey: DynamicRuleKey;
  minRating?: number;
  maxDistanceKm?: number;
  openNowOnly?: boolean;
  categoryFilterId?: string;
  cityFilter?: string;
  dealTypeFilter?: 'all' | 'group_buy' | 'coupon';
  minDiscountPercent?: number;
  joinedWithinDays?: number;
}

export interface ModularHomepageSection {
  id: string;
  legacySectionKey?: string;
  name: string;
  subtitle?: string;
  sectionType: SectionTemplateType;
  bannerImage?: string;
  visibility: 'enabled' | 'disabled';
  publishingStatus: PublishingStatus;
  displayOrder: number;
  contentSource: ContentSourceType;
  manualItems: ManualSelectedItemRef[];
  dynamicConfig: DynamicRuleConfig;
  linkedModuleKey?: LinkedModuleKey;
  layoutStyle: SectionLayoutStyle;
  itemsPerRow: 1 | 2 | 3 | 4;
  maxItems: number;
  showViewAll: boolean;
  viewAllDestination: string;
  startDate?: string;
  endDate?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface ResolvedPreviewCard {
  id: string;
  kind: ManualEntityKind;
  title: string;
  subtitle: string;
  meta: string;
  badge?: string;
  priceLabel?: string;
  rating?: number;
  image?: string;
  icon?: string;
}

export interface PreviewResolutionResult {
  visible: boolean;
  hiddenReason?: string;
  items: ResolvedPreviewCard[];
  unavailableRefCount: number;
}

// ============================================================================
// Constants & Templates (Strict Supported Set — No Unsupported Types)
// ============================================================================

export const SECTION_TEMPLATES: SectionTemplate[] = [
  {
    type: 'banner_section',
    name: 'Banner Section',
    description: 'Promotional banners and campaigns',
    detailedSummary:
      'Full-width promotional hero or campaign carousel linking directly to featured shops, categories, or deals.',
    supportedSources: ['linked_module', 'manual'],
    supportedManualKinds: ['banner'],
    supportedDynamicRules: [],
    supportedLinkedModules: ['banner_management'],
    supportedLayouts: [
      { value: 'hero_carousel', label: 'Hero Banner Carousel' },
      { value: 'horizontal_carousel', label: 'Horizontal Slide Strip' },
    ],
    defaultLayout: 'hero_carousel',
    defaultItemsPerRow: 1,
    defaultMaxItems: 5,
    supportsItemsPerRow: false,
    supportsViewAll: false,
    defaultViewAllDestination: 'Promotions',
  },
  {
    type: 'category_section',
    name: 'Category Section',
    description: 'Main shop categories',
    detailedSummary:
      'Structured category shortcut grid helping User App visitors jump directly into Food, Coffee, Spas, Hotels, and more.',
    supportedSources: ['linked_module', 'dynamic', 'manual'],
    supportedManualKinds: ['category'],
    supportedDynamicRules: ['all_active_categories'],
    supportedLinkedModules: ['homepage_categories'],
    supportedLayouts: [
      { value: 'category_grid', label: 'Category Icon Grid (4 Columns)' },
      { value: 'horizontal_carousel', label: 'Horizontal Category Pills' },
    ],
    defaultLayout: 'category_grid',
    defaultItemsPerRow: 4,
    defaultMaxItems: 8,
    supportsItemsPerRow: true,
    supportsViewAll: true,
    defaultViewAllDestination: 'All Categories',
  },
  {
    type: 'shop_collection',
    name: 'Shop Collection',
    description: 'Featured or recommended shops',
    detailedSummary:
      'Versatile curated or rule-driven merchant showcase. Ideal for Featured Restaurants, Coffee Roasters, Top Rated, or Recommended Picks.',
    supportedSources: ['manual', 'dynamic', 'linked_module'],
    supportedManualKinds: ['shop'],
    supportedDynamicRules: ['top_rated_shops', 'most_popular_shops', 'new_shops', 'nearby_shops'],
    supportedLinkedModules: ['featured_shops', 'recommendation_settings'],
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid_cards', label: '2-Column Card Grid' },
      { value: 'compact_list', label: 'Compact List Rows' },
      { value: 'banner_with_cards', label: 'Section Banner + Cards' },
    ],
    defaultLayout: 'horizontal_carousel',
    defaultItemsPerRow: 2,
    defaultMaxItems: 6,
    supportsItemsPerRow: true,
    supportsViewAll: true,
    defaultViewAllDestination: 'Explore Shops',
  },
  {
    type: 'product_collection',
    name: 'Product Collection',
    description: 'Selected products',
    detailedSummary:
      'Highlights signature dishes, specialty drinks, retail packs, spa rituals, or curated merchant items with direct pricing.',
    supportedSources: ['manual', 'linked_module'],
    supportedManualKinds: ['product'],
    supportedDynamicRules: [],
    supportedLinkedModules: ['product_collection'],
    supportedLayouts: [
      { value: 'grid_cards', label: '2-Column Product Grid' },
      { value: 'horizontal_carousel', label: 'Horizontal Product Cards' },
      { value: 'compact_list', label: 'Menu Style List' },
    ],
    defaultLayout: 'grid_cards',
    defaultItemsPerRow: 2,
    defaultMaxItems: 6,
    supportsItemsPerRow: true,
    supportsViewAll: true,
    defaultViewAllDestination: 'Explore Products',
  },
  {
    type: 'deal_collection',
    name: 'Deal Collection',
    description: 'Group deals and promotions',
    detailedSummary:
      'Showcases active group-buy offers, flash vouchers, and merchant promotions with savings badges.',
    supportedSources: ['linked_module', 'dynamic', 'manual'],
    supportedManualKinds: ['deal'],
    supportedDynamicRules: ['best_deals'],
    supportedLinkedModules: ['group_deals'],
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Deal Carousel' },
      { value: 'grid_cards', label: 'Deal Card Grid' },
      { value: 'compact_list', label: 'Deal List' },
    ],
    defaultLayout: 'horizontal_carousel',
    defaultItemsPerRow: 2,
    defaultMaxItems: 6,
    supportsItemsPerRow: true,
    supportsViewAll: true,
    defaultViewAllDestination: 'Best Deals',
  },
  {
    type: 'event_collection',
    name: 'Event Collection',
    description: 'Events and activities',
    detailedSummary:
      'Highlights weekend festivals, tastings, pop-ups, and city cultural experiences across Cambodia.',
    supportedSources: ['manual', 'dynamic', 'linked_module'],
    supportedManualKinds: ['event'],
    supportedDynamicRules: ['upcoming_events'],
    supportedLinkedModules: ['event_collection'],
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Event Story Cards' },
      { value: 'grid_cards', label: '2-Column Event Grid' },
      { value: 'compact_list', label: 'Upcoming Schedule List' },
    ],
    defaultLayout: 'horizontal_carousel',
    defaultItemsPerRow: 2,
    defaultMaxItems: 4,
    supportsItemsPerRow: true,
    supportsViewAll: true,
    defaultViewAllDestination: 'Events Hub',
  },
  {
    type: 'nearby_collection',
    name: 'Nearby Collection',
    description: 'Nearby shops',
    detailedSummary:
      'Distance-aware nearby merchant discovery section filtered by radius and live opening status.',
    supportedSources: ['dynamic', 'manual'],
    supportedManualKinds: ['shop', 'location'],
    supportedDynamicRules: ['nearby_shops'],
    supportedLinkedModules: [],
    supportedLayouts: [
      { value: 'compact_list', label: 'Nearby Distance List' },
      { value: 'horizontal_carousel', label: 'Nearby Horizontal Cards' },
      { value: 'grid_cards', label: '2-Column Nearby Grid' },
    ],
    defaultLayout: 'compact_list',
    defaultItemsPerRow: 1,
    defaultMaxItems: 5,
    supportsItemsPerRow: true,
    supportsViewAll: true,
    defaultViewAllDestination: 'Nearby Map & List',
  },
  {
    type: 'custom_collection',
    name: 'Custom Collection',
    description: 'Custom content collection',
    detailedSummary:
      'Flexible editorial collection combining shops, products, deals, events, and neighborhood highlights under a custom theme.',
    supportedSources: ['manual', 'linked_module'],
    supportedManualKinds: ['shop', 'product', 'deal', 'event', 'location'],
    supportedDynamicRules: [],
    supportedLinkedModules: [
      'featured_shops',
      'group_deals',
      'product_collection',
      'event_collection',
    ],
    supportedLayouts: [
      { value: 'banner_with_cards', label: 'Editorial Banner + Cards' },
      { value: 'grid_cards', label: 'Mixed Content Grid' },
      { value: 'horizontal_carousel', label: 'Horizontal Collection' },
    ],
    defaultLayout: 'banner_with_cards',
    defaultItemsPerRow: 2,
    defaultMaxItems: 6,
    supportsItemsPerRow: true,
    supportsViewAll: true,
    defaultViewAllDestination: 'Explore Feed',
  },
];

export const DYNAMIC_RULE_METADATA: Record<
  DynamicRuleKey,
  { label: string; description: string }
> = {
  top_rated_shops: {
    label: 'Top Rated Shops',
    description: 'Automatically ranks active shops with highest verified customer ratings.',
  },
  nearby_shops: {
    label: 'Nearby Shops',
    description: 'Selects active shops closest to the user location within configured radius.',
  },
  most_popular_shops: {
    label: 'Most Popular Shops',
    description: 'Ranks active shops by popularity score, views, and user saves.',
  },
  best_deals: {
    label: 'Best Deals',
    description: 'Selects active published group deals and coupons sorted by discount value.',
  },
  new_shops: {
    label: 'New Shops',
    description: 'Highlights recently onboarded active shops on TopGo.',
  },
  all_active_categories: {
    label: 'Active Homepage Categories',
    description: 'Displays active shop categories ordered by CMS homepage display order.',
  },
  upcoming_events: {
    label: 'Upcoming Events',
    description: 'Displays active city events and seasonal culinary activities.',
  },
};

export const LINKED_MODULE_LABELS: Record<
  Exclude<LinkedModuleKey, `section:${string}`>,
  { label: string; description: string }
> = {
  banner_management: {
    label: 'Banner Management',
    description: 'Active scheduled banners managed in Platform CMS → Banner Management',
  },
  homepage_categories: {
    label: 'Homepage Categories',
    description: 'Pinned categories managed in Platform CMS → Homepage Categories',
  },
  featured_shops: {
    label: 'Featured Shops',
    description: 'Scheduled spotlight shops managed in Platform CMS → Featured Shops',
  },
  recommendation_settings: {
    label: 'Recommendation Settings',
    description: 'Manual pins + weighted algorithm managed in Recommendation Settings',
  },
  group_deals: {
    label: 'Group Deals',
    description: 'Active published group-buy deals and vouchers from merchants',
  },
  product_collection: {
    label: 'Product Collection',
    description: 'Published merchant products and signature catalog items',
  },
  event_collection: {
    label: 'Event Collection',
    description: 'Active curated city events and food festivals',
  },
};

// ============================================================================
// Mock Events & Location Highlights (Frontend State Only)
// ============================================================================

export const INITIAL_MOCK_EVENTS: MockEventItem[] = [
  {
    id: 'evt_mekong_night',
    title: 'Mekong Riverside Night Market & Tasting',
    subtitle: '35+ artisan Khmer street food stalls, live acoustic sets & riverfront crafts.',
    city: 'Phnom Penh',
    district: 'Riverside',
    dateLabel: 'Dec 12 – Dec 14 · 17:00–22:30',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    priceLabel: 'Free Entry · Deals from $3',
    image: IMG.mall,
    status: 'active',
  },
  {
    id: 'evt_coffee_cupping',
    title: 'BKK1 Single-Origin Coffee Cupping Session',
    subtitle: 'Guided tasting of Mondulkiri & Ratanakiri highland micro-lots at Brown Roastery.',
    city: 'Phnom Penh',
    district: 'BKK1',
    dateLabel: 'Every Saturday · 10:00–12:00',
    startDate: '2026-11-15',
    endDate: '2027-01-31',
    priceLabel: '$8 / guest',
    image: IMG.roastery,
    status: 'active',
  },
  {
    id: 'evt_kampot_dinner',
    title: 'Chef Heritage Kampot Pepper Wine Pairing',
    subtitle: 'Five-course modern Cambodian tasting evening in Malis garden courtyard.',
    city: 'Phnom Penh',
    district: 'Daun Penh',
    dateLabel: 'Dec 18 · 19:00',
    startDate: '2026-12-01',
    endDate: '2026-12-25',
    priceLabel: '$45 / guest',
    image: IMG.malis,
    status: 'active',
  },
  {
    id: 'evt_wellness_sunday',
    title: 'Botanical Sound Bath & Herbal Tea Morning',
    subtitle: 'Restorative morning wellness session followed by lemongrass compress ritual.',
    city: 'Phnom Penh',
    district: 'BKK1',
    dateLabel: 'Sundays · 08:30–10:30',
    startDate: '2026-11-01',
    endDate: '2027-02-28',
    priceLabel: '$24 / guest',
    image: IMG.spa,
    status: 'active',
  },
];

export const INITIAL_MOCK_LOCATIONS: MockLocationHighlight[] = [
  {
    id: 'loc_bkk1',
    name: 'BKK1 Lifestyle District',
    city: 'Phnom Penh',
    spotsCount: 42,
    tagline: 'Specialty coffee, boutique spas & leafy brunch spots',
    image: IMG.roastery,
    status: 'active',
  },
  {
    id: 'loc_riverside',
    name: 'Sisowath Quay & Riverside',
    city: 'Phnom Penh',
    spotsCount: 31,
    tagline: 'Sunset rooftop bars, riverfront dining & night walks',
    image: IMG.bannerDining,
    status: 'active',
  },
  {
    id: 'loc_daun_penh',
    name: 'Daun Penh Heritage Quarter',
    city: 'Phnom Penh',
    spotsCount: 28,
    tagline: 'Fine Khmer cuisine, cultural courtyards & craft markets',
    image: IMG.malis,
    status: 'active',
  },
  {
    id: 'loc_ttp',
    name: 'Toul Tom Poung (Russian Market)',
    city: 'Phnom Penh',
    spotsCount: 24,
    tagline: 'Indie bakeries, artisan workshops & local eateries',
    image: IMG.mall,
    status: 'active',
  },
];

// ============================================================================
// Initial Modular Sections (Preserving Existing Homepage Sections)
// ============================================================================

const INITIAL_MODULAR_SECTIONS: ModularHomepageSection[] = [
  {
    id: 'sec_banners',
    legacySectionKey: 'banners',
    name: 'Promotional Banners',
    subtitle: 'Seasonal campaigns and spotlight offers across Phnom Penh',
    sectionType: 'banner_section',
    visibility: 'enabled',
    publishingStatus: 'published',
    displayOrder: 1,
    contentSource: 'linked_module',
    manualItems: [],
    dynamicConfig: { ruleKey: 'top_rated_shops' },
    linkedModuleKey: 'banner_management',
    layoutStyle: 'hero_carousel',
    itemsPerRow: 1,
    maxItems: 5,
    showViewAll: false,
    viewAllDestination: 'Promotions',
    updatedAt: '2026-12-01 09:30',
    updatedBy: 'Ram',
  },
  {
    id: 'sec_categories',
    legacySectionKey: 'categories',
    name: 'Main Categories',
    subtitle: 'Quick access to Food, Coffee, Malls, Hotels & Wellness',
    sectionType: 'category_section',
    visibility: 'enabled',
    publishingStatus: 'published',
    displayOrder: 2,
    contentSource: 'linked_module',
    manualItems: [],
    dynamicConfig: { ruleKey: 'all_active_categories' },
    linkedModuleKey: 'homepage_categories',
    layoutStyle: 'category_grid',
    itemsPerRow: 4,
    maxItems: 8,
    showViewAll: true,
    viewAllDestination: 'All Categories',
    updatedAt: '2026-12-01 09:30',
    updatedBy: 'Ram',
  },
  {
    id: 'sec_featured',
    legacySectionKey: 'featured',
    name: 'Featured Shops',
    subtitle: 'Editor-selected standout destinations this month',
    sectionType: 'shop_collection',
    visibility: 'enabled',
    publishingStatus: 'published',
    displayOrder: 3,
    contentSource: 'linked_module',
    manualItems: [],
    dynamicConfig: { ruleKey: 'top_rated_shops' },
    linkedModuleKey: 'featured_shops',
    layoutStyle: 'horizontal_carousel',
    itemsPerRow: 2,
    maxItems: 6,
    showViewAll: true,
    viewAllDestination: 'Explore Shops',
    updatedAt: '2026-12-02 14:15',
    updatedBy: 'Ram',
  },
  {
    id: 'sec_group_deals',
    legacySectionKey: 'group_deals',
    name: 'Group Deals',
    subtitle: 'Instant vouchers & dining sets with ABA Pay savings',
    sectionType: 'deal_collection',
    visibility: 'enabled',
    publishingStatus: 'published',
    displayOrder: 4,
    contentSource: 'linked_module',
    manualItems: [],
    dynamicConfig: { ruleKey: 'best_deals', dealTypeFilter: 'all', minDiscountPercent: 15 },
    linkedModuleKey: 'group_deals',
    layoutStyle: 'horizontal_carousel',
    itemsPerRow: 2,
    maxItems: 6,
    showViewAll: true,
    viewAllDestination: 'Best Deals',
    updatedAt: '2026-12-02 15:00',
    updatedBy: 'Ram',
  },
  {
    id: 'sec_top_rated',
    legacySectionKey: 'top_rated',
    name: 'Top Rated Shops',
    subtitle: 'Highest rated places verified by TopGo diners & travelers',
    sectionType: 'shop_collection',
    visibility: 'enabled',
    publishingStatus: 'published',
    displayOrder: 5,
    contentSource: 'dynamic',
    manualItems: [],
    dynamicConfig: { ruleKey: 'top_rated_shops', minRating: 4.6 },
    layoutStyle: 'grid_cards',
    itemsPerRow: 2,
    maxItems: 4,
    showViewAll: true,
    viewAllDestination: 'Explore Shops',
    updatedAt: '2026-12-03 10:10',
    updatedBy: 'Ram',
  },
  {
    id: 'sec_nearby',
    legacySectionKey: 'nearby',
    name: 'Nearby Shops',
    subtitle: 'Great spots within walking & short ride distance',
    sectionType: 'nearby_collection',
    visibility: 'enabled',
    publishingStatus: 'published',
    displayOrder: 6,
    contentSource: 'dynamic',
    manualItems: [],
    dynamicConfig: { ruleKey: 'nearby_shops', maxDistanceKm: 3, openNowOnly: false },
    layoutStyle: 'compact_list',
    itemsPerRow: 1,
    maxItems: 5,
    showViewAll: true,
    viewAllDestination: 'Nearby Map & List',
    updatedAt: '2026-12-03 10:15',
    updatedBy: 'Ram',
  },
  {
    id: 'sec_recommended',
    legacySectionKey: 'recommended',
    name: 'Recommended for You',
    subtitle: 'Personalized mix of pinned picks and popularity ranking',
    sectionType: 'shop_collection',
    visibility: 'enabled',
    publishingStatus: 'published',
    displayOrder: 7,
    contentSource: 'linked_module',
    manualItems: [],
    dynamicConfig: { ruleKey: 'most_popular_shops' },
    linkedModuleKey: 'recommendation_settings',
    layoutStyle: 'horizontal_carousel',
    itemsPerRow: 2,
    maxItems: 6,
    showViewAll: true,
    viewAllDestination: 'Explore Shops',
    updatedAt: '2026-12-03 11:00',
    updatedBy: 'Ram',
  },
  {
    id: 'sec_products_curated',
    name: 'Signature Local Dishes & Rituals',
    subtitle: 'Handpicked merchant items ready to explore',
    sectionType: 'product_collection',
    bannerImage: IMG.malis,
    visibility: 'enabled',
    publishingStatus: 'published',
    displayOrder: 8,
    contentSource: 'manual',
    manualItems: [
      { kind: 'product', id: 'prod_malis_amok' },
      { kind: 'product', id: 'prod_brown_latte_flight' },
      { kind: 'product', id: 'prod_bodia_aroma' },
    ],
    dynamicConfig: { ruleKey: 'top_rated_shops' },
    layoutStyle: 'grid_cards',
    itemsPerRow: 2,
    maxItems: 4,
    showViewAll: true,
    viewAllDestination: 'Explore Products',
    updatedAt: '2026-12-05 16:40',
    updatedBy: 'Ram',
  },
  {
    id: 'sec_events_weekend',
    name: 'December City Events & Tastings',
    subtitle: 'Limited-run culinary nights and cultural markets',
    sectionType: 'event_collection',
    visibility: 'enabled',
    publishingStatus: 'scheduled',
    displayOrder: 9,
    contentSource: 'manual',
    manualItems: [
      { kind: 'event', id: 'evt_mekong_night' },
      { kind: 'event', id: 'evt_coffee_cupping' },
      { kind: 'event', id: 'evt_kampot_dinner' },
    ],
    dynamicConfig: { ruleKey: 'upcoming_events' },
    layoutStyle: 'horizontal_carousel',
    itemsPerRow: 2,
    maxItems: 4,
    showViewAll: true,
    viewAllDestination: 'Events Hub',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    updatedAt: '2026-12-06 11:20',
    updatedBy: 'Ram',
  },
  {
    id: 'sec_coffee_draft',
    name: 'Featured Coffee Shops',
    subtitle: 'BKK1 & Toul Tom Poung specialty roasters',
    sectionType: 'shop_collection',
    bannerImage: IMG.roastery,
    visibility: 'enabled',
    publishingStatus: 'draft',
    displayOrder: 10,
    contentSource: 'manual',
    manualItems: [{ kind: 'shop', id: 'm_brown' }],
    dynamicConfig: { ruleKey: 'top_rated_shops' },
    layoutStyle: 'banner_with_cards',
    itemsPerRow: 2,
    maxItems: 4,
    showViewAll: true,
    viewAllDestination: 'Explore Shops',
    updatedAt: '2026-12-08 17:10',
    updatedBy: 'Ram',
  },
];

// ============================================================================
// Helper Functions
// ============================================================================

export function getTemplateByType(type: SectionTemplateType): SectionTemplate {
  return SECTION_TEMPLATES.find((t) => t.type === type) ?? SECTION_TEMPLATES[2];
}

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function normalizeOrder(sections: ModularHomepageSection[]): ModularHomepageSection[] {
  return [...sections]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((sec, idx) => ({ ...sec, displayOrder: idx + 1 }));
}

export function wouldCreateCircularModuleRef(
  sourceSectionId: string | undefined,
  targetLinkedModuleKey: LinkedModuleKey | undefined,
  allSections: ModularHomepageSection[]
): boolean {
  if (!targetLinkedModuleKey || !targetLinkedModuleKey.startsWith('section:')) {
    return false;
  }
  const targetId = targetLinkedModuleKey.replace('section:', '');
  if (!sourceSectionId) return false;
  if (targetId === sourceSectionId) return true;

  const visited = new Set<string>([sourceSectionId]);
  let currId: string | undefined = targetId;
  while (currId) {
    if (visited.has(currId)) return true;
    visited.add(currId);
    const nextSec = allSections.find((s) => s.id === currId);
    if (!nextSec || nextSec.contentSource !== 'linked_module' || !nextSec.linkedModuleKey) {
      break;
    }
    if (!nextSec.linkedModuleKey.startsWith('section:')) {
      break;
    }
    currId = nextSec.linkedModuleKey.replace('section:', '');
  }
  return false;
}

// ============================================================================
// Context Interface
// ============================================================================

interface HomepageBuilderContextValue {
  templates: SectionTemplate[];
  sections: ModularHomepageSection[];
  mockEvents: MockEventItem[];
  mockLocations: MockLocationHighlight[];
  builderSubView: 'list' | 'edit' | 'preview';
  editingSectionId: string | null;
  draftTemplateType: SectionTemplateType | null;
  pendingLibrarySelectionMode: boolean;

  setBuilderSubView: (view: 'list' | 'edit' | 'preview') => void;
  setPendingLibrarySelectionMode: (val: boolean) => void;
  startCreateFromTemplate: (type: SectionTemplateType) => void;
  startEditSection: (sectionId: string) => void;
  cancelEdit: () => void;

  saveSection: (
    payload: Omit<ModularHomepageSection, 'id' | 'updatedAt' | 'updatedBy'> & { id?: string }
  ) => { ok: boolean; error?: string; section?: ModularHomepageSection };
  duplicateSection: (
    sourceId: string,
    options: { name: string; subtitle?: string; openInEditor?: boolean }
  ) => ModularHomepageSection | null;
  toggleSectionVisibility: (id: string) => void;
  updateSectionPublishingStatus: (id: string, status: PublishingStatus) => void;
  deleteSection: (id: string) => void;
  moveSection: (id: string, direction: 'up' | 'down') => void;
  reorderSectionDrag: (draggedId: string, targetId: string) => void;

  resolveSectionForPreview: (
    section: ModularHomepageSection,
    previewDate?: string,
    visitedIds?: Set<string>
  ) => PreviewResolutionResult;
  getManualItemDetails: (ref: ManualSelectedItemRef) => ResolvedPreviewCard | null;
}

const HomepageBuilderPrototypeContext = createContext<HomepageBuilderContextValue | null>(null);

export const HomepageBuilderPrototypeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { state, showToast } = useTopGo();

  const [sections, setSections] = useState<ModularHomepageSection[]>(INITIAL_MODULAR_SECTIONS);
  const [mockEvents] = useState<MockEventItem[]>(INITIAL_MOCK_EVENTS);
  const [mockLocations] = useState<MockLocationHighlight[]>(INITIAL_MOCK_LOCATIONS);

  const [builderSubView, setBuilderSubView] = useState<'list' | 'edit' | 'preview'>('list');
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [draftTemplateType, setDraftTemplateType] = useState<SectionTemplateType | null>(null);
  const [pendingLibrarySelectionMode, setPendingLibrarySelectionMode] = useState(false);

  const startCreateFromTemplate = useCallback((type: SectionTemplateType) => {
    setEditingSectionId(null);
    setDraftTemplateType(type);
    setBuilderSubView('edit');
    setPendingLibrarySelectionMode(false);
  }, []);

  const startEditSection = useCallback((sectionId: string) => {
    setEditingSectionId(sectionId);
    setDraftTemplateType(null);
    setBuilderSubView('edit');
  }, []);

  const cancelEdit = useCallback(() => {
    setEditingSectionId(null);
    setDraftTemplateType(null);
    setBuilderSubView('list');
  }, []);

  const saveSection = useCallback(
    (
      payload: Omit<ModularHomepageSection, 'id' | 'updatedAt' | 'updatedBy'> & { id?: string }
    ): { ok: boolean; error?: string; section?: ModularHomepageSection } => {
      if (!payload.name.trim()) {
        return { ok: false, error: 'Section Name is required.' };
      }

      if (
        payload.contentSource === 'linked_module' &&
        wouldCreateCircularModuleRef(payload.id, payload.linkedModuleKey, sections)
      ) {
        return {
          ok: false,
          error: 'Circular module reference detected. Choose a different module or content source.',
        };
      }

      if (payload.startDate && payload.endDate && payload.endDate < payload.startDate) {
        return {
          ok: false,
          error: 'End Date cannot be earlier than Start Date.',
        };
      }

      const stamp = nowStamp();
      const targetId =
        payload.id ?? `sec_${Math.random().toString(36).slice(2, 8)}`;

      const nextSection: ModularHomepageSection = {
        ...payload,
        id: targetId,
        name: payload.name.trim(),
        subtitle: payload.subtitle?.trim() || undefined,
        updatedAt: stamp,
        updatedBy: 'Ram',
      };

      setSections((prev) => {
        const exists = prev.some((s) => s.id === targetId);
        let updated: ModularHomepageSection[];
        if (exists) {
          updated = prev.map((s) => (s.id === targetId ? nextSection : s));
        } else {
          // Insert at requested displayOrder
          const desiredIndex = Math.max(
            0,
            Math.min(prev.length, (nextSection.displayOrder || prev.length + 1) - 1)
          );
          const sorted = [...prev].sort((a, b) => a.displayOrder - b.displayOrder);
          sorted.splice(desiredIndex, 0, nextSection);
          updated = sorted.map((s, i) => ({ ...s, displayOrder: i + 1 }));
          return updated;
        }
        return normalizeOrder(updated);
      });

      setEditingSectionId(null);
      setDraftTemplateType(null);
      setBuilderSubView('list');
      showToast(
        nextSection.publishingStatus === 'draft'
          ? `Saved "${nextSection.name}" as Draft.`
          : `Saved homepage section "${nextSection.name}".`
      );
      return { ok: true, section: nextSection };
    },
    [sections, showToast]
  );

  const duplicateSection = useCallback(
    (
      sourceId: string,
      options: { name: string; subtitle?: string; openInEditor?: boolean }
    ): ModularHomepageSection | null => {
      const original = sections.find((s) => s.id === sourceId);
      if (!original) return null;

      const copyId = `sec_${Math.random().toString(36).slice(2, 8)}`;
      const duplicated: ModularHomepageSection = {
        ...original,
        id: copyId,
        legacySectionKey: undefined,
        name: options.name.trim() || `${original.name} (Copy)`,
        subtitle: options.subtitle !== undefined ? options.subtitle.trim() || undefined : original.subtitle,
        manualItems: original.manualItems.map((item) => ({ ...item })),
        dynamicConfig: { ...original.dynamicConfig },
        displayOrder: original.displayOrder + 1,
        publishingStatus: 'draft',
        updatedAt: nowStamp(),
        updatedBy: 'Ram',
      };

      setSections((prev) => {
        const sorted = [...prev].sort((a, b) => a.displayOrder - b.displayOrder);
        const idx = sorted.findIndex((s) => s.id === sourceId);
        sorted.splice(idx === -1 ? sorted.length : idx + 1, 0, duplicated);
        return sorted.map((s, i) => ({ ...s, displayOrder: i + 1 }));
      });

      if (options.openInEditor) {
        setEditingSectionId(copyId);
        setDraftTemplateType(null);
        setBuilderSubView('edit');
      }

      showToast(`Duplicated "${original.name}" as "${duplicated.name}".`);
      return duplicated;
    },
    [sections, showToast]
  );

  const toggleSectionVisibility = useCallback(
    (id: string) => {
      const target = sections.find((s) => s.id === id);
      if (!target) return;
      const nextVis = target.visibility === 'enabled' ? 'disabled' : 'enabled';
      setSections((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, visibility: nextVis, updatedAt: nowStamp(), updatedBy: 'Ram' }
            : s
        )
      );
      showToast(
        nextVis === 'enabled'
          ? `Enabled section "${target.name}".`
          : `Disabled section "${target.name}". It is now hidden from preview.`
      );
    },
    [sections, showToast]
  );

  const updateSectionPublishingStatus = useCallback(
    (id: string, status: PublishingStatus) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, publishingStatus: status, updatedAt: nowStamp(), updatedBy: 'Ram' }
            : s
        )
      );
      showToast(`Updated section status to ${status}.`);
    },
    [showToast]
  );

  const deleteSection = useCallback(
    (id: string) => {
      const target = sections.find((s) => s.id === id);
      setSections((prev) => {
        const remaining = prev
          .filter((s) => s.id !== id)
          .map((s) =>
            s.contentSource === 'linked_module' && s.linkedModuleKey === `section:${id}`
              ? { ...s, linkedModuleKey: undefined }
              : s
          );
        return normalizeOrder(remaining);
      });
      if (target) {
        showToast(
          `Removed section "${target.name}". Underlying shops, products, deals, and events were preserved.`
        );
      }
    },
    [sections, showToast]
  );

  const moveSection = useCallback((id: string, direction: 'up' | 'down') => {
    setSections((prev) => {
      const sorted = [...prev].sort((a, b) => a.displayOrder - b.displayOrder);
      const idx = sorted.findIndex((s) => s.id === id);
      if (idx === -1) return prev;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev;
      const copy = [...sorted];
      const [item] = copy.splice(idx, 1);
      copy.splice(swapIdx, 0, item);
      return copy.map((s, i) => ({ ...s, displayOrder: i + 1 }));
    });
  }, []);

  const reorderSectionDrag = useCallback((draggedId: string, targetId: string) => {
    if (draggedId === targetId) return;
    setSections((prev) => {
      const sorted = [...prev].sort((a, b) => a.displayOrder - b.displayOrder);
      const fromIdx = sorted.findIndex((s) => s.id === draggedId);
      const toIdx = sorted.findIndex((s) => s.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const copy = [...sorted];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy.map((s, i) => ({ ...s, displayOrder: i + 1 }));
    });
  }, []);

  const getManualItemDetails = useCallback(
    (ref: ManualSelectedItemRef): ResolvedPreviewCard | null => {
      if (ref.kind === 'shop') {
        const m = state.merchants.find((x) => x.id === ref.id && x.status === 'active');
        if (!m) return null;
        const img =
          m.photos.find((p) => p.id === m.coverPhotoId)?.url ?? m.photos[0]?.url ?? IMG.malis;
        return {
          id: m.id,
          kind: 'shop',
          title: m.name,
          subtitle: `${m.district} · ${m.city}`,
          meta: `${m.distanceKm.toFixed(1)} km · ${m.isOpenNow ? 'Open now' : 'Closed'}`,
          rating: m.rating,
          badge: m.rankingLabel || undefined,
          priceLabel: '$'.repeat(m.priceLevel),
          image: img,
        };
      }
      if (ref.kind === 'product') {
        const p = state.products.find(
          (x) => x.id === ref.id && (x.status === 'published' || x.status === 'approved' || x.status === 'pending_review')
        );
        // For prototype preview, treat non-rejected/non-archived products as available, or check strict published/approved
        const prod = state.products.find(
          (x) => x.id === ref.id && x.status !== 'rejected' && x.status !== 'inactive'
        );
        const found = p ?? prod;
        if (!found) return null;
        const merchant = state.merchants.find((m) => m.id === found.merchantId);
        return {
          id: found.id,
          kind: 'product',
          title: found.name,
          subtitle: merchant ? merchant.name : 'TopGo Merchant',
          meta: found.description,
          priceLabel: `$${found.price.toFixed(2)}`,
          badge: found.status === 'published' ? 'Featured' : 'In Review',
          image: found.images[0] ?? IMG.malis,
        };
      }
      if (ref.kind === 'deal') {
        const d = state.groupDeals.find((x) => x.id === ref.id && x.status === 'active');
        if (!d) return null;
        const merchant = state.merchants.find((m) => m.id === d.merchantId);
        const pct = Math.round(((d.originalPrice - d.dealPrice) / d.originalPrice) * 100);
        return {
          id: d.id,
          kind: 'deal',
          title: d.title,
          subtitle: merchant?.name ?? 'TopGo Deal',
          meta: `${d.soldCount} claimed · Valid to ${d.validTo}`,
          priceLabel: `$${d.dealPrice.toFixed(0)} (was $${d.originalPrice.toFixed(0)})`,
          badge: pct > 0 ? `-${pct}%` : 'Deal',
          image: d.image,
        };
      }
      if (ref.kind === 'event') {
        const e = mockEvents.find((x) => x.id === ref.id && x.status === 'active');
        if (!e) return null;
        return {
          id: e.id,
          kind: 'event',
          title: e.title,
          subtitle: `${e.district}, ${e.city}`,
          meta: e.dateLabel,
          priceLabel: e.priceLabel,
          badge: 'Event',
          image: e.image,
        };
      }
      if (ref.kind === 'location') {
        const loc = mockLocations.find((x) => x.id === ref.id && x.status === 'active');
        if (!loc) return null;
        return {
          id: loc.id,
          kind: 'location',
          title: loc.name,
          subtitle: `${loc.city} · ${loc.spotsCount} spots`,
          meta: loc.tagline,
          badge: 'Area Guide',
          image: loc.image,
        };
      }
      if (ref.kind === 'category') {
        const cat = state.categories.find((x) => x.id === ref.id && x.status === 'active');
        if (!cat) return null;
        return {
          id: cat.id,
          kind: 'category',
          title: cat.name.en,
          subtitle: cat.name.zh,
          meta: 'Shop Category',
          icon: cat.icon,
          image: cat.imageUrl,
        };
      }
      if (ref.kind === 'banner') {
        const b = state.banners.find((x) => x.id === ref.id && x.status === 'active');
        if (!b) return null;
        return {
          id: b.id,
          kind: 'banner',
          title: b.title,
          subtitle: b.subtitle,
          meta: `${b.startDate} → ${b.endDate}`,
          badge: b.linkType.toUpperCase(),
          image: b.image,
        };
      }
      return null;
    },
    [state.merchants, state.products, state.groupDeals, state.categories, state.banners, mockEvents, mockLocations]
  );

  const resolveSectionForPreview = useCallback(
    (
      section: ModularHomepageSection,
      previewDate = '2026-12-09',
      visitedIds = new Set<string>()
    ): PreviewResolutionResult => {
      if (visitedIds.has(section.id)) {
        return {
          visible: false,
          hiddenReason: 'Circular reference blocked',
          items: [],
          unavailableRefCount: 0,
        };
      }

      if (section.visibility === 'disabled') {
        return {
          visible: false,
          hiddenReason: 'Disabled in Homepage Builder',
          items: [],
          unavailableRefCount: 0,
        };
      }

      if (section.publishingStatus === 'draft') {
        return {
          visible: false,
          hiddenReason: 'Draft status (not published)',
          items: [],
          unavailableRefCount: 0,
        };
      }

      if (section.publishingStatus === 'scheduled') {
        const startOk = !section.startDate || previewDate >= section.startDate;
        const endOk = !section.endDate || previewDate <= section.endDate;
        if (!startOk || !endOk) {
          return {
            visible: false,
            hiddenReason: `Outside scheduled window (${section.startDate || '—'} to ${
              section.endDate || '—'
            })`,
            items: [],
            unavailableRefCount: 0,
          };
        }
      } else if (section.startDate || section.endDate) {
        const startOk = !section.startDate || previewDate >= section.startDate;
        const endOk = !section.endDate || previewDate <= section.endDate;
        if (!startOk || !endOk) {
          return {
            visible: false,
            hiddenReason: `Outside active dates (${section.startDate || '—'} to ${
              section.endDate || '—'
            })`,
            items: [],
            unavailableRefCount: 0,
          };
        }
      }

      const items: ResolvedPreviewCard[] = [];
      let unavailableRefCount = 0;

      if (section.contentSource === 'manual') {
        for (const ref of section.manualItems) {
          const resolved = getManualItemDetails(ref);
          if (resolved) {
            items.push(resolved);
          } else {
            unavailableRefCount += 1;
          }
        }
      } else if (section.contentSource === 'dynamic') {
        const rule = section.dynamicConfig;
        if (rule.ruleKey === 'top_rated_shops') {
          const minRating = rule.minRating ?? 4.0;
          state.merchants
            .filter(
              (m) =>
                m.status === 'active' &&
                m.rating >= minRating &&
                (!rule.categoryFilterId || m.mainCategoryId === rule.categoryFilterId)
            )
            .sort((a, b) => b.rating - a.rating)
            .forEach((m) => {
              const card = getManualItemDetails({ kind: 'shop', id: m.id });
              if (card) items.push(card);
            });
        } else if (rule.ruleKey === 'nearby_shops') {
          const maxKm = rule.maxDistanceKm ?? 5;
          state.merchants
            .filter(
              (m) =>
                m.status === 'active' &&
                m.distanceKm <= maxKm &&
                (!rule.openNowOnly || m.isOpenNow)
            )
            .sort((a, b) => a.distanceKm - b.distanceKm)
            .forEach((m) => {
              const card = getManualItemDetails({ kind: 'shop', id: m.id });
              if (card) items.push(card);
            });
        } else if (rule.ruleKey === 'most_popular_shops') {
          state.merchants
            .filter(
              (m) =>
                m.status === 'active' &&
                (!rule.categoryFilterId || m.mainCategoryId === rule.categoryFilterId)
            )
            .sort((a, b) => b.popularityScore - a.popularityScore)
            .forEach((m) => {
              const card = getManualItemDetails({ kind: 'shop', id: m.id });
              if (card) items.push(card);
            });
        } else if (rule.ruleKey === 'new_shops') {
          state.merchants
            .filter(
              (m) =>
                m.status === 'active' &&
                (!rule.cityFilter || m.city === rule.cityFilter)
            )
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .forEach((m) => {
              const card = getManualItemDetails({ kind: 'shop', id: m.id });
              if (card) items.push(card);
            });
        } else if (rule.ruleKey === 'best_deals') {
          state.groupDeals
            .filter((d) => {
              if (d.status !== 'active') return false;
              if (
                rule.dealTypeFilter &&
                rule.dealTypeFilter !== 'all' &&
                (d.dealType ?? 'group_buy') !== rule.dealTypeFilter
              ) {
                return false;
              }
              const pct = ((d.originalPrice - d.dealPrice) / d.originalPrice) * 100;
              if (rule.minDiscountPercent && pct < rule.minDiscountPercent) return false;
              return true;
            })
            .sort((a, b) => {
              const pctA = (a.originalPrice - a.dealPrice) / a.originalPrice;
              const pctB = (b.originalPrice - b.dealPrice) / b.originalPrice;
              return pctB - pctA;
            })
            .forEach((d) => {
              const card = getManualItemDetails({ kind: 'deal', id: d.id });
              if (card) items.push(card);
            });
        } else if (rule.ruleKey === 'all_active_categories') {
          state.categories
            .filter((c) => c.status === 'active')
            .sort((a, b) => a.homepageOrder - b.homepageOrder)
            .forEach((c) => {
              const card = getManualItemDetails({ kind: 'category', id: c.id });
              if (card) items.push(card);
            });
        } else if (rule.ruleKey === 'upcoming_events') {
          mockEvents
            .filter((e) => e.status === 'active')
            .forEach((e) => {
              const card = getManualItemDetails({ kind: 'event', id: e.id });
              if (card) items.push(card);
            });
        }
      } else if (section.contentSource === 'linked_module') {
        const key = section.linkedModuleKey;
        if (key === 'banner_management') {
          state.banners
            .filter((b) => isBannerLive(b, previewDate))
            .sort((a, b) => a.displayOrder - b.displayOrder)
            .forEach((b) => {
              const card = getManualItemDetails({ kind: 'banner', id: b.id });
              if (card) items.push(card);
            });
        } else if (key === 'homepage_categories') {
          state.categories
            .filter((c) => c.status === 'active' && c.showOnHomepage)
            .sort((a, b) => a.homepageOrder - b.homepageOrder)
            .forEach((c) => {
              const card = getManualItemDetails({ kind: 'category', id: c.id });
              if (card) items.push(card);
            });
        } else if (key === 'featured_shops') {
          state.featuredShops
            .filter((fs) => isFeaturedShopLive(fs, previewDate))
            .sort((a, b) => a.displayPosition - b.displayPosition)
            .forEach((fs) => {
              const card = getManualItemDetails({ kind: 'shop', id: fs.merchantId });
              if (card) items.push(card);
              else unavailableRefCount += 1;
            });
        } else if (key === 'recommendation_settings') {
          const pinnedIds = state.recommendationSettings.manualEnabled
            ? state.recommendationSettings.manualMerchantIds
            : [];
          const seen = new Set<string>();
          pinnedIds.forEach((id) => {
            const card = getManualItemDetails({ kind: 'shop', id });
            if (card) {
              seen.add(id);
              items.push({ ...card, badge: 'Recommended' });
            }
          });
          if (state.recommendationSettings.autoEnabled) {
            state.merchants
              .filter((m) => m.status === 'active' && !seen.has(m.id))
              .sort((a, b) => b.popularityScore - a.popularityScore)
              .forEach((m) => {
                const card = getManualItemDetails({ kind: 'shop', id: m.id });
                if (card) items.push(card);
              });
          }
        } else if (key === 'group_deals') {
          state.groupDeals
            .filter((d) => d.status === 'active')
            .forEach((d) => {
              const card = getManualItemDetails({ kind: 'deal', id: d.id });
              if (card) items.push(card);
            });
        } else if (key === 'product_collection') {
          state.products
            .filter((p) => p.status !== 'rejected' && p.status !== 'inactive')
            .forEach((p) => {
              const card = getManualItemDetails({ kind: 'product', id: p.id });
              if (card) items.push(card);
            });
        } else if (key === 'event_collection') {
          mockEvents
            .filter((e) => e.status === 'active')
            .forEach((e) => {
              const card = getManualItemDetails({ kind: 'event', id: e.id });
              if (card) items.push(card);
            });
        } else if (key && key.startsWith('section:')) {
          const targetId = key.replace('section:', '');
          const targetSection = sections.find((s) => s.id === targetId);
          if (targetSection) {
            const nextVisited = new Set(visitedIds);
            nextVisited.add(section.id);
            const nested = resolveSectionForPreview(targetSection, previewDate, nextVisited);
            items.push(...nested.items);
          }
        }
      }

      const sliced = items.slice(0, Math.max(1, section.maxItems));

      if (sliced.length === 0) {
        return {
          visible: false,
          hiddenReason:
            unavailableRefCount > 0
              ? 'All linked items are currently unavailable in Mock Data'
              : 'No valid content items configured',
          items: [],
          unavailableRefCount,
        };
      }

      return {
        visible: true,
        items: sliced,
        unavailableRefCount,
      };
    },
    [
      getManualItemDetails,
      state.merchants,
      state.groupDeals,
      state.categories,
      state.banners,
      state.featuredShops,
      state.recommendationSettings,
      state.products,
      mockEvents,
      sections,
    ]
  );

  const value = useMemo<HomepageBuilderContextValue>(
    () => ({
      templates: SECTION_TEMPLATES,
      sections,
      mockEvents,
      mockLocations,
      builderSubView,
      editingSectionId,
      draftTemplateType,
      pendingLibrarySelectionMode,
      setBuilderSubView,
      setPendingLibrarySelectionMode,
      startCreateFromTemplate,
      startEditSection,
      cancelEdit,
      saveSection,
      duplicateSection,
      toggleSectionVisibility,
      updateSectionPublishingStatus,
      deleteSection,
      moveSection,
      reorderSectionDrag,
      resolveSectionForPreview,
      getManualItemDetails,
    }),
    [
      sections,
      mockEvents,
      mockLocations,
      builderSubView,
      editingSectionId,
      draftTemplateType,
      pendingLibrarySelectionMode,
      startCreateFromTemplate,
      startEditSection,
      cancelEdit,
      saveSection,
      duplicateSection,
      toggleSectionVisibility,
      updateSectionPublishingStatus,
      deleteSection,
      moveSection,
      reorderSectionDrag,
      resolveSectionForPreview,
      getManualItemDetails,
    ]
  );

  return (
    <HomepageBuilderPrototypeContext.Provider value={value}>
      {children}
    </HomepageBuilderPrototypeContext.Provider>
  );
};

export function useHomepageBuilderPrototype(): HomepageBuilderContextValue {
  const ctx = useContext(HomepageBuilderPrototypeContext);
  if (!ctx) {
    throw new Error(
      'useHomepageBuilderPrototype must be used within HomepageBuilderPrototypeProvider'
    );
  }
  return ctx;
}
