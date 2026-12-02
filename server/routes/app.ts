import express from 'express';
import {
  computeWordCount,
  isBannerLive,
  isFeaturedShopLive,
  syncReviewTagMentionCounts,
} from '../../src/logic/topgoEngine';
import type {
  Booking,
  CommunityMediaItem,
  CommunityPost,
  CommunityPostStatus,
  CommunityReport,
  GroupDeal,
  HomepageBanner,
  HomepageSectionConfig,
  Language,
  MembershipLevel,
  Merchant,
  PaymentMethod,
  PlatformNotificationDispatch,
  PlatformSettings,
  PointsTransaction,
  Product,
  Review,
  ReviewTag,
  RewardItem,
  ShopCategory,
  ShopSubcategory,
  TransactionRecord,
  UserAccount,
  UserNotification,
  UserPreferences,
  Voucher,
} from '../../src/types/topgo';
import {
  type UserAuthedRequest,
  createUserSession,
  requireUserAuth,
  resolveUserFromToken,
  revokeUserSession,
} from '../auth';
import {
  TopGoDatabase,
  generateId,
  isDealLiveForUsers,
  nowTimestamp,
  todayIso,
} from '../db';
import { AiServiceError, runGeminiDiscovery, runGeminiHelpWrite } from '../ai';

const MAX_COMMUNITY_MEDIA_ITEMS = 9;
const MAX_MEDIA_BYTES = 20 * 1024 * 1024;
const MAX_VIDEO_DURATION_SEC = 60;

function isValidMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('data:video/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function estimateDataUriBytes(url: string): number {
  if (!url.startsWith('data:')) return 0;
  const commaIdx = url.indexOf(',');
  if (commaIdx === -1) return 0;
  const b64 = url.slice(commaIdx + 1);
  return Math.floor((b64.length * 3) / 4);
}

function withDerivedVoucherStatus(v: Voucher, today = todayIso()): Voucher {
  if (v.status === 'active' && v.validUntil && v.validUntil < today) {
    return { ...v, status: 'expired' };
  }
  return v;
}

