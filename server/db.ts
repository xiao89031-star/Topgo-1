import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { INITIAL_TOPGO_STATE, IMG } from '../src/data/seed';
import { syncReviewTagMentionCounts } from '../src/logic/topgoEngine';
import type {
  ActiveStatus,
  AdminAccount,
  AuditLog,
  Booking,
  CommunityComment,
  CommunityPost,
  CommunityReport,
  DailyCheckinConfig,
  DealWorkflowStatus,
  FeaturedShop,
  FilterConfig,
  GroupDeal,
  HomepageBanner,
  HomepageSectionConfig,
  MarketingCampaign,
  MarketingPromotion,
  MembershipLevel,
  MenuItem,
  Merchant,
  MerchantStaff,
  MerchantTag,
  NotificationTemplate,
  PaymentMethod,
  PlatformNotificationDispatch,
  PlatformSettings,
  PointsRule,
  PointsTransaction,
  Product,
  ProductCategory,
  ProductSubcategory,
  RecommendationSettings,
  ReferralConfig,
  ReferralRecord,
  RefundRecord,
  Review,
  ReviewTag,
  RewardItem,
  RolePermission,
  SettlementRecord,
  ShopCategory,
  ShopProductCategoryMapping,
  ShopSubcategory,
  SortingConfig,
  TopGoState,
  TransactionRecord,
  UserAccount,
  UserNotification,
  UserPreferences,
  UserRecentlyViewedItem,
  Voucher,
} from '../src/types/topgo';

