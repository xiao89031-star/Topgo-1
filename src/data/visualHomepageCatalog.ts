import { IMG } from './seed';
import { REWARD_IMG } from '../context/LoyaltyPrototypeContext';
import {
  BuilderComponentType,
  ComponentCatalogItem,
  ComponentCategoryId,
  GeneralHomepageSettings,
  HomepageVersionSnapshot,
  VisualHomepageComponent,
} from '../types/visualHomepageBuilder';

export const COMPONENT_CATEGORY_META: {
  id: ComponentCategoryId;
  label: string;
  description: string;
}[] = [
  { id: 'basic', label: 'Basic Components', description: 'Banners, media, text & layout dividers' },
  { id: 'navigation', label: 'Navigation Components', description: 'Categories & shortcut grids' },
  { id: 'shop', label: 'Shop Components', description: 'Featured, nearby & curated venues' },
  { id: 'product', label: 'Product Components', description: 'Dishes, coffee & featured goods' },
  { id: 'marketing', label: 'Marketing Components', description: 'Group deals, campaigns & events' },
  { id: 'community', label: 'Community Components', description: 'Trending feed posts & videos' },
  { id: 'loyalty', label: 'Loyalty Components', description: 'Points, rewards & membership perks' },
];

export const PRESET_IMAGE_OPTIONS = [
  { label: 'Mekong Sunset Dining', url: IMG.bannerDining },
  { label: 'Malis Courtyard Restaurant', url: IMG.malis },
  { label: 'Brown Roastery Coffee', url: IMG.roastery },
  { label: 'Bodia Spa Sanctuary', url: IMG.spa },
  { label: 'Rosewood Skyline Stay', url: IMG.hotel },
  { label: 'Mekong Artisan Market', url: IMG.mall },
];