export function createAppRouter(db: TopGoDatabase): express.Router {
  const router = express.Router();
  const authUser = requireUserAuth(db);

  function getOptionalUser(req: express.Request): UserAccount | null {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return null;
    return resolveUserFromToken(db, header.slice(7).trim());
  }

  // =========================================================================
  // 1. CONSUMER AUTHENTICATION & SESSION MANAGEMENT
  // =========================================================================

  router.get('/auth/accounts', (_req, res) => {
    const users = db.listCollection<UserAccount>('users').filter((u) => u.status === 'active');
    res.json({
      accounts: users.map((u) => ({
        id: u.id,
        name: u.name,
        city: u.city,
        language: u.language,
        membershipLevelId: u.membershipLevelId ?? 'tier_member',
      })),
    });
  });

  router.post('/auth/session', (req, res) => {
    const { userId } = req.body as { userId?: string };
    const targetId = userId?.trim() || 'u_dara';
    const user = db.getEntity<UserAccount>('users', targetId);
    if (!user) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }
    if (user.status !== 'active') {
      res.status(403).json({ error: 'This user account is suspended.' });
      return;
    }
    const session = createUserSession(db, user.id);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      user,
    });
  });

  router.post('/auth/logout', authUser, (req: UserAuthedRequest, res) => {
    if (req.userToken) {
      revokeUserSession(db, req.userToken);
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // 2. PUBLIC DISCOVERY READS (Config, Home, Deals, Products, Community)
  // =========================================================================

  router.get('/config', (_req, res) => {
    res.json(db.getPublicAppConfig());
  });

  router.get('/home', (_req, res) => {
    const today = todayIso();
    const full = db.getFullState();
    const activeMerchants = full.merchants.filter((m) => m.status === 'active');
    const activeBanners = full.banners
      .filter((b: HomepageBanner) => isBannerLive(b, today))
      .sort((a, b) => a.displayOrder - b.displayOrder);
    const activeFeatured = full.featuredShops
      .filter((fs) => isFeaturedShopLive(fs, today))
      .sort((a, b) => a.displayPosition - b.displayPosition);
    const liveDeals = db.getPublicAppDeals();
    const publishedProducts = full.products.filter(
      (p) => p.status === 'published' && activeMerchants.some((m) => m.id === p.merchantId)
    );
    const publishedCommunity = full.communityPosts.filter((p) => {
      if (p.status !== 'published') return false;
      if (p.authorType === 'merchant' && p.merchantId) {
        return activeMerchants.some((m) => m.id === p.merchantId);
      }
      return true;
    });
    res.json({
      banners: activeBanners,
      featuredShops: activeFeatured,
      deals: liveDeals,
      products: publishedProducts,
      communityPreview: publishedCommunity.slice(0, 6),
      sections: full.homepageSections
        .filter((s: HomepageSectionConfig) => s.visible)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    });
  });

  router.get('/deals', (req, res) => {
    const user = getOptionalUser(req);
    const deals = db.getPublicAppDeals();
    const vouchers = user
      ? db.listCollection<Voucher>('vouchers').filter((v) => v.userId === user.id && v.status !== 'voided')
      : [];
    const userClaimedCounts: Record<string, number> = {};
    for (const v of vouchers) {
      if (v.dealId) {
        userClaimedCounts[v.dealId] = (userClaimedCounts[v.dealId] ?? 0) + 1;
      }
    }
    res.json({ deals, userClaimedCounts });
  });

  router.get('/products', (_req, res) => {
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

  router.get('/community', (req, res) => {
    const user = getOptionalUser(req);
    const likedSet = user ? db.listLikedPostIdsForUser(user.id) : new Set<string>();
    const activeMerchantIds = new Set(
      db
        .listCollection<Merchant>('merchants')
        .filter((m) => m.status === 'active')
        .map((m) => m.id)
    );
    const posts = db
      .listCollection<CommunityPost>('communityPosts')
      .filter((p) => {
        if (p.status !== 'published') return false;
        if (p.authorType === 'merchant' && p.merchantId && !activeMerchantIds.has(p.merchantId)) {
          return false;
        }
        return true;
      })
      .map((p) => ({
        ...p,
        likedByCurrentUser: likedSet.has(p.id),
      }));
    res.json({ posts });
  });

  router.get('/community/users/:userId', (req, res) => {
    const targetUser = db.getEntity<UserAccount>('users', req.params.userId);
    if (!targetUser) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const prefs = db.getUserPreferences(targetUser.id);
    if (prefs.profileVisibility === 'private') {
      res.json({
        profile: {
          id: targetUser.id,
          name: targetUser.name,
          city: targetUser.city,
          joinedAt: targetUser.joinedAt,
          profileVisibility: 'private',
          posts: [],
        },
      });
      return;
    }
    const posts = db
      .listCollection<CommunityPost>('communityPosts')
      .filter((p) => p.authorType === 'user' && p.authorId === targetUser.id && p.status === 'published');
    res.json({
      profile: {
        id: targetUser.id,
        name: targetUser.name,
        city: targetUser.city,
        joinedAt: targetUser.joinedAt,
        profileVisibility: prefs.profileVisibility,
        savedCount: prefs.showSavedInProfile ? targetUser.savedShopIds.length : undefined,
        postsCount: posts.length,
        posts,
      },
    });
  });

  // =========================================================================
  // 3. AUTHENTICATED USER PROFILE, ACTIVITIES, CHECK-IN, REWARDS & PREFS
  // =========================================================================

  router.get('/me', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const today = todayIso();
    const bookings = db.listCollection<Booking>('bookings').filter((b) => b.userId === user.id);
    const vouchers = db
      .listCollection<Voucher>('vouchers')
      .filter((v) => v.userId === user.id)
      .map((v) => withDerivedVoucherStatus(v, today));
    const pointsTransactions = db
      .listCollection<PointsTransaction>('pointsTransactions')
      .filter((p) => p.userId === user.id);
    const notifications = db
      .listCollection<UserNotification>('notifications')
      .filter((n) => !n.userId || n.userId === user.id);
    const platformAnnouncements = db
      .listCollection<PlatformNotificationDispatch>('notificationDispatches')
      .filter(
        (d) =>
          d.targetAudience === 'all_users' ||
          (d.targetAudience === 'specific_user' && d.targetId === user.id)
      );
    const likedSet = db.listLikedPostIdsForUser(user.id);
    const myCommunityPosts = db
      .listCollection<CommunityPost>('communityPosts')
      .filter((p) => p.authorType === 'user' && p.authorId === user.id)
      .map((p) => ({ ...p, likedByCurrentUser: likedSet.has(p.id) }));
    const myReviews = db.listCollection<Review>('reviews').filter((r) => r.userId === user.id);

    res.json({
      user,
      preferences: db.getUserPreferences(user.id),
      recentlyViewed: db.listRecentlyViewed(user.id),
      checkinDates: db.listUserCheckinDates(user.id),
      bookings,
      vouchers,
      pointsTransactions,
      notifications,
      platformAnnouncements,
      myCommunityPosts,
      myReviews,
    });
  });

  router.patch('/profile', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const { name, email, phone, city, language } = req.body as Partial<UserAccount>;
    if (name !== undefined && !name.trim()) {
      res.status(400).json({ error: 'Name cannot be empty.' });
      return;
    }
    if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    const validLangs: Language[] = ['en', 'zh', 'km'];
    const updated: UserAccount = {
      ...user,
      name: name !== undefined ? name.trim() : user.name,
      email: email !== undefined ? email.trim() : user.email,
      phone: phone !== undefined ? phone.trim() : user.phone,
      city: city !== undefined ? city.trim() : user.city,
      language: language && validLangs.includes(language) ? language : user.language,
    };
    db.upsertEntity('users', updated, { status: updated.status });
    res.json({ user: updated });
  });

  router.patch('/preferences', authUser, (req: UserAuthedRequest, res) => {
    const updates = req.body as Partial<UserPreferences>;
    const validVis = ['public', 'friends_only', 'private'] as const;
    const validFonts = ['default', 'khmer'] as const;
    const clean: Partial<UserPreferences> = {};
    if (typeof updates.bookingUpdates === 'boolean') clean.bookingUpdates = updates.bookingUpdates;
    if (typeof updates.dealUpdates === 'boolean') clean.dealUpdates = updates.dealUpdates;
    if (typeof updates.communityUpdates === 'boolean') clean.communityUpdates = updates.communityUpdates;
    if (typeof updates.platformAnnouncements === 'boolean') {
      clean.platformAnnouncements = updates.platformAnnouncements;
    }
    if (updates.profileVisibility && validVis.includes(updates.profileVisibility)) {
      clean.profileVisibility = updates.profileVisibility;
    }
    if (typeof updates.showSavedInProfile === 'boolean') clean.showSavedInProfile = updates.showSavedInProfile;
    if (typeof updates.showActivityStats === 'boolean') clean.showActivityStats = updates.showActivityStats;
    if (updates.fontPreference && validFonts.includes(updates.fontPreference)) {
      clean.fontPreference = updates.fontPreference;
    }

    const preferences = db.setUserPreferences(req.user!.id, clean);
    res.json({ preferences });
  });

  router.post('/recently-viewed/:merchantId', authUser, (req: UserAuthedRequest, res) => {
    const merchant = db.getEntity<Merchant>('merchants', req.params.merchantId);
    if (!merchant || merchant.status !== 'active') {
      res.status(404).json({ error: 'Active shop not found.' });
      return;
    }
    const recentlyViewed = db.recordRecentlyViewed(req.user!.id, merchant.id);
    res.json({ recentlyViewed });
  });

  router.post('/saved-shops/:merchantId/toggle', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const merchant = db.getEntity<Merchant>('merchants', req.params.merchantId);
    if (!merchant || merchant.status !== 'active') {
      res.status(404).json({ error: 'Active shop not found.' });
      return;
    }
    const alreadySaved = user.savedShopIds.includes(merchant.id);
    const nextSavedIds = alreadySaved
      ? user.savedShopIds.filter((id) => id !== merchant.id)
      : [...user.savedShopIds, merchant.id];

    const updatedUser: UserAccount = { ...user, savedShopIds: nextSavedIds };
    const updatedMerchant: Merchant = {
      ...merchant,
      favorites: Math.max(0, merchant.favorites + (alreadySaved ? -1 : 1)),
    };

    db.db.exec('BEGIN');
    try {
      db.upsertEntity('users', updatedUser, { status: updatedUser.status });
      db.upsertEntity('merchants', updatedMerchant, {
        status: updatedMerchant.status,
        parentId: updatedMerchant.mainCategoryId,
      });
      db.db.exec('COMMIT');
    } catch (err) {
      db.db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update saved shop.' });
      return;
    }

    res.json({ saved: !alreadySaved, savedShopIds: nextSavedIds, favorites: updatedMerchant.favorites });
  });

  router.post('/checkin', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const config = db.getPublicAppConfig().dailyCheckinConfig;
    if (!config.enabled || config.configurationStatus !== 'configured' || config.baseRewardPoints === null) {
      res.status(409).json({
        error: 'Daily Check-in is currently pending Platform CMS activation and points configuration.',
        code: 'PENDING_CONFIGURATION',
      });
      return;
    }
    const today = todayIso();
    const existing = db.db
      .prepare('SELECT 1 FROM user_checkins WHERE user_id = ? AND checkin_date = ?')
      .get(user.id, today);
    if (existing) {
      res.status(409).json({ error: 'You have already checked in today.', code: 'ALREADY_CHECKED_IN' });
      return;
    }

    const prevDates = db.listUserCheckinDates(user.id);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    let streak = 1;
    if (prevDates.includes(yesterday)) {
      let cursor = new Date(Date.now() - 86400000);
      while (prevDates.includes(cursor.toISOString().slice(0, 10))) {
        streak += 1;
        cursor = new Date(cursor.getTime() - 86400000);
      }
    }
    const streakRule = config.consecutiveRules.find((r) => r.day === streak && r.bonusPoints !== null);
    const awarded = config.baseRewardPoints + (streakRule?.bonusPoints ?? 0);

    db.db.exec('BEGIN');
    try {
      db.db
        .prepare('INSERT INTO user_checkins (user_id, checkin_date, points_awarded, created_at) VALUES (?, ?, ?, ?)')
        .run(user.id, today, awarded, nowTimestamp());

      const nextBalance = (user.pointsBalance ?? 0) + awarded;
      const updatedUser: UserAccount = { ...user, pointsBalance: nextBalance };
      db.upsertEntity('users', updatedUser, { status: updatedUser.status });

      const tx: PointsTransaction = {
        id: generateId('ptx'),
        userId: user.id,
        userName: user.name,
        type: 'checkin',
        delta: awarded,
        balanceAfter: nextBalance,
        reason: streakRule
          ? `Daily Check-in + ${streakRule.label}`
          : `Daily Check-in (${today})`,
        actor: 'User App',
        createdAt: nowTimestamp(),
      };
      db.upsertEntity('pointsTransactions', tx, { status: tx.type, parentId: user.id });

      db.appendAuditLog({
        actor: user.name,
        actorId: user.id,
        system: 'User App',
        action: 'Daily Check-in',
        target: `+${awarded} pts (streak ${streak}d)`,
      });

      db.db.exec('COMMIT');
      res.status(201).json({
        awardedPoints: awarded,
        streak,
        pointsBalance: nextBalance,
        checkinDates: db.listUserCheckinDates(user.id),
        transaction: tx,
      });
    } catch (err) {
      db.db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Check-in failed.' });
    }
  });

  router.post('/rewards/:id/redeem', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const reward = db.getEntity<RewardItem>('rewardsCatalog', req.params.id);
    if (!reward) {
      res.status(404).json({ error: 'Reward item not found.' });
      return;
    }
    if (
      reward.status !== 'active' ||
      reward.configurationStatus !== 'configured' ||
      reward.pointsRequired === null ||
      reward.stock === null
    ) {
      res.status(409).json({
        error: 'This reward is pending Platform CMS configuration or inactive.',
        code: 'PENDING_CONFIGURATION',
      });
      return;
    }
    if (reward.stock <= 0) {
      res.status(409).json({ error: 'This reward is out of stock.' });
      return;
    }
    const currentPoints = user.pointsBalance ?? 0;
    if (currentPoints < reward.pointsRequired) {
      res.status(400).json({
        error: `Insufficient points. Need ${reward.pointsRequired} pts (you have ${currentPoints} pts).`,
      });
      return;
    }

    db.db.exec('BEGIN');
    try {
      const nextBalance = currentPoints - reward.pointsRequired;
      const updatedUser: UserAccount = { ...user, pointsBalance: nextBalance };
      db.upsertEntity('users', updatedUser, { status: updatedUser.status });

      const updatedReward: RewardItem = { ...reward, stock: reward.stock - 1 };
      db.upsertEntity('rewardsCatalog', updatedReward, { status: updatedReward.status });

      const tx: PointsTransaction = {
        id: generateId('ptx'),
        userId: user.id,
        userName: user.name,
        type: 'reward_redemption',
        delta: -reward.pointsRequired,
        balanceAfter: nextBalance,
        reason: `Redeemed reward: ${reward.title}`,
        actor: 'User App',
        createdAt: nowTimestamp(),
      };
      db.upsertEntity('pointsTransactions', tx, { status: tx.type, parentId: user.id });

      const notif: UserNotification = {
        id: generateId('notif'),
        userId: user.id,
        title: `Reward Redeemed — ${reward.title}`,
        body: `${reward.pointsRequired} pts deducted. New balance: ${nextBalance} pts.`,
        createdAt: 'Just now',
        read: false,
        type: 'system',
      };
      db.upsertEntity('notifications', notif, { status: 'unread', parentId: user.id });

      db.appendAuditLog({
        actor: user.name,
        actorId: user.id,
        system: 'User App',
        action: 'Redeemed Points Reward',
        target: `${reward.title} (-${reward.pointsRequired} pts)`,
      });

      db.db.exec('COMMIT');
      res.status(201).json({ reward: updatedReward, transaction: tx, pointsBalance: nextBalance });
    } catch (err) {
      db.db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Reward redemption failed.' });
    }
  });

  // =========================================================================
  // 4. BOOKINGS (User App Scoped + Ownership Validated)
  // =========================================================================

  router.get('/bookings', authUser, (req: UserAuthedRequest, res) => {
    const bookings = db.listCollection<Booking>('bookings').filter((b) => b.userId === req.user!.id);
    res.json({ bookings });
  });

  router.post('/bookings', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const { merchantId, date, time, guests, customerName, customerPhone, customerEmail, notes } = req.body as {
      merchantId?: string;
      date?: string;
      time?: string;
      guests?: number;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      notes?: string;
    };
    const merchant = merchantId ? db.getEntity<Merchant>('merchants', merchantId) : null;
    if (!merchant || merchant.status !== 'active') {
      res.status(404).json({ error: 'Active shop not found for booking.' });
      return;
    }
    if (!date || !time || !customerName?.trim() || !customerPhone?.trim()) {
      res.status(400).json({ error: 'Date, time, contact name, and phone number are required.' });
      return;
    }
    const partySize = Number(guests);
    if (!Number.isInteger(partySize) || partySize < 1 || partySize > 30) {
      res.status(400).json({ error: 'Guests must be an integer between 1 and 30.' });
      return;
    }

    const booking: Booking = {
      id: generateId('bk'),
      merchantId: merchant.id,
      userId: user.id,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail?.trim() || user.email,
      date: date.trim(),
      time: time.trim(),
      guests: partySize,
      notes: notes?.trim() || '',
      status: 'pending',
      disputeStatus: 'none',
      createdAt: nowTimestamp(),
    };

    db.db.exec('BEGIN');
    try {
      db.upsertEntity('bookings', booking, { status: booking.status, parentId: merchant.id });
      const notif: UserNotification = {
        id: generateId('notif'),
        userId: user.id,
        title: `Booking Requested — ${merchant.name}`,
        body: `Reservation for ${booking.guests} on ${booking.date} at ${booking.time} is awaiting merchant confirmation.`,
        createdAt: 'Just now',
        read: false,
        type: 'booking',
      };
      db.upsertEntity('notifications', notif, { status: 'unread', parentId: user.id });
      db.upsertEntity('users', { ...user, bookingsCount: user.bookingsCount + 1 }, { status: user.status });
      db.appendAuditLog({
        actor: user.name,
        actorId: user.id,
        system: 'User App',
        action: 'Created Booking',
        target: `${merchant.name} (${booking.date} ${booking.time})`,
      });
      db.db.exec('COMMIT');
      res.status(201).json({ booking });
    } catch (err) {
      db.db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create booking.' });
    }
  });

  router.patch('/bookings/:id/cancel', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const booking = db.getEntity<Booking>('bookings', req.params.id);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (booking.userId !== user.id) {
      res.status(403).json({ error: 'You do not have permission to cancel another user’s booking.' });
      return;
    }
    if (booking.status !== 'pending' && booking.status !== 'confirmed') {
      res.status(409).json({ error: `Cannot cancel a booking with status "${booking.status}".` });
      return;
    }
    const { reason } = req.body as { reason?: string };
    const updated: Booking = {
      ...booking,
      status: 'cancelled',
      cancellationReason: reason?.trim() || 'Cancelled by user',
      cancelledAt: nowTimestamp(),
    };
    db.upsertEntity('bookings', updated, { status: 'cancelled', parentId: booking.merchantId });
    db.appendAuditLog({
      actor: user.name,
      actorId: user.id,
      system: 'User App',
      action: 'Cancelled Booking',
      target: `Booking #${booking.id}`,
    });
    res.json({ booking: updated });
  });

  // =========================================================================
  // 5. DEALS CLAIM & VOUCHER WALLET (Strict Stock, Validity & Claim Limit)
  // =========================================================================

  router.post('/deals/:id/claim', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const deal = db.getEntity<GroupDeal>('groupDeals', req.params.id);
    if (!deal) {
      res.status(404).json({ error: 'Deal not found.' });
      return;
    }
    const merchant = db.getEntity<Merchant>('merchants', deal.merchantId);
    const today = todayIso();
    if (!isDealLiveForUsers(deal, merchant ?? undefined, today)) {
      res.status(409).json({ error: 'This deal is currently inactive, expired, or out of stock.' });
      return;
    }

    const existingClaims = db
      .listCollection<Voucher>('vouchers')
      .filter((v) => v.userId === user.id && v.dealId === deal.id && v.status !== 'voided');
    const limit = deal.claimLimitPerUser ?? 2;
    if (existingClaims.length >= limit) {
      res.status(409).json({
        error: `Claim limit reached: maximum ${limit} voucher(s) per user for this deal.`,
        code: 'CLAIM_LIMIT_REACHED',
      });
      return;
    }

    const { paymentMethodId } = req.body as { paymentMethodId?: string };
    const chosenPmId = paymentMethodId?.trim() || merchant?.paymentMethodIds[0] || 'pm_aba';
    const pm = db.getEntity<PaymentMethod>('paymentMethods', chosenPmId);
    if (!pm || pm.status !== 'active') {
      res.status(400).json({ error: 'Selected payment method is invalid or inactive.' });
      return;
    }
    if (merchant && !merchant.paymentMethodIds.includes(pm.id)) {
      res.status(400).json({ error: `${merchant.name} does not accept ${pm.name}.` });
      return;
    }

    const discountPct =
      deal.originalPrice > 0
        ? Math.max(0, Math.round(((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100))
        : 0;
    const code = `TG-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const voucher: Voucher = {
      id: generateId('vch'),
      code,
      merchantId: deal.merchantId,
      dealId: deal.id,
      userId: user.id,
      customerName: user.name,
      title: deal.title,
      discountLabel: discountPct > 0 ? `${discountPct}% OFF` : 'SPECIAL DEAL',
      pricePaid: deal.dealPrice,
      paymentMethodId: pm.id,
      validUntil: deal.validTo,
      status: 'active',
      purchasedAt: today,
      type: 'group_deal',
    };

    const settings = db.getSingleton<PlatformSettings>(
      'platformSettings',
      db.getFullState().platformSettings
    );
    const commRate = (settings.commissionRatePercent ?? 10) / 100;
    const commission = Number((deal.dealPrice * commRate).toFixed(2));
    const netAmount = Number((deal.dealPrice - commission).toFixed(2));

    const tx: TransactionRecord = {
      id: generateId('txn'),
      merchantId: deal.merchantId,
      userId: user.id,
      type: 'deal_purchase',
      amount: deal.dealPrice,
      commission,
      netAmount,
      paymentMethodId: pm.id,
      status: 'completed',
      createdAt: nowTimestamp(),
      reference: code,
    };

    db.db.exec('BEGIN');
    try {
      const updatedDeal: GroupDeal = {
        ...deal,
        stock: Math.max(0, deal.stock - 1),
        soldCount: deal.soldCount + 1,
      };
      db.upsertEntity('groupDeals', updatedDeal, {
        status: updatedDeal.workflowStatus ?? updatedDeal.status,
        parentId: updatedDeal.merchantId,
      });
      db.upsertEntity('vouchers', voucher, { status: voucher.status, parentId: voucher.merchantId });
      db.upsertEntity('transactions', tx, { status: tx.status, parentId: tx.merchantId });
      db.upsertEntity('users', { ...user, dealsCount: user.dealsCount + 1 }, { status: user.status });

      const notif: UserNotification = {
        id: generateId('notif'),
        userId: user.id,
        title: `Voucher Ready — ${voucher.code}`,
        body: `Your voucher for "${deal.title}" is active until ${deal.validTo}.`,
        createdAt: 'Just now',
        read: false,
        type: 'deal',
      };
      db.upsertEntity('notifications', notif, { status: 'unread', parentId: user.id });

      db.appendAuditLog({
        actor: user.name,
        actorId: user.id,
        system: 'User App',
        action: 'Claimed Deal Voucher',
        target: `${deal.title} (${voucher.code})`,
      });
      db.db.exec('COMMIT');
      res.status(201).json({ voucher, deal: updatedDeal, transaction: tx });
    } catch (err) {
      db.db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Deal claim failed.' });
    }
  });

  router.get('/vouchers', authUser, (req: UserAuthedRequest, res) => {
    const today = todayIso();
    const vouchers = db
      .listCollection<Voucher>('vouchers')
      .filter((v) => v.userId === req.user!.id)
      .map((v) => withDerivedVoucherStatus(v, today));
    res.json({ vouchers });
  });

  router.get('/vouchers/:id', authUser, (req: UserAuthedRequest, res) => {
    const v = db.getEntity<Voucher>('vouchers', req.params.id);
    if (!v) {
      res.status(404).json({ error: 'Voucher not found.' });
      return;
    }
    if (v.userId !== req.user!.id) {
      res.status(403).json({ error: 'You do not have permission to view another user’s voucher.' });
      return;
    }
    res.json({ voucher: withDerivedVoucherStatus(v) });
  });

  // =========================================================================
  // 6. REVIEWS
  // =========================================================================

  router.post('/reviews', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const { merchantId, rating, comment, keywords, language } = req.body as {
      merchantId?: string;
      rating?: number;
      comment?: string;
      keywords?: string[];
      language?: Language;
    };
    const merchant = merchantId ? db.getEntity<Merchant>('merchants', merchantId) : null;
    if (!merchant || merchant.status !== 'active') {
      res.status(404).json({ error: 'Active shop not found.' });
      return;
    }
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
      return;
    }
    if (!comment || comment.trim().length < 10) {
      res.status(400).json({ error: 'Please write at least 10 characters in your review.' });
      return;
    }

    const review: Review = {
      id: generateId('rev'),
      merchantId: merchant.id,
      userId: user.id,
      userName: user.name,
      rating: numRating,
      comment: comment.trim(),
      language: language ?? user.language ?? 'en',
      extractedKeywords: Array.isArray(keywords) ? keywords.slice(0, 6).map((k) => String(k).trim()).filter(Boolean) : [],
      sentiment: numRating >= 4 ? 'positive' : numRating === 3 ? 'neutral' : 'negative',
      status: 'approved',
      createdAt: todayIso(),
    };

    db.db.exec('BEGIN');
    try {
      db.upsertEntity('reviews', review, { status: review.status, parentId: merchant.id });
      const allReviews = db.listCollection<Review>('reviews');
      const approvedForShop = allReviews.filter((r) => r.merchantId === merchant.id && r.status === 'approved');
      const avgRating =
        approvedForShop.reduce((sum, r) => sum + r.rating, 0) / (approvedForShop.length || 1);
      const updatedMerchant: Merchant = {
        ...merchant,
        reviewCount: merchant.reviewCount + 1,
        rating: Number(((merchant.rating * 4 + avgRating) / 5).toFixed(1)),
      };
      db.upsertEntity('merchants', updatedMerchant, {
        status: updatedMerchant.status,
        parentId: updatedMerchant.mainCategoryId,
      });
      const syncedTags = syncReviewTagMentionCounts(allReviews, db.listCollection<ReviewTag>('reviewTags'));
      syncedTags.forEach((rt, idx) => db.upsertEntity('reviewTags', rt, { sortOrder: idx + 1, status: rt.status }));
      db.appendAuditLog({
        actor: user.name,
        actorId: user.id,
        system: 'User App',
        action: 'Published Shop Review',
        target: `${merchant.name} (${numRating}★)`,
      });
      db.db.exec('COMMIT');
      res.status(201).json({ review, merchant: updatedMerchant });
    } catch (err) {
      db.db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to submit review.' });
    }
  });

  router.post('/reviews/:id/report', authUser, (req: UserAuthedRequest, res) => {
    const rev = db.getEntity<Review>('reviews', req.params.id);
    if (!rev) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    const { reason } = req.body as { reason?: string };
    const updated: Review = {
      ...rev,
      status: 'reported',
      reportedReason: reason?.trim() || 'Reported by community user',
    };
    db.upsertEntity('reviews', updated, { status: 'reported', parentId: rev.merchantId });
    res.json({ review: updated });
  });

  // =========================================================================
  // 7. COMMUNITY (Posts, Drafts, Media Validation, Likes, Comments, Reports)
  // =========================================================================

  router.get('/community/my-posts', authUser, (req: UserAuthedRequest, res) => {
    const likedSet = db.listLikedPostIdsForUser(req.user!.id);
    const posts = db
      .listCollection<CommunityPost>('communityPosts')
      .filter((p) => p.authorType === 'user' && p.authorId === req.user!.id)
      .map((p) => ({ ...p, likedByCurrentUser: likedSet.has(p.id) }));
    res.json({ posts });
  });

  function validateCommunityPayload(params: {
    title?: string;
    content?: string;
    visitRating?: number;
    media?: Array<CommunityMediaItem & { sizeBytes?: number }>;
    saveAsDraft?: boolean;
  }): { ok: true; media: CommunityMediaItem[] } | { ok: false; error: string } {
    const { title = '', content = '', visitRating, media = [], saveAsDraft } = params;
    if (title.trim().length > 60) {
      return { ok: false, error: 'Title must be 60 characters or fewer.' };
    }
    if (!saveAsDraft) {
      if (!title.trim()) return { ok: false, error: 'Post title is required.' };
      if (!content.trim()) return { ok: false, error: 'Post content is required.' };
    }
    if (visitRating !== undefined && visitRating !== null) {
      const r = Number(visitRating);
      if (!Number.isInteger(r) || r < 1 || r > 5) {
        return { ok: false, error: 'Visit rating must be between 1 and 5 stars.' };
      }
    }
    if (!Array.isArray(media)) {
      return { ok: false, error: 'Media must be an array.' };
    }
    if (media.length > MAX_COMMUNITY_MEDIA_ITEMS) {
      return {
        ok: false,
        error: `Maximum ${MAX_COMMUNITY_MEDIA_ITEMS} media items (images and videos combined) allowed per post.`,
      };
    }
    const cleanMedia: CommunityMediaItem[] = [];
    for (const item of media) {
      if (item.type !== 'image' && item.type !== 'video') {
        return { ok: false, error: 'Media type must be image or video.' };
      }
      if (!item.url || !isValidMediaUrl(item.url)) {
        return { ok: false, error: 'Invalid or unsafe media URL.' };
      }
      const declaredBytes = Number(item.sizeBytes ?? 0);
      const dataBytes = estimateDataUriBytes(item.url);
      if (declaredBytes > MAX_MEDIA_BYTES || dataBytes > MAX_MEDIA_BYTES) {
        return { ok: false, error: 'Each media file must be smaller than 20 MB.' };
      }
      if (item.type === 'video' && item.durationSec !== undefined && Number(item.durationSec) > MAX_VIDEO_DURATION_SEC) {
        return { ok: false, error: 'Each video must be shorter than 60 seconds.' };
      }
      cleanMedia.push({
        id: item.id || generateId('cm'),
        type: item.type,
        url: item.url.trim(),
        thumbnailUrl: item.thumbnailUrl?.trim() || undefined,
        caption: item.caption?.trim() || undefined,
        durationSec: item.type === 'video' && item.durationSec !== undefined ? Number(item.durationSec) : undefined,
      });
    }
    return { ok: true, media: cleanMedia };
  }

  router.post('/community/posts', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const { title, content, topic, merchantId, visitRating, media, saveAsDraft } = req.body as {
      title?: string;
      content?: string;
      topic?: string;
      merchantId?: string;
      visitRating?: number;
      media?: Array<CommunityMediaItem & { sizeBytes?: number }>;
      saveAsDraft?: boolean;
    };

    const validation = validateCommunityPayload({ title, content, visitRating, media, saveAsDraft });
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    if (merchantId) {
      const m = db.getEntity<Merchant>('merchants', merchantId);
      if (!m || m.status !== 'active') {
        res.status(400).json({ error: 'Selected related shop is not active.' });
        return;
      }
    }

    const config = db.getPublicAppConfig();
    const moderationMode = config.searchConfig.userCommunityModerationMode;
    const status: CommunityPostStatus = saveAsDraft
      ? 'draft'
      : moderationMode === 'auto_publish_with_reports'
      ? 'published'
      : 'pending_review';

    const stamp = nowTimestamp();
    const post: CommunityPost = {
      id: generateId('post_u'),
      authorType: 'user',
      authorId: user.id,
      authorName: user.name,
      merchantId: merchantId?.trim() || undefined,
      title: (title ?? '').trim() || 'Untitled Draft',
      content: (content ?? '').trim(),
      topic: topic?.trim() || undefined,
      visitRating: visitRating ? Number(visitRating) : undefined,
      wordCount: computeWordCount(content ?? ''),
      media: validation.media,
      likesCount: 0,
      commentsCount: 0,
      likedByCurrentUser: false,
      status,
      statusHistory: [
        {
          status,
          actor: user.name,
          reason:
            status === 'pending_review' && moderationMode === 'pending_decision'
              ? 'Submitted while normal-user moderation policy is pending final Platform Admin decision'
              : undefined,
          timestamp: stamp,
        },
      ],
      createdAt: stamp,
      updatedAt: stamp,
    };

    db.upsertEntity('communityPosts', post, {
      status: post.status,
      parentId: post.merchantId ?? post.authorId,
    });
    db.appendAuditLog({
      actor: user.name,
      actorId: user.id,
      system: 'User App',
      action: saveAsDraft ? 'Saved Community Draft' : 'Submitted Community Post',
      target: `${post.title} (${post.status})`,
    });

    res.status(201).json({ post, moderationPolicyMode: moderationMode });
  });

  router.patch('/community/posts/:id', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const existing = db.getEntity<CommunityPost>('communityPosts', req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Community post not found.' });
      return;
    }
    if (existing.authorType !== 'user' || existing.authorId !== user.id) {
      res.status(403).json({ error: 'You can only edit your own community drafts or posts.' });
      return;
    }
    if (existing.status !== 'draft' && existing.status !== 'rejected') {
      res.status(409).json({ error: 'Only draft or rejected posts can be edited.' });
      return;
    }

    const { title, content, topic, merchantId, visitRating, media, saveAsDraft } = req.body as {
      title?: string;
      content?: string;
      topic?: string;
      merchantId?: string;
      visitRating?: number;
      media?: Array<CommunityMediaItem & { sizeBytes?: number }>;
      saveAsDraft?: boolean;
    };

    const validation = validateCommunityPayload({
      title: title ?? existing.title,
      content: content ?? existing.content,
      visitRating: visitRating ?? existing.visitRating,
      media: media ?? existing.media,
      saveAsDraft,
    });
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const config = db.getPublicAppConfig();
    const moderationMode = config.searchConfig.userCommunityModerationMode;
    const nextStatus: CommunityPostStatus = saveAsDraft
      ? 'draft'
      : moderationMode === 'auto_publish_with_reports'
      ? 'published'
      : 'pending_review';
    const stamp = nowTimestamp();

    const updated: CommunityPost = {
      ...existing,
      title: (title ?? existing.title).trim() || 'Untitled Draft',
      content: (content ?? existing.content).trim(),
      topic: topic !== undefined ? topic.trim() || undefined : existing.topic,
      merchantId: merchantId !== undefined ? merchantId.trim() || undefined : existing.merchantId,
      visitRating: visitRating !== undefined ? Number(visitRating) : existing.visitRating,
      wordCount: computeWordCount(content ?? existing.content),
      media: validation.media,
      status: nextStatus,
      statusHistory: [
        ...existing.statusHistory,
        { status: nextStatus, actor: user.name, timestamp: stamp },
      ],
      updatedAt: stamp,
    };

    db.upsertEntity('communityPosts', updated, {
      status: updated.status,
      parentId: updated.merchantId ?? updated.authorId,
    });
    res.json({ post: updated, moderationPolicyMode: moderationMode });
  });

  router.delete('/community/posts/:id', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const existing = db.getEntity<CommunityPost>('communityPosts', req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Community post not found.' });
      return;
    }
    if (existing.authorType !== 'user' || existing.authorId !== user.id) {
      res.status(403).json({ error: 'You can only delete your own drafts.' });
      return;
    }
    if (existing.status !== 'draft') {
      res.status(409).json({ error: 'Only saved drafts can be deleted by users.' });
      return;
    }
    db.deleteEntity('communityPosts', existing.id);
    res.json({ ok: true });
  });

  router.post('/community/posts/:id/like', authUser, (req: UserAuthedRequest, res) => {
    const post = db.getEntity<CommunityPost>('communityPosts', req.params.id);
    if (!post || post.status !== 'published') {
      res.status(404).json({ error: 'Published community post not found.' });
      return;
    }
    try {
      const result = db.togglePostLike(post.id, req.user!.id);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to toggle like.' });
    }
  });

  router.get('/community/posts/:id/comments', (req, res) => {
    const post = db.getEntity<CommunityPost>('communityPosts', req.params.id);
    const user = getOptionalUser(req);
    if (!post || (post.status !== 'published' && post.authorId !== user?.id)) {
      res.status(404).json({ error: 'Community post not found.' });
      return;
    }
    res.json({ comments: db.listPostComments(post.id) });
  });

  router.post('/community/posts/:id/comments', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const post = db.getEntity<CommunityPost>('communityPosts', req.params.id);
    if (!post || post.status !== 'published') {
      res.status(404).json({ error: 'Published community post not found.' });
      return;
    }
    const { content, parentCommentId } = req.body as { content?: string; parentCommentId?: string };
    if (!content || !content.trim()) {
      res.status(400).json({ error: 'Comment cannot be empty.' });
      return;
    }
    if (content.trim().length > 1000) {
      res.status(400).json({ error: 'Comment must be 1000 characters or fewer.' });
      return;
    }
    try {
      const result = db.addPostComment({
        postId: post.id,
        parentCommentId: parentCommentId?.trim() || undefined,
        authorType: 'user',
        authorId: user.id,
        authorName: user.name,
        content: content.trim(),
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to post comment.' });
    }
  });

  router.post('/community/posts/:id/report', authUser, (req: UserAuthedRequest, res) => {
    const user = req.user!;
    const post = db.getEntity<CommunityPost>('communityPosts', req.params.id);
    if (!post || post.status !== 'published') {
      res.status(404).json({ error: 'Published community post not found.' });
      return;
    }
    const { reason } = req.body as { reason?: string };
    if (!reason || !reason.trim()) {
      res.status(400).json({ error: 'Please specify a reason for reporting this post.' });
      return;
    }
    const duplicate = db
      .listCollection<CommunityReport>('communityReports')
      .find((r) => r.postId === post.id && r.reporterId === user.id && r.status === 'pending');
    if (duplicate) {
      res.status(409).json({ error: 'You have already submitted an open report for this post.' });
      return;
    }
    const report: CommunityReport = {
      id: generateId('crep'),
      postId: post.id,
      reporterId: user.id,
      reporterName: user.name,
      reason: reason.trim(),
      status: 'pending',
      createdAt: nowTimestamp(),
    };
    db.upsertEntity('communityReports', report, { status: 'pending', parentId: post.id });
    db.appendAuditLog({
      actor: user.name,
      actorId: user.id,
      system: 'User App',
      action: 'Reported Community Post',
      target: `${post.title} (${report.id})`,
    });
    res.status(201).json({ report });
  });

  // =========================================================================
  // 8. NOTIFICATIONS (User Scoped)
  // =========================================================================

  router.patch('/notifications/:id/read', authUser, (req: UserAuthedRequest, res) => {
    const notif = db.getEntity<UserNotification>('notifications', req.params.id);
    if (!notif) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    if (notif.userId && notif.userId !== req.user!.id) {
      res.status(403).json({ error: 'Cannot modify another user’s notification.' });
      return;
    }
    const updated: UserNotification = { ...notif, read: true };
    db.upsertEntity('notifications', updated, { status: 'read', parentId: updated.userId ?? null });
    res.json({ notification: updated });
  });

  router.post('/notifications/read-all', authUser, (req: UserAuthedRequest, res) => {
    const userId = req.user!.id;
    const mine = db
      .listCollection<UserNotification>('notifications')
      .filter((n) => !n.userId || n.userId === userId);
    for (const n of mine) {
      if (!n.read) {
        db.upsertEntity('notifications', { ...n, read: true }, { status: 'read', parentId: n.userId ?? null });
      }
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // 9. SERVER-SIDE GEMINI AI ENDPOINTS (Ask AI & Help Me Write)
  // =========================================================================

  router.post('/ai/discover', async (req, res) => {
    const { query, language, city, userCoords } = req.body as {
      query?: string;
      language?: Language;
      city?: string;
      userCoords?: { lat: number; lng: number } | null;
    };
    if (!query || query.trim().length < 2) {
      res.status(400).json({ error: 'Please enter a discovery question.' });
      return;
    }
    const full = db.getFullState();
    try {
      const result = await runGeminiDiscovery({
        query: query.trim(),
        language: language ?? 'en',
        city,
        userCoords,
        merchants: full.merchants,
        products: full.products,
        categories: full.categories,
        subcategories: full.subcategories,
        merchantTags: full.merchantTags,
        paymentMethods: full.paymentMethods,
        deals: db.getPublicAppDeals(),
        reviews: full.reviews,
        reviewTags: full.reviewTags,
        minReviewTagThreshold: full.recommendationSettings.minReviewTagThreshold,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Gemini AI discovery request failed.',
        code: 'AI_UPSTREAM_ERROR',
      });
    }
  });

  router.post('/ai/help-write', authUser, async (req: UserAuthedRequest, res) => {
    const { title, content, language, topic, merchantId } = req.body as {
      title?: string;
      content?: string;
      language?: Language;
      topic?: string;
      merchantId?: string;
    };
    if (!content?.trim() && !title?.trim()) {
      res.status(400).json({ error: 'Enter a draft title or text before requesting AI writing help.' });
      return;
    }
    const merchant = merchantId ? db.getEntity<Merchant>('merchants', merchantId) : null;
    try {
      const suggestion = await runGeminiHelpWrite({
        title: title?.trim() || '',
        content: content?.trim() || '',
        language: language ?? 'en',
        topic: topic?.trim(),
        shopName: merchant?.name,
      });
      res.json(suggestion);
    } catch (err) {
      if (err instanceof AiServiceError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      res.status(502).json({
        error: err instanceof Error ? err.message : 'AI writing assistant request failed.',
        code: 'AI_UPSTREAM_ERROR',
      });
    }
  });

  return router;
}
