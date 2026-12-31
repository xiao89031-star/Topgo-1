export type Language = 'en' | 'zh' | 'km';

export type ActiveSystem = 'user' | 'platform' | 'merchant';

export type ActiveStatus = 'active' | 'inactive';

export interface LocalizedText {
  en: string;
  zh: string;
  km: string;
}

export interface ShopCategory {
  id: string;
  icon?: string;
  imageUrl?: string;
  name: LocalizedText;
  displayOrder: number;
  status: ActiveStatus;
  showOnHomepage: boolean;
  homepageOrder: number;
}

export interface ShopSubcategory {
  id: string;
  parentCategoryId: string;
  name: LocalizedText;
  icon?: string;
  imageUrl?: string;
  displayOrder: number;
  status: ActiveStatus;
}

export interface ProductCategory {
  id: string;
  name: LocalizedText;
  icon?: string;
  imageUrl?: string;
  displayOrder: number;
  status: ActiveStatus;
}

export interface ProductSubcategory {
  id: string;
  parentCategoryId: string;
  name: LocalizedText;
  icon?: string;
  imageUrl?: string;
  displayOrder: number;
  status: ActiveStatus;
}

export interface ShopProductCategoryMapping {
  id: string;
  shopCategoryId: string;
  productCategoryId: string;
  status: ActiveStatus;
  updatedAt: string;
}

export type ProductStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'inactive';

export interface StatusHistoryEntry {
  status: string;
  actor: string;
  reason?: string;
  timestamp: string;
}

export interface Product {
  id: string;
  merchantId: string;
  shopName?: string;
  productCategoryId: string;
  productSubcategoryId?: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  images: string[];
  sku?: string;
  stock?: number;
  status: ProductStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface MerchantTag {
  id: string;
  name: LocalizedText;
  categoryGroup: 'amenity' | 'atmosphere' | 'service';
  displayOrder: number;
  status: ActiveStatus;
}

export interface ReviewTag {
  id: string;
  keyword: string;
  label: LocalizedText;
  language: Language;
  mentionCount: number;
  sentiment: 'positive' | 'neutral' | 'negative';
  status: 'approved' | 'pending' | 'disabled';
}

export interface PaymentMethod {
  id: string;
  name: string;
  labels?: LocalizedText;
  icon: string;
  description: string;
  displayOrder: number;
  status: ActiveStatus;
}

export type FilterGroup =
  | 'category'
  | 'subcategory'
  | 'price'
  | 'distance'
  | 'availability'
  | 'rating'
  | 'merchant_tags'
  | 'reviewer_tags'
  | 'payment_methods';

export type FilterType = 'single_select' | 'multiple_select' | 'slider' | 'toggle';

export interface FilterStaticOption {
  value: string;
  label: string;
}

export interface FilterConfig {
  id: string;
  name: string;
  group: FilterGroup;
  type: FilterType;
  options?: FilterStaticOption[];
  referencedEntity?: 'review_tags' | 'merchant_tags' | 'payment_methods' | 'shop_categories';
  referencedIds?: string[];
  displayLocation: 'explore_drawer' | 'explore_quick_bar' | 'both';
  searchContext?: 'nearby' | 'explore' | 'both';
  displayOrder: number;
  status: ActiveStatus;
}

export type SortKey =
  | 'nearest'
  | 'top_rated'
  | 'most_popular'
  | 'recommended'
  | 'price_asc'
  | 'price_desc';

export interface SortingConfig {
  id: string;
  displayName: LocalizedText;
  sortKey: SortKey;
  direction: 'asc' | 'desc';
  displayOrder: number;
  status: ActiveStatus;
}

export interface MerchantPhoto {
  id: string;
  url: string;
  caption: string;
  approvalStatus: 'approved' | 'pending' | 'rejected';
  uploadedAt: string;
}

export type MerchantStatus = 'active' | 'pending' | 'rejected' | 'suspended';

export interface Merchant {
  id: string;
  name: string;
  description: string;
  phone: string;
  email: string;
  mainCategoryId: string;
  subcategoryIds: string[];
  address: string;
  district: string;
  city: string;
  lat: number;
  lng: number;
  distanceKm: number;
  priceLevel: 1 | 2 | 3 | 4;
  avgPriceUsd: number;
  businessHours: string;
  isOpenNow: boolean;
  openLate: boolean;
  rating: number;
  reviewCount: number;
  popularityScore: number;
  rankingLabel: string;
  views: number;
  favorites: number;
  merchantTagIds: string[];
  paymentMethodIds: string[];
  coverPhotoId: string;
  photos: MerchantPhoto[];
  status: MerchantStatus;
  verified?: boolean;
  reviewReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  aiSummaryEnabled: boolean;
  aiSummaryOverride?: string;
  createdAt: string;
}

export interface MenuItem {
  id: string;
  merchantId: string;
  menuCategory: string;
  name: string;
  description: string;
  price: number;
  image: string;
  available: boolean;
  status: ActiveStatus;
}

export type DealType = 'group_buy' | 'coupon';

export type DealWorkflowStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'suspended'
  | 'expired';

export interface GroupDeal {
  id: string;
  merchantId: string;
  title: string;
  description: string;
  dealType?: DealType;
  originalPrice: number;
  dealPrice: number;
  stock: number;
  soldCount: number;
  claimLimitPerUser?: number;
  redemptionRules?: string;
  validFrom: string;
  validTo: string;
  /** Derived backward-compatible flag for User App / Merchant CMS consumers ('active' only when approved/published & valid) */
  status: ActiveStatus;
  workflowStatus?: DealWorkflowStatus;
  reviewReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  statusHistory?: StatusHistoryEntry[];
  image: string;
}

export interface Voucher {
  id: string;
  code: string;
  merchantId: string;
  dealId?: string;
  userId: string;
  customerName: string;
  title: string;
  discountLabel: string;
  pricePaid: number;
  paymentMethodId: string;
  validUntil: string;
  status: 'active' | 'redeemed' | 'expired' | 'voided';
  purchasedAt: string;
  redeemedAt?: string;
  type: 'group_deal' | 'shop_voucher';
}

export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed';

export interface Booking {
  id: string;
  merchantId: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string;
  time: string;
  guests: number;
  notes: string;
  status: BookingStatus;
  cancellationReason?: string;
  cancelledAt?: string;
  disputeStatus?: 'none' | 'open' | 'resolved';
  disputeNotes?: string;
  createdAt: string;
}

export interface Review {
  id: string;
  merchantId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  language: Language;
  extractedKeywords: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
  merchantReply?: string;
  merchantReplyAt?: string;
  status: 'approved' | 'pending' | 'hidden' | 'reported';
  reportedReason?: string;
  createdAt: string;
}

export type CommunityPostStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'hidden';

export interface CommunityMediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
  caption?: string;
  durationSec?: number;
}

