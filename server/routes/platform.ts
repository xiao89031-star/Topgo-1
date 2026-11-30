import express from 'express';
import {
  checkCategoryDeletionGuard,
  checkSubcategoryDeletionGuard,
  syncReviewTagMentionCounts,
  validateSubcategoryName,
} from '../../src/logic/topgoEngine';
import type {
  ActiveStatus,
  AdminAccount,
  Booking,
  CommunityPost,
  CommunityPostStatus,
  CommunityReport,
  DailyCheckinConfig,
  DealWorkflowStatus,
  FeaturedShop,
  FilterConfig,
  GroupDeal,
  HomepageBanner,
  HomepageSectionConfig,
  MembershipLevel,
  Merchant,
  MerchantPhoto,
  MerchantTag,
  NotificationTemplate,
  PaymentMethod,
  PlatformNotificationDispatch,
  PlatformSettings,
  PointsRule,
  PointsTransaction,
  Product,
  ProductCategory,
  ProductStatus,
  ProductSubcategory,
  RecommendationSettings,
  ReferralConfig,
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
  TransactionRecord,
  UserAccount,
  Voucher,
} from '../../src/types/topgo';
import {
  type AuthedRequest,
  createAdminSession,
  createAuthMiddleware,
  hasAnyClaimedAdminPassword,
  isEnvPasscodeConfigured,
  resolveAdminFromToken,
  revokeAdminSession,
  sanitizeUserForAdmin,
  setAdminPassword,
  verifyAdminCredentials,
} from '../auth';
import {
  TopGoDatabase,
  generateId,
  isDealLiveForUsers,
  isValidUrlOrDataImage,
  nowTimestamp,
  todayIso,
} from '../db';
import { ALL_PERMISSION_KEYS, PERMISSION_CATALOG } from '../permissions';

function swapOrder<T extends { id: string }>(
  items: T[],
  id: string,
  direction: 'up' | 'down',
  orderField: keyof T
): T[] {
  const sorted = [...items].sort((a, b) => Number(a[orderField]) - Number(b[orderField]));
  const idx = sorted.findIndex((i) => i.id === id);
  if (idx === -1) return items;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= sorted.length) return items;
  const current = sorted[idx];
  const neighbor = sorted[swapIdx];
  const curVal = current[orderField];
  const neiVal = neighbor[orderField];
  return items.map((item) => {
    if (item.id === current.id) return { ...item, [orderField]: neiVal };
    if (item.id === neighbor.id) return { ...item, [orderField]: curVal };
    return item;
  });
}