export const VISUAL_COMPONENT_CATALOG: ComponentCatalogItem[] = [
  // A. Basic Components
  {
    type: 'promotional_banner',
    category: 'basic',
    name: 'Promotional Banner',
    shortDescription: 'Hero campaign slide carousel',
    detailedSummary:
      'Full-width promotional banner carousel supporting custom slides, scheduled start/end dates, CTA buttons, and auto-slide timing.',
    iconName: 'Image',
    lastUpdated: '2026-12-08',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Full Hero Card', caption: '16:9 image with overlay CTA' },
      { id: 'preset_b', label: 'Compact Strip', caption: 'Sleek slim campaign ribbon' },
      { id: 'preset_c', label: 'Editorial Split', caption: 'Title + pill action emphasis' },
    ],
    defaultLayout: 'hero_carousel',
    supportedLayouts: [
      { value: 'hero_carousel', label: 'Hero Banner Carousel' },
      { value: 'horizontal_carousel', label: 'Horizontal Slide Strip' },
    ],
    defaultColumns: 1,
    defaultMaxItems: 3,
    supportsContentSource: false,
    supportedSources: ['manual'],
  },
  {
    type: 'image_block',
    category: 'basic',
    name: 'Image',
    shortDescription: 'Standalone visual campaign tile',
    detailedSummary: 'Single full-width editorial image block with optional click destination.',
    iconName: 'Frame',
    lastUpdated: '2026-12-05',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Rounded Visual', caption: 'Soft radius frame' },
      { id: 'preset_b', label: 'Edge-to-Edge', caption: 'Minimal border frame' },
    ],
    defaultLayout: 'hero_carousel',
    supportedLayouts: [{ value: 'hero_carousel', label: 'Full Width Media' }],
    defaultColumns: 1,
    defaultMaxItems: 1,
    supportsContentSource: false,
    supportedSources: ['manual'],
  },
  {
    type: 'text_block',
    category: 'basic',
    name: 'Text',
    shortDescription: 'Editorial heading & notice copy',
    detailedSummary: 'Clean typographic heading and supporting subtitle for seasonal guides or announcements.',
    iconName: 'Type',
    lastUpdated: '2026-12-04',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Section Intro', caption: 'Bold title + muted subtitle' },
      { id: 'preset_b', label: 'Announcement Card', caption: 'Tinted highlight block' },
    ],
    defaultLayout: 'vertical_list',
    supportedLayouts: [{ value: 'vertical_list', label: 'Typographic Block' }],
    defaultColumns: 1,
    defaultMaxItems: 1,
    supportsContentSource: false,
    supportedSources: ['manual'],
  },
  {
    type: 'button_block',
    category: 'basic',
    name: 'Button',
    shortDescription: 'Action CTA button block',
    detailedSummary: 'Prominent single-action CTA button linking directly to Best Deals, Nearby, or Events.',
    iconName: 'MousePointerClick',
    lastUpdated: '2026-12-04',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Primary Green', caption: 'TopGo emerald pill button' },
      { id: 'preset_b', label: 'Outline Subtle', caption: 'Hairline bordered button' },
    ],
    defaultLayout: 'vertical_list',
    supportedLayouts: [{ value: 'vertical_list', label: 'Single Action Button' }],
    defaultColumns: 1,
    defaultMaxItems: 1,
    supportsContentSource: false,
    supportedSources: ['manual'],
  },
  {
    type: 'divider_block',
    category: 'basic',
    name: 'Divider',
    shortDescription: 'Subtle horizontal section rule',
    detailedSummary: 'Clean hairline divider with optional small centered label to separate homepage zones.',
    iconName: 'Minus',
    lastUpdated: '2026-12-02',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Hairline Rule', caption: '1px light slate divider' },
      { id: 'preset_b', label: 'Labeled Break', caption: 'Hairline with subtle caption' },
    ],
    defaultLayout: 'vertical_list',
    supportedLayouts: [{ value: 'vertical_list', label: 'Horizontal Rule' }],
    defaultColumns: 1,
    defaultMaxItems: 1,
    supportsContentSource: false,
    supportedSources: ['manual'],
  },
  {
    type: 'spacer_block',
    category: 'basic',
    name: 'Spacer',
    shortDescription: 'Adjustable vertical breathing gap',
    detailedSummary: 'Adds configurable vertical whitespace between sections on the mobile homepage.',
    iconName: 'MoveVertical',
    lastUpdated: '2026-12-02',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Compact 12px', caption: 'Tight section rhythm' },
      { id: 'preset_b', label: 'Airy 24px', caption: 'Generous vertical pause' },
    ],
    defaultLayout: 'vertical_list',
    supportedLayouts: [{ value: 'vertical_list', label: 'Vertical Spacer' }],
    defaultColumns: 1,
    defaultMaxItems: 1,
    supportsContentSource: false,
    supportedSources: ['manual'],
  },

  // B. Navigation Components
  {
    type: 'main_categories',
    category: 'navigation',
    name: 'Main Categories',
    shortDescription: 'Shop categories 4x2 icon grid',
    detailedSummary: 'Primary category shortcut grid synced with Platform CMS Categories or custom selection.',
    iconName: 'LayoutGrid',
    lastUpdated: '2026-12-09',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: '4x2 Soft Cards', caption: 'Green icon tiles on white cards' },
      { id: 'preset_b', label: 'Compact Pills', caption: 'Horizontal swipe category row' },
    ],
    defaultLayout: 'grid',
    supportedLayouts: [
      { value: 'grid', label: 'Icon Grid' },
      { value: 'horizontal_carousel', label: 'Horizontal Strip' },
    ],
    defaultColumns: 4,
    defaultMaxItems: 8,
    supportsContentSource: true,
    supportedSources: ['linked_collection', 'dynamic', 'manual'],
  },
  {
    type: 'quick_links',
    category: 'navigation',
    name: 'Quick Links',
    shortDescription: 'Fast discovery shortcut strip',
    detailedSummary: 'Curated quick-tap shortcuts such as Open Now, Under $10, Riverfront, and Top Deals.',
    iconName: 'Compass',
    lastUpdated: '2026-12-06',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Shortcut Chips', caption: '4-column clean icon chips' },
      { id: 'preset_b', label: 'Action Strips', caption: '2-column highlighted tiles' },
    ],
    defaultLayout: 'grid',
    supportedLayouts: [
      { value: 'grid', label: 'Shortcut Grid' },
      { value: 'horizontal_carousel', label: 'Horizontal Row' },
    ],
    defaultColumns: 4,
    defaultMaxItems: 4,
    supportsContentSource: false,
    supportedSources: ['manual'],
  },
  {
    type: 'navigation_grid',
    category: 'navigation',
    name: 'Navigation Grid',
    shortDescription: 'City zone & lifestyle hubs',
    detailedSummary: 'Multi-tile visual hub directing users to city districts, events, or loyalty perks.',
    iconName: 'Grid',
    lastUpdated: '2026-12-05',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: '2x2 Hub Tiles', caption: 'Subtitle + accent icon badge' },
      { id: 'preset_b', label: '3-Col Compact', caption: 'Centered compact service tiles' },
    ],
    defaultLayout: 'grid',
    supportedLayouts: [{ value: 'grid', label: 'Navigation Tiles Grid' }],
    defaultColumns: 2,
    defaultMaxItems: 4,
    supportsContentSource: false,
    supportedSources: ['manual'],
  },

  // C. Shop Components
  {
    type: 'featured_shops',
    category: 'shop',
    name: 'Featured Shops',
    shortDescription: 'Editor-curated standout venues',
    detailedSummary: 'Showcases featured destinations with live open status, star rating, distance, and price range.',
    iconName: 'Store',
    lastUpdated: '2026-12-09',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Carousel Cards', caption: 'Swipeable merchant cards' },
      { id: 'preset_b', label: 'Banner + Grid', caption: 'Campaign header over 2-col grid' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
      { value: 'vertical_list', label: 'Vertical List' },
      { value: 'banner_with_cards', label: 'Section Banner + Cards' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 6,
    supportsContentSource: true,
    supportedSources: ['linked_collection', 'manual', 'dynamic'],
  },
  {
    type: 'nearby_shops',
    category: 'shop',
    name: 'Nearby Shops',
    shortDescription: 'Radius-filtered venues near user',
    detailedSummary: 'Distance-sorted list or cards displaying open status and distance in kilometers.',
    iconName: 'MapPin',
    lastUpdated: '2026-12-08',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Compact Rows', caption: 'Thumb + distance + open status' },
      { id: 'preset_b', label: 'Swipe Cards', caption: 'Horizontal nearby photo cards' },
    ],
    defaultLayout: 'vertical_list',
    supportedLayouts: [
      { value: 'vertical_list', label: 'Vertical List' },
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
    ],
    defaultColumns: 1,
    defaultMaxItems: 4,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'manual', 'linked_collection'],
  },
  {
    type: 'top_rated_shops',
    category: 'shop',
    name: 'Top Rated Shops',
    shortDescription: 'Highest rated places this week',
    detailedSummary: 'Ranks verified high-rating shops matching the User App "Top Rated This Week" card layout.',
    iconName: 'Star',
    lastUpdated: '2026-12-09',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Spotlight Carousel', caption: 'Wide rating photo cards' },
      { id: 'preset_b', label: '2-Col Showcase', caption: 'Side-by-side 2-column grid' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
      { value: 'vertical_list', label: 'Ranked List' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 6,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'manual', 'linked_collection'],
  },
  {
    type: 'popular_shops',
    category: 'shop',
    name: 'Popular Shops',
    shortDescription: 'Most viewed & saved destinations',
    detailedSummary: 'Trending venues ranked by weekly views, saves, and platform recommendation weights.',
    iconName: 'Flame',
    lastUpdated: '2026-12-08',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Views Overlay', caption: 'Shows weekly views counter' },
      { id: 'preset_b', label: 'Clean Grid', caption: '2-column clean discovery cards' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
      { value: 'vertical_list', label: 'Vertical List' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 6,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'linked_collection', 'manual'],
  },
  {
    type: 'new_shops',
    category: 'shop',
    name: 'New Shops',
    shortDescription: 'Newly launched TopGo partners',
    detailedSummary: 'Introduces fresh openings across Phnom Penh & Siem Reap with "New" badges.',
    iconName: 'Sparkles',
    lastUpdated: '2026-12-06',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'New Arrivals', caption: 'Carousel with Fresh badge' },
      { id: 'preset_b', label: 'Compact List', caption: 'Quick directory list' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
      { value: 'vertical_list', label: 'Vertical List' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 4,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'manual', 'linked_collection'],
  },

  // D. Product Components
  {
    type: 'product_collection',
    category: 'product',
    name: 'Product Collection',
    shortDescription: 'Curated signature dishes & items',
    detailedSummary: 'Selected merchant dishes, drinks, and wellness retail sets with direct pricing.',
    iconName: 'Package',
    lastUpdated: '2026-12-07',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: '2-Col Cards', caption: 'Product photo + price tag' },
      { id: 'preset_b', label: 'Banner + Items', caption: 'Header banner + product grid' },
    ],
    defaultLayout: 'grid',
    supportedLayouts: [
      { value: 'grid', label: '2-Column Grid' },
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'vertical_list', label: 'Menu Style List' },
      { value: 'banner_with_cards', label: 'Section Banner + Cards' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 4,
    supportsContentSource: true,
    supportedSources: ['manual', 'dynamic', 'linked_collection'],
  },
  {
    type: 'product_grid',
    category: 'product',
    name: 'Product Grid',
    shortDescription: 'Structured 2-column product showcase',
    detailedSummary: 'Clean multi-row product grid ideal for under-$10 value favorites or artisan catalogs.',
    iconName: 'Grid2x2',
    lastUpdated: '2026-12-06',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Balanced Grid', caption: 'Even 2-col product cards' },
      { id: 'preset_b', label: 'Compact Price', caption: '3-col mini item cards' },
    ],
    defaultLayout: 'grid',
    supportedLayouts: [
      { value: 'grid', label: '2-Column Grid' },
      { value: 'vertical_list', label: 'Compact Rows' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 6,
    supportsContentSource: true,
    supportedSources: ['manual', 'dynamic'],
  },
  {
    type: 'product_carousel',
    category: 'product',
    name: 'Product Carousel',
    shortDescription: 'Swipeable horizontal item row',
    detailedSummary: 'Horizontal scrolling strip of curated signature dishes and gift sets.',
    iconName: 'Columns3',
    lastUpdated: '2026-12-05',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Swipe Strip', caption: 'Horizontal product cards' },
      { id: 'preset_b', label: 'Price Highlight', caption: 'Prominent USD price badge' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 6,
    supportsContentSource: true,
    supportedSources: ['manual', 'dynamic'],
  },
  {
    type: 'recommended_products',
    category: 'product',
    name: 'Recommended Products',
    shortDescription: 'Top-value & popular picks',
    detailedSummary: 'Matches User App "Top Value" discovery section with price-sorted local highlights.',
    iconName: 'Tag',
    lastUpdated: '2026-12-07',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Value Highlight', caption: 'Orange price pill on photo' },
      { id: 'preset_b', label: 'Menu List', caption: 'Detailed dish rows' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
      { value: 'vertical_list', label: 'Vertical List' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 4,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'manual'],
  },

  // E. Marketing Components
  {
    type: 'group_deals',
    category: 'marketing',
    name: 'Group Deals',
    shortDescription: 'Group-buy sets & discount vouchers',
    detailedSummary: 'Displays live TopGo group deals with discount percentage badges and claim counts.',
    iconName: 'TicketPercent',
    lastUpdated: '2026-12-09',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Deal Carousel', caption: 'Savings badge + strike price' },
      { id: 'preset_b', label: 'Deal Grid', caption: '2-column deal cards' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
      { value: 'vertical_list', label: 'Deal Rows' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 5,
    supportsContentSource: true,
    supportedSources: ['linked_collection', 'dynamic', 'manual'],
  },
  {
    type: 'best_deals',
    category: 'marketing',
    name: 'Best Deals',
    shortDescription: 'Highest percentage-off offers',
    detailedSummary: 'Ranks deepest discount vouchers and instant ABA Pay specials automatically.',
    iconName: 'Percent',
    lastUpdated: '2026-12-08',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Flash Deal Cards', caption: 'Emphasizes discount badge' },
      { id: 'preset_b', label: 'Compact Coupons', caption: 'Quick claim voucher rows' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
      { value: 'vertical_list', label: 'Coupon List' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 4,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'manual', 'linked_collection'],
  },
  {
    type: 'promotional_campaign',
    category: 'marketing',
    name: 'Promotional Campaign',
    shortDescription: 'Scheduled seasonal spotlight campaign',
    detailedSummary: 'Combines an editorial campaign banner with selected deals or participating merchants.',
    iconName: 'Megaphone',
    lastUpdated: '2026-12-06',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Banner + Cards', caption: 'Hero campaign with offer strip' },
      { id: 'preset_b', label: 'Spotlight Card', caption: 'Focused single campaign banner' },
    ],
    defaultLayout: 'banner_with_cards',
    supportedLayouts: [
      { value: 'banner_with_cards', label: 'Banner + Cards' },
      { value: 'hero_carousel', label: 'Campaign Banner Only' },
      { value: 'grid', label: 'Campaign Grid' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 4,
    supportsContentSource: true,
    supportedSources: ['manual', 'dynamic'],
  },
  {
    type: 'event_collection',
    category: 'marketing',
    name: 'Event Collection',
    shortDescription: 'City food nights & weekend activities',
    detailedSummary: 'Showcases curated upcoming festivals, tastings, coffee cuppings, and cultural events.',
    iconName: 'Calendar',
    lastUpdated: '2026-12-07',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Event Story Row', caption: 'Date badge + venue details' },
      { id: 'preset_b', label: 'Schedule List', caption: 'Vertical event calendar rows' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Event Grid' },
      { value: 'vertical_list', label: 'Schedule List' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 4,
    supportsContentSource: true,
    supportedSources: ['manual', 'dynamic'],
  },
  {
    type: 'custom_promotion_banner',
    category: 'marketing',
    name: 'Custom Promotion Banner',
    shortDescription: 'Flexible campaign promo block',
    detailedSummary: 'Customizable promo strip with custom image upload, badge, CTA button, and date window.',
    iconName: 'Sparkle',
    lastUpdated: '2026-12-06',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Overlay CTA', caption: 'Gradient image with green CTA' },
      { id: 'preset_b', label: 'Split Card', caption: 'Left copy + right photo thumb' },
    ],
    defaultLayout: 'hero_carousel',
    supportedLayouts: [
      { value: 'hero_carousel', label: 'Full Promo Banner' },
      { value: 'banner_with_cards', label: 'Split Promo Card' },
    ],
    defaultColumns: 1,
    defaultMaxItems: 1,
    supportsContentSource: false,
    supportedSources: ['manual'],
  },

  // F. Community Components
  {
    type: 'trending_posts',
    category: 'community',
    name: 'Trending Posts',
    shortDescription: 'Top liked guides & reviews',
    detailedSummary: 'Highlights viral Phnom Penh food guides and community check-in stories from Feed.',
    iconName: 'TrendingUp',
    lastUpdated: '2026-12-07',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Editorial Feed', caption: 'Photo card + likes + author' },
      { id: 'preset_b', label: 'Compact Notes', caption: '2-column visual stories' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Story Grid' },
      { value: 'vertical_list', label: 'Feed Rows' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 4,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'manual'],
  },
  {
    type: 'popular_videos',
    category: 'community',
    name: 'Popular Videos',
    shortDescription: 'Short-form restaurant & tour reels',
    detailedSummary: 'Portrait video story cards with play indicator and duration badges.',
    iconName: 'PlaySquare',
    lastUpdated: '2026-12-06',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Portrait Reels', caption: '3:4 video story thumbnails' },
      { id: 'preset_b', label: 'Wide Clips', caption: '16:9 highlighted video card' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Video Strip' },
      { value: 'grid', label: '2-Column Video Grid' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 4,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'manual'],
  },
  {
    type: 'recommended_posts',
    category: 'community',
    name: 'Recommended Posts',
    shortDescription: 'Curated community stories',
    detailedSummary: 'Editorial picks from merchants and TopGo local creators.',
    iconName: 'MessageSquareHeart',
    lastUpdated: '2026-12-05',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Story Cards', caption: 'Photo + topic tag + author' },
      { id: 'preset_b', label: 'Compact List', caption: 'Text + thumbnail rows' },
    ],
    defaultLayout: 'vertical_list',
    supportedLayouts: [
      { value: 'vertical_list', label: 'Story Rows' },
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
    ],
    defaultColumns: 1,
    defaultMaxItems: 3,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'manual'],
  },

  // G. Loyalty Components
  {
    type: 'points_summary',
    category: 'loyalty',
    name: 'Points Summary',
    shortDescription: 'User points, streak & Check In bar',
    detailedSummary: 'TopGo green loyalty ribbon displaying live points balance, daily streak, Check In, and Rewards buttons.',
    iconName: 'Coins',
    lastUpdated: '2026-12-09',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Emerald Gradient', caption: 'Matches TopGo green bar' },
      { id: 'preset_b', label: 'Light Clean Card', caption: 'White card with green balance' },
    ],
    defaultLayout: 'vertical_list',
    supportedLayouts: [{ value: 'vertical_list', label: 'Loyalty Action Banner' }],
    defaultColumns: 1,
    defaultMaxItems: 1,
    supportsContentSource: false,
    supportedSources: ['dynamic'],
  },
  {
    type: 'rewards_collection',
    category: 'loyalty',
    name: 'Rewards Collection',
    shortDescription: 'Redeemable TopGo Points vouchers',
    detailedSummary: 'Showcases approved merchant rewards such as Iced Latte, Khmer Dishes, and Spa rituals.',
    iconName: 'Gift',
    lastUpdated: '2026-12-08',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Reward Carousel', caption: 'Points cost badge + redeem CTA' },
      { id: 'preset_b', label: '2-Column Shelf', caption: 'Compact reward cards' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
      { value: 'grid', label: '2-Column Grid' },
      { value: 'vertical_list', label: 'Compact List' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 4,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'manual'],
  },
  {
    type: 'membership_benefits',
    category: 'loyalty',
    name: 'Membership Benefits',
    shortDescription: 'Tier perks & member privileges',
    detailedSummary: 'Highlights TopGo Explorer, Gold, and Platinum membership tiers and exclusive benefits.',
    iconName: 'Crown',
    lastUpdated: '2026-12-06',
    defaultStylePreset: 'preset_a',
    presetLabels: [
      { id: 'preset_a', label: 'Tier Cards', caption: 'Horizontal tier privilege cards' },
      { id: 'preset_b', label: 'Perks Checklist', caption: 'Stacked tier breakdown' },
    ],
    defaultLayout: 'horizontal_carousel',
    supportedLayouts: [
      { value: 'horizontal_carousel', label: 'Tier Carousel' },
      { value: 'vertical_list', label: 'Tier Stack' },
    ],
    defaultColumns: 2,
    defaultMaxItems: 3,
    supportsContentSource: true,
    supportedSources: ['dynamic', 'manual'],
  },
];

export function getCatalogItem(type: BuilderComponentType): ComponentCatalogItem | undefined {
  return VISUAL_COMPONENT_CATALOG.find((item) => item.type === type);
}

export function createComponentFromCatalog(
  type: BuilderComponentType,
  displayOrder: number,
  idSuffix?: string
): VisualHomepageComponent {
  const uid = idSuffix ?? `${type}_${Math.random().toString(36).slice(2, 7)}`;

  const baseStyle = {
    preset: 'preset_a' as const,
    layoutStyle: 'horizontal_carousel' as const,
    cardStyle: 'elevated' as const,
    backgroundTone: 'white' as const,
    sectionSpacing: 'comfortable' as const,
    imageRatio: '4:3' as const,
    columns: 2 as const,
    itemsPerRow: 2 as const,
    borderRadius: 'lg' as const,
    titleAlignment: 'left' as const,
    showViewAll: true,
  };

  switch (type) {
    case 'topgo_header':
      return {
        id: uid,
        type,
        category: 'chrome',
        lockedPosition: 'top',
        displayOrder,
        content: {
          sectionName: 'TopGo Header',
          subtitle: 'Brand bar with City Location, Language & Notifications',
          visibility: 'enabled',
          showLocationSelector: true,
          showLanguageSelector: true,
          showNotificationIcon: true,
          notificationCount: 2,
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'top_rated',
          sortBy: 'featured',
          maxItems: 1,
        },
        style: { ...baseStyle, showViewAll: false, columns: 1, itemsPerRow: 1 },
      };

    case 'search_ask_ai':
      return {
        id: uid,
        type,
        category: 'chrome',
        displayOrder,
        content: {
          sectionName: 'Search & Ask AI Bar',
          subtitle: 'Phnom Penh · Radius 2 km',
          visibility: 'enabled',
          searchPlaceholder: 'Search shops, products, services...',
          showAskAiButton: true,
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'nearby',
          sortBy: 'featured',
          maxItems: 1,
          viewAllLabel: 'Map View',
          viewAllDestination: 'Nearby Map',
        },
        style: { ...baseStyle, showViewAll: true, columns: 1, itemsPerRow: 1 },
      };

    case 'bottom_navigation':
      return {
        id: uid,
        type,
        category: 'chrome',
        lockedPosition: 'bottom',
        displayOrder,
        content: {
          sectionName: 'Bottom Navigation',
          subtitle: '5-tab User App bottom bar',
          visibility: 'enabled',
          activeNavTab: 'home',
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'top_rated',
          sortBy: 'featured',
          maxItems: 5,
        },
        style: { ...baseStyle, showViewAll: false, columns: 4, itemsPerRow: 4 },
      };

    case 'promotional_banner':
      return {
        id: uid,
        type,
        category: 'basic',
        displayOrder,
        content: {
          sectionName: 'Promotional Banner',
          subtitle: 'Hero campaigns & seasonal offers',
          visibility: 'enabled',
          bannerImage: IMG.bannerDining,
          bannerTitle: 'Golden Hour on the Mekong',
          bannerSubtitle:
            'Up to 35% off curated riverside tasting menus & sunset tables across Phnom Penh.',
          buttonText: 'Explore',
          clickDestination: 'Featured Restaurants',
          autoSlide: true,
          slideDurationSec: 5,
          slides: [
            {
              id: 'slide_1',
              image: IMG.bannerDining,
              title: 'Golden Hour on the Mekong',
              subtitle:
                'Up to 35% off curated riverside tasting menus & sunset tables across Phnom Penh.',
              buttonText: 'Explore',
              clickDestination: 'Featured Restaurants',
              startDate: '2026-12-01',
              endDate: '2026-12-31',
            },
            {
              id: 'slide_2',
              image: IMG.roastery,
              title: 'BKK1 Morning Coffee Week',
              subtitle: 'Redeem TopGo Points for artisan cold brew and pastry flights.',
              buttonText: 'View Deals',
              clickDestination: 'Coffee Roasters',
              startDate: '2026-12-01',
              endDate: '2026-12-31',
            },
          ],
          contentSource: 'manual',
          selectedIds: ['ban_1', 'ban_2', 'ban_3'],
          dynamicRule: 'top_rated',
          sortBy: 'featured',
          maxItems: 3,
        },
        style: {
          ...baseStyle,
          layoutStyle: 'hero_carousel',
          imageRatio: '16:9',
          columns: 1,
          itemsPerRow: 1,
          borderRadius: 'xl',
          showViewAll: false,
        },
      };

    case 'image_block':
      return {
        id: uid,
        type,
        category: 'basic',
        displayOrder,
        content: {
          sectionName: 'Editorial Feature Image',
          subtitle: 'Phnom Penh Weekend Visual',
          visibility: 'enabled',
          bannerImage: IMG.malis,
          imageAlt: 'Malis courtyard dining feature',
          clickDestination: 'Malis Restaurant',
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'top_rated',
          sortBy: 'featured',
          maxItems: 1,
        },
        style: {
          ...baseStyle,
          imageRatio: '16:9',
          columns: 1,
          itemsPerRow: 1,
          showViewAll: false,
        },
      };

    case 'text_block':
      return {
        id: uid,
        type,
        category: 'basic',
        displayOrder,
        content: {
          sectionName: 'Curated City Note',
          subtitle: 'Handpicked venues across BKK1, Tonle Bassac & Riverside',
          visibility: 'enabled',
          bodyText:
            'Discover verified local restaurants, specialty coffee bars, and weekend wellness escapes curated by TopGo.',
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'top_rated',
          sortBy: 'featured',
          maxItems: 1,
        },
        style: {
          ...baseStyle,
          layoutStyle: 'vertical_list',
          columns: 1,
          itemsPerRow: 1,
          showViewAll: false,
        },
      };

    case 'button_block':
      return {
        id: uid,
        type,
        category: 'basic',
        displayOrder,
        content: {
          sectionName: 'Action Button',
          subtitle: 'Explore weekend group deals',
          visibility: 'enabled',
          buttonText: 'Explore All Best Deals',
          clickDestination: 'Best Deals',
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'best_deals',
          sortBy: 'featured',
          maxItems: 1,
        },
        style: {
          ...baseStyle,
          layoutStyle: 'vertical_list',
          columns: 1,
          itemsPerRow: 1,
          showViewAll: false,
        },
      };

    case 'divider_block':
      return {
        id: uid,
        type,
        category: 'basic',
        displayOrder,
        content: {
          sectionName: 'Section Divider',
          subtitle: '',
          visibility: 'enabled',
          dividerLabel: 'Explore More',
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'top_rated',
          sortBy: 'featured',
          maxItems: 1,
        },
        style: {
          ...baseStyle,
          layoutStyle: 'vertical_list',
          columns: 1,
          itemsPerRow: 1,
          sectionSpacing: 'compact',
          showViewAll: false,
        },
      };

    case 'spacer_block':
      return {
        id: uid,
        type,
        category: 'basic',
        displayOrder,
        content: {
          sectionName: 'Vertical Spacer',
          subtitle: '',
          visibility: 'enabled',
          spacerHeightPx: 16,
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'top_rated',
          sortBy: 'featured',
          maxItems: 1,
        },
        style: {
          ...baseStyle,
          layoutStyle: 'vertical_list',
          columns: 1,
          itemsPerRow: 1,
          sectionSpacing: 'compact',
          showViewAll: false,
        },
      };

    case 'main_categories':
      return {
        id: uid,
        type,
        category: 'navigation',
        displayOrder,
        content: {
          sectionName: 'Shop Categories',
          subtitle: 'Browse Food, Coffee, Malls, Hotels & Wellness',
          visibility: 'enabled',
          contentSource: 'linked_collection',
          selectedCategoryIds: [
            'cat_food',
            'cat_coffee',
            'cat_malls',
            'cat_hotels',
            'cat_tours',
            'cat_sports',
            'cat_spa',
            'cat_local_fun',
          ],
          selectedIds: [],
          dynamicRule: 'active_categories',
          sortBy: 'featured',
          maxItems: 8,
          viewAllLabel: 'View all',
          viewAllDestination: 'All Categories',
        },
        style: {
          ...baseStyle,
          layoutStyle: 'grid',
          columns: 4,
          itemsPerRow: 4,
          showViewAll: true,
        },
      };

    case 'quick_links':
      return {
        id: uid,
        type,
        category: 'navigation',
        displayOrder,
        content: {
          sectionName: 'Quick Shortcuts',
          subtitle: 'Jump straight to popular filters',
          visibility: 'enabled',
          quickLinks: [
            { id: 'ql_1', label: 'Open Now', destination: 'Open Now Filter', iconName: 'Clock' },
            { id: 'ql_2', label: 'Under $10', destination: 'Top Value Filter', iconName: 'Tag' },
            { id: 'ql_3', label: 'Riverside', destination: 'Riverside Guide', iconName: 'MapPin' },
            { id: 'ql_4', label: 'Top Deals', destination: 'Best Deals', iconName: 'Percent' },
          ],
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'active_categories',
          sortBy: 'featured',
          maxItems: 4,
          viewAllLabel: 'Explore',
          viewAllDestination: 'Explore Page',
        },
        style: { ...baseStyle, layoutStyle: 'grid', columns: 4, itemsPerRow: 4, showViewAll: false },
      };

    case 'navigation_grid':
      return {
        id: uid,
        type,
        category: 'navigation',
        displayOrder,
        content: {
          sectionName: 'Neighborhood Hubs',
          subtitle: 'Explore Phnom Penh zones',
          visibility: 'enabled',
          quickLinks: [
            {
              id: 'ng_1',
              label: 'BKK1 Brunch & Cafes',
              subtitle: '42 verified spots',
              destination: 'BKK1 Filter',
              iconName: 'Coffee',
            },
            {
              id: 'ng_2',
              label: 'Tonle Bassac Dining',
              subtitle: '28 curated venues',
              destination: 'Tonle Bassac Filter',
              iconName: 'UtensilsCrossed',
            },
            {
              id: 'ng_3',
              label: 'Riverside Sunset Bars',
              subtitle: '19 evening spots',
              destination: 'Riverside Filter',
              iconName: 'Wine',
            },
            {
              id: 'ng_4',
              label: 'Daun Penh Spas',
              subtitle: '14 wellness sanctuaries',
              destination: 'Wellness Filter',
              iconName: 'Sparkles',
            },
          ],
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'active_categories',
          sortBy: 'featured',
          maxItems: 4,
          viewAllLabel: 'All Zones',
          viewAllDestination: 'Nearby Map',
        },
        style: { ...baseStyle, layoutStyle: 'grid', columns: 2, itemsPerRow: 2, showViewAll: true },
      };

    case 'featured_shops':
      return {
        id: uid,
        type,
        category: 'shop',
        displayOrder,
        content: {
          sectionName: 'Recommended Merchants',
          subtitle: 'Handpicked flagship destinations this week',
          visibility: 'enabled',
          contentSource: 'linked_collection',
          selectedIds: ['m_malis', 'm_brown', 'm_bodia', 'm_sora'],
          dynamicRule: 'top_rated',
          sortBy: 'featured',
          maxItems: 4,
          minRating: 4.5,
          viewAllLabel: 'View all',
          viewAllDestination: 'Featured Shops List',
        },
        style: { ...baseStyle, layoutStyle: 'horizontal_carousel', columns: 2, itemsPerRow: 2 },
      };

    case 'nearby_shops':
      return {
        id: uid,
        type,
        category: 'shop',
        displayOrder,
        content: {
          sectionName: 'Open Near You',
          subtitle: 'Popular venues currently open within easy reach',
          visibility: 'enabled',
          contentSource: 'dynamic',
          selectedIds: ['m_brown', 'm_malis', 'm_bodia'],
          dynamicRule: 'nearby',
          sortBy: 'distance_asc',
          maxItems: 4,
          distanceKm: 5,
          openNowOnly: true,
          viewAllLabel: 'View all',
          viewAllDestination: 'Open Near You',
        },
        style: { ...baseStyle, layoutStyle: 'horizontal_carousel', columns: 2, itemsPerRow: 2 },
      };

    case 'top_rated_shops':
      return {
        id: uid,
        type,
        category: 'shop',
        displayOrder,
        content: {
          sectionName: 'Top Rated This Week',
          subtitle: 'Highest verified diner & guest scores',
          visibility: 'enabled',
          contentSource: 'dynamic',
          selectedIds: ['m_malis', 'm_bodia', 'm_brown', 'm_sora'],
          dynamicRule: 'top_rated',
          sortBy: 'rating_desc',
          maxItems: 4,
          minRating: 4.6,
          viewAllLabel: 'View all',
          viewAllDestination: 'Top Rated Shops',
        },
        style: { ...baseStyle, layoutStyle: 'horizontal_carousel', columns: 2, itemsPerRow: 2 },
      };

    case 'popular_shops':
      return {
        id: uid,
        type,
        category: 'shop',
        displayOrder,
        content: {
          sectionName: 'Most Popular This Week',
          subtitle: 'Trending picks with top community visits',
          visibility: 'enabled',
          contentSource: 'dynamic',
          selectedIds: ['m_malis', 'm_brown', 'm_mekong_grill', 'm_craft_mall'],
          dynamicRule: 'most_popular',
          sortBy: 'popularity_desc',
          maxItems: 4,
          viewAllLabel: 'View all',
          viewAllDestination: 'Most Popular',
        },
        style: { ...baseStyle, layoutStyle: 'horizontal_carousel', columns: 2, itemsPerRow: 2 },
      };

    case 'new_shops':
      return {
        id: uid,
        type,
        category: 'shop',
        displayOrder,
        content: {
          sectionName: 'New on TopGo',
          subtitle: 'Fresh openings across Phnom Penh',
          visibility: 'enabled',
          contentSource: 'dynamic',
          selectedIds: ['m_padel_club', 'm_atelier_fun'],
          dynamicRule: 'new_shops',
          sortBy: 'recent_desc',
          maxItems: 4,
          viewAllLabel: 'View all',
          viewAllDestination: 'New Arrivals',
        },
        style: { ...baseStyle, layoutStyle: 'horizontal_carousel', columns: 2, itemsPerRow: 2 },
      };

    case 'product_collection':
    case 'product_grid':
    case 'product_carousel':
    case 'recommended_products':
      return {
        id: uid,
        type,
        category: 'product',
        displayOrder,
        content: {
          sectionName:
            type === 'recommended_products'
              ? 'Top Value · Under $10'
              : type === 'product_grid'
              ? 'Signature Dishes & Drinks'
              : 'Featured Product Collection',
          subtitle:
            type === 'recommended_products'
              ? 'Popular dishes, coffee & day passes under $10'
              : 'Popular plates, roasts & wellness essentials',
          visibility: 'enabled',
          bannerImage: IMG.malis,
          contentSource: type === 'recommended_products' ? 'dynamic' : 'manual',
          selectedIds: ['prod_brown_croissant', 'prod_tonle_tapas', 'prod_mall_tote', 'prod_padel_pass'],
          dynamicRule: 'recommended_products',
          sortBy: type === 'recommended_products' ? 'price_asc' : 'featured',
          maxItems: 4,
          maxPriceUsd: type === 'recommended_products' ? 10 : undefined,
          viewAllLabel: 'View all',
          viewAllDestination: 'Explore Products',
        },
        style: {
          ...baseStyle,
          layoutStyle:
            type === 'product_carousel' || type === 'recommended_products'
              ? 'horizontal_carousel'
              : 'grid',
          columns: 2,
          itemsPerRow: 2,
        },
      };

    case 'group_deals':
    case 'best_deals':
      return {
        id: uid,
        type,
        category: 'marketing',
        displayOrder,
        content: {
          sectionName: type === 'best_deals' ? 'Best Value Deals' : 'Best Deals Near You',
          subtitle: 'Limited dining sets & instant vouchers',
          visibility: 'enabled',
          contentSource: type === 'best_deals' ? 'dynamic' : 'linked_collection',
          selectedIds: ['deal_malis_tasting', 'deal_brown_brunch', 'deal_bodia_ritual'],
          dynamicRule: 'best_deals',
          sortBy: 'discount_desc',
          maxItems: 4,
          viewAllLabel: 'View all',
          viewAllDestination: 'Best Deal Tab',
        },
        style: { ...baseStyle, layoutStyle: 'horizontal_carousel', columns: 2, itemsPerRow: 2 },
      };

    case 'promotional_campaign':
      return {
        id: uid,
        type,
        category: 'marketing',
        displayOrder,
        content: {
          sectionName: 'December Festive Dining Campaign',
          subtitle: 'Exclusive multi-merchant holiday menus & vouchers',
          visibility: 'enabled',
          bannerImage: IMG.hotel,
          bannerTitle: 'Holiday Rooftop & Riverfront Week',
          bannerSubtitle: 'Earn double TopGo Points when booking festive tasting sets.',
          buttonText: 'Explore Campaign',
          clickDestination: 'Campaign Hub',
          startDate: '2026-12-01',
          endDate: '2026-12-31',
          contentSource: 'manual',
          selectedIds: ['deal_sora_sky', 'deal_malis_tasting'],
          dynamicRule: 'best_deals',
          sortBy: 'featured',
          maxItems: 4,
          viewAllLabel: 'View all',
          viewAllDestination: 'Campaign Offers',
        },
        style: { ...baseStyle, layoutStyle: 'banner_with_cards', columns: 2, itemsPerRow: 2 },
      };

    case 'event_collection':
      return {
        id: uid,
        type,
        category: 'marketing',
        displayOrder,
        content: {
          sectionName: 'Upcoming City Events',
          subtitle: 'Markets, tastings & cultural nights',
          visibility: 'enabled',
          contentSource: 'manual',
          selectedIds: ['evt_mekong_night', 'evt_coffee_cupping', 'evt_kampot_dinner'],
          dynamicRule: 'upcoming_events',
          sortBy: 'recent_desc',
          maxItems: 4,
          startDate: '2026-12-01',
          endDate: '2026-12-31',
          viewAllLabel: 'View all',
          viewAllDestination: 'Events Calendar',
        },
        style: { ...baseStyle, layoutStyle: 'horizontal_carousel', columns: 2, itemsPerRow: 2 },
      };

    case 'custom_promotion_banner':
      return {
        id: uid,
        type,
        category: 'marketing',
        displayOrder,
        content: {
          sectionName: 'Custom Promotion Banner',
          subtitle: 'ABA Pay Weekend Cashback',
          visibility: 'enabled',
          bannerImage: IMG.mall,
          bannerTitle: 'Extra 10% Instant Savings with ABA Pay',
          bannerSubtitle: 'Valid at participating Phnom Penh cafés & restaurants every Friday–Sunday.',
          buttonText: 'Claim Offer',
          clickDestination: 'Best Deal Tab',
          startDate: '2026-12-01',
          endDate: '2026-12-31',
          contentSource: 'manual',
          selectedIds: [],
          dynamicRule: 'best_deals',
          sortBy: 'featured',
          maxItems: 1,
        },
        style: {
          ...baseStyle,
          layoutStyle: 'hero_carousel',
          columns: 1,
          itemsPerRow: 1,
          imageRatio: '16:9',
          showViewAll: false,
        },
      };

    case 'trending_posts':
    case 'popular_videos':
    case 'recommended_posts':
      return {
        id: uid,
        type,
        category: 'community',
        displayOrder,
        content: {
          sectionName:
            type === 'popular_videos'
              ? 'Popular Food & Travel Reels'
              : type === 'recommended_posts'
              ? 'Recommended Community Guides'
              : 'Trending Feed Highlights',
          subtitle: 'Authentic local creator reviews & merchant stories',
          visibility: 'enabled',
          contentSource: 'dynamic',
          selectedIds: ['post_m_01', 'post_m_02', 'post_u_01'],
          dynamicRule:
            type === 'popular_videos'
              ? 'popular_videos'
              : type === 'recommended_posts'
              ? 'recommended_posts'
              : 'trending_posts',
          sortBy: 'popularity_desc',
          maxItems: 4,
          communityFilterTopic: 'All Topics',
          viewAllLabel: 'Open Feed',
          viewAllDestination: 'Feed Tab',
        },
        style: {
          ...baseStyle,
          layoutStyle: type === 'recommended_posts' ? 'vertical_list' : 'horizontal_carousel',
          imageRatio: type === 'popular_videos' ? '3:4' : '4:3',
          columns: 2,
          itemsPerRow: 2,
        },
      };

    case 'points_summary':
      return {
        id: uid,
        type,
        category: 'loyalty',
        displayOrder,
        content: {
          sectionName: 'TopGo Points Summary',
          subtitle: 'Simulated user loyalty status & daily check-in',
          visibility: 'enabled',
          showPointsStreak: true,
          showCheckInButton: true,
          showRewardsButton: true,
          contentSource: 'dynamic',
          selectedIds: [],
          dynamicRule: 'active_rewards',
          sortBy: 'featured',
          maxItems: 1,
        },
        style: {
          ...baseStyle,
          layoutStyle: 'vertical_list',
          columns: 1,
          itemsPerRow: 1,
          backgroundTone: 'emerald_tint',
          showViewAll: false,
        },
      };

    case 'rewards_collection':
      return {
        id: uid,
        type,
        category: 'loyalty',
        displayOrder,
        content: {
          sectionName: 'Rewards You Can Redeem',
          subtitle: 'Use TopGo Points for instant café & dining perks',
          visibility: 'enabled',
          contentSource: 'dynamic',
          selectedIds: ['rew_brown_latte', 'rew_brown_pastry', 'rew_malis_amok', 'rew_bodia_herbal'],
          dynamicRule: 'active_rewards',
          sortBy: 'featured',
          maxItems: 4,
          viewAllLabel: 'All Rewards',
          viewAllDestination: 'Loyalty Rewards Hub',
        },
        style: { ...baseStyle, layoutStyle: 'horizontal_carousel', columns: 2, itemsPerRow: 2 },
      };

    case 'membership_benefits':
      return {
        id: uid,
        type,
        category: 'loyalty',
        displayOrder,
        content: {
          sectionName: 'Membership Tier Perks',
          subtitle: 'Unlock priority booking & bonus point multipliers',
          visibility: 'enabled',
          contentSource: 'dynamic',
          selectedIds: [],
          dynamicRule: 'active_rewards',
          sortBy: 'featured',
          maxItems: 3,
          viewAllLabel: 'View Tiers',
          viewAllDestination: 'Membership Benefits',
        },
        style: { ...baseStyle, layoutStyle: 'horizontal_carousel', columns: 2, itemsPerRow: 2 },
      };
  }
}

export const INITIAL_GENERAL_HOMEPAGE_SETTINGS: GeneralHomepageSettings = {
  homepageName: 'Phnom Penh Main Homepage',
  status: 'published',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  defaultLanguage: 'en',
  defaultLocation: 'Phnom Penh',
  backgroundTone: 'slate_50',
  showBottomNavPreview: true,
};

export function createInitialHomepageComponents(): VisualHomepageComponent[] {
  const orderedTypes: BuilderComponentType[] = [
    'topgo_header',
    'search_ask_ai',
    'points_summary',
    'promotional_banner',
    'main_categories',
    'featured_shops',
    'top_rated_shops',
    'recommended_products',
    'popular_shops',
    'group_deals',
    'nearby_shops',
    'trending_posts',
    'bottom_navigation',
  ];

  return orderedTypes.map((type, idx) =>
    createComponentFromCatalog(type, idx + 1, `init_${type}`)
  );
}

export function createInitialPublishingHistory(): HomepageVersionSnapshot[] {
  const baseComponents = createInitialHomepageComponents();

  const v11Components = baseComponents.map((c) =>
    c.type === 'promotional_banner'
      ? {
          ...c,
          content: {
            ...c.content,
            bannerTitle: 'BKK1 Morning Coffee Week',
            bannerImage: IMG.roastery,
          },
        }
      : c
  );

  const v10Components = baseComponents.filter(
    (c) => c.type !== 'group_deals' && c.type !== 'points_summary'
  );

  return [
    {
      id: 'ver_1_2',
      version: 'v1.2',
      homepageName: 'Phnom Penh Main Homepage',
      status: 'published',
      updatedBy: 'Ram (Super Admin)',
      updatedDate: '2026-12-09 14:20',
      note: 'Added TopGo Points check-in strip, Mekong Golden Hour banner, and December Group Deals carousel.',
      generalSettings: { ...INITIAL_GENERAL_HOMEPAGE_SETTINGS },
      components: baseComponents,
    },
    {
      id: 'ver_1_1',
      version: 'v1.1',
      homepageName: 'Coffee Week Campaign Layout',
      status: 'scheduled',
      updatedBy: 'Ram (Super Admin)',
      updatedDate: '2026-12-04 10:15',
      note: 'Scheduled holiday campaign spotlight featuring Brown Roastery and BKK1 coffee partners.',
      generalSettings: {
        ...INITIAL_GENERAL_HOMEPAGE_SETTINGS,
        homepageName: 'Coffee Week Campaign Layout',
        status: 'scheduled',
      },
      components: v11Components,
    },
    {
      id: 'ver_1_0',
      version: 'v1.0',
      homepageName: 'Phnom Penh Launch Layout',
      status: 'draft',
      updatedBy: 'Sokha (Operations)',
      updatedDate: '2026-11-28 16:45',
      note: 'Baseline launch configuration with Main Categories, Featured Shops, and Nearby discovery.',
      generalSettings: {
        ...INITIAL_GENERAL_HOMEPAGE_SETTINGS,
        homepageName: 'Phnom Penh Launch Layout',
        status: 'draft',
      },
      components: v10Components,
    },
  ];
}

export { REWARD_IMG };