export interface CommunityPost {
  id: string;
  authorType: 'user' | 'merchant';
  authorId: string;
  authorName: string;
  merchantId?: string;
  title: string;
  content: string;
  topic?: string;
  visitRating?: number;
  wordCount?: number;
  media: CommunityMediaItem[];
  likesCount: number;
  commentsCount: number;
  likedByCurrentUser?: boolean;
  status: CommunityPostStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentCommentId?: string;
  authorType: 'user' | 'merchant';
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface CommunityReport {
  id: string;
  postId: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  status: 'pending' | 'reviewed' | 'action_taken' | 'dismissed';
  moderationAction?: string;
  adminNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface HomepageBanner {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  linkType: 'merchant' | 'category' | 'deal' | 'url';
  targetId: string;
  startDate: string;
  endDate: string;
  displayOrder: number;
  status: ActiveStatus;
}

export interface FeaturedShop {
  id: string;
  merchantId: string;
  displayPosition: number;
  startDate: string;
  endDate: string;
  status: ActiveStatus;
}

export interface RecommendationWeights {
  rating: number;
  reviewCount: number;
  popularity: number;
  distance: number;
  openStatus: number;
}

export interface RecommendationSettings {
  manualEnabled: boolean;
  manualMerchantIds: string[];
  autoEnabled: boolean;
  weights: RecommendationWeights;
  minReviewTagThreshold: number;
}

export type HomepageSectionId =
  | 'banners'
  | 'categories'
  | 'top_rated'
  | 'top_value'
  | 'most_popular'
  | 'featured'
  | 'nearby'
  | 'open_near_you'
  | 'group_deals'
  | 'community_preview'
  | 'recommended';

export interface HomepageSectionConfig {
  id: HomepageSectionId;
  title: LocalizedText;
  sectionType?:
    | 'carousel'
    | 'category_grid'
    | 'shop_ranking'
    | 'value_filter'
    | 'deal_feed'
    | 'nearby_feed'
    | 'featured_curated'
    | 'recommendation';
  dataSource?: string;
  selectionRules?: string;
  locationRequired?: boolean;
  displayLimit?: number;
  priceThresholdUsd?: number;
  displayOrder: number;
  visible: boolean;
}

export interface MembershipLevel {
  id: string;
  name: LocalizedText;
  benefits: string[];
  upgradeRequirement: string;
  minPointsRequired: number | null;
  validityDays: number | null;
  displayOrder: number;
  status: ActiveStatus;
  configurationStatus: 'configured' | 'pending_configuration';
}

export interface PointsRule {
  id: string;
  ruleType: 'earning' | 'deduction';
  actionKey: string;
  label: string;
  pointsAmount: number | null;
  description: string;
  status: ActiveStatus;
  configurationStatus: 'configured' | 'pending_configuration';
}

export interface PointsTransaction {
  id: string;
  userId: string;
  userName: string;
  type: 'earn' | 'deduct' | 'manual_adjustment' | 'checkin' | 'referral' | 'reward_redemption';
  delta: number;
  balanceAfter: number;
  reason: string;
  actor: string;
  createdAt: string;
}

export interface DailyCheckinConfig {
  enabled: boolean;
  configurationStatus: 'configured' | 'pending_configuration';
  baseRewardPoints: number | null;
  consecutiveRules: { day: number; bonusPoints: number | null; label: string }[];
  updatedAt: string;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  pointsRequired: number | null;
  stock: number | null;
  redemptionRules: string;
  status: ActiveStatus;
  configurationStatus: 'configured' | 'pending_configuration';
}

export interface ReferralConfig {
  enabled: boolean;
  configurationStatus: 'configured' | 'pending_configuration';
  referrerPoints: number | null;
  refereePoints: number | null;
  qualificationRule: string;
  updatedAt: string;
}

export interface ReferralRecord {
  id: string;
  referrerUserId: string;
  referrerName: string;
  refereeUserId: string;
  refereeName: string;
  status: 'pending' | 'qualified' | 'rewarded';
  rewardPoints: number | null;
  createdAt: string;
}

export interface NotificationTemplate {
  id: string;
  name: string;
  channel: 'push' | 'in_app';
  audience: 'users' | 'merchants' | 'both';
  titleTemplate: string;
  bodyTemplate: string;
  status: ActiveStatus;
  updatedAt: string;
}

export interface PlatformNotificationDispatch {
  id: string;
  templateId?: string;
  channel: 'push' | 'in_app';
  targetAudience: 'all_users' | 'specific_user' | 'all_merchants' | 'specific_merchant';
  targetId?: string;
  title: string;
  body: string;
  deliveryStatus: 'simulated_queued' | 'recorded_in_app' | 'draft';
  sentBy: string;
  createdAt: string;
}

export interface UserNotification {
  id: string;
  userId?: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  type: 'booking' | 'deal' | 'system';
}

export type UserFontPreference = 'default' | 'khmer';

export interface UserPreferences {
  bookingUpdates: boolean;
  dealUpdates: boolean;
  communityUpdates: boolean;
  platformAnnouncements: boolean;
  profileVisibility: 'public' | 'friends_only' | 'private';
  showSavedInProfile: boolean;
  showActivityStats: boolean;
  fontPreference: UserFontPreference;
}

export interface UserRecentlyViewedItem {
  merchantId: string;
  viewedAt: string;
}

export interface UserCoordinates {
  lat: number;
  lng: number;
  label: string;
  source: 'gps' | 'manual';
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  language: Language;
  status: 'active' | 'suspended';
  joinedAt: string;
  savedShopIds: string[];
  bookingsCount: number;
  dealsCount: number;
  membershipLevelId?: string;
  pointsBalance?: number;
  piiMasked?: boolean;
}

export interface TransactionRecord {
  id: string;
  merchantId: string;
  userId: string;
  type: 'deal_purchase' | 'booking_deposit' | 'voucher_redemption' | 'settlement';
  amount: number;
  commission: number;
  netAmount: number;
  paymentMethodId: string;
  status: 'completed' | 'pending' | 'refunded';
  createdAt: string;
  reference: string;
}

export interface SettlementRecord {
  id: string;
  merchantId: string;
  period: string;
  grossAmount: number;
  commissionFee: number;
  payoutAmount: number;
  status: 'paid' | 'processing' | 'scheduled';
  paidAt?: string;
}

export interface RefundRecord {
  id: string;
  transactionId: string;
  merchantId: string;
  userName: string;
  amount: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
}

export interface MarketingPromotion {
  id: string;
  name: string;
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minSpend: number;
  usageCount: number;
  usageLimit: number;
  startDate: string;
  endDate: string;
  status: ActiveStatus;
}

export interface MarketingCampaign {
  id: string;
  name: string;
  channel: 'In-App Banner' | 'Push Notification' | 'Featured Slot' | 'Voucher Drop';
  targetCity: string;
  budgetUsd: number;
  impressions: number;
  conversions: number;
  startDate: string;
  endDate: string;
  status: ActiveStatus;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  roleId: string;
  lastActive: string;
  status: ActiveStatus;
}

export interface RolePermission {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  visibleMenus?: string[];
}

export interface AuditLog {
  id: string;
  actor: string;
  actorId?: string;
  system: 'Platform CMS' | 'Merchant CMS' | 'User App';
  action: string;
  target: string;
  details?: string;
  timestamp: string;
}

export interface MerchantStaff {
  id: string;
  merchantId: string;
  name: string;
  email: string;
  role: 'Store Manager' | 'Front Desk' | 'Marketing' | 'Cashier';
  permissions: string[];
  status: ActiveStatus;
}

export interface SearchLocationSettings {
  defaultNearbyRadiusKm: number;
  minNearbyRadiusKm: number;
  maxNearbyRadiusKm: number;
  userAdjustableDistance: boolean;
  locationMode: 'manual_gps';
  userCommunityModerationMode: 'pending_decision' | 'manual_review' | 'auto_publish_with_reports';
  topValuePriceThresholdUsd: number;
}

export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  defaultCity: string;
  commissionRatePercent: number;
  enabledLanguages: Language[];
  locations: { id: string; city: string; districts: string[]; status: ActiveStatus }[];
  notifications: {
    bookingEmail: boolean;
    merchantApprovalAlert: boolean;
    reportedReviewAlert: boolean;
    dailyFinanceDigest: boolean;
  };
  maintenanceMode: boolean;
  autoApprovePhotos: boolean;
  searchConfig?: SearchLocationSettings;
  appConfig?: {
    minSupportedVersion: string;
    latestVersion: string;
    forceUpdate: boolean;
    supportPhone: string;
  };
}

export interface ExploreFilterState {
  search: string;
  city: string;
  mainCategoryId: string | 'all';
  subcategoryId: string | 'all';
  priceLevels: (1 | 2 | 3 | 4)[];
  maxDistanceKm: number;
  openNow: boolean;
  openLate: boolean;
  under20: boolean;
  reviewerTagKeywords: string[];
  paymentMethodIds: string[];
  sortKey: SortKey;
}

export interface TopGoState {
  categories: ShopCategory[];
  subcategories: ShopSubcategory[];
  productCategories: ProductCategory[];
  productSubcategories: ProductSubcategory[];
  shopProductMappings: ShopProductCategoryMapping[];
  products: Product[];
  merchantTags: MerchantTag[];
  reviewTags: ReviewTag[];
  paymentMethods: PaymentMethod[];
  filters: FilterConfig[];
  sortingOptions: SortingConfig[];
  merchants: Merchant[];
  menuItems: MenuItem[];
  groupDeals: GroupDeal[];
  vouchers: Voucher[];
  bookings: Booking[];
  reviews: Review[];
  communityPosts: CommunityPost[];
  communityReports: CommunityReport[];
  banners: HomepageBanner[];
  featuredShops: FeaturedShop[];
  recommendationSettings: RecommendationSettings;
  homepageSections: HomepageSectionConfig[];
  users: UserAccount[];
  currentUserId: string;
  notifications: UserNotification[];
  notificationTemplates: NotificationTemplate[];
  notificationDispatches: PlatformNotificationDispatch[];
  membershipLevels: MembershipLevel[];
  pointsRules: PointsRule[];
  pointsTransactions: PointsTransaction[];
  dailyCheckinConfig: DailyCheckinConfig;
  rewardsCatalog: RewardItem[];
  referralConfig: ReferralConfig;
  referralRecords: ReferralRecord[];
  transactions: TransactionRecord[];
  settlements: SettlementRecord[];
  refunds: RefundRecord[];
  promotions: MarketingPromotion[];
  campaigns: MarketingCampaign[];
  adminAccounts: AdminAccount[];
  roles: RolePermission[];
  auditLogs: AuditLog[];
  merchantStaff: MerchantStaff[];
  platformSettings: PlatformSettings;
}