export function createApiRouter(db: TopGoDatabase): express.Router {
  const router = express.Router();
  const { requireAdminAuth, requirePermission } = createAuthMiddleware(db);

  // =========================================================================
  // 1. ADMIN AUTHENTICATION & FIRST-RUN CLAIM
  // =========================================================================

  router.get('/auth/status', (_req, res) => {
    const envPasscode = isEnvPasscodeConfigured();
    const claimed = hasAnyClaimedAdminPassword(db);
    const admins = db.listCollection<AdminAccount>('adminAccounts');
    const superAdmin = admins.find((a) => a.roleId === 'role_super' && a.status === 'active');
    res.json({
      requiresInitialSetup: !envPasscode && !claimed,
      envPasscodeConfigured: envPasscode,
      superAdminEmail: superAdmin?.email ?? 'vannak@topgo.app',
      availableAdminEmails: admins
        .filter((a) => a.status === 'active')
        .map((a) => ({
          id: a.id,
          name: a.name,
          email: a.email,
          roleId: a.roleId,
          roleName: db.getEntity<RolePermission>('roles', a.roleId)?.name ?? a.roleId,
        })),
    });
  });

  router.post('/auth/bootstrap', (req, res) => {
    if (isEnvPasscodeConfigured() || hasAnyClaimedAdminPassword(db)) {
      res.status(409).json({ error: 'Initial admin setup is already locked. Please sign in.' });
      return;
    }
    const { email, password } = req.body as { email?: string; password?: string };
    if (!password || password.trim().length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    const admins = db.listCollection<AdminAccount>('adminAccounts');
    const superAdmin =
      (email
        ? admins.find((a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.roleId === 'role_super')
        : null) ?? admins.find((a) => a.roleId === 'role_super' && a.status === 'active');

    if (!superAdmin) {
      res.status(404).json({ error: 'Super Admin account not found.' });
      return;
    }

    setAdminPassword(db, superAdmin.id, password.trim());
    const session = createAdminSession(db, superAdmin.id);
    const admin = resolveAdminFromToken(db, session.token);

    db.appendAuditLog({
      actor: superAdmin.name,
      actorId: superAdmin.id,
      system: 'Platform CMS',
      action: 'Initial Admin Setup Claimed',
      target: superAdmin.email,
    });

    res.status(201).json({ token: session.token, expiresAt: session.expiresAt, admin });
  });

  router.post('/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const account = verifyAdminCredentials(db, email, password);
    if (!account) {
      res.status(401).json({ error: 'Invalid admin email or password, or account suspended.' });
      return;
    }
    const session = createAdminSession(db, account.id);
    const admin = resolveAdminFromToken(db, session.token);

    db.appendAuditLog({
      actor: account.name,
      actorId: account.id,
      system: 'Platform CMS',
      action: 'Admin Signed In',
      target: account.email,
    });

    res.json({ token: session.token, expiresAt: session.expiresAt, admin });
  });

  router.post('/auth/logout', requireAdminAuth, (req: AuthedRequest, res) => {
    const token = req.headers.authorization!.slice(7).trim();
    revokeAdminSession(db, token);
    res.json({ ok: true });
  });

  router.get('/auth/me', requireAdminAuth, (req: AuthedRequest, res) => {
    res.json({ admin: req.admin });
  });

  // =========================================================================
  // 2. SHARED CONSUMER APIS (User App & Merchant CMS)
  // =========================================================================

  router.get('/bootstrap', (_req, res) => {
    const state = db.getFullState();
    // Never expose raw user PII or admin password hashes in public bootstrap
    res.json({ state });
  });

  router.get('/app/config', (_req, res) => {
    res.json(db.getPublicAppConfig());
  });

  router.get('/app/deals', (_req, res) => {
    res.json({ deals: db.getPublicAppDeals() });
  });

  router.get('/app/products', (_req, res) => {
    const activeMerchantIds = new Set(
      db
        .listCollection<Merchant>('merchants')
        .filter((m) => m.status === 'active')
        .map((m) => m.id)
    );
    const products = db
      .listCollection<Product>('products')
      .filter((p) => p.status === 'published' && activeMerchantIds.has(p.merchantId));
    res.json({ products });
  });

  router.get('/app/community', (_req, res) => {
    const activeMerchantIds = new Set(
      db
        .listCollection<Merchant>('merchants')
        .filter((m) => m.status === 'active')
        .map((m) => m.id)
    );
    const posts = db.listCollection<CommunityPost>('communityPosts').filter((p) => {
      if (p.status !== 'published') return false;
      if (p.authorType === 'merchant' && p.merchantId && !activeMerchantIds.has(p.merchantId)) {
        return false;
      }
      return true;
    });
    res.json({ posts });
  });

  router.get('/merchant/shops/:shopId/allowed-categories', (req, res) => {
    const merchant = db.getEntity<Merchant>('merchants', req.params.shopId);
    if (!merchant) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    res.json({ shopId: merchant.id, ...db.getAllowedShopCategories() });
  });

  router.get('/merchant/shops/:shopId/allowed-product-categories', (req, res) => {
    const merchant = db.getEntity<Merchant>('merchants', req.params.shopId);
    if (!merchant) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    res.json(db.getAllowedProductCategoriesForShop(merchant.id));
  });

  // =========================================================================
  // 3. PLATFORM CMS — DASHBOARD (Section 4)
  // =========================================================================

  router.get('/platform/dashboard', requireAdminAuth, requirePermission('dashboard.read'), (_req, res) => {
    const state = db.getFullState();
    const totalUsers = state.users.length;
    const activeUsers = state.users.filter((u) => u.status === 'active').length;
    const totalMerchants = state.merchants.length;
    const activeShops = state.merchants.filter((m) => m.status === 'active').length;
    const pendingMerchants = state.merchants.filter((m) => m.status === 'pending');
    const totalProducts = state.products.length;
    const pendingProducts = state.products.filter((p) => p.status === 'pending_review');
    const totalDeals = state.groupDeals.length;
    const pendingDeals = state.groupDeals.filter((d) => d.workflowStatus === 'pending_approval');
    const pendingCommunityPosts = state.communityPosts.filter((p) => p.status === 'pending_review');
    const pendingReports = state.communityReports.filter((r) => r.status === 'pending');
    const reportedReviews = state.reviews.filter((r) => r.status === 'reported');
    const pendingRefunds = state.refunds.filter((r) => r.status === 'pending');
    const totalBookings = state.bookings.length;
    const completedTx = state.transactions.filter((t) => t.status === 'completed');
    const gmv = completedTx.reduce((sum, t) => sum + t.amount, 0);
    const platformRevenue = completedTx.reduce((sum, t) => sum + t.commission, 0);

    const alerts: { id: string; severity: 'warning' | 'info' | 'critical'; message: string; nav: string }[] = [];
    if (pendingDeals.length > 0) {
      alerts.push({
        id: 'alert_deals',
        severity: 'warning',
        message: `${pendingDeals.length} merchant deal(s) awaiting mandatory Platform Admin approval.`,
        nav: 'deals',
      });
    }
    if (pendingMerchants.length > 0) {
      alerts.push({
        id: 'alert_merchants',
        severity: 'warning',
        message: `${pendingMerchants.length} merchant application(s) pending verification.`,
        nav: 'merchants',
      });
    }
    if (pendingProducts.length > 0) {
      alerts.push({
        id: 'alert_products',
        severity: 'info',
        message: `${pendingProducts.length} merchant product(s) pending category & content review.`,
        nav: 'products',
      });
    }
    if (pendingCommunityPosts.length > 0 || pendingReports.length > 0) {
      alerts.push({
        id: 'alert_community',
        severity: 'warning',
        message: `${pendingCommunityPosts.length} pending community post(s) and ${pendingReports.length} open report(s).`,
        nav: 'community',
      });
    }
    if (reportedReviews.length > 0) {
      alerts.push({
        id: 'alert_reviews',
        severity: 'warning',
        message: `${reportedReviews.length} reported customer review(s) flagged for moderation.`,
        nav: 'reviews',
      });
    }
    if (pendingRefunds.length > 0) {
      alerts.push({
        id: 'alert_refunds',
        severity: 'critical',
        message: `${pendingRefunds.length} refund request(s) awaiting finance review.`,
        nav: 'finance',
      });
    }
    const unconfiguredRewards = state.pointsRules.filter((r) => r.configurationStatus === 'pending_configuration').length;
    if (unconfiguredRewards > 0) {
      alerts.push({
        id: 'alert_rewards',
        severity: 'info',
        message: `${unconfiguredRewards} points rule(s) marked pending configuration.`,
        nav: 'rewards',
      });
    }

    // Group growth series from real timestamps
    const groupByMonth = (dates: string[]) => {
      const counts = new Map<string, number>();
      for (const dt of dates) {
        const key = (dt || '').slice(0, 7) || 'Unknown';
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      return Array.from(counts.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([period, count]) => ({ period, count }));
    };

    res.json({
      kpis: {
        totalUsers,
        activeUsers,
        totalMerchants,
        activeShops,
        totalProducts,
        pendingProductApprovals: pendingProducts.length,
        totalDeals,
        pendingDealApprovals: pendingDeals.length,
        pendingCommunityPosts: pendingCommunityPosts.length,
        totalBookings,
        gmv,
        platformRevenue,
      },
      userGrowth: groupByMonth(state.users.map((u) => u.joinedAt)),
      merchantGrowth: groupByMonth(state.merchants.map((m) => m.createdAt)),
      dealPerformance: state.groupDeals.map((d) => ({
        id: d.id,
        title: d.title,
        merchantName: state.merchants.find((m) => m.id === d.merchantId)?.name ?? d.merchantId,
        workflowStatus: d.workflowStatus ?? (d.status === 'active' ? 'published' : 'suspended'),
        soldCount: d.soldCount,
        stock: d.stock,
        revenue: Number((d.soldCount * d.dealPrice).toFixed(2)),
      })),
      bookingPerformance: {
        total: totalBookings,
        pending: state.bookings.filter((b) => b.status === 'pending').length,
        confirmed: state.bookings.filter((b) => b.status === 'confirmed').length,
        completed: state.bookings.filter((b) => b.status === 'completed').length,
        cancelled: state.bookings.filter((b) => b.status === 'cancelled').length,
        rejected: state.bookings.filter((b) => b.status === 'rejected').length,
      },
      pendingApprovals: {
        merchants: pendingMerchants.slice(0, 5),
        products: pendingProducts.slice(0, 5),
        deals: pendingDeals.slice(0, 5),
        communityPosts: pendingCommunityPosts.slice(0, 5),
      },
      recentActivities: state.auditLogs.slice(0, 10),
      alerts,
    });
  });

  // =========================================================================
  // 4. PLATFORM CMS — USER MANAGEMENT (Section 5)
  // =========================================================================

  router.get('/platform/users', requireAdminAuth, requirePermission('users.read'), (req: AuthedRequest, res) => {
    const perms = req.admin!.permissions;
    const users = db.listCollection<UserAccount>('users');
    const bookings = db.listCollection<Booking>('bookings');
    const reviews = db.listCollection<Review>('reviews');
    const vouchers = db.listCollection<Voucher>('vouchers');
    const levels = db.listCollection<MembershipLevel>('membershipLevels');

    const enriched = users.map((u) => {
      const safe = sanitizeUserForAdmin(u, perms);
      const level = levels.find((l) => l.id === (u.membershipLevelId ?? 'tier_member'));
      return {
        ...safe,
        membershipLevelName: level?.name.en ?? 'Standard Member',
        pointsBalance: u.pointsBalance ?? 0,
        actualBookingsCount: bookings.filter((b) => b.userId === u.id).length,
        actualReviewsCount: reviews.filter((r) => r.userId === u.id).length,
        actualVouchersCount: vouchers.filter((v) => v.userId === u.id).length,
      };
    });
    res.json({ users: enriched, piiVisible: perms.includes('users.pii.read') });
  });

  router.get('/platform/users/:id', requireAdminAuth, requirePermission('users.read'), (req: AuthedRequest, res) => {
    const user = db.getEntity<UserAccount>('users', req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const safeUser = sanitizeUserForAdmin(user, req.admin!.permissions);
    const bookings = db.listCollection<Booking>('bookings').filter((b) => b.userId === user.id);
    const reviews = db.listCollection<Review>('reviews').filter((r) => r.userId === user.id);
    const vouchers = db.listCollection<Voucher>('vouchers').filter((v) => v.userId === user.id);
    const pointsHistory = db
      .listCollection<PointsTransaction>('pointsTransactions')
      .filter((t) => t.userId === user.id);
    const communityPosts = db
      .listCollection<CommunityPost>('communityPosts')
      .filter((p) => p.authorType === 'user' && p.authorId === user.id);
    const level = db.getEntity<MembershipLevel>('membershipLevels', user.membershipLevelId ?? 'tier_member');

    res.json({
      user: safeUser,
      membershipLevel: level,
      bookings,
      reviews,
      vouchers,
      pointsHistory,
      communityPosts,
    });
  });

  router.patch(
    '/platform/users/:id/status',
    requireAdminAuth,
    requirePermission('users.manage'),
    (req: AuthedRequest, res) => {
      const { status, reason } = req.body as { status?: 'active' | 'suspended'; reason?: string };
      if (status !== 'active' && status !== 'suspended') {
        res.status(400).json({ error: 'Status must be "active" or "suspended".' });
        return;
      }
      const user = db.getEntity<UserAccount>('users', req.params.id);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      const updated: UserAccount = { ...user, status };
      db.upsertEntity('users', updated, { status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: status === 'active' ? 'Activated User Account' : 'Suspended User Account',
        target: `${user.name} (${user.id})`,
        details: reason ? JSON.stringify({ reason }) : undefined,
      });
      res.json({ user: sanitizeUserForAdmin(updated, req.admin!.permissions) });
    }
  );

  // =========================================================================
  // 5. PLATFORM CMS — MERCHANT MANAGEMENT (Section 6)
  // =========================================================================

  router.get('/platform/merchants', requireAdminAuth, requirePermission('merchants.read'), (_req, res) => {
    res.json({ merchants: db.listCollection<Merchant>('merchants') });
  });

  router.patch(
    '/platform/merchants/:id/status',
    requireAdminAuth,
    requirePermission('merchants.approve'),
    (req: AuthedRequest, res) => {
      const { status, reason, verified } = req.body as {
        status?: Merchant['status'];
        reason?: string;
        verified?: boolean;
      };
      const validStatuses: Merchant['status'][] = ['pending', 'active', 'rejected', 'suspended'];
      if (!status || !validStatuses.includes(status)) {
        res.status(400).json({ error: 'Invalid merchant status.' });
        return;
      }
      if ((status === 'rejected' || status === 'suspended') && (!reason || !reason.trim())) {
        res.status(400).json({ error: `A reason is required when setting merchant status to "${status}".` });
        return;
      }
      const merchant = db.getEntity<Merchant>('merchants', req.params.id);
      if (!merchant) {
        res.status(404).json({ error: 'Merchant not found' });
        return;
      }
      const updated: Merchant = {
        ...merchant,
        status,
        verified: verified !== undefined ? verified : status === 'active' ? true : merchant.verified,
        reviewReason: reason?.trim() || merchant.reviewReason,
        reviewedBy: req.admin!.name,
        reviewedAt: nowTimestamp(),
      };
      db.upsertEntity('merchants', updated, { status, parentId: updated.mainCategoryId });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `Merchant Status -> ${status}`,
        target: `${merchant.name} (${merchant.id})`,
        details: JSON.stringify({ previousStatus: merchant.status, status, reason: reason?.trim() || '' }),
      });
      res.json({ merchant: updated });
    }
  );

  router.patch(
    '/platform/merchants/:id/verify',
    requireAdminAuth,
    requirePermission('merchants.approve'),
    (req: AuthedRequest, res) => {
      const { verified } = req.body as { verified?: boolean };
      const merchant = db.getEntity<Merchant>('merchants', req.params.id);
      if (!merchant) {
        res.status(404).json({ error: 'Merchant not found' });
        return;
      }
      const updated: Merchant = { ...merchant, verified: Boolean(verified) };
      db.upsertEntity('merchants', updated, { status: updated.status, parentId: updated.mainCategoryId });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: updated.verified ? 'Verified Merchant' : 'Unverified Merchant',
        target: merchant.name,
      });
      res.json({ merchant: updated });
    }
  );

  // =========================================================================
  // 6. PLATFORM CMS — SHOP CONFIGURATION (Section 7)
  // =========================================================================

  router.post(
    '/platform/shop-config/categories',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<ShopCategory, 'id'> & { id?: string };
      if (!body.name?.en?.trim()) {
        res.status(400).json({ error: 'English category name is required.' });
        return;
      }
      if (!isValidUrlOrDataImage(body.imageUrl)) {
        res.status(400).json({ error: 'Invalid category image URL.' });
        return;
      }
      const existing = body.id ? db.getEntity<ShopCategory>('categories', body.id) : null;
      const all = db.listCollection<ShopCategory>('categories');
      const record: ShopCategory = {
        id: existing?.id ?? body.id ?? generateId('cat'),
        name: {
          en: body.name.en.trim(),
          zh: body.name.zh?.trim() || body.name.en.trim(),
          km: body.name.km?.trim() || body.name.en.trim(),
        },
        icon: body.icon?.trim() || undefined,
        imageUrl: body.imageUrl?.trim() || undefined,
        displayOrder: Number(body.displayOrder ?? existing?.displayOrder ?? all.length + 1),
        status: body.status === 'inactive' ? 'inactive' : 'active',
        showOnHomepage: body.showOnHomepage ?? existing?.showOnHomepage ?? true,
        homepageOrder: Number(body.homepageOrder ?? existing?.homepageOrder ?? all.length + 1),
      };
      db.upsertEntity('categories', record, { sortOrder: record.displayOrder, status: record.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Shop Category' : 'Created Shop Category',
        target: `${record.name.en} (${record.id})`,
      });
      res.status(existing ? 200 : 201).json({ category: record });
    }
  );

  router.patch(
    '/platform/shop-config/categories/:id/toggle',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const cat = db.getEntity<ShopCategory>('categories', req.params.id);
      if (!cat) {
        res.status(404).json({ error: 'Category not found' });
        return;
      }
      const nextStatus: ActiveStatus = cat.status === 'active' ? 'inactive' : 'active';
      const updated: ShopCategory = { ...cat, status: nextStatus };
      db.upsertEntity('categories', updated, { sortOrder: updated.displayOrder, status: nextStatus });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: nextStatus === 'active' ? 'Activated Shop Category' : 'Deactivated Shop Category',
        target: cat.name.en,
      });
      res.json({ category: updated });
    }
  );

  router.patch(
    '/platform/shop-config/categories/:id/reorder',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const { direction, field } = req.body as { direction?: 'up' | 'down'; field?: 'displayOrder' | 'homepageOrder' };
      if (direction !== 'up' && direction !== 'down') {
        res.status(400).json({ error: 'Direction must be up or down.' });
        return;
      }
      const orderKey = field === 'homepageOrder' ? 'homepageOrder' : 'displayOrder';
      const next = swapOrder(db.listCollection<ShopCategory>('categories'), req.params.id, direction, orderKey);
      next.forEach((c) => db.upsertEntity('categories', c, { sortOrder: c.displayOrder, status: c.status }));
      res.json({ categories: next });
    }
  );

  router.delete(
    '/platform/shop-config/categories/:id',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const targetCategoryId = typeof req.query.targetCategoryId === 'string' ? req.query.targetCategoryId : undefined;
      const categories = db.listCollection<ShopCategory>('categories');
      const subcategories = db.listCollection<ShopSubcategory>('subcategories');
      const merchants = db.listCollection<Merchant>('merchants');
      const cat = categories.find((c) => c.id === req.params.id);
      if (!cat) {
        res.status(404).json({ error: 'Category not found' });
        return;
      }
      const guard = checkCategoryDeletionGuard(cat.id, merchants, subcategories);
      if (!guard.canDeleteDirectly && !targetCategoryId) {
        res.status(409).json({
          error: `Reassign ${guard.linkedMerchantCount} shop(s) and ${guard.linkedSubcategoryCount} subcategory(ies) before deleting.`,
        });
        return;
      }

      db.db.exec('BEGIN');
      try {
        if (targetCategoryId) {
          subcategories
            .filter((s) => s.parentCategoryId === cat.id)
            .forEach((s) =>
              db.upsertEntity(
                'subcategories',
                { ...s, parentCategoryId: targetCategoryId },
                { sortOrder: s.displayOrder, status: s.status, parentId: targetCategoryId }
              )
            );
          merchants
            .filter((m) => m.mainCategoryId === cat.id)
            .forEach((m) =>
              db.upsertEntity(
                'merchants',
                { ...m, mainCategoryId: targetCategoryId },
                { status: m.status, parentId: targetCategoryId }
              )
            );
        }
        // Clean shop-product mappings pointing to deleted category
        db.listCollection<ShopProductCategoryMapping>('shopProductMappings')
          .filter((mp) => mp.shopCategoryId === cat.id)
          .forEach((mp) => db.deleteEntity('shopProductMappings', mp.id));

        db.deleteEntity('categories', cat.id);
        db.appendAuditLog({
          actor: req.admin!.name,
          actorId: req.admin!.id,
          system: 'Platform CMS',
          action: 'Deleted Shop Category',
          target: cat.name.en,
          details: targetCategoryId ? JSON.stringify({ reassignedTo: targetCategoryId }) : undefined,
        });
        db.db.exec('COMMIT');
        res.json({ ok: true });
      } catch (err) {
        db.db.exec('ROLLBACK');
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete category' });
      }
    }
  );

  // Shop Subcategories
  router.post(
    '/platform/shop-config/subcategories',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<ShopSubcategory, 'id'> & { id?: string };
      if (!body.parentCategoryId || !db.getEntity<ShopCategory>('categories', body.parentCategoryId)) {
        res.status(400).json({ error: 'Valid parent Shop Main Category is required.' });
        return;
      }
      if (!isValidUrlOrDataImage(body.imageUrl)) {
        res.status(400).json({ error: 'Invalid subcategory image URL.' });
        return;
      }
      const all = db.listCollection<ShopSubcategory>('subcategories');
      const validation = validateSubcategoryName(body.parentCategoryId, body.name?.en ?? '', all, body.id);
      if (!validation.valid) {
        res.status(400).json({ error: validation.error });
        return;
      }
      const existing = body.id ? db.getEntity<ShopSubcategory>('subcategories', body.id) : null;
      const record: ShopSubcategory = {
        id: existing?.id ?? body.id ?? generateId('sub'),
        parentCategoryId: body.parentCategoryId,
        name: {
          en: body.name.en.trim(),
          zh: body.name.zh?.trim() || body.name.en.trim(),
          km: body.name.km?.trim() || body.name.en.trim(),
        },
        icon: body.icon?.trim() || undefined,
        imageUrl: body.imageUrl?.trim() || undefined,
        displayOrder: Number(body.displayOrder ?? existing?.displayOrder ?? all.length + 1),
        status: body.status === 'inactive' ? 'inactive' : 'active',
      };
      db.upsertEntity('subcategories', record, {
        sortOrder: record.displayOrder,
        status: record.status,
        parentId: record.parentCategoryId,
      });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Shop Subcategory' : 'Created Shop Subcategory',
        target: `${record.name.en} (Parent: ${record.parentCategoryId})`,
      });
      res.status(existing ? 200 : 201).json({ subcategory: record });
    }
  );

  router.patch(
    '/platform/shop-config/subcategories/:id/toggle',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const sub = db.getEntity<ShopSubcategory>('subcategories', req.params.id);
      if (!sub) {
        res.status(404).json({ error: 'Subcategory not found' });
        return;
      }
      const nextStatus: ActiveStatus = sub.status === 'active' ? 'inactive' : 'active';
      const updated: ShopSubcategory = { ...sub, status: nextStatus };
      db.upsertEntity('subcategories', updated, {
        sortOrder: updated.displayOrder,
        status: nextStatus,
        parentId: updated.parentCategoryId,
      });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: nextStatus === 'active' ? 'Activated Shop Subcategory' : 'Deactivated Shop Subcategory',
        target: sub.name.en,
      });
      res.json({ subcategory: updated });
    }
  );

  router.patch(
    '/platform/shop-config/subcategories/:id/reorder',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const { direction } = req.body as { direction?: 'up' | 'down' };
      if (direction !== 'up' && direction !== 'down') {
        res.status(400).json({ error: 'Direction must be up or down.' });
        return;
      }
      const target = db.getEntity<ShopSubcategory>('subcategories', req.params.id);
      if (!target) {
        res.status(404).json({ error: 'Subcategory not found' });
        return;
      }
      const siblings = db
        .listCollection<ShopSubcategory>('subcategories')
        .filter((s) => s.parentCategoryId === target.parentCategoryId);
      const reordered = swapOrder(siblings, target.id, direction, 'displayOrder');
      reordered.forEach((s) =>
        db.upsertEntity('subcategories', s, {
          sortOrder: s.displayOrder,
          status: s.status,
          parentId: s.parentCategoryId,
        })
      );
      res.json({ subcategories: db.listCollection<ShopSubcategory>('subcategories') });
    }
  );

  router.delete(
    '/platform/shop-config/subcategories/:id',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const targetSubcategoryId =
        typeof req.query.targetSubcategoryId === 'string' ? req.query.targetSubcategoryId : undefined;
      const sub = db.getEntity<ShopSubcategory>('subcategories', req.params.id);
      if (!sub) {
        res.status(404).json({ error: 'Subcategory not found' });
        return;
      }
      const merchants = db.listCollection<Merchant>('merchants');
      const guard = checkSubcategoryDeletionGuard(sub.id, merchants);
      if (!guard.canDeleteDirectly && !targetSubcategoryId) {
        res.status(409).json({
          error: `Reassign ${guard.linkedMerchantCount} shop(s) before deleting this subcategory.`,
        });
        return;
      }
      db.db.exec('BEGIN');
      try {
        if (targetSubcategoryId) {
          merchants
            .filter((m) => m.subcategoryIds.includes(sub.id))
            .forEach((m) => {
              const nextSubs = Array.from(
                new Set(m.subcategoryIds.map((sid) => (sid === sub.id ? targetSubcategoryId : sid)))
              );
              db.upsertEntity('merchants', { ...m, subcategoryIds: nextSubs }, { status: m.status, parentId: m.mainCategoryId });
            });
        }
        db.deleteEntity('subcategories', sub.id);
        db.appendAuditLog({
          actor: req.admin!.name,
          actorId: req.admin!.id,
          system: 'Platform CMS',
          action: 'Deleted Shop Subcategory',
          target: sub.name.en,
        });
        db.db.exec('COMMIT');
        res.json({ ok: true });
      } catch (err) {
        db.db.exec('ROLLBACK');
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete subcategory' });
      }
    }
  );

  // Merchant Tags, Payment Methods, Filters, Sorting
  router.post(
    '/platform/shop-config/merchant-tags',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<MerchantTag, 'id'> & { id?: string };
      if (!body.name?.en?.trim()) {
        res.status(400).json({ error: 'English tag label is required.' });
        return;
      }
      const existing = body.id ? db.getEntity<MerchantTag>('merchantTags', body.id) : null;
      const all = db.listCollection<MerchantTag>('merchantTags');
      const record: MerchantTag = {
        id: existing?.id ?? body.id ?? generateId('mtag'),
        name: {
          en: body.name.en.trim(),
          zh: body.name.zh?.trim() || body.name.en.trim(),
          km: body.name.km?.trim() || body.name.en.trim(),
        },
        categoryGroup: body.categoryGroup ?? 'amenity',
        displayOrder: Number(body.displayOrder ?? existing?.displayOrder ?? all.length + 1),
        status: body.status === 'inactive' ? 'inactive' : 'active',
      };
      db.upsertEntity('merchantTags', record, { sortOrder: record.displayOrder, status: record.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Merchant Tag' : 'Created Merchant Tag',
        target: record.name.en,
      });
      res.status(existing ? 200 : 201).json({ tag: record });
    }
  );

  router.patch(
    '/platform/shop-config/merchant-tags/:id/toggle',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const tag = db.getEntity<MerchantTag>('merchantTags', req.params.id);
      if (!tag) {
        res.status(404).json({ error: 'Merchant tag not found' });
        return;
      }
      const nextStatus: ActiveStatus = tag.status === 'active' ? 'inactive' : 'active';
      const updated = { ...tag, status: nextStatus };
      db.upsertEntity('merchantTags', updated, { sortOrder: updated.displayOrder, status: nextStatus });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `${nextStatus === 'active' ? 'Activated' : 'Deactivated'} Merchant Tag`,
        target: tag.name.en,
      });
      res.json({ tag: updated });
    }
  );

  router.post(
    '/platform/shop-config/payment-methods',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<PaymentMethod, 'id'> & { id?: string };
      if (!body.name?.trim()) {
        res.status(400).json({ error: 'Payment method name is required.' });
        return;
      }
      const existing = body.id ? db.getEntity<PaymentMethod>('paymentMethods', body.id) : null;
      const all = db.listCollection<PaymentMethod>('paymentMethods');
      const record: PaymentMethod = {
        id: existing?.id ?? body.id ?? generateId('pm'),
        name: body.name.trim(),
        labels: body.labels ?? {
          en: body.name.trim(),
          zh: body.name.trim(),
          km: body.name.trim(),
        },
        icon: body.icon || 'QrCode',
        description: body.description?.trim() ?? '',
        displayOrder: Number(body.displayOrder ?? existing?.displayOrder ?? all.length + 1),
        status: body.status === 'inactive' ? 'inactive' : 'active',
      };
      db.upsertEntity('paymentMethods', record, { sortOrder: record.displayOrder, status: record.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Payment Method' : 'Created Payment Method',
        target: record.name,
      });
      res.status(existing ? 200 : 201).json({ paymentMethod: record });
    }
  );

  router.patch(
    '/platform/shop-config/payment-methods/:id/toggle',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const pm = db.getEntity<PaymentMethod>('paymentMethods', req.params.id);
      if (!pm) {
        res.status(404).json({ error: 'Payment method not found' });
        return;
      }
      const nextStatus: ActiveStatus = pm.status === 'active' ? 'inactive' : 'active';
      const updated = { ...pm, status: nextStatus };
      db.upsertEntity('paymentMethods', updated, { sortOrder: updated.displayOrder, status: nextStatus });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `${nextStatus === 'active' ? 'Activated' : 'Deactivated'} Payment Method`,
        target: pm.name,
      });
      res.json({ paymentMethod: updated });
    }
  );

  router.patch(
    '/platform/shop-config/payment-methods/:id/reorder',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const { direction } = req.body as { direction?: 'up' | 'down' };
      if (direction !== 'up' && direction !== 'down') {
        res.status(400).json({ error: 'Direction must be up or down.' });
        return;
      }
      const next = swapOrder(db.listCollection<PaymentMethod>('paymentMethods'), req.params.id, direction, 'displayOrder');
      next.forEach((p) => db.upsertEntity('paymentMethods', p, { sortOrder: p.displayOrder, status: p.status }));
      res.json({ paymentMethods: next });
    }
  );

  router.post(
    '/platform/shop-config/filters',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<FilterConfig, 'id'> & { id?: string };
      if (!body.name?.trim()) {
        res.status(400).json({ error: 'Filter name is required.' });
        return;
      }
      const existing = body.id ? db.getEntity<FilterConfig>('filters', body.id) : null;
      const all = db.listCollection<FilterConfig>('filters');
      const record: FilterConfig = {
        ...existing,
        ...body,
        id: existing?.id ?? body.id ?? generateId('flt'),
        name: body.name.trim(),
        searchContext: body.searchContext ?? existing?.searchContext ?? 'both',
        displayOrder: Number(body.displayOrder ?? existing?.displayOrder ?? all.length + 1),
        status: body.status === 'inactive' ? 'inactive' : 'active',
      };
      db.upsertEntity('filters', record, { sortOrder: record.displayOrder, status: record.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Search Filter' : 'Created Search Filter',
        target: record.name,
      });
      res.status(existing ? 200 : 201).json({ filter: record });
    }
  );

  router.patch(
    '/platform/shop-config/filters/:id/toggle',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const flt = db.getEntity<FilterConfig>('filters', req.params.id);
      if (!flt) {
        res.status(404).json({ error: 'Filter not found' });
        return;
      }
      const nextStatus: ActiveStatus = flt.status === 'active' ? 'inactive' : 'active';
      const updated = { ...flt, status: nextStatus };
      db.upsertEntity('filters', updated, { sortOrder: updated.displayOrder, status: nextStatus });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `${nextStatus === 'active' ? 'Activated' : 'Deactivated'} Search Filter`,
        target: flt.name,
      });
      res.json({ filter: updated });
    }
  );

  router.patch(
    '/platform/shop-config/filters/:id/reorder',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const { direction } = req.body as { direction?: 'up' | 'down' };
      if (direction !== 'up' && direction !== 'down') {
        res.status(400).json({ error: 'Direction must be up or down.' });
        return;
      }
      const next = swapOrder(db.listCollection<FilterConfig>('filters'), req.params.id, direction, 'displayOrder');
      next.forEach((f) => db.upsertEntity('filters', f, { sortOrder: f.displayOrder, status: f.status }));
      res.json({ filters: next });
    }
  );

  router.put(
    '/platform/shop-config/sorting/:id',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const existing = db.getEntity<SortingConfig>('sortingOptions', req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Sorting option not found' });
        return;
      }
      const body = req.body as Partial<SortingConfig>;
      const updated: SortingConfig = {
        ...existing,
        displayName: body.displayName ?? existing.displayName,
        direction: body.direction ?? existing.direction,
        displayOrder: body.displayOrder ?? existing.displayOrder,
        status: body.status ?? existing.status,
      };
      db.upsertEntity('sortingOptions', updated, { sortOrder: updated.displayOrder, status: updated.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated Sorting Option',
        target: updated.displayName.en,
      });
      res.json({ sortingOption: updated });
    }
  );

  router.patch(
    '/platform/shop-config/sorting/:id/reorder',
    requireAdminAuth,
    requirePermission('shop_config.manage'),
    (req: AuthedRequest, res) => {
      const { direction } = req.body as { direction?: 'up' | 'down' };
      if (direction !== 'up' && direction !== 'down') {
        res.status(400).json({ error: 'Direction must be up or down.' });
        return;
      }
      const next = swapOrder(db.listCollection<SortingConfig>('sortingOptions'), req.params.id, direction, 'displayOrder');
      next.forEach((s) => db.upsertEntity('sortingOptions', s, { sortOrder: s.displayOrder, status: s.status }));
      res.json({ sortingOptions: next });
    }
  );

  // =========================================================================
  // 7. PLATFORM CMS — PRODUCT CONFIGURATION (Section 8)
  // =========================================================================

  router.get('/platform/product-config', requireAdminAuth, requirePermission('product_config.read'), (_req, res) => {
    res.json({
      productCategories: db.listCollection<ProductCategory>('productCategories'),
      productSubcategories: db.listCollection<ProductSubcategory>('productSubcategories'),
      shopProductMappings: db.listCollection<ShopProductCategoryMapping>('shopProductMappings'),
      shopCategories: db.listCollection<ShopCategory>('categories'),
    });
  });

  router.post(
    '/platform/product-config/categories',
    requireAdminAuth,
    requirePermission('product_config.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<ProductCategory, 'id'> & { id?: string };
      if (!body.name?.en?.trim()) {
        res.status(400).json({ error: 'English product category name is required.' });
        return;
      }
      const existing = body.id ? db.getEntity<ProductCategory>('productCategories', body.id) : null;
      const all = db.listCollection<ProductCategory>('productCategories');
      const record: ProductCategory = {
        id: existing?.id ?? body.id ?? generateId('pcat'),
        name: {
          en: body.name.en.trim(),
          zh: body.name.zh?.trim() || body.name.en.trim(),
          km: body.name.km?.trim() || body.name.en.trim(),
        },
        icon: body.icon?.trim() || undefined,
        imageUrl: body.imageUrl?.trim() || undefined,
        displayOrder: Number(body.displayOrder ?? existing?.displayOrder ?? all.length + 1),
        status: body.status === 'inactive' ? 'inactive' : 'active',
      };
      db.upsertEntity('productCategories', record, { sortOrder: record.displayOrder, status: record.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Product Category' : 'Created Product Category',
        target: `${record.name.en} (${record.id})`,
      });
      res.status(existing ? 200 : 201).json({ productCategory: record });
    }
  );

  router.patch(
    '/platform/product-config/categories/:id/toggle',
    requireAdminAuth,
    requirePermission('product_config.manage'),
    (req: AuthedRequest, res) => {
      const cat = db.getEntity<ProductCategory>('productCategories', req.params.id);
      if (!cat) {
        res.status(404).json({ error: 'Product category not found' });
        return;
      }
      const nextStatus: ActiveStatus = cat.status === 'active' ? 'inactive' : 'active';
      const updated = { ...cat, status: nextStatus };
      db.upsertEntity('productCategories', updated, { sortOrder: updated.displayOrder, status: nextStatus });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `${nextStatus === 'active' ? 'Activated' : 'Deactivated'} Product Category`,
        target: cat.name.en,
      });
      res.json({ productCategory: updated });
    }
  );

  router.post(
    '/platform/product-config/subcategories',
    requireAdminAuth,
    requirePermission('product_config.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<ProductSubcategory, 'id'> & { id?: string };
      if (!body.parentCategoryId || !db.getEntity<ProductCategory>('productCategories', body.parentCategoryId)) {
        res.status(400).json({ error: 'Valid parent Product Main Category is required.' });
        return;
      }
      if (!body.name?.en?.trim()) {
        res.status(400).json({ error: 'English product subcategory name is required.' });
        return;
      }
      const existing = body.id ? db.getEntity<ProductSubcategory>('productSubcategories', body.id) : null;
      const all = db.listCollection<ProductSubcategory>('productSubcategories');
      const record: ProductSubcategory = {
        id: existing?.id ?? body.id ?? generateId('psub'),
        parentCategoryId: body.parentCategoryId,
        name: {
          en: body.name.en.trim(),
          zh: body.name.zh?.trim() || body.name.en.trim(),
          km: body.name.km?.trim() || body.name.en.trim(),
        },
        icon: body.icon?.trim() || undefined,
        imageUrl: body.imageUrl?.trim() || undefined,
        displayOrder: Number(body.displayOrder ?? existing?.displayOrder ?? all.length + 1),
        status: body.status === 'inactive' ? 'inactive' : 'active',
      };
      db.upsertEntity('productSubcategories', record, {
        sortOrder: record.displayOrder,
        status: record.status,
        parentId: record.parentCategoryId,
      });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Product Subcategory' : 'Created Product Subcategory',
        target: `${record.name.en} (Parent: ${record.parentCategoryId})`,
      });
      res.status(existing ? 200 : 201).json({ productSubcategory: record });
    }
  );

  router.patch(
    '/platform/product-config/subcategories/:id/toggle',
    requireAdminAuth,
    requirePermission('product_config.manage'),
    (req: AuthedRequest, res) => {
      const sub = db.getEntity<ProductSubcategory>('productSubcategories', req.params.id);
      if (!sub) {
        res.status(404).json({ error: 'Product subcategory not found' });
        return;
      }
      const nextStatus: ActiveStatus = sub.status === 'active' ? 'inactive' : 'active';
      const updated = { ...sub, status: nextStatus };
      db.upsertEntity('productSubcategories', updated, {
        sortOrder: updated.displayOrder,
        status: nextStatus,
        parentId: updated.parentCategoryId,
      });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `${nextStatus === 'active' ? 'Activated' : 'Deactivated'} Product Subcategory`,
        target: sub.name.en,
      });
      res.json({ productSubcategory: updated });
    }
  );

  router.put(
    '/platform/product-config/mappings/:shopCategoryId',
    requireAdminAuth,
    requirePermission('product_config.manage'),
    (req: AuthedRequest, res) => {
      const { shopCategoryId } = req.params;
      const { productCategoryIds } = req.body as { productCategoryIds?: string[] };
      const shopCat = db.getEntity<ShopCategory>('categories', shopCategoryId);
      if (!shopCat) {
        res.status(404).json({ error: 'Shop Main Category not found.' });
        return;
      }
      if (!Array.isArray(productCategoryIds)) {
        res.status(400).json({ error: 'productCategoryIds must be an array.' });
        return;
      }
      const validPcatIds = new Set(db.listCollection<ProductCategory>('productCategories').map((c) => c.id));
      const sanitized = Array.from(new Set(productCategoryIds)).filter((id) => validPcatIds.has(id));

      db.db.exec('BEGIN');
      try {
        // Remove existing mappings for this shop category
        db.listCollection<ShopProductCategoryMapping>('shopProductMappings')
          .filter((m) => m.shopCategoryId === shopCategoryId)
          .forEach((m) => db.deleteEntity('shopProductMappings', m.id));

        const created: ShopProductCategoryMapping[] = sanitized.map((pcatId, idx) => {
          const mp: ShopProductCategoryMapping = {
            id: `map_${shopCategoryId}_${pcatId}`,
            shopCategoryId,
            productCategoryId: pcatId,
            status: 'active',
            updatedAt: nowTimestamp(),
          };
          db.upsertEntity('shopProductMappings', mp, {
            sortOrder: idx + 1,
            status: 'active',
            parentId: shopCategoryId,
          });
          return mp;
        });

        db.appendAuditLog({
          actor: req.admin!.name,
          actorId: req.admin!.id,
          system: 'Platform CMS',
          action: 'Updated Shop-to-Product Category Mapping',
          target: `${shopCat.name.en} -> ${sanitized.length} product category(ies)`,
          details: JSON.stringify({ shopCategoryId, productCategoryIds: sanitized }),
        });

        db.db.exec('COMMIT');
        res.json({ mappings: created });
      } catch (err) {
        db.db.exec('ROLLBACK');
        res.status(500).json({ error: err instanceof Error ? err.message : 'Mapping update failed' });
      }
    }
  );

  // =========================================================================
  // 8. PLATFORM CMS — PRODUCT MANAGEMENT (Section 9)
  // =========================================================================

  router.get('/platform/products', requireAdminAuth, requirePermission('products.read'), (_req, res) => {
    res.json({ products: db.listCollection<Product>('products') });
  });

  router.post(
    '/platform/products/:id/decision',
    requireAdminAuth,
    requirePermission('products.approve'),
    (req: AuthedRequest, res) => {
      const { action, reason } = req.body as {
        action?: 'approve' | 'publish' | 'reject' | 'suspend' | 'activate';
        reason?: string;
      };
      const product = db.getEntity<Product>('products', req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      if (action === 'reject' && (!reason || !reason.trim())) {
        res.status(400).json({ error: 'Rejection reason is required.' });
        return;
      }
      let nextStatus: ProductStatus;
      if (action === 'approve') nextStatus = 'approved';
      else if (action === 'publish' || action === 'activate') nextStatus = 'published';
      else if (action === 'reject') nextStatus = 'rejected';
      else if (action === 'suspend') nextStatus = 'inactive';
      else {
        res.status(400).json({ error: 'Invalid product decision action.' });
        return;
      }

      const stamp = nowTimestamp();
      const updated: Product = {
        ...product,
        status: nextStatus,
        rejectionReason: action === 'reject' ? reason?.trim() : product.rejectionReason,
        reviewedBy: req.admin!.name,
        reviewedAt: stamp,
        updatedAt: stamp,
        statusHistory: [
          ...product.statusHistory,
          { status: nextStatus, actor: req.admin!.name, reason: reason?.trim(), timestamp: stamp },
        ],
      };
      db.upsertEntity('products', updated, { status: nextStatus, parentId: updated.merchantId });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `Product ${action}`,
        target: `${product.name} (${product.id})`,
        details: JSON.stringify({ previousStatus: product.status, nextStatus, reason: reason?.trim() || '' }),
      });
      res.json({ product: updated });
    }
  );

  // =========================================================================
  // 9. PLATFORM CMS — HOMEPAGE MANAGEMENT (Section 10)
  // =========================================================================

  router.post(
    '/platform/homepage/banners',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<HomepageBanner, 'id'> & { id?: string };
      if (!body.title?.trim()) {
        res.status(400).json({ error: 'Banner title is required.' });
        return;
      }
      if (!isValidUrlOrDataImage(body.image)) {
        res.status(400).json({ error: 'Invalid banner image URL.' });
        return;
      }
      if (body.startDate && body.endDate && body.endDate < body.startDate) {
        res.status(400).json({ error: 'End date must be on or after start date.' });
        return;
      }
      const existing = body.id ? db.getEntity<HomepageBanner>('banners', body.id) : null;
      const all = db.listCollection<HomepageBanner>('banners');
      const record: HomepageBanner = {
        id: existing?.id ?? body.id ?? generateId('ban'),
        image: body.image,
        title: body.title.trim(),
        subtitle: body.subtitle?.trim() ?? '',
        linkType: body.linkType ?? 'merchant',
        targetId: body.targetId?.trim() ?? '',
        startDate: body.startDate || todayIso(),
        endDate: body.endDate || '2027-12-31',
        displayOrder: Number(body.displayOrder ?? existing?.displayOrder ?? all.length + 1),
        status: body.status === 'inactive' ? 'inactive' : 'active',
      };
      db.upsertEntity('banners', record, { sortOrder: record.displayOrder, status: record.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Homepage Banner' : 'Created Homepage Banner',
        target: record.title,
      });
      res.status(existing ? 200 : 201).json({ banner: record });
    }
  );

  router.patch(
    '/platform/homepage/banners/:id/toggle',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const b = db.getEntity<HomepageBanner>('banners', req.params.id);
      if (!b) {
        res.status(404).json({ error: 'Banner not found' });
        return;
      }
      const nextStatus: ActiveStatus = b.status === 'active' ? 'inactive' : 'active';
      const updated = { ...b, status: nextStatus };
      db.upsertEntity('banners', updated, { sortOrder: updated.displayOrder, status: nextStatus });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `${nextStatus === 'active' ? 'Published' : 'Hid'} Homepage Banner`,
        target: b.title,
      });
      res.json({ banner: updated });
    }
  );

  router.patch(
    '/platform/homepage/banners/:id/reorder',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const { direction } = req.body as { direction?: 'up' | 'down' };
      if (direction !== 'up' && direction !== 'down') {
        res.status(400).json({ error: 'Invalid direction' });
        return;
      }
      const next = swapOrder(db.listCollection<HomepageBanner>('banners'), req.params.id, direction, 'displayOrder');
      next.forEach((b) => db.upsertEntity('banners', b, { sortOrder: b.displayOrder, status: b.status }));
      res.json({ banners: next });
    }
  );

  router.delete(
    '/platform/homepage/banners/:id',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const b = db.getEntity<HomepageBanner>('banners', req.params.id);
      if (!b) {
        res.status(404).json({ error: 'Banner not found' });
        return;
      }
      db.deleteEntity('banners', b.id);
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Deleted Homepage Banner',
        target: b.title,
      });
      res.json({ ok: true });
    }
  );

  router.patch(
    '/platform/homepage/categories/:id/toggle',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const cat = db.getEntity<ShopCategory>('categories', req.params.id);
      if (!cat) {
        res.status(404).json({ error: 'Category not found' });
        return;
      }
      const updated = { ...cat, showOnHomepage: !cat.showOnHomepage };
      db.upsertEntity('categories', updated, { sortOrder: updated.displayOrder, status: updated.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated Homepage Category Visibility',
        target: `${cat.name.en} (${updated.showOnHomepage ? 'Pinned' : 'Hidden'})`,
      });
      res.json({ category: updated });
    }
  );

  router.post(
    '/platform/homepage/featured-shops',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<FeaturedShop, 'id'> & { id?: string };
      if (!body.merchantId || !db.getEntity<Merchant>('merchants', body.merchantId)) {
        res.status(400).json({ error: 'Valid merchant is required.' });
        return;
      }
      const existing = body.id ? db.getEntity<FeaturedShop>('featuredShops', body.id) : null;
      const all = db.listCollection<FeaturedShop>('featuredShops');
      const record: FeaturedShop = {
        id: existing?.id ?? body.id ?? generateId('fs'),
        merchantId: body.merchantId,
        displayPosition: Number(body.displayPosition ?? all.length + 1),
        startDate: body.startDate || todayIso(),
        endDate: body.endDate || '2027-12-31',
        status: body.status === 'inactive' ? 'inactive' : 'active',
      };
      db.upsertEntity('featuredShops', record, {
        sortOrder: record.displayPosition,
        status: record.status,
        parentId: record.merchantId,
      });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated Featured Shops',
        target: `${record.merchantId} (Position #${record.displayPosition})`,
      });
      res.status(existing ? 200 : 201).json({ featuredShop: record });
    }
  );

  router.patch(
    '/platform/homepage/featured-shops/:id/toggle',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const fs = db.getEntity<FeaturedShop>('featuredShops', req.params.id);
      if (!fs) {
        res.status(404).json({ error: 'Featured shop not found' });
        return;
      }
      const nextStatus: ActiveStatus = fs.status === 'active' ? 'inactive' : 'active';
      const updated = { ...fs, status: nextStatus };
      db.upsertEntity('featuredShops', updated, { sortOrder: updated.displayPosition, status: nextStatus, parentId: updated.merchantId });
      res.json({ featuredShop: updated });
    }
  );

  router.delete(
    '/platform/homepage/featured-shops/:id',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const fs = db.getEntity<FeaturedShop>('featuredShops', req.params.id);
      if (!fs) {
        res.status(404).json({ error: 'Featured shop not found' });
        return;
      }
      db.deleteEntity('featuredShops', fs.id);
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Removed Featured Shop',
        target: fs.merchantId,
      });
      res.json({ ok: true });
    }
  );

  router.put(
    '/platform/homepage/recommendations',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const settings = req.body as RecommendationSettings;
      db.setSingleton('recommendationSettings', settings);
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated Recommendation Settings',
        target: `Manual:${settings.manualEnabled} · Auto:${settings.autoEnabled}`,
      });
      res.json({ recommendationSettings: settings });
    }
  );

  router.put(
    '/platform/homepage/sections/:id',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const sec = db.getEntity<HomepageSectionConfig>('homepageSections', req.params.id);
      if (!sec) {
        res.status(404).json({ error: 'Homepage section not found' });
        return;
      }
      const body = req.body as Partial<HomepageSectionConfig>;
      const updated: HomepageSectionConfig = {
        ...sec,
        ...body,
        id: sec.id,
      };
      db.upsertEntity('homepageSections', updated, {
        sortOrder: updated.displayOrder,
        status: updated.visible ? 'active' : 'inactive',
      });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated Homepage Section',
        target: `${updated.title.en} (Limit: ${updated.displayLimit ?? '-'}, Visible: ${updated.visible})`,
      });
      res.json({ section: updated });
    }
  );

  router.patch(
    '/platform/homepage/sections/:id/reorder',
    requireAdminAuth,
    requirePermission('homepage.manage'),
    (req: AuthedRequest, res) => {
      const { direction } = req.body as { direction?: 'up' | 'down' };
      if (direction !== 'up' && direction !== 'down') {
        res.status(400).json({ error: 'Invalid direction' });
        return;
      }
      const next = swapOrder(
        db.listCollection<HomepageSectionConfig>('homepageSections'),
        req.params.id,
        direction,
        'displayOrder'
      );
      next.forEach((s) =>
        db.upsertEntity('homepageSections', s, {
          sortOrder: s.displayOrder,
          status: s.visible ? 'active' : 'inactive',
        })
      );
      res.json({ homepageSections: next });
    }
  );

  // =========================================================================
  // 10. PLATFORM CMS — COMMUNITY MANAGEMENT (Section 11)
  // =========================================================================

  router.get('/platform/community', requireAdminAuth, requirePermission('community.read'), (_req, res) => {
    const settings = db.getSingleton<PlatformSettings>('platformSettings', db.getFullState().platformSettings);
    res.json({
      posts: db.listCollection<CommunityPost>('communityPosts'),
      reports: db.listCollection<CommunityReport>('communityReports'),
      userModerationMode: settings.searchConfig?.userCommunityModerationMode ?? 'pending_decision',
    });
  });

  router.post(
    '/platform/community/posts/:id/decision',
    requireAdminAuth,
    requirePermission('community.moderate'),
    (req: AuthedRequest, res) => {
      const { action, reason } = req.body as {
        action?: 'approve' | 'publish' | 'reject' | 'hide';
        reason?: string;
      };
      const post = db.getEntity<CommunityPost>('communityPosts', req.params.id);
      if (!post) {
        res.status(404).json({ error: 'Community post not found' });
        return;
      }
      if (action === 'reject' && (!reason || !reason.trim())) {
        res.status(400).json({ error: 'Rejection reason is required.' });
        return;
      }
      let nextStatus: CommunityPostStatus;
      if (action === 'approve') nextStatus = 'approved';
      else if (action === 'publish') nextStatus = 'published';
      else if (action === 'reject') nextStatus = 'rejected';
      else if (action === 'hide') nextStatus = 'hidden';
      else {
        res.status(400).json({ error: 'Invalid moderation action.' });
        return;
      }

      const stamp = nowTimestamp();
      const updated: CommunityPost = {
        ...post,
        status: nextStatus,
        rejectionReason: action === 'reject' ? reason?.trim() : post.rejectionReason,
        reviewedBy: req.admin!.name,
        reviewedAt: stamp,
        updatedAt: stamp,
        statusHistory: [
          ...post.statusHistory,
          { status: nextStatus, actor: req.admin!.name, reason: reason?.trim(), timestamp: stamp },
        ],
      };
      db.upsertEntity('communityPosts', updated, { status: nextStatus, parentId: updated.merchantId ?? updated.authorId });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `Community Post ${action}`,
        target: `${post.title} (${post.authorType}: ${post.authorName})`,
        details: JSON.stringify({ postId: post.id, nextStatus, reason: reason?.trim() || '' }),
      });
      res.json({ post: updated });
    }
  );

  router.delete(
    '/platform/community/posts/:id',
    requireAdminAuth,
    requirePermission('community.delete'),
    (req: AuthedRequest, res) => {
      const post = db.getEntity<CommunityPost>('communityPosts', req.params.id);
      if (!post) {
        res.status(404).json({ error: 'Community post not found' });
        return;
      }
      db.deleteEntity('communityPosts', post.id);
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Deleted Community Post',
        target: `${post.title} (${post.id})`,
      });
      res.json({ ok: true });
    }
  );

  router.patch(
    '/platform/community/reports/:id',
    requireAdminAuth,
    requirePermission('community.moderate'),
    (req: AuthedRequest, res) => {
      const { status, moderationAction, adminNotes, hidePost } = req.body as {
        status?: CommunityReport['status'];
        moderationAction?: string;
        adminNotes?: string;
        hidePost?: boolean;
      };
      const report = db.getEntity<CommunityReport>('communityReports', req.params.id);
      if (!report) {
        res.status(404).json({ error: 'Report not found' });
        return;
      }
      const stamp = nowTimestamp();
      const updated: CommunityReport = {
        ...report,
        status: status ?? 'reviewed',
        moderationAction: moderationAction?.trim() || report.moderationAction,
        adminNotes: adminNotes?.trim() || report.adminNotes,
        reviewedBy: req.admin!.name,
        reviewedAt: stamp,
      };
      db.upsertEntity('communityReports', updated, { status: updated.status, parentId: updated.postId });

      if (hidePost) {
        const post = db.getEntity<CommunityPost>('communityPosts', report.postId);
        if (post) {
          const hiddenPost: CommunityPost = {
            ...post,
            status: 'hidden',
            reviewedBy: req.admin!.name,
            reviewedAt: stamp,
            updatedAt: stamp,
            statusHistory: [
              ...post.statusHistory,
              { status: 'hidden', actor: req.admin!.name, reason: adminNotes || report.reason, timestamp: stamp },
            ],
          };
          db.upsertEntity('communityPosts', hiddenPost, { status: 'hidden', parentId: hiddenPost.merchantId ?? hiddenPost.authorId });
        }
      }

      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Moderated Community Report',
        target: `Report #${report.id} (Post ${report.postId})`,
        details: JSON.stringify({ status: updated.status, moderationAction: updated.moderationAction, hidePost: Boolean(hidePost) }),
      });
      res.json({ report: updated });
    }
  );

  // =========================================================================
  // 11. PLATFORM CMS — DEAL MANAGEMENT (Section 12)
  // =========================================================================

  router.get('/platform/deals', requireAdminAuth, requirePermission('deals.read'), (_req, res) => {
    const state = db.getFullState();
    res.json({
      deals: state.groupDeals,
      vouchers: state.vouchers,
    });
  });

  router.post(
    '/platform/deals/:id/decision',
    requireAdminAuth,
    requirePermission('deals.approve'),
    (req: AuthedRequest, res) => {
      const { action, reason } = req.body as {
        action?: 'approve' | 'publish' | 'reject' | 'suspend' | 'expire';
        reason?: string;
      };
      const deal = db.getEntity<GroupDeal>('groupDeals', req.params.id);
      if (!deal) {
        res.status(404).json({ error: 'Deal not found' });
        return;
      }
      if ((action === 'reject' || action === 'suspend') && (!reason || !reason.trim())) {
        res.status(400).json({ error: `A reason is required to ${action} a deal.` });
        return;
      }
      let nextWf: DealWorkflowStatus;
      if (action === 'approve') nextWf = 'approved';
      else if (action === 'publish') nextWf = 'published';
      else if (action === 'reject') nextWf = 'rejected';
      else if (action === 'suspend') nextWf = 'suspended';
      else if (action === 'expire') nextWf = 'expired';
      else {
        res.status(400).json({ error: 'Invalid deal decision action.' });
        return;
      }

      const merchant = db.getEntity<Merchant>('merchants', deal.merchantId) ?? undefined;
      const stamp = nowTimestamp();
      const candidate: GroupDeal = {
        ...deal,
        workflowStatus: nextWf,
        reviewReason: reason?.trim() || deal.reviewReason,
        reviewedBy: req.admin!.name,
        reviewedAt: stamp,
        statusHistory: [
          ...(deal.statusHistory ?? []),
          { status: nextWf, actor: req.admin!.name, reason: reason?.trim(), timestamp: stamp },
        ],
        status: 'inactive',
      };
      candidate.status = isDealLiveForUsers(candidate, merchant) ? 'active' : 'inactive';

      db.upsertEntity('groupDeals', candidate, { status: nextWf, parentId: candidate.merchantId });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `Deal ${action}`,
        target: `${deal.title} (${deal.id})`,
        details: JSON.stringify({ previousStatus: deal.workflowStatus, nextStatus: nextWf, reason: reason?.trim() || '' }),
      });
      res.json({ deal: candidate });
    }
  );

  // =========================================================================
  // 12. PLATFORM CMS — BOOKING MANAGEMENT (Section 13)
  // =========================================================================

  router.get('/platform/bookings', requireAdminAuth, requirePermission('bookings.read'), (_req, res) => {
    res.json({ bookings: db.listCollection<Booking>('bookings') });
  });

  router.patch(
    '/platform/bookings/:id',
    requireAdminAuth,
    requirePermission('bookings.manage'),
    (req: AuthedRequest, res) => {
      const booking = db.getEntity<Booking>('bookings', req.params.id);
      if (!booking) {
        res.status(404).json({ error: 'Booking not found' });
        return;
      }
      const { status, cancellationReason, disputeStatus, disputeNotes } = req.body as Partial<Booking>;
      const updated: Booking = {
        ...booking,
        status: status ?? booking.status,
        cancellationReason: cancellationReason !== undefined ? cancellationReason : booking.cancellationReason,
        cancelledAt: status === 'cancelled' && !booking.cancelledAt ? nowTimestamp() : booking.cancelledAt,
        disputeStatus: disputeStatus ?? booking.disputeStatus ?? 'none',
        disputeNotes: disputeNotes !== undefined ? disputeNotes : booking.disputeNotes,
      };
      db.upsertEntity('bookings', updated, { status: updated.status, parentId: updated.merchantId });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated Booking Record',
        target: `Booking #${booking.id} (${updated.status})`,
        details: JSON.stringify({ status: updated.status, disputeStatus: updated.disputeStatus }),
      });
      res.json({ booking: updated });
    }
  );

  // =========================================================================
  // 13. PLATFORM CMS — MEMBERSHIP & REWARDS (Section 14)
  // =========================================================================

  router.get('/platform/rewards', requireAdminAuth, requirePermission('rewards.read'), (_req, res) => {
    const state = db.getFullState();
    res.json({
      membershipLevels: state.membershipLevels,
      pointsRules: state.pointsRules,
      pointsTransactions: state.pointsTransactions,
      dailyCheckinConfig: state.dailyCheckinConfig,
      rewardsCatalog: state.rewardsCatalog,
      referralConfig: state.referralConfig,
      referralRecords: state.referralRecords,
    });
  });

  router.post(
    '/platform/rewards/membership-levels',
    requireAdminAuth,
    requirePermission('rewards.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<MembershipLevel, 'id'> & { id?: string };
      if (!body.name?.en?.trim()) {
        res.status(400).json({ error: 'English level name is required.' });
        return;
      }
      const existing = body.id ? db.getEntity<MembershipLevel>('membershipLevels', body.id) : null;
      const all = db.listCollection<MembershipLevel>('membershipLevels');
      const hasThresholds = body.minPointsRequired !== null && body.minPointsRequired !== undefined;
      const record: MembershipLevel = {
        id: existing?.id ?? body.id ?? generateId('tier'),
        name: {
          en: body.name.en.trim(),
          zh: body.name.zh?.trim() || body.name.en.trim(),
          km: body.name.km?.trim() || body.name.en.trim(),
        },
        benefits: Array.isArray(body.benefits) ? body.benefits.filter(Boolean) : [],
        upgradeRequirement: body.upgradeRequirement?.trim() || 'Pending platform configuration',
        minPointsRequired: hasThresholds ? Number(body.minPointsRequired) : null,
        validityDays: body.validityDays !== null && body.validityDays !== undefined ? Number(body.validityDays) : null,
        displayOrder: Number(body.displayOrder ?? existing?.displayOrder ?? all.length + 1),
        status: body.status === 'active' ? 'active' : 'inactive',
        configurationStatus: hasThresholds ? 'configured' : 'pending_configuration',
      };
      db.upsertEntity('membershipLevels', record, { sortOrder: record.displayOrder, status: record.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Membership Level' : 'Created Membership Level',
        target: record.name.en,
        details: JSON.stringify({ minPointsRequired: record.minPointsRequired, status: record.status }),
      });
      res.status(existing ? 200 : 201).json({ membershipLevel: record });
    }
  );

  router.put(
    '/platform/rewards/points-rules/:id',
    requireAdminAuth,
    requirePermission('rewards.manage'),
    (req: AuthedRequest, res) => {
      const existing = db.getEntity<PointsRule>('pointsRules', req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Points rule not found' });
        return;
      }
      const body = req.body as Partial<PointsRule>;
      const pts =
        body.pointsAmount === null || body.pointsAmount === undefined || String(body.pointsAmount) === ''
          ? null
          : Number(body.pointsAmount);
      const updated: PointsRule = {
        ...existing,
        label: body.label?.trim() || existing.label,
        description: body.description?.trim() ?? existing.description,
        pointsAmount: pts,
        status: body.status ?? existing.status,
        configurationStatus: pts !== null ? 'configured' : 'pending_configuration',
      };
      db.upsertEntity('pointsRules', updated, { status: updated.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated Points Rule',
        target: `${updated.label} (${pts === null ? 'Pending' : `${pts} pts`})`,
        details: JSON.stringify({ ruleId: updated.id, pointsAmount: pts, status: updated.status }),
      });
      res.json({ pointsRule: updated });
    }
  );

  router.post(
    '/platform/rewards/points-adjust',
    requireAdminAuth,
    requirePermission('rewards.adjust_points'),
    (req: AuthedRequest, res) => {
      const { userId, delta, reason } = req.body as { userId?: string; delta?: number; reason?: string };
      if (!userId || typeof delta !== 'number' || !Number.isFinite(delta) || delta === 0) {
        res.status(400).json({ error: 'Valid userId and non-zero numeric delta are required.' });
        return;
      }
      if (!reason || reason.trim().length < 3) {
        res.status(400).json({ error: 'Adjustment reason is required for audit trail.' });
        return;
      }
      try {
        const result = db.adjustUserPoints(userId, Math.trunc(delta), reason.trim(), {
          id: req.admin!.id,
          name: req.admin!.name,
        });
        res.status(201).json(result);
      } catch (err) {
        res.status(404).json({ error: err instanceof Error ? err.message : 'Points adjustment failed' });
      }
    }
  );

  router.put(
    '/platform/rewards/checkin',
    requireAdminAuth,
    requirePermission('rewards.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as DailyCheckinConfig;
      const updated: DailyCheckinConfig = {
        ...body,
        configurationStatus: body.baseRewardPoints !== null ? 'configured' : 'pending_configuration',
        updatedAt: nowTimestamp(),
      };
      db.setSingleton('dailyCheckinConfig', updated);
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated Daily Check-in Config',
        target: `Enabled: ${updated.enabled}, Base: ${updated.baseRewardPoints ?? 'Pending'}`,
      });
      res.json({ dailyCheckinConfig: updated });
    }
  );

  router.post(
    '/platform/rewards/catalog',
    requireAdminAuth,
    requirePermission('rewards.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<RewardItem, 'id'> & { id?: string };
      if (!body.title?.trim()) {
        res.status(400).json({ error: 'Reward title is required.' });
        return;
      }
      const existing = body.id ? db.getEntity<RewardItem>('rewardsCatalog', body.id) : null;
      const pts =
        body.pointsRequired === null || body.pointsRequired === undefined ? null : Number(body.pointsRequired);
      const record: RewardItem = {
        id: existing?.id ?? body.id ?? generateId('rew'),
        title: body.title.trim(),
        description: body.description?.trim() ?? '',
        pointsRequired: pts,
        stock: body.stock === null || body.stock === undefined ? null : Number(body.stock),
        redemptionRules: body.redemptionRules?.trim() ?? '',
        status: body.status === 'active' ? 'active' : 'inactive',
        configurationStatus: pts !== null ? 'configured' : 'pending_configuration',
      };
      db.upsertEntity('rewardsCatalog', record, { status: record.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Reward Item' : 'Created Reward Item',
        target: record.title,
      });
      res.status(existing ? 200 : 201).json({ reward: record });
    }
  );

  router.put(
    '/platform/rewards/referral',
    requireAdminAuth,
    requirePermission('rewards.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as ReferralConfig;
      const configured = body.referrerPoints !== null || body.refereePoints !== null;
      const updated: ReferralConfig = {
        ...body,
        configurationStatus: configured ? 'configured' : 'pending_configuration',
        updatedAt: nowTimestamp(),
      };
      db.setSingleton('referralConfig', updated);
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated Referral Config',
        target: `Enabled: ${updated.enabled}`,
      });
      res.json({ referralConfig: updated });
    }
  );

  // =========================================================================
  // 14. PLATFORM CMS — REVIEW MANAGEMENT (Section 15)
  // =========================================================================

  router.patch(
    '/platform/reviews/:id/status',
    requireAdminAuth,
    requirePermission('reviews.moderate'),
    (req: AuthedRequest, res) => {
      const { status } = req.body as { status?: Review['status'] };
      const rev = db.getEntity<Review>('reviews', req.params.id);
      if (!rev) {
        res.status(404).json({ error: 'Review not found' });
        return;
      }
      if (!status || !['approved', 'pending', 'hidden', 'reported'].includes(status)) {
        res.status(400).json({ error: 'Invalid review status.' });
        return;
      }
      const updated: Review = { ...rev, status };
      db.upsertEntity('reviews', updated, { status, parentId: rev.merchantId });
      // Sync review tag counts from real approved reviews
      const allReviews = db.listCollection<Review>('reviews');
      const syncedTags = syncReviewTagMentionCounts(allReviews, db.listCollection<ReviewTag>('reviewTags'));
      syncedTags.forEach((t, idx) => db.upsertEntity('reviewTags', t, { sortOrder: idx + 1, status: t.status }));

      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `Moderated Review -> ${status}`,
        target: `Review #${rev.id} (${rev.userName})`,
      });
      res.json({ review: updated, reviewTags: syncedTags });
    }
  );

  router.patch(
    '/platform/reviews/tags/:id',
    requireAdminAuth,
    requirePermission('reviews.moderate'),
    (req: AuthedRequest, res) => {
      const { status } = req.body as { status?: ReviewTag['status'] };
      const tag = db.getEntity<ReviewTag>('reviewTags', req.params.id);
      if (!tag) {
        res.status(404).json({ error: 'Review tag not found' });
        return;
      }
      if (!status || !['approved', 'pending', 'disabled'].includes(status)) {
        res.status(400).json({ error: 'Invalid review tag status' });
        return;
      }
      const updated: ReviewTag = { ...tag, status };
      db.upsertEntity('reviewTags', updated, { status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `Review Tag -> ${status}`,
        target: tag.keyword,
      });
      res.json({ reviewTag: updated });
    }
  );

  router.patch(
    '/platform/reviews/photos/:merchantId/:photoId',
    requireAdminAuth,
    requirePermission('reviews.moderate'),
    (req: AuthedRequest, res) => {
      const { approvalStatus } = req.body as { approvalStatus?: MerchantPhoto['approvalStatus'] };
      const merchant = db.getEntity<Merchant>('merchants', req.params.merchantId);
      if (!merchant) {
        res.status(404).json({ error: 'Merchant not found' });
        return;
      }
      const updatedPhotos = merchant.photos.map((p) =>
        p.id === req.params.photoId && approvalStatus ? { ...p, approvalStatus } : p
      );
      const updated = { ...merchant, photos: updatedPhotos };
      db.upsertEntity('merchants', updated, { status: updated.status, parentId: updated.mainCategoryId });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: `Merchant Photo -> ${approvalStatus}`,
        target: `${merchant.name} (${req.params.photoId})`,
      });
      res.json({ merchant: updated });
    }
  );

  router.patch(
    '/platform/reviews/ai-summary/:merchantId',
    requireAdminAuth,
    requirePermission('reviews.moderate'),
    (req: AuthedRequest, res) => {
      const { aiSummaryEnabled, aiSummaryOverride } = req.body as {
        aiSummaryEnabled?: boolean;
        aiSummaryOverride?: string;
      };
      const merchant = db.getEntity<Merchant>('merchants', req.params.merchantId);
      if (!merchant) {
        res.status(404).json({ error: 'Merchant not found' });
        return;
      }
      const updated: Merchant = {
        ...merchant,
        aiSummaryEnabled: aiSummaryEnabled !== undefined ? aiSummaryEnabled : merchant.aiSummaryEnabled,
        aiSummaryOverride: aiSummaryOverride !== undefined ? aiSummaryOverride : merchant.aiSummaryOverride,
      };
      db.upsertEntity('merchants', updated, { status: updated.status, parentId: updated.mainCategoryId });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated AI Review Summary Config',
        target: merchant.name,
      });
      res.json({ merchant: updated });
    }
  );

  // =========================================================================
  // 15. PLATFORM CMS — NOTIFICATION MANAGEMENT (Section 16 — Safe Simulated Mode)
  // =========================================================================

  router.get('/platform/notifications', requireAdminAuth, requirePermission('notifications.read'), (_req, res) => {
    res.json({
      templates: db.listCollection<NotificationTemplate>('notificationTemplates'),
      dispatches: db.listCollection<PlatformNotificationDispatch>('notificationDispatches'),
    });
  });

  router.post(
    '/platform/notifications/templates',
    requireAdminAuth,
    requirePermission('notifications.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as Omit<NotificationTemplate, 'id' | 'updatedAt'> & { id?: string };
      if (!body.name?.trim() || !body.titleTemplate?.trim()) {
        res.status(400).json({ error: 'Template name and title are required.' });
        return;
      }
      const existing = body.id ? db.getEntity<NotificationTemplate>('notificationTemplates', body.id) : null;
      const record: NotificationTemplate = {
        id: existing?.id ?? body.id ?? generateId('ntpl'),
        name: body.name.trim(),
        channel: body.channel === 'push' ? 'push' : 'in_app',
        audience: body.audience ?? 'users',
        titleTemplate: body.titleTemplate.trim(),
        bodyTemplate: body.bodyTemplate?.trim() ?? '',
        status: body.status === 'inactive' ? 'inactive' : 'active',
        updatedAt: nowTimestamp(),
      };
      db.upsertEntity('notificationTemplates', record, { status: record.status });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: existing ? 'Updated Notification Template' : 'Created Notification Template',
        target: record.name,
      });
      res.status(existing ? 200 : 201).json({ template: record });
    }
  );

  router.post(
    '/platform/notifications/dispatch',
    requireAdminAuth,
    requirePermission('notifications.manage'),
    (req: AuthedRequest, res) => {
      const body = req.body as {
        templateId?: string;
        channel: 'push' | 'in_app';
        targetAudience: PlatformNotificationDispatch['targetAudience'];
        targetId?: string;
        title: string;
        body: string;
      };
      if (!body.title?.trim() || !body.body?.trim()) {
        res.status(400).json({ error: 'Notification title and message body are required.' });
        return;
      }
      // Safe mode: never send real external push notifications during dev/testing
      const dispatch: PlatformNotificationDispatch = {
        id: generateId('ndisp'),
        templateId: body.templateId,
        channel: body.channel === 'push' ? 'push' : 'in_app',
        targetAudience: body.targetAudience ?? 'all_users',
        targetId: body.targetId?.trim() || undefined,
        title: body.title.trim(),
        body: body.body.trim(),
        deliveryStatus: body.channel === 'push' ? 'simulated_queued' : 'recorded_in_app',
        sentBy: req.admin!.name,
        createdAt: nowTimestamp(),
      };
      db.upsertEntity('notificationDispatches', dispatch, { status: dispatch.deliveryStatus });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Recorded Notification Dispatch (Safe Mode)',
        target: `${dispatch.title} (${dispatch.targetAudience})`,
      });
      res.status(201).json({ dispatch });
    }
  );

  // =========================================================================
  // 16. PLATFORM CMS — FINANCE (Section 17)
  // =========================================================================

  router.get('/platform/finance', requireAdminAuth, requirePermission('finance.read'), (_req, res) => {
    const transactions = db.listCollection<TransactionRecord>('transactions');
    const settlements = db.listCollection<SettlementRecord>('settlements');
    const refunds = db.listCollection<RefundRecord>('refunds');
    const settings = db.getSingleton<PlatformSettings>('platformSettings', db.getFullState().platformSettings);

    const completed = transactions.filter((t) => t.status === 'completed');
    const refunded = transactions.filter((t) => t.status === 'refunded');

    res.json({
      transactions,
      settlements,
      refunds,
      commissionRatePercent: settings.commissionRatePercent,
      summary: {
        grossVolume: completed.reduce((s, t) => s + t.amount, 0),
        platformRevenue: completed.reduce((s, t) => s + t.commission, 0),
        merchantNetPayable: completed.reduce((s, t) => s + t.netAmount, 0),
        refundedVolume: refunded.reduce((s, t) => s + t.amount, 0),
        paidSettlements: settlements.filter((s) => s.status === 'paid').reduce((sum, s) => sum + s.payoutAmount, 0),
      },
    });
  });

  router.post(
    '/platform/finance/settlements/:id/pay',
    requireAdminAuth,
    requirePermission('finance.manage'),
    (req: AuthedRequest, res) => {
      const st = db.getEntity<SettlementRecord>('settlements', req.params.id);
      if (!st) {
        res.status(404).json({ error: 'Settlement record not found' });
        return;
      }
      const updated: SettlementRecord = { ...st, status: 'paid', paidAt: todayIso() };
      db.upsertEntity('settlements', updated, { status: 'paid', parentId: st.merchantId });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Marked Settlement Paid',
        target: `Settlement #${st.id} ($${st.payoutAmount.toFixed(2)})`,
      });
      res.json({ settlement: updated });
    }
  );

  router.post(
    '/platform/finance/refunds/:id/decision',
    requireAdminAuth,
    requirePermission('finance.manage'),
    (req: AuthedRequest, res) => {
      const { decision } = req.body as { decision?: 'approved' | 'rejected' };
      if (decision !== 'approved' && decision !== 'rejected') {
        res.status(400).json({ error: 'Decision must be approved or rejected.' });
        return;
      }
      try {
        const refund = db.processRefundDecision(req.params.id, decision, {
          id: req.admin!.id,
          name: req.admin!.name,
        });
        res.json({ refund });
      } catch (err) {
        res.status(404).json({ error: err instanceof Error ? err.message : 'Refund update failed' });
      }
    }
  );

  // =========================================================================
  // 17. PLATFORM CMS — ANALYTICS & REPORTS (Section 18)
  // =========================================================================

  router.get('/platform/analytics', requireAdminAuth, requirePermission('analytics.read'), (_req, res) => {
    const state = db.getFullState();
    const totalVouchers = state.vouchers.length;
    const redeemedVouchers = state.vouchers.filter((v) => v.status === 'redeemed').length;

    const shopPerformance = state.merchants.map((m) => ({
      id: m.id,
      name: m.name,
      city: m.city,
      status: m.status,
      rating: m.rating,
      reviewCount: m.reviewCount,
      views: m.views,
      favorites: m.favorites,
      bookings: state.bookings.filter((b) => b.merchantId === m.id).length,
      dealsSold: state.groupDeals
        .filter((d) => d.merchantId === m.id)
        .reduce((s, d) => s + d.soldCount, 0),
    }));

    const productPerformance = state.products.map((p) => ({
      id: p.id,
      name: p.name,
      merchantName: state.merchants.find((m) => m.id === p.merchantId)?.name ?? p.merchantId,
      categoryName: state.productCategories.find((c) => c.id === p.productCategoryId)?.name.en ?? p.productCategoryId,
      price: p.price,
      status: p.status,
    }));

    const communityEngagement = {
      totalPosts: state.communityPosts.length,
      merchantPosts: state.communityPosts.filter((p) => p.authorType === 'merchant').length,
      userPosts: state.communityPosts.filter((p) => p.authorType === 'user').length,
      publishedPosts: state.communityPosts.filter((p) => p.status === 'published').length,
      pendingPosts: state.communityPosts.filter((p) => p.status === 'pending_review').length,
      totalLikes: state.communityPosts.reduce((s, p) => s + p.likesCount, 0),
      totalComments: state.communityPosts.reduce((s, p) => s + p.commentsCount, 0),
      openReports: state.communityReports.filter((r) => r.status === 'pending').length,
    };

    const completedTx = state.transactions.filter((t) => t.status === 'completed');

    res.json({
      users: {
        total: state.users.length,
        active: state.users.filter((u) => u.status === 'active').length,
        suspended: state.users.filter((u) => u.status === 'suspended').length,
      },
      merchants: {
        total: state.merchants.length,
        active: state.merchants.filter((m) => m.status === 'active').length,
        pending: state.merchants.filter((m) => m.status === 'pending').length,
        suspended: state.merchants.filter((m) => m.status === 'suspended').length,
        rejected: state.merchants.filter((m) => m.status === 'rejected').length,
      },
      shopPerformance,
      productPerformance,
      deals: {
        total: state.groupDeals.length,
        published: state.groupDeals.filter((d) => d.workflowStatus === 'published' || d.workflowStatus === 'approved').length,
        pendingApproval: state.groupDeals.filter((d) => d.workflowStatus === 'pending_approval').length,
        totalSold: state.groupDeals.reduce((s, d) => s + d.soldCount, 0),
      },
      vouchers: {
        totalClaims: totalVouchers,
        redeemed: redeemedVouchers,
        active: state.vouchers.filter((v) => v.status === 'active').length,
        redemptionRatePercent: totalVouchers > 0 ? Number(((redeemedVouchers / totalVouchers) * 100).toFixed(1)) : 0,
      },
      communityEngagement,
      bookings: {
        total: state.bookings.length,
        confirmed: state.bookings.filter((b) => b.status === 'confirmed').length,
        completed: state.bookings.filter((b) => b.status === 'completed').length,
        cancelled: state.bookings.filter((b) => b.status === 'cancelled').length,
        pending: state.bookings.filter((b) => b.status === 'pending').length,
      },
      revenue: {
        gmv: completedTx.reduce((s, t) => s + t.amount, 0),
        platformRevenue: completedTx.reduce((s, t) => s + t.commission, 0),
        transactionCount: completedTx.length,
      },
    });
  });

  // =========================================================================
  // 18. PLATFORM CMS — SYSTEM SETTINGS (Section 19)
  // =========================================================================

  router.get('/platform/settings', requireAdminAuth, requirePermission('settings.read'), (_req, res) => {
    res.json({ settings: db.getFullState().platformSettings });
  });

  router.patch(
    '/platform/settings',
    requireAdminAuth,
    requirePermission('settings.manage'),
    (req: AuthedRequest, res) => {
      const current = db.getFullState().platformSettings;
      const updates = req.body as Partial<PlatformSettings>;
      if (updates.searchConfig) {
        const sc = { ...current.searchConfig, ...updates.searchConfig };
        if (sc.defaultNearbyRadiusKm !== undefined && (sc.defaultNearbyRadiusKm < 0.5 || sc.defaultNearbyRadiusKm > 50)) {
          res.status(400).json({ error: 'Default Nearby radius must be between 0.5 km and 50 km.' });
          return;
        }
        updates.searchConfig = sc as PlatformSettings['searchConfig'];
      }
      if (updates.enabledLanguages && updates.enabledLanguages.length === 0) {
        res.status(400).json({ error: 'At least one supported language must remain enabled.' });
        return;
      }
      const next: PlatformSettings = {
        ...current,
        ...updates,
        notifications: updates.notifications
          ? { ...current.notifications, ...updates.notifications }
          : current.notifications,
        appConfig: updates.appConfig ? { ...current.appConfig, ...updates.appConfig } : current.appConfig,
      };
      db.setSingleton('platformSettings', next);
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated System Settings',
        target: Object.keys(updates).join(', '),
        details: JSON.stringify(updates),
      });
      res.json({ settings: next });
    }
  );

  // =========================================================================
  // 19. PLATFORM CMS — ADMIN ROLES & PERMISSIONS (Section 19)
  // =========================================================================

  router.get('/platform/rbac', requireAdminAuth, requirePermission('rbac.read'), (_req, res) => {
    const admins = db.listCollection<AdminAccount>('adminAccounts');
    const roles = db.listCollection<RolePermission>('roles');
    const credRows = db.db.prepare('SELECT admin_id FROM admin_credentials').all() as { admin_id: string }[];
    const hasPwdSet = new Set(credRows.map((r) => r.admin_id));
    res.json({
      admins: admins.map((a) => ({ ...a, hasPasswordConfigured: hasPwdSet.has(a.id) })),
      roles,
      permissionCatalog: PERMISSION_CATALOG,
    });
  });

  router.post(
    '/platform/rbac/admins',
    requireAdminAuth,
    requirePermission('rbac.manage'),
    (req: AuthedRequest, res) => {
      const { name, email, roleId, password } = req.body as {
        name?: string;
        email?: string;
        roleId?: string;
        password?: string;
      };
      if (!name?.trim() || !email?.trim() || !roleId) {
        res.status(400).json({ error: 'Admin name, email, and role are required.' });
        return;
      }
      if (!password || password.trim().length < 8) {
        res.status(400).json({ error: 'Initial password must be at least 8 characters.' });
        return;
      }
      if (!db.getEntity<RolePermission>('roles', roleId)) {
        res.status(400).json({ error: 'Selected role does not exist.' });
        return;
      }
      const existingAdmins = db.listCollection<AdminAccount>('adminAccounts');
      if (existingAdmins.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
        res.status(409).json({ error: 'An admin account with this email already exists.' });
        return;
      }
      const acc: AdminAccount = {
        id: generateId('adm'),
        name: name.trim(),
        email: email.trim().toLowerCase(),
        roleId,
        lastActive: 'Never',
        status: 'active',
      };
      db.upsertEntity('adminAccounts', acc, { status: 'active', parentId: roleId });
      setAdminPassword(db, acc.id, password.trim());
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Created Admin Account',
        target: `${acc.name} (${acc.email} · ${roleId})`,
      });
      res.status(201).json({ admin: { ...acc, hasPasswordConfigured: true } });
    }
  );

  router.patch(
    '/platform/rbac/admins/:id',
    requireAdminAuth,
    requirePermission('rbac.manage'),
    (req: AuthedRequest, res) => {
      const { status, roleId, password } = req.body as {
        status?: ActiveStatus;
        roleId?: string;
        password?: string;
      };
      const acc = db.getEntity<AdminAccount>('adminAccounts', req.params.id);
      if (!acc) {
        res.status(404).json({ error: 'Admin account not found' });
        return;
      }
      if (acc.id === req.admin!.id && status === 'inactive') {
        res.status(400).json({ error: 'You cannot disable your own active admin session account.' });
        return;
      }
      const updated: AdminAccount = {
        ...acc,
        status: status ?? acc.status,
        roleId: roleId && db.getEntity<RolePermission>('roles', roleId) ? roleId : acc.roleId,
      };
      db.upsertEntity('adminAccounts', updated, { status: updated.status, parentId: updated.roleId });
      if (password && password.trim().length >= 8) {
        setAdminPassword(db, acc.id, password.trim());
      }
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Updated Admin Account',
        target: `${updated.name} (Role: ${updated.roleId}, Status: ${updated.status})`,
      });
      res.json({ admin: updated });
    }
  );

  router.post(
    '/platform/rbac/roles',
    requireAdminAuth,
    requirePermission('rbac.manage'),
    (req: AuthedRequest, res) => {
      const { name, description, permissions } = req.body as {
        name?: string;
        description?: string;
        permissions?: string[];
      };
      if (!name?.trim()) {
        res.status(400).json({ error: 'Role name is required.' });
        return;
      }
      const validSet = new Set(ALL_PERMISSION_KEYS);
      const safePerms = Array.isArray(permissions) ? permissions.filter((p) => validSet.has(p)) : [];
      const role: RolePermission = {
        id: generateId('role'),
        name: name.trim(),
        description: description?.trim() ?? '',
        permissions: safePerms,
      };
      db.upsertEntity('roles', role, { status: 'active' });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Created Admin Role',
        target: `${role.name} (${safePerms.length} permissions)`,
      });
      res.status(201).json({ role });
    }
  );

  router.put(
    '/platform/rbac/roles/:id',
    requireAdminAuth,
    requirePermission('rbac.manage'),
    (req: AuthedRequest, res) => {
      const existing = db.getEntity<RolePermission>('roles', req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Role not found' });
        return;
      }
      const { name, description, permissions } = req.body as Partial<RolePermission>;
      const validSet = new Set(ALL_PERMISSION_KEYS);
      const safePerms = Array.isArray(permissions)
        ? permissions.filter((p) => validSet.has(p))
        : existing.permissions;
      if (existing.id === 'role_super' && !safePerms.includes('rbac.manage')) {
        res.status(400).json({ error: 'Super Admin role must retain rbac.manage permission.' });
        return;
      }
      const updated: RolePermission = {
        ...existing,
        name: name?.trim() || existing.name,
        description: description?.trim() ?? existing.description,
        permissions: safePerms,
      };
      db.upsertEntity('roles', updated, { status: 'active' });
      db.appendAuditLog({
        actor: req.admin!.name,
        actorId: req.admin!.id,
        system: 'Platform CMS',
        action: 'Permission Changes',
        target: `${updated.name} (${updated.permissions.length} permissions)`,
        details: JSON.stringify({ roleId: updated.id, permissions: updated.permissions }),
      });
      res.json({ role: updated });
    }
  );

  // =========================================================================
  // 20. PLATFORM CMS — AUDIT LOGS (Section 19)
  // =========================================================================

  router.get('/platform/audit-logs', requireAdminAuth, requirePermission('audit.read'), (req, res) => {
    const limit = Math.min(500, Math.max(10, Number(req.query.limit ?? 200)));
    res.json({ auditLogs: db.listAuditLogs(limit) });
  });

  return router;
}