export function nowTimestamp(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isValidUrlOrDataImage(url?: string): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isDealLiveForUsers(deal: GroupDeal, merchant?: Merchant, today = todayIso()): boolean {
  const wf: DealWorkflowStatus = deal.workflowStatus ?? (deal.status === 'active' ? 'published' : 'suspended');
  if (wf !== 'approved' && wf !== 'published') return false;
  if (!merchant || merchant.status !== 'active') return false;
  if (deal.stock <= 0) return false;
  if (deal.validFrom && today < deal.validFrom) return false;
  if (deal.validTo && today > deal.validTo) return false;
  return true;
}

export class TopGoDatabase {
  public db: DatabaseSync;
  public dbPath: string;

  constructor(customPath?: string) {
    this.dbPath = customPath || process.env.TOPGO_DB_PATH || path.resolve(process.cwd(), 'data', 'topgo.db');
    if (this.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(this.dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.migrate();
    this.seedIfEmpty();
  }

  public close(): void {
    this.db.close();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS entity_records (
        collection TEXT NOT NULL,
        id TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        parent_id TEXT,
        payload TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (collection, id)
      );

      CREATE INDEX IF NOT EXISTS idx_entity_collection_order
        ON entity_records (collection, sort_order);

      CREATE INDEX IF NOT EXISTS idx_entity_collection_parent
        ON entity_records (collection, parent_id);

      CREATE TABLE IF NOT EXISTS singleton_configs (
        key TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS admin_credentials (
        admin_id TEXT PRIMARY KEY,
        password_hash TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS admin_sessions (
        token_hash TEXT PRIMARY KEY,
        admin_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor TEXT NOT NULL,
        actor_id TEXT,
        system TEXT NOT NULL,
        action TEXT NOT NULL,
        target TEXT NOT NULL,
        details TEXT,
        timestamp TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_audit_timestamp
        ON audit_logs (timestamp DESC);

      CREATE TABLE IF NOT EXISTS user_sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS community_likes (
        post_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (post_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS community_comments (
        id TEXT PRIMARY KEY,
        post_id TEXT NOT NULL,
        parent_comment_id TEXT,
        author_type TEXT NOT NULL,
        author_id TEXT NOT NULL,
        author_name TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_comments_post
        ON community_comments (post_id, created_at ASC);

      CREATE TABLE IF NOT EXISTS user_recently_viewed (
        user_id TEXT NOT NULL,
        merchant_id TEXT NOT NULL,
        viewed_at TEXT NOT NULL,
        PRIMARY KEY (user_id, merchant_id)
      );

      CREATE TABLE IF NOT EXISTS user_checkins (
        user_id TEXT NOT NULL,
        checkin_date TEXT NOT NULL,
        points_awarded INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (user_id, checkin_date)
      );

      CREATE TABLE IF NOT EXISTS user_preferences (
        user_id TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
  }

  private countCollection(collection: string): number {
    const row = this.db
      .prepare('SELECT COUNT(*) as cnt FROM entity_records WHERE collection = ?')
      .get(collection) as { cnt: number };
    return row?.cnt ?? 0;
  }

  public listCollection<T>(collection: string): T[] {
    const rows = this.db
      .prepare('SELECT payload FROM entity_records WHERE collection = ? ORDER BY sort_order ASC, rowid ASC')
      .all(collection) as { payload: string }[];
    return rows.map((r) => JSON.parse(r.payload) as T);
  }

  public getEntity<T>(collection: string, id: string): T | null {
    const row = this.db
      .prepare('SELECT payload FROM entity_records WHERE collection = ? AND id = ?')
      .get(collection, id) as { payload: string } | undefined;
    return row ? (JSON.parse(row.payload) as T) : null;
  }

  public upsertEntity<T extends { id: string }>(
    collection: string,
    record: T,
    opts?: { sortOrder?: number; status?: string; parentId?: string | null }
  ): T {
    const sortOrder = opts?.sortOrder ?? Number((record as Record<string, unknown>).displayOrder ?? 0);
    const status = opts?.status ?? String((record as Record<string, unknown>).status ?? 'active');
    const parentId =
      opts?.parentId !== undefined
        ? opts.parentId
        : ((record as Record<string, unknown>).parentCategoryId as string | undefined) ??
          ((record as Record<string, unknown>).merchantId as string | undefined) ??
          null;
    this.db
      .prepare(
        `INSERT INTO entity_records (collection, id, sort_order, status, parent_id, payload, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(collection, id) DO UPDATE SET
           sort_order = excluded.sort_order,
           status = excluded.status,
           parent_id = excluded.parent_id,
           payload = excluded.payload,
           updated_at = excluded.updated_at`
      )
      .run(collection, record.id, sortOrder, status, parentId, JSON.stringify(record), nowTimestamp());
    return record;
  }

  public deleteEntity(collection: string, id: string): boolean {
    const res = this.db
      .prepare('DELETE FROM entity_records WHERE collection = ? AND id = ?')
      .run(collection, id);
    return Number(res.changes) > 0;
  }

  public getSingleton<T>(key: string, fallback: T): T {
    const row = this.db
      .prepare('SELECT payload FROM singleton_configs WHERE key = ?')
      .get(key) as { payload: string } | undefined;
    return row ? (JSON.parse(row.payload) as T) : fallback;
  }

  public setSingleton<T>(key: string, value: T): T {
    this.db
      .prepare(
        `INSERT INTO singleton_configs (key, payload, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`
      )
      .run(key, JSON.stringify(value), nowTimestamp());
    return value;
  }

  public appendAuditLog(entry: Omit<AuditLog, 'id' | 'timestamp'> & { id?: string; timestamp?: string }): AuditLog {
    const full: AuditLog = {
      id: entry.id || generateId('log'),
      actor: entry.actor,
      actorId: entry.actorId,
      system: entry.system,
      action: entry.action,
      target: entry.target,
      details: entry.details,
      timestamp: entry.timestamp || nowTimestamp(),
    };
    this.db
      .prepare(
        `INSERT OR REPLACE INTO audit_logs (id, actor, actor_id, system, action, target, details, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        full.id,
        full.actor,
        full.actorId ?? null,
        full.system,
        full.action,
        full.target,
        full.details ?? null,
        full.timestamp
      );
    return full;
  }

  public listAuditLogs(limit = 200): AuditLog[] {
    const rows = this.db
      .prepare(
        `SELECT id, actor, actor_id as actorId, system, action, target, details, timestamp
         FROM audit_logs ORDER BY timestamp DESC, rowid DESC LIMIT ?`
      )
      .all(limit) as Array<{
      id: string;
      actor: string;
      actorId: string | null;
      system: AuditLog['system'];
      action: string;
      target: string;
      details: string | null;
      timestamp: string;
    }>;
    return rows.map((r) => ({
      id: r.id,
      actor: r.actor,
      actorId: r.actorId ?? undefined,
      system: r.system,
      action: r.action,
      target: r.target,
      details: r.details ?? undefined,
      timestamp: r.timestamp,
    }));
  }

  private seedIfEmpty(): void {
    const seedRow = this.db.prepare("SELECT value FROM meta WHERE key = 'seed_version'").get() as
      | { value: string }
      | undefined;

    if (seedRow?.value === 'v2') {
      return;
    }

    const s = INITIAL_TOPGO_STATE;

    const seedList = <T extends { id: string }>(
      collection: string,
      items: T[],
      mapOpts?: (item: T, idx: number) => { sortOrder?: number; status?: string; parentId?: string | null }
    ) => {
      if (this.countCollection(collection) > 0) return;
      items.forEach((item, idx) => {
        this.upsertEntity(collection, item, mapOpts ? mapOpts(item, idx) : { sortOrder: idx + 1 });
      });
    };

    seedList('categories', s.categories, (c) => ({ sortOrder: c.displayOrder, status: c.status }));
    seedList('subcategories', s.subcategories, (c) => ({
      sortOrder: c.displayOrder,
      status: c.status,
      parentId: c.parentCategoryId,
    }));
    seedList('productCategories', s.productCategories, (c) => ({ sortOrder: c.displayOrder, status: c.status }));
    seedList('productSubcategories', s.productSubcategories, (c) => ({
      sortOrder: c.displayOrder,
      status: c.status,
      parentId: c.parentCategoryId,
    }));
    seedList('shopProductMappings', s.shopProductMappings, (m, idx) => ({
      sortOrder: idx + 1,
      status: m.status,
      parentId: m.shopCategoryId,
    }));
    seedList('products', s.products, (p, idx) => ({
      sortOrder: idx + 1,
      status: p.status,
      parentId: p.merchantId,
    }));
    seedList('merchantTags', s.merchantTags, (t) => ({ sortOrder: t.displayOrder, status: t.status }));
    seedList('reviewTags', syncReviewTagMentionCounts(s.reviews, s.reviewTags), (t, idx) => ({
      sortOrder: idx + 1,
      status: t.status,
    }));
    seedList(
      'paymentMethods',
      s.paymentMethods.map((pm) => ({
        ...pm,
        labels: pm.labels ?? { en: pm.name, zh: pm.name, km: pm.name },
      })),
      (pm) => ({ sortOrder: pm.displayOrder, status: pm.status })
    );
    seedList(
      'filters',
      s.filters.map((f) => ({ ...f, searchContext: f.searchContext ?? 'both' })),
      (f) => ({ sortOrder: f.displayOrder, status: f.status })
    );
    seedList('sortingOptions', s.sortingOptions, (o) => ({ sortOrder: o.displayOrder, status: o.status }));
    seedList(
      'merchants',
      s.merchants.map((m) => ({ ...m, verified: m.status === 'active' })),
      (m, idx) => ({ sortOrder: idx + 1, status: m.status, parentId: m.mainCategoryId })
    );
    seedList('menuItems', s.menuItems, (m, idx) => ({
      sortOrder: idx + 1,
      status: m.status,
      parentId: m.merchantId,
    }));

    // Enrich existing seeded deals with workflowStatus + add 1 pending approval deal for moderation queue
    const seededDeals: GroupDeal[] = [
      ...s.groupDeals.map((d) => ({
        ...d,
        dealType: d.dealType ?? ('group_buy' as const),
        claimLimitPerUser: d.claimLimitPerUser ?? 2,
        redemptionRules: d.redemptionRules ?? 'Present digital voucher QR at store counter before expiration.',
        workflowStatus: (d.status === 'active' ? 'published' : 'suspended') as DealWorkflowStatus,
        reviewedBy: d.status === 'active' ? 'Ram' : undefined,
        reviewedAt: d.status === 'active' ? '2026-11-20 10:00' : undefined,
        statusHistory: [
          { status: 'pending_approval', actor: 'Merchant Submission', timestamp: '2026-11-19 15:00' },
          {
            status: d.status === 'active' ? 'published' : 'suspended',
            actor: 'Ram',
            timestamp: '2026-11-20 10:00',
          },
        ],
      })),
      {
        id: 'deal_pending_brown',
        merchantId: 'm_brown',
        title: 'Weekday Morning Espresso & Croissant Coupon',
        description: 'Merchant-submitted weekday breakfast coupon awaiting Platform Admin approval before going live.',
        dealType: 'coupon',
        originalPrice: 8.5,
        dealPrice: 5.5,
        stock: 80,
        soldCount: 0,
        claimLimitPerUser: 1,
        redemptionRules: 'Valid Mon–Fri 07:00–11:00 at BKK1 Roastery.',
        validFrom: '2026-11-25',
        validTo: '2027-03-31',
        status: 'inactive',
        workflowStatus: 'pending_approval',
        statusHistory: [
          { status: 'draft', actor: 'Brown Coffee Roastery', timestamp: '2026-11-29 08:40' },
          { status: 'pending_approval', actor: 'Brown Coffee Roastery', timestamp: '2026-11-29 08:45' },
        ],
        image: IMG.roastery,
      },
    ];
    seedList('groupDeals', seededDeals, (d, idx) => ({
      sortOrder: idx + 1,
      status: d.workflowStatus ?? d.status,
      parentId: d.merchantId,
    }));

    seedList('vouchers', s.vouchers, (v, idx) => ({ sortOrder: idx + 1, status: v.status, parentId: v.merchantId }));
    seedList(
      'bookings',
      s.bookings.map((b) => ({ ...b, disputeStatus: b.disputeStatus ?? 'none' })),
      (b, idx) => ({ sortOrder: idx + 1, status: b.status, parentId: b.merchantId })
    );
    seedList('reviews', s.reviews, (r, idx) => ({ sortOrder: idx + 1, status: r.status, parentId: r.merchantId }));
    seedList('communityPosts', s.communityPosts, (p, idx) => ({
      sortOrder: idx + 1,
      status: p.status,
      parentId: p.merchantId ?? p.authorId,
    }));
    seedList('communityReports', s.communityReports, (r, idx) => ({
      sortOrder: idx + 1,
      status: r.status,
      parentId: r.postId,
    }));
    seedList('banners', s.banners, (b) => ({ sortOrder: b.displayOrder, status: b.status }));
    seedList('featuredShops', s.featuredShops, (f) => ({
      sortOrder: f.displayPosition,
      status: f.status,
      parentId: f.merchantId,
    }));

    const enrichedSections: HomepageSectionConfig[] = [
      {
        id: 'banners',
        title: { en: 'Promotional Banners', zh: '首页轮播海报', km: 'បដាផ្សព្វផ្សាយ' },
        sectionType: 'carousel',
        dataSource: 'homepage_banners',
        selectionRules: 'Active banners within start/end schedule ordered by displayOrder',
        locationRequired: false,
        displayLimit: 5,
        displayOrder: 1,
        visible: true,
      },
      {
        id: 'categories',
        title: { en: 'Shop Categories', zh: '商家分类', km: 'ប្រភេទហាង' },
        sectionType: 'category_grid',
        dataSource: 'shop_categories',
        selectionRules: 'Active categories with showOnHomepage enabled',
        locationRequired: false,
        displayLimit: 8,
        displayOrder: 2,
        visible: true,
      },
      {
        id: 'top_rated',
        title: { en: 'Top Rated This Week', zh: '本周高分精选', km: 'ពេញនិយមពិន្ទុខ្ពស់ប្រចាំសប្តាហ៍' },
        sectionType: 'shop_ranking',
        dataSource: 'real_reviews',
        selectionRules: 'Active shops ranked by verified review rating & review volume',
        locationRequired: false,
        displayLimit: 6,
        displayOrder: 3,
        visible: true,
      },
      {
        id: 'top_value',
        title: { en: 'Top Value · Under $10', zh: '高性价比 · $10以下', km: 'តម្លៃសមរម្យ ក្រោម $10' },
        sectionType: 'value_filter',
        dataSource: 'shop_prices',
        selectionRules: 'Active shops with real avgPriceUsd <= configured threshold',
        locationRequired: false,
        displayLimit: 6,
        priceThresholdUsd: 10,
        displayOrder: 4,
        visible: true,
      },
      {
        id: 'most_popular',
        title: { en: 'Most Popular This Week', zh: '本周最受欢迎', km: 'ពេញនិយមបំផុតប្រចាំសប្តាហ៍' },
        sectionType: 'shop_ranking',
        dataSource: 'platform_activity',
        selectionRules: 'Active shops ranked by views, favorites, bookings, and popularityScore',
        locationRequired: false,
        displayLimit: 6,
        displayOrder: 5,
        visible: true,
      },
      {
        id: 'group_deals',
        title: { en: 'Best Deals Near You', zh: '附近超值团购', km: 'ការបញ្ចុះតម្លៃល្អបំផុតជិតអ្នក' },
        sectionType: 'deal_feed',
        dataSource: 'approved_merchant_deals',
        selectionRules: 'Only Platform-approved & valid deals from active merchants',
        locationRequired: true,
        displayLimit: 8,
        displayOrder: 6,
        visible: true,
      },
      {
        id: 'open_near_you',
        title: { en: 'Open Near You', zh: '附近营业中', km: 'កំពុងបើកជិតអ្នក' },
        sectionType: 'nearby_feed',
        dataSource: 'live_shop_hours_location',
        selectionRules: 'Active shops currently open within default 2 km radius (user adjustable)',
        locationRequired: true,
        displayLimit: 8,
        displayOrder: 7,
        visible: true,
      },
      {
        id: 'featured',
        title: { en: 'Featured Shops', zh: '精选推荐商家', km: 'ហាងពិសេស' },
        sectionType: 'featured_curated',
        dataSource: 'featured_shops',
        selectionRules: 'Manually curated active shops within campaign period',
        locationRequired: false,
        displayLimit: 6,
        displayOrder: 8,
        visible: true,
      },
      {
        id: 'nearby',
        title: { en: 'Nearby Shops', zh: '附近好店', km: 'ហាងនៅជិតអ្នក' },
        sectionType: 'nearby_feed',
        dataSource: 'shop_coordinates',
        selectionRules: 'Active shops sorted by distance using manual_gps location & 2 km default radius',
        locationRequired: true,
        displayLimit: 8,
        displayOrder: 9,
        visible: true,
      },
      {
        id: 'recommended',
        title: { en: 'Recommended For You', zh: '猜你喜欢', km: 'ណែនាំសម្រាប់អ្នក' },
        sectionType: 'recommendation',
        dataSource: 'recommendation_engine',
        selectionRules: 'Manual pins + automatic real-data weighted ranking',
        locationRequired: false,
        displayLimit: 6,
        displayOrder: 10,
        visible: true,
      },
    ];
    seedList('homepageSections', enrichedSections, (sec) => ({
      sortOrder: sec.displayOrder,
      status: sec.visible ? 'active' : 'inactive',
    }));

    seedList(
      'users',
      s.users.map((u) => ({
        ...u,
        membershipLevelId: u.membershipLevelId ?? 'tier_member',
        pointsBalance: u.pointsBalance ?? 0,
      })),
      (u, idx) => ({ sortOrder: idx + 1, status: u.status })
    );
    seedList('notifications', s.notifications, (n, idx) => ({ sortOrder: idx + 1, status: n.read ? 'read' : 'unread' }));
    seedList('notificationTemplates', s.notificationTemplates, (t, idx) => ({ sortOrder: idx + 1, status: t.status }));
    seedList('notificationDispatches', s.notificationDispatches, (d, idx) => ({
      sortOrder: idx + 1,
      status: d.deliveryStatus,
    }));
    seedList('membershipLevels', s.membershipLevels, (l) => ({ sortOrder: l.displayOrder, status: l.status }));
    seedList('pointsRules', s.pointsRules, (r, idx) => ({ sortOrder: idx + 1, status: r.status }));
    seedList('pointsTransactions', s.pointsTransactions, (t, idx) => ({ sortOrder: idx + 1, status: t.type }));
    seedList('rewardsCatalog', s.rewardsCatalog, (r, idx) => ({ sortOrder: idx + 1, status: r.status }));
    seedList('referralRecords', s.referralRecords, (r, idx) => ({ sortOrder: idx + 1, status: r.status }));
    seedList('transactions', s.transactions, (t, idx) => ({ sortOrder: idx + 1, status: t.status, parentId: t.merchantId }));
    seedList('settlements', s.settlements, (st, idx) => ({ sortOrder: idx + 1, status: st.status, parentId: st.merchantId }));
    seedList('refunds', s.refunds, (rf, idx) => ({ sortOrder: idx + 1, status: rf.status, parentId: rf.merchantId }));
    seedList('promotions', s.promotions, (p, idx) => ({ sortOrder: idx + 1, status: p.status }));
    seedList('campaigns', s.campaigns, (c, idx) => ({ sortOrder: idx + 1, status: c.status }));
    seedList('adminAccounts', s.adminAccounts, (a, idx) => ({ sortOrder: idx + 1, status: a.status, parentId: a.roleId }));
    seedList('roles', s.roles, (r, idx) => ({ sortOrder: idx + 1, status: 'active' }));
    seedList('merchantStaff', s.merchantStaff, (st, idx) => ({ sortOrder: idx + 1, status: st.status, parentId: st.merchantId }));

    if (!this.db.prepare("SELECT key FROM singleton_configs WHERE key = 'recommendationSettings'").get()) {
      this.setSingleton('recommendationSettings', s.recommendationSettings);
    }
    if (!this.db.prepare("SELECT key FROM singleton_configs WHERE key = 'platformSettings'").get()) {
      this.setSingleton('platformSettings', s.platformSettings);
    }
    if (!this.db.prepare("SELECT key FROM singleton_configs WHERE key = 'dailyCheckinConfig'").get()) {
      this.setSingleton('dailyCheckinConfig', s.dailyCheckinConfig);
    }
    if (!this.db.prepare("SELECT key FROM singleton_configs WHERE key = 'referralConfig'").get()) {
      this.setSingleton('referralConfig', s.referralConfig);
    }

    const auditCnt = (this.db.prepare('SELECT COUNT(*) as cnt FROM audit_logs').get() as { cnt: number }).cnt;
    if (auditCnt === 0) {
      for (const log of s.auditLogs) {
        this.appendAuditLog(log);
      }
    }

    this.db
      .prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('seed_version', 'v2')")
      .run();
  }

  public getFullState(): TopGoState {
    const reviews = this.listCollection<Review>('reviews');
    const reviewTags = syncReviewTagMentionCounts(reviews, this.listCollection<ReviewTag>('reviewTags'));
    const merchants = this.listCollection<Merchant>('merchants');
    const merchantMap = new Map(merchants.map((m) => [m.id, m]));
    const today = todayIso();

    // Ensure groupDeals.status accurately reflects approval + validity + active merchant rule
    const groupDeals = this.listCollection<GroupDeal>('groupDeals').map((d) => ({
      ...d,
      status: (isDealLiveForUsers(d, merchantMap.get(d.merchantId), today) ? 'active' : 'inactive') as ActiveStatus,
    }));

    return {
      categories: this.listCollection<ShopCategory>('categories'),
      subcategories: this.listCollection<ShopSubcategory>('subcategories'),
      productCategories: this.listCollection<ProductCategory>('productCategories'),
      productSubcategories: this.listCollection<ProductSubcategory>('productSubcategories'),
      shopProductMappings: this.listCollection<ShopProductCategoryMapping>('shopProductMappings'),
      products: this.listCollection<Product>('products'),
      merchantTags: this.listCollection<MerchantTag>('merchantTags'),
      reviewTags,
      paymentMethods: this.listCollection<PaymentMethod>('paymentMethods'),
      filters: this.listCollection<FilterConfig>('filters'),
      sortingOptions: this.listCollection<SortingConfig>('sortingOptions'),
      merchants,
      menuItems: this.listCollection<MenuItem>('menuItems'),
      groupDeals,
      vouchers: this.listCollection<Voucher>('vouchers'),
      bookings: this.listCollection<Booking>('bookings'),
      reviews,
      communityPosts: this.listCollection<CommunityPost>('communityPosts'),
      communityReports: this.listCollection<CommunityReport>('communityReports'),
      banners: this.listCollection<HomepageBanner>('banners'),
      featuredShops: this.listCollection<FeaturedShop>('featuredShops'),
      recommendationSettings: this.getSingleton<RecommendationSettings>(
        'recommendationSettings',
        INITIAL_TOPGO_STATE.recommendationSettings
      ),
      homepageSections: this.listCollection<HomepageSectionConfig>('homepageSections'),
      users: this.listCollection<UserAccount>('users'),
      currentUserId: INITIAL_TOPGO_STATE.currentUserId,
      notifications: this.listCollection<UserNotification>('notifications'),
      notificationTemplates: this.listCollection<NotificationTemplate>('notificationTemplates'),
      notificationDispatches: this.listCollection<PlatformNotificationDispatch>('notificationDispatches'),
      membershipLevels: this.listCollection<MembershipLevel>('membershipLevels'),
      pointsRules: this.listCollection<PointsRule>('pointsRules'),
      pointsTransactions: this.listCollection<PointsTransaction>('pointsTransactions'),
      dailyCheckinConfig: this.getSingleton<DailyCheckinConfig>(
        'dailyCheckinConfig',
        INITIAL_TOPGO_STATE.dailyCheckinConfig
      ),
      rewardsCatalog: this.listCollection<RewardItem>('rewardsCatalog'),
      referralConfig: this.getSingleton<ReferralConfig>('referralConfig', INITIAL_TOPGO_STATE.referralConfig),
      referralRecords: this.listCollection<ReferralRecord>('referralRecords'),
      transactions: this.listCollection<TransactionRecord>('transactions'),
      settlements: this.listCollection<SettlementRecord>('settlements'),
      refunds: this.listCollection<RefundRecord>('refunds'),
      promotions: this.listCollection<MarketingPromotion>('promotions'),
      campaigns: this.listCollection<MarketingCampaign>('campaigns'),
      adminAccounts: this.listCollection<AdminAccount>('adminAccounts'),
      roles: this.listCollection<RolePermission>('roles'),
      auditLogs: this.listAuditLogs(200),
      merchantStaff: this.listCollection<MerchantStaff>('merchantStaff'),
      platformSettings: this.getSingleton<PlatformSettings>(
        'platformSettings',
        INITIAL_TOPGO_STATE.platformSettings
      ),
    };
  }

  public getAllowedShopCategories(): {
    categories: ShopCategory[];
    subcategories: ShopSubcategory[];
  } {
    const categories = this.listCollection<ShopCategory>('categories')
      .filter((c) => c.status === 'active')
      .sort((a, b) => a.displayOrder - b.displayOrder);
    const activeCatIds = new Set(categories.map((c) => c.id));
    const subcategories = this.listCollection<ShopSubcategory>('subcategories')
      .filter((s) => s.status === 'active' && activeCatIds.has(s.parentCategoryId))
      .sort((a, b) => a.displayOrder - b.displayOrder);
    return { categories, subcategories };
  }

  public getAllowedProductCategoriesForShop(shopId: string): {
    shopId: string;
    shopMainCategoryId: string | null;
    productCategories: ProductCategory[];
    productSubcategories: ProductSubcategory[];
  } {
    const merchant = this.getEntity<Merchant>('merchants', shopId);
    if (!merchant) {
      return { shopId, shopMainCategoryId: null, productCategories: [], productSubcategories: [] };
    }
    const mappings = this.listCollection<ShopProductCategoryMapping>('shopProductMappings').filter(
      (m) => m.shopCategoryId === merchant.mainCategoryId && m.status === 'active'
    );
    const allowedMainIds = new Set(mappings.map((m) => m.productCategoryId));
    const productCategories = this.listCollection<ProductCategory>('productCategories')
      .filter((pc) => pc.status === 'active' && allowedMainIds.has(pc.id))
      .sort((a, b) => a.displayOrder - b.displayOrder);
    const activeAllowedIds = new Set(productCategories.map((pc) => pc.id));
    const productSubcategories = this.listCollection<ProductSubcategory>('productSubcategories')
      .filter((ps) => ps.status === 'active' && activeAllowedIds.has(ps.parentCategoryId))
      .sort((a, b) => a.displayOrder - b.displayOrder);
    return {
      shopId: merchant.id,
      shopMainCategoryId: merchant.mainCategoryId,
      productCategories,
      productSubcategories,
    };
  }

  public getPublicAppDeals(): GroupDeal[] {
    const merchants = this.listCollection<Merchant>('merchants');
    const merchantMap = new Map(merchants.map((m) => [m.id, m]));
    const today = todayIso();
    return this.listCollection<GroupDeal>('groupDeals')
      .filter((d) => isDealLiveForUsers(d, merchantMap.get(d.merchantId), today))
      .map((d) => ({ ...d, status: 'active' as ActiveStatus }));
  }

  public getPublicAppConfig() {
    const settings = this.getSingleton<PlatformSettings>('platformSettings', INITIAL_TOPGO_STATE.platformSettings);
    const searchConfig = settings.searchConfig ?? {
      defaultNearbyRadiusKm: 2,
      minNearbyRadiusKm: 0.5,
      maxNearbyRadiusKm: 25,
      userAdjustableDistance: true,
      locationMode: 'manual_gps' as const,
      userCommunityModerationMode: 'pending_decision' as const,
      topValuePriceThresholdUsd: 10,
    };
    return {
      platformName: settings.platformName,
      defaultCity: settings.defaultCity,
      enabledLanguages: settings.enabledLanguages,
      locations: settings.locations.filter((l) => l.status === 'active'),
      maintenanceMode: settings.maintenanceMode,
      searchConfig,
      appConfig: settings.appConfig,
      homepageSections: this.listCollection<HomepageSectionConfig>('homepageSections')
        .filter((s) => s.visible)
        .sort((a, b) => a.displayOrder - b.displayOrder),
      filters: this.listCollection<FilterConfig>('filters')
        .filter((f) => f.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
      sortingOptions: this.listCollection<SortingConfig>('sortingOptions')
        .filter((o) => o.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
      paymentMethods: this.listCollection<PaymentMethod>('paymentMethods')
        .filter((p) => p.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
      membershipLevels: this.listCollection<MembershipLevel>('membershipLevels')
        .filter((l) => l.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
      pointsRules: this.listCollection<PointsRule>('pointsRules').filter((r) => r.status === 'active'),
      rewardsCatalog: this.listCollection<RewardItem>('rewardsCatalog'),
      dailyCheckinConfig: this.getSingleton<DailyCheckinConfig>(
        'dailyCheckinConfig',
        INITIAL_TOPGO_STATE.dailyCheckinConfig
      ),
      referralConfig: this.getSingleton<ReferralConfig>('referralConfig', INITIAL_TOPGO_STATE.referralConfig),
    };
  }

  public isPostLikedByUser(postId: string, userId: string): boolean {
    const row = this.db
      .prepare('SELECT 1 FROM community_likes WHERE post_id = ? AND user_id = ?')
      .get(postId, userId);
    return Boolean(row);
  }

  public listLikedPostIdsForUser(userId: string): Set<string> {
    const rows = this.db
      .prepare('SELECT post_id FROM community_likes WHERE user_id = ?')
      .all(userId) as { post_id: string }[];
    return new Set(rows.map((r) => r.post_id));
  }

  public togglePostLike(postId: string, userId: string): { post: CommunityPost; liked: boolean } {
    this.db.exec('BEGIN');
    try {
      const post = this.getEntity<CommunityPost>('communityPosts', postId);
      if (!post) throw new Error('Community post not found');
      const existing = this.db
        .prepare('SELECT 1 FROM community_likes WHERE post_id = ? AND user_id = ?')
        .get(postId, userId);
      let liked: boolean;
      let nextLikes: number;
      if (existing) {
        this.db.prepare('DELETE FROM community_likes WHERE post_id = ? AND user_id = ?').run(postId, userId);
        liked = false;
        nextLikes = Math.max(0, post.likesCount - 1);
      } else {
        this.db
          .prepare('INSERT INTO community_likes (post_id, user_id, created_at) VALUES (?, ?, ?)')
          .run(postId, userId, nowTimestamp());
        liked = true;
        nextLikes = post.likesCount + 1;
      }
      const updated: CommunityPost = { ...post, likesCount: nextLikes, likedByCurrentUser: liked };
      this.upsertEntity('communityPosts', updated, {
        status: updated.status,
        parentId: updated.merchantId ?? updated.authorId,
      });
      this.db.exec('COMMIT');
      return { post: updated, liked };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  public listPostComments(postId: string): CommunityComment[] {
    const rows = this.db
      .prepare(
        `SELECT id, post_id as postId, parent_comment_id as parentCommentId, author_type as authorType,
                author_id as authorId, author_name as authorName, content, created_at as createdAt
         FROM community_comments WHERE post_id = ? ORDER BY rowid ASC`
      )
      .all(postId) as Array<{
      id: string;
      postId: string;
      parentCommentId: string | null;
      authorType: 'user' | 'merchant';
      authorId: string;
      authorName: string;
      content: string;
      createdAt: string;
    }>;
    return rows.map((r) => ({
      id: r.id,
      postId: r.postId,
      parentCommentId: r.parentCommentId ?? undefined,
      authorType: r.authorType,
      authorId: r.authorId,
      authorName: r.authorName,
      content: r.content,
      createdAt: r.createdAt,
    }));
  }

  public addPostComment(params: {
    postId: string;
    parentCommentId?: string;
    authorType: 'user' | 'merchant';
    authorId: string;
    authorName: string;
    content: string;
  }): { comment: CommunityComment; post: CommunityPost } {
    this.db.exec('BEGIN');
    try {
      const post = this.getEntity<CommunityPost>('communityPosts', params.postId);
      if (!post) throw new Error('Community post not found');
      if (params.parentCommentId) {
        const parent = this.db
          .prepare('SELECT id FROM community_comments WHERE id = ? AND post_id = ?')
          .get(params.parentCommentId, params.postId);
        if (!parent) throw new Error('Parent comment not found on this post');
      }
      const comment: CommunityComment = {
        id: generateId('ccmt'),
        postId: params.postId,
        parentCommentId: params.parentCommentId,
        authorType: params.authorType,
        authorId: params.authorId,
        authorName: params.authorName,
        content: params.content.trim(),
        createdAt: nowTimestamp(),
      };
      this.db
        .prepare(
          `INSERT INTO community_comments (id, post_id, parent_comment_id, author_type, author_id, author_name, content, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          comment.id,
          comment.postId,
          comment.parentCommentId ?? null,
          comment.authorType,
          comment.authorId,
          comment.authorName,
          comment.content,
          comment.createdAt
        );
      const updatedPost: CommunityPost = { ...post, commentsCount: post.commentsCount + 1 };
      this.upsertEntity('communityPosts', updatedPost, {
        status: updatedPost.status,
        parentId: updatedPost.merchantId ?? updatedPost.authorId,
      });
      this.db.exec('COMMIT');
      return { comment, post: updatedPost };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  public getUserPreferences(userId: string): UserPreferences {
    const defaults: UserPreferences = {
      bookingUpdates: true,
      dealUpdates: true,
      communityUpdates: true,
      platformAnnouncements: true,
      profileVisibility: 'public',
      showSavedInProfile: true,
      showActivityStats: true,
      fontPreference: 'default',
    };
    const row = this.db
      .prepare('SELECT payload FROM user_preferences WHERE user_id = ?')
      .get(userId) as { payload: string } | undefined;
    return row ? { ...defaults, ...(JSON.parse(row.payload) as Partial<UserPreferences>) } : defaults;
  }

  public setUserPreferences(userId: string, updates: Partial<UserPreferences>): UserPreferences {
    const next = { ...this.getUserPreferences(userId), ...updates };
    this.db
      .prepare(
        `INSERT INTO user_preferences (user_id, payload, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`
      )
      .run(userId, JSON.stringify(next), nowTimestamp());
    return next;
  }

  public recordRecentlyViewed(userId: string, merchantId: string): UserRecentlyViewedItem[] {
    this.db
      .prepare(
        `INSERT INTO user_recently_viewed (user_id, merchant_id, viewed_at) VALUES (?, ?, ?)
         ON CONFLICT(user_id, merchant_id) DO UPDATE SET viewed_at = excluded.viewed_at`
      )
      .run(userId, merchantId, nowTimestamp());
    return this.listRecentlyViewed(userId);
  }

  public listRecentlyViewed(userId: string): UserRecentlyViewedItem[] {
    const rows = this.db
      .prepare(
        `SELECT merchant_id, viewed_at
         FROM user_recently_viewed WHERE user_id = ? ORDER BY viewed_at DESC LIMIT 20`
      )
      .all(userId) as Array<{ merchant_id: string; viewed_at: string }>;
    return rows.map((r) => ({ merchantId: r.merchant_id, viewedAt: r.viewed_at }));
  }

  public listUserCheckinDates(userId: string): string[] {
    const rows = this.db
      .prepare('SELECT checkin_date FROM user_checkins WHERE user_id = ? ORDER BY checkin_date DESC')
      .all(userId) as { checkin_date: string }[];
    return rows.map((r) => r.checkin_date);
  }

  public adjustUserPoints(
    userId: string,
    delta: number,
    reason: string,
    actor: { id: string; name: string }
  ): { user: UserAccount; transaction: PointsTransaction } {
    this.db.exec('BEGIN');
    try {
      const user = this.getEntity<UserAccount>('users', userId);
      if (!user) throw new Error('User not found');
      const current = user.pointsBalance ?? 0;
      const nextBalance = Math.max(0, current + delta);
      const updatedUser: UserAccount = { ...user, pointsBalance: nextBalance };
      this.upsertEntity('users', updatedUser, { status: updatedUser.status });

      const tx: PointsTransaction = {
        id: generateId('ptx'),
        userId: user.id,
        userName: user.name,
        type: 'manual_adjustment',
        delta,
        balanceAfter: nextBalance,
        reason,
        actor: actor.name,
        createdAt: nowTimestamp(),
      };
      this.upsertEntity('pointsTransactions', tx, { status: tx.type, parentId: user.id });

      this.appendAuditLog({
        actor: actor.name,
        actorId: actor.id,
        system: 'Platform CMS',
        action: 'Points Adjustment',
        target: `${user.name} (${delta >= 0 ? `+${delta}` : delta} pts -> ${nextBalance} pts)`,
        details: JSON.stringify({ userId, delta, balanceAfter: nextBalance, reason }),
      });

      this.db.exec('COMMIT');
      return { user: updatedUser, transaction: tx };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  public processRefundDecision(
    refundId: string,
    decision: 'approved' | 'rejected',
    actor: { id: string; name: string }
  ): RefundRecord {
    this.db.exec('BEGIN');
    try {
      const refund = this.getEntity<RefundRecord>('refunds', refundId);
      if (!refund) throw new Error('Refund record not found');
      const updatedRefund: RefundRecord = { ...refund, status: decision };
      this.upsertEntity('refunds', updatedRefund, { status: decision, parentId: refund.merchantId });

      if (decision === 'approved') {
        const tx = this.getEntity<TransactionRecord>('transactions', refund.transactionId);
        if (tx) {
          const updatedTx: TransactionRecord = { ...tx, status: 'refunded' };
          this.upsertEntity('transactions', updatedTx, { status: 'refunded', parentId: tx.merchantId });
          // Void matching voucher if reference matches voucher code
          const vouchers = this.listCollection<Voucher>('vouchers');
          const matchedVoucher = vouchers.find(
            (v) => v.code === tx.reference || (v.userId === tx.userId && v.merchantId === tx.merchantId && v.pricePaid === tx.amount && v.status === 'active')
          );
          if (matchedVoucher) {
            this.upsertEntity(
              'vouchers',
              { ...matchedVoucher, status: 'voided' as const },
              { status: 'voided', parentId: matchedVoucher.merchantId }
            );
          }
        }
      }

      this.appendAuditLog({
        actor: actor.name,
        actorId: actor.id,
        system: 'Platform CMS',
        action: decision === 'approved' ? 'Approved Refund' : 'Rejected Refund',
        target: `Refund #${refund.id} ($${refund.amount.toFixed(2)})`,
        details: JSON.stringify({ refundId, transactionId: refund.transactionId, decision }),
      });

      this.db.exec('COMMIT');
      return updatedRefund;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }
}

let singletonDb: TopGoDatabase | null = null;

export function getDb(): TopGoDatabase {
  if (!singletonDb) {
    singletonDb = new TopGoDatabase();
  }
  return singletonDb;
}
