export type ComponentCategoryId =
  | 'basic'
  | 'navigation'
  | 'shop'
  | 'product'
  | 'marketing'
  | 'community'
  | 'loyalty';

export type BuilderComponentType =
  // Basic Components
  | 'promotional_banner'
  | 'image_block'
  | 'text_block'
  | 'button_block'
  | 'divider_block'
  | 'spacer_block'
  // Navigation Components
  | 'main_categories'
  | 'quick_links'
  | 'navigation_grid'
  // Shop Components
  | 'featured_shops'
  | 'nearby_shops'
  | 'top_rated_shops'
  | 'popular_shops'
  | 'new_shops'
  // Product Components
  | 'product_collection'
  | 'product_grid'
  | 'product_carousel'
  | 'recommended_products'
  // Marketing Components
  | 'group_deals'
  | 'best_deals'
  | 'promotional_campaign'
  | 'event_collection'
  | 'custom_promotion_banner'
  // Community Components
  | 'trending_posts'
  | 'popular_videos'
  | 'recommended_posts'
  // Loyalty Components
  | 'points_summary'
  | 'rewards_collection'
  | 'membership_benefits'
  // App Shell Chrome Components (selectable in preview)
  | 'topgo_header'
  | 'search_ask_ai'
  | 'bottom_navigation';

export type BuilderContentSource = 'manual' | 'dynamic' | 'linked_collection';

export type BuilderDynamicRule =
  | 'top_rated'
  | 'nearby'
  | 'most_popular'
  | 'new_shops'
  | 'best_deals'
  | 'recommended_products'
  | 'trending_posts'
  | 'popular_videos'
  | 'recommended_posts'
  | 'upcoming_events'
  | 'active_categories'
  | 'active_rewards';

export type BuilderLayoutStyle =
  | 'horizontal_carousel'
  | 'grid'
  | 'vertical_list'
  | 'banner_with_cards'
  | 'hero_carousel';

export type BuilderCardStyle = 'elevated' | 'hairline' | 'tinted' | 'overlay';
export type BuilderBgTone = 'white' | 'soft_gray' | 'warm_cream' | 'emerald_tint' | 'orange_tint';
export type BuilderSpacing = 'compact' | 'comfortable' | 'spacious';
export type BuilderImageRatio = '16:9' | '4:3' | '1:1' | '3:4';
export type BuilderRadius = 'sm' | 'md' | 'lg' | 'xl';
export type BuilderTitleAlign = 'left' | 'center';
export type BuilderStylePreset = 'preset_a' | 'preset_b' | 'preset_c';
export type HomepagePublishStatus = 'draft' | 'published' | 'scheduled';
export type BuilderViewport = 'mobile' | 'tablet' | 'desktop';

export interface ComponentCatalogItem {
  type: BuilderComponentType;
  category: ComponentCategoryId;
  name: string;
  shortDescription: string;
  detailedSummary: string;
  iconName: string;
  lastUpdated: string;
  defaultStylePreset: BuilderStylePreset;
  presetLabels: { id: BuilderStylePreset; label: string; caption: string }[];
  defaultLayout: BuilderLayoutStyle;
  supportedLayouts: { value: BuilderLayoutStyle; label: string }[];
  defaultColumns: 1 | 2 | 3 | 4;
  defaultMaxItems: number;
  supportsContentSource: boolean;
  supportedSources: BuilderContentSource[];
}

export interface BannerSlideDraft {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  buttonText: string;
  clickDestination: string;
  startDate?: string;
  endDate?: string;
}

export interface QuickLinkDraft {
  id: string;
  label: string;
  subtitle?: string;
  destination: string;
  iconName: string;
}

export interface VisualComponentContent {
  sectionName: string;
  subtitle: string;
  visibility: 'enabled' | 'disabled';
  startDate?: string;
  endDate?: string;

  // Header & Bottom Nav specifics
  showLocationSelector?: boolean;
  showLanguageSelector?: boolean;
  showNotificationIcon?: boolean;
  notificationCount?: number;
  searchPlaceholder?: string;
  showAskAiButton?: boolean;
  activeNavTab?: 'home' | 'nearby' | 'feed' | 'best_deal' | 'profile';

  // Promotional Banner / Image / Custom Promo Banner
  bannerImage?: string;
  bannerTitle?: string;
  bannerSubtitle?: string;
  buttonText?: string;
  clickDestination?: string;
  autoSlide?: boolean;
  slideDurationSec?: number;
  slides?: BannerSlideDraft[];
  bodyText?: string;
  imageAlt?: string;
  spacerHeightPx?: number;
  dividerLabel?: string;

  // Navigation / Quick Links
  selectedCategoryIds?: string[];
  quickLinks?: QuickLinkDraft[];

  // Collections: Shops / Products / Deals / Events / Community / Rewards
  contentSource: BuilderContentSource;
  linkedCollectionId?: string;
  selectedIds: string[];
  dynamicRule: BuilderDynamicRule;
  sortBy:
    | 'featured'
    | 'rating_desc'
    | 'popularity_desc'
    | 'distance_asc'
    | 'price_asc'
    | 'discount_desc'
    | 'recent_desc';
  maxItems: number;
  maxPriceUsd?: number;
  distanceKm?: number;
  minRating?: number;
  openNowOnly?: boolean;
  categoryFilterId?: string;
  communityFilterTopic?: string;

  // Loyalty toggles
  showPointsStreak?: boolean;
  showCheckInButton?: boolean;
  showRewardsButton?: boolean;

  // Destination
  viewAllLabel?: string;
  viewAllDestination?: string;
}

export interface VisualComponentStyle {
  preset: BuilderStylePreset;
  layoutStyle: BuilderLayoutStyle;
  cardStyle: BuilderCardStyle;
  backgroundTone: BuilderBgTone;
  sectionSpacing: BuilderSpacing;
  imageRatio: BuilderImageRatio;
  columns: 1 | 2 | 3 | 4;
  itemsPerRow: 1 | 2 | 3 | 4;
  borderRadius: BuilderRadius;
  titleAlignment: BuilderTitleAlign;
  showViewAll: boolean;
}

export interface VisualHomepageComponent {
  id: string;
  type: BuilderComponentType;
  category: ComponentCategoryId | 'chrome';
  lockedPosition?: 'top' | 'bottom';
  displayOrder: number;
  content: VisualComponentContent;
  style: VisualComponentStyle;
}

export interface GeneralHomepageSettings {
  homepageName: string;
  status: HomepagePublishStatus;
  startDate?: string;
  endDate?: string;
  defaultLanguage: 'en' | 'zh' | 'km';
  defaultLocation: string;
  backgroundTone: 'slate_50' | 'white' | 'warm_ivory' | 'emerald_mist';
  showBottomNavPreview: boolean;
}

export interface HomepageVersionSnapshot {
  id: string;
  version: string;
  homepageName: string;
  status: HomepagePublishStatus;
  updatedBy: string;
  updatedDate: string;
  note: string;
  generalSettings: GeneralHomepageSettings;
  components: VisualHomepageComponent[];
}

export interface ResolvedBuilderItem {
  id: string;
  kind: 'shop' | 'product' | 'deal' | 'event' | 'post' | 'reward' | 'membership' | 'category';
  title: string;
  subtitle: string;
  meta: string;
  badge?: string;
  priceLabel?: string;
  rating?: number;
  distanceLabel?: string;
  isOpenNow?: boolean;
  viewsLabel?: string;
  image?: string;
  icon?: string;
  isVideo?: boolean;
}
