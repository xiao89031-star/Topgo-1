import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_TOPGO_STATE } from '../data/seed';
import {
  syncReviewTagMentionCounts,
  validateSubcategoryName,
} from '../logic/topgoEngine';
import {
  ActiveStatus,
  ActiveSystem,
  AdminAccount,
  AuditLog,
  Booking,
  BookingStatus,
  CommunityPost,
  FeaturedShop,
  FilterConfig,
  GroupDeal,
  HomepageBanner,
  HomepageSectionConfig,
  Language,
  MarketingCampaign,
  MarketingPromotion,
  MenuItem,
  Merchant,
  MerchantPhoto,
  MerchantStaff,
  MerchantTag,
  PaymentMethod,
  PlatformNotificationDispatch,
  PlatformSettings,
  PointsTransaction,
  RecommendationSettings,
  Review,
  ReviewTag,
  RolePermission,
  ShopCategory,
  ShopSubcategory,
  SortingConfig,
  TopGoState,
  UserAccount,
  UserCoordinates,
  UserNotification,
  UserPreferences,
  UserRecentlyViewedItem,
  Voucher,
} from '../types/topgo';

import {
  type AdminSessionUser,
  apiRequest,
  setInMemoryAuthToken,
  setInMemoryUserToken,
  userApiRequest,
} from '../services/platformApi';
import { getShareAccessFromUrl } from '../utils/shareAccess';

export interface UserMeData {
  user: UserAccount;
  preferences: UserPreferences;
  recentlyViewed: UserRecentlyViewedItem[];
  checkinDates: string[];
  bookings: Booking[];
  vouchers: Voucher[];
  pointsTransactions: PointsTransaction[];
  notifications: UserNotification[];
  platformAnnouncements: PlatformNotificationDispatch[];
  myCommunityPosts: CommunityPost[];
  myReviews: Review[];
}

export interface UserAuthAccountSummary {
  id: string;
  name: string;
  city: string;
  language: Language;
  membershipLevelId: string;
}

interface TopGoContextValue {
  adminSession: { token: string; admin: AdminSessionUser } | null;
  setAdminAuth: (token: string, admin: AdminSessionUser) => void;
  logoutAdmin: () => Promise<void>;
  hasAdminPermission: (perm: string) => boolean;
  userSession: { token: string; user: UserAccount } | null;
  userAuthAccounts: UserAuthAccountSummary[];
  userMeData: UserMeData | null;
  userCoordinates: UserCoordinates | null;
  setUserCoordinates: (coords: UserCoordinates | null) => void;
  communityFeedPosts: CommunityPost[];
  userClaimedDealCounts: Record<string, number>;
  loginAsUser: (userId: string) => Promise<{ ok: boolean; error?: string }>;
  logoutUser: () => Promise<void>;
  refreshUserMe: (tokenOverride?: string | null) => Promise<void>;
  refreshCommunityFeed: (tokenOverride?: string | null) => Promise<void>;
  refreshDealsMeta: (tokenOverride?: string | null) => Promise<void>;
  backendHydrated: boolean;
  backendError: string | null;
  refreshFromBackend: () => Promise<void>;
  state: TopGoState;
  activeSystem: ActiveSystem;
  setActiveSystem: (sys: ActiveSystem) => void;
  activeMerchantId: string;
  setActiveMerchantId: (id: string) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  resetDemoData: () => void;

  // Category & Subcategory mutations (Platform CMS)
  saveCategory: (cat: Omit<ShopCategory, 'id'> & { id?: string }) => { ok: boolean; error?: string };
  toggleCategoryStatus: (id: string) => void;
  reorderCategory: (id: string, direction: 'up' | 'down') => void;
  deleteCategoryWithReassign: (id: string, targetCategoryId?: string) => { ok: boolean; error?: string };
  toggleHomepageCategory: (id: string) => void;
  reorderHomepageCategory: (id: string, direction: 'up' | 'down') => void;

  saveSubcategory: (
    sub: Omit<ShopSubcategory, 'id'> & { id?: string }
  ) => { ok: boolean; error?: string };
  toggleSubcategoryStatus: (id: string) => void;
  reorderSubcategory: (id: string, direction: 'up' | 'down') => void;
  deleteSubcategoryWithReassign: (
    id: string,
    targetSubcategoryId?: string
  ) => { ok: boolean; error?: string };

  // Tags, Payment Methods, Filters, Sorting (Platform CMS)
  saveMerchantTag: (tag: Omit<MerchantTag, 'id'> & { id?: string }) => void;
  toggleMerchantTagStatus: (id: string) => void;
  updateReviewTagStatus: (id: string, status: ReviewTag['status']) => void;

  savePaymentMethod: (pm: Omit<PaymentMethod, 'id'> & { id?: string }) => void;
  togglePaymentMethodStatus: (id: string) => void;
  reorderPaymentMethod: (id: string, direction: 'up' | 'down') => void;

  saveFilterConfig: (flt: Omit<FilterConfig, 'id'> & { id?: string }) => void;
  toggleFilterStatus: (id: string) => void;
  reorderFilter: (id: string, direction: 'up' | 'down') => void;

  saveSortingConfig: (sort: SortingConfig) => void;
  toggleSortingStatus: (id: string) => void;
  reorderSorting: (id: string, direction: 'up' | 'down') => void;

  // Homepage Management (Platform CMS)
  saveBanner: (banner: Omit<HomepageBanner, 'id'> & { id?: string }) => void;
  toggleBannerStatus: (id: string) => void;
  reorderBanner: (id: string, direction: 'up' | 'down') => void;
  deleteBanner: (id: string) => void;

  saveFeaturedShop: (fs: Omit<FeaturedShop, 'id'> & { id?: string }) => void;
  toggleFeaturedShopStatus: (id: string) => void;
  deleteFeaturedShop: (id: string) => void;

  updateRecommendationSettings: (settings: RecommendationSettings) => void;
  toggleHomepageSection: (id: HomepageSectionConfig['id']) => void;
  reorderHomepageSection: (id: HomepageSectionConfig['id'], direction: 'up' | 'down') => void;

  // Merchants & Content (Platform + Merchant CMS)
  updateMerchantProfile: (
    merchantId: string,
    updates: Partial<Merchant>,
    actorSystem?: 'Platform CMS' | 'Merchant CMS'
  ) => void;
  setMerchantStatus: (merchantId: string, status: Merchant['status']) => void;
  addMerchantPhoto: (merchantId: string, url: string, caption: string) => void;
  updateMerchantPhoto: (
    merchantId: string,
    photoId: string,
    updates: Partial<MerchantPhoto>
  ) => void;
  setMerchantCoverPhoto: (merchantId: string, photoId: string) => void;
  deleteMerchantPhoto: (merchantId: string, photoId: string) => void;

  // Menu & Deals (Merchant CMS + Platform)
  saveMenuItem: (item: Omit<MenuItem, 'id'> & { id?: string }) => void;
  toggleMenuItemAvailability: (id: string) => void;
  toggleMenuItemStatus: (id: string) => void;
  deleteMenuItem: (id: string) => void;

  saveGroupDeal: (deal: Omit<GroupDeal, 'id'> & { id?: string }) => void;
  toggleGroupDealStatus: (id: string) => void;

  // User Actions: Bookings, Deal Purchase, Vouchers, Reviews, Saved Shops, Preferences, Check-in, Rewards
  createBooking: (booking: Omit<Booking, 'id' | 'status' | 'createdAt'>) => Booking;
  createBookingAsync: (
    booking: Omit<Booking, 'id' | 'status' | 'createdAt'>
  ) => Promise<{ ok: boolean; booking?: Booking; error?: string }>;
  cancelUserBooking: (bookingId: string, reason?: string) => Promise<{ ok: boolean; error?: string }>;
  updateBookingStatus: (
    bookingId: string,
    status: BookingStatus,
    actorSystem: 'User App' | 'Merchant CMS' | 'Platform CMS'
  ) => void;

  purchaseGroupDeal: (dealId: string, paymentMethodId: string) => Voucher | null;
  claimDeal: (
    dealId: string,
    paymentMethodId: string
  ) => Promise<{ ok: boolean; voucher?: Voucher; error?: string; code?: string }>;
  claimShopVoucher: (merchantId: string, title: string, discountLabel: string) => Voucher;
  redeemVoucher: (voucherId: string) => boolean;

  submitReview: (params: {
    merchantId: string;
    rating: number;
    comment: string;
    keywords: string[];
  }) => Review;
  submitReviewAsync: (params: {
    merchantId: string;
    rating: number;
    comment: string;
    keywords: string[];
  }) => Promise<{ ok: boolean; review?: Review; error?: string }>;
  replyToReview: (reviewId: string, reply: string) => void;
  moderateReview: (reviewId: string, status: Review['status']) => void;
  reportReview: (reviewId: string, reason: string) => void;

  toggleSavedShop: (merchantId: string) => void;
  updateCurrentUserProfile: (updates: {
    name?: string;
    email?: string;
    phone?: string;
    city?: string;
    language?: Language;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateUserPreferences: (
    updates: Partial<UserPreferences>
  ) => Promise<{ ok: boolean; error?: string }>;
  recordShopViewed: (merchantId: string) => Promise<void>;
  performDailyCheckin: () => Promise<{
    ok: boolean;
    awardedPoints?: number;
    streak?: number;
    error?: string;
    code?: string;
  }>;
  redeemReward: (rewardId: string) => Promise<{ ok: boolean; error?: string; code?: string }>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Platform Marketing, Finance, Settings, Merchant Staff
  savePromotion: (promo: Omit<MarketingPromotion, 'id'> & { id?: string }) => void;
  togglePromotionStatus: (id: string) => void;
  saveCampaign: (cmp: Omit<MarketingCampaign, 'id'> & { id?: string }) => void;
  toggleCampaignStatus: (id: string) => void;
  updateRefundStatus: (id: string, status: 'approved' | 'rejected') => void;
  markSettlementPaid: (id: string) => void;
  updatePlatformSettings: (updates: Partial<PlatformSettings>) => void;
  toggleUserAccountStatus: (userId: string) => void;
  addAdminAccount: (acc: Omit<AdminAccount, 'id' | 'lastActive'>) => void;
  toggleAdminAccountStatus: (id: string) => void;
  updateAdminAccountRole: (id: string, roleId: string) => void;
  updateRoleVisibleMenus: (roleId: string, menuIds: string[]) => void;
  addRole: (role: { name: string; description: string; visibleMenus?: string[] }) => string;
  deleteRole: (roleId: string) => void;
  saveMerchantStaff: (staff: Omit<MerchantStaff, 'id'> & { id?: string }) => void;
  toggleMerchantStaffStatus: (id: string) => void;
}

const TopGoContext = createContext<TopGoContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

function nowStamp(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function appendAudit(
  logs: AuditLog[],
  actor: string,
  system: AuditLog['system'],
  action: string,
  target: string
): AuditLog[] {
  const entry: AuditLog = {
    id: makeId('log'),
    actor,
    system,
    action,
    target,
    timestamp: nowStamp(),
  };
  return [entry, ...logs].slice(0, 80);
}

function swapOrder<T extends { id: string }>(
  items: T[],
  id: string,
  direction: 'up' | 'down',
  orderField: keyof T
): T[] {
  const sorted = [...items].sort(
    (a, b) => Number(a[orderField]) - Number(b[orderField])
  );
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

const ROLES_STORAGE_KEY = 'topgo_roles_v1';

function loadSavedRoles(): RolePermission[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ROLES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed as RolePermission[];
  } catch {
    return null;
  }
}

function persistRoles(roles: RolePermission[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(roles));
  } catch {
    // ignore storage quota errors
  }
}

function loadInitialState(): TopGoState {
  const savedRoles = loadSavedRoles();
  return {
    ...INITIAL_TOPGO_STATE,
    roles: savedRoles ?? INITIAL_TOPGO_STATE.roles,
    reviewTags: syncReviewTagMentionCounts(
      INITIAL_TOPGO_STATE.reviews,
      INITIAL_TOPGO_STATE.reviewTags
    ),
  };
}

export const TopGoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialShare = useMemo(() => getShareAccessFromUrl(), []);
  const [state, setState] = useState<TopGoState>(loadInitialState);
  const [activeSystem, setActiveSystem] = useState<ActiveSystem>(
    initialShare.system ?? 'user'
  );
  const [activeMerchantId, setActiveMerchantId] = useState<string>(() => {
    if (
      initialShare.merchantId &&
      INITIAL_TOPGO_STATE.merchants.some((m) => m.id === initialShare.merchantId)
    ) {
      return initialShare.merchantId;
    }
    return 'm_malis';
  });
  const [language, setLanguage] = useState<Language>('en');
  const [selectedCity, setSelectedCity] = useState<string>('Phnom Penh');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [adminSession, setAdminSession] = useState<{ token: string; admin: AdminSessionUser } | null>(null);
  const [userSession, setUserSession] = useState<{ token: string; user: UserAccount } | null>(null);
  const [userAuthAccounts, setUserAuthAccounts] = useState<UserAuthAccountSummary[]>([]);
  const [userMeData, setUserMeData] = useState<UserMeData | null>(null);
  const [userCoordinates, setUserCoordinates] = useState<UserCoordinates | null>(null);
  const [communityFeedPosts, setCommunityFeedPosts] = useState<CommunityPost[]>(
    () => INITIAL_TOPGO_STATE.communityPosts.filter((p) => p.status === 'published')
  );
  const [userClaimedDealCounts, setUserClaimedDealCounts] = useState<Record<string, number>>({});
  const [backendHydrated, setBackendHydrated] = useState<boolean>(false);
  const [backendError, setBackendError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const refreshCommunityFeed = async (tokenOverride?: string | null) => {
    const res = await userApiRequest<{ posts: CommunityPost[] }>('/api/app/community', {
      token: tokenOverride,
    });
    if (res.ok && res.data?.posts) {
      setCommunityFeedPosts(res.data.posts);
    }
  };

  const refreshDealsMeta = async (tokenOverride?: string | null) => {
    const res = await userApiRequest<{ deals: GroupDeal[]; userClaimedCounts: Record<string, number> }>(
      '/api/app/deals',
      { token: tokenOverride }
    );
    if (res.ok && res.data?.userClaimedCounts) {
      setUserClaimedDealCounts(res.data.userClaimedCounts);
    }
  };

  const refreshUserMe = async (tokenOverride?: string | null) => {
    const res = await userApiRequest<UserMeData>('/api/app/me', { token: tokenOverride });
    if (res.ok && res.data) {
      setUserMeData(res.data);
      const authedUser = res.data.user;
      setUserSession((prev) => (prev ? { ...prev, user: authedUser } : prev));
      setState((prev) => ({
        ...prev,
        currentUserId: authedUser.id,
        users: prev.users.map((u) => (u.id === authedUser.id ? authedUser : u)),
      }));
    }
  };

  const refreshFromBackend = async () => {
    const res = await apiRequest<{ state: TopGoState }>('/api/bootstrap');
    if (res.ok && res.data?.state) {
      setState((prev) => {
        const nextState = res.data!.state;
        return {
          ...nextState,
          currentUserId: userSession?.user.id ?? prev.currentUserId ?? nextState.currentUserId,
        };
      });
      setBackendError(null);
    } else if (res.error) {
      setBackendError(res.error);
    }
    setBackendHydrated(true);
  };

  const loginAsUser = async (userId: string): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest<{ token: string; user: UserAccount }>('/api/app/auth/session', {
      method: 'POST',
      body: { userId },
    });
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error ?? 'Failed to sign in.' };
    }
    const { token, user } = res.data;
    setInMemoryUserToken(token);
    setUserSession({ token, user });
    setSelectedCity(user.city);
    setState((prev) => ({
      ...prev,
      currentUserId: user.id,
      users: prev.users.map((u) => (u.id === user.id ? user : u)),
    }));
    await Promise.all([
      refreshUserMe(token),
      refreshCommunityFeed(token),
      refreshDealsMeta(token),
    ]);
    return { ok: true };
  };

  const logoutUser = async () => {
    if (userSession?.token) {
      await userApiRequest('/api/app/auth/logout', { method: 'POST', token: userSession.token });
    }
    setInMemoryUserToken(null);
    setUserSession(null);
    setUserMeData(null);
    setUserClaimedDealCounts({});
    await Promise.all([refreshCommunityFeed(null), refreshDealsMeta(null)]);
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await refreshFromBackend();
      const [accRes, sessionRes] = await Promise.all([
        apiRequest<{ accounts: UserAuthAccountSummary[] }>('/api/app/auth/accounts'),
        apiRequest<{ token: string; user: UserAccount }>('/api/app/auth/session', {
          method: 'POST',
          body: { userId: 'u_dara' },
        }),
      ]);
      if (!active) return;
      if (accRes.ok && accRes.data?.accounts) {
        setUserAuthAccounts(accRes.data.accounts);
      }
      if (sessionRes.ok && sessionRes.data) {
        const { token, user } = sessionRes.data;
        setInMemoryUserToken(token);
        setUserSession({ token, user });
        setState((prev) => ({
          ...prev,
          currentUserId: user.id,
          users: prev.users.map((u) => (u.id === user.id ? user : u)),
        }));
        await Promise.all([
          refreshUserMe(token),
          refreshCommunityFeed(token),
          refreshDealsMeta(token),
        ]);
      } else {
        await Promise.all([refreshCommunityFeed(null), refreshDealsMeta(null)]);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const setAdminAuth = (token: string, admin: AdminSessionUser) => {
    setInMemoryAuthToken(token);
    setAdminSession({ token, admin });
    void refreshFromBackend();
  };

  const logoutAdmin = async () => {
    if (adminSession?.token) {
      await apiRequest('/api/auth/logout', { method: 'POST', token: adminSession.token });
    }
    setInMemoryAuthToken(null);
    setAdminSession(null);
  };

  const hasAdminPermission = (perm: string): boolean => {
    if (!adminSession) return false;
    return adminSession.admin.permissions.includes('*') || adminSession.admin.permissions.includes(perm);
  };

  const syncBackend = (
    path: string,
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    body?: unknown
  ) => {
    void apiRequest(path, { method, body }).then((res) => {
      if (!res.ok) {
        showToast(res.error || 'Backend request rejected.');
      }
      void refreshFromBackend();
    });
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const resetDemoData = () => {
    void refreshFromBackend();
    showToast('Synchronized latest live state from backend database.');
  };

  const value = useMemo<TopGoContextValue>(() => {
    const saveCategory: TopGoContextValue['saveCategory'] = (cat) => {
      if (!cat.name.en.trim()) {
        return { ok: false, error: 'English category name is required.' };
      }
      const dup = state.categories.find(
        (c) =>
          c.id !== cat.id &&
          c.name.en.trim().toLowerCase() === cat.name.en.trim().toLowerCase()
      );
      if (dup) {
        return { ok: false, error: `Category "${cat.name.en.trim()}" already exists.` };
      }

      setState((prev) => {
        if (cat.id) {
          return {
            ...prev,
            categories: prev.categories.map((c) =>
              c.id === cat.id ? { ...c, ...cat, id: cat.id } : c
            ),
            auditLogs: appendAudit(
              prev.auditLogs,
              'Ram',
              'Platform CMS',
              'Updated Main Category',
              `${cat.name.en} (${cat.id})`
            ),
          };
        }
        const newId = `cat_${cat.name.en
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '')}_${Math.random().toString(36).slice(2, 5)}`;
        const created: ShopCategory = {
          ...cat,
          id: newId,
          name: {
            en: cat.name.en.trim(),
            zh: cat.name.zh.trim() || cat.name.en.trim(),
            km: cat.name.km.trim() || cat.name.en.trim(),
          },
        };
        return {
          ...prev,
          categories: [...prev.categories, created],
          auditLogs: appendAudit(
            prev.auditLogs,
            'Ram',
            'Platform CMS',
            'Created Main Category',
            `${created.name.en} (${created.id})`
          ),
        };
      });
      return { ok: true };
    };

    const toggleCategoryStatus = (id: string) => {
      setState((prev) => {
        const target = prev.categories.find((c) => c.id === id);
        if (!target) return prev;
        const nextStatus: ActiveStatus = target.status === 'active' ? 'inactive' : 'active';
        return {
          ...prev,
          categories: prev.categories.map((c) =>
            c.id === id ? { ...c, status: nextStatus } : c
          ),
          auditLogs: appendAudit(
            prev.auditLogs,
            'Ram',
            'Platform CMS',
            nextStatus === 'active' ? 'Activated Shop Category' : 'Deactivated Shop Category',
            `${target.name.en} (${target.id})`
          ),
        };
      });
    };

    const reorderCategory = (id: string, direction: 'up' | 'down') => {
      setState((prev) => ({
        ...prev,
        categories: swapOrder(prev.categories, id, direction, 'displayOrder'),
      }));
    };

    const deleteCategoryWithReassign: TopGoContextValue['deleteCategoryWithReassign'] = (
      id,
      targetCategoryId
    ) => {
      const linkedMerchants = state.merchants.filter((m) => m.mainCategoryId === id);
      const linkedSubs = state.subcategories.filter((s) => s.parentCategoryId === id);
      if ((linkedMerchants.length > 0 || linkedSubs.length > 0) && !targetCategoryId) {
        return {
          ok: false,
          error: 'Category has linked merchants or subcategories. Select a reassignment target first.',
        };
      }
      setState((prev) => {
        const deleted = prev.categories.find((c) => c.id === id);
        return {
          ...prev,
          categories: prev.categories.filter((c) => c.id !== id),
          subcategories: targetCategoryId
            ? prev.subcategories.map((s) =>
                s.parentCategoryId === id ? { ...s, parentCategoryId: targetCategoryId } : s
              )
            : prev.subcategories,
          merchants: targetCategoryId
            ? prev.merchants.map((m) =>
                m.mainCategoryId === id ? { ...m, mainCategoryId: targetCategoryId } : m
              )
            : prev.merchants,
          auditLogs: deleted
            ? appendAudit(
                prev.auditLogs,
                'Ram',
                'Platform CMS',
                'Deleted Shop Category',
                `${deleted.name.en} (${deleted.id})`
              )
            : prev.auditLogs,
        };
      });
      return { ok: true };
    };

    const toggleHomepageCategory = (id: string) => {
      setState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === id ? { ...c, showOnHomepage: !c.showOnHomepage } : c
        ),
      }));
    };

    const reorderHomepageCategory = (id: string, direction: 'up' | 'down') => {
      setState((prev) => ({
        ...prev,
        categories: swapOrder(prev.categories, id, direction, 'homepageOrder'),
      }));
    };

    const saveSubcategory: TopGoContextValue['saveSubcategory'] = (sub) => {
      const check = validateSubcategoryName(
        sub.parentCategoryId,
        sub.name.en,
        state.subcategories,
        sub.id
      );
      if (!check.valid) return { ok: false, error: check.error };
      setState((prev) => {
        if (sub.id) {
          return {
            ...prev,
            subcategories: prev.subcategories.map((s) =>
              s.id === sub.id
                ? {
                    ...s,
                    ...sub,
                    id: sub.id,
                    name: {
                      en: sub.name.en.trim(),
                      zh: sub.name.zh.trim() || sub.name.en.trim(),
                      km: sub.name.km.trim() || sub.name.en.trim(),
                    },
                  }
                : s
            ),
            auditLogs: appendAudit(
              prev.auditLogs,
              'Ram',
              'Platform CMS',
              'Updated Shop Subcategory',
              `${sub.name.en.trim()} (${sub.id})`
            ),
          };
        }
        const newId = `sub_${sub.name.en
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '')}_${Math.random().toString(36).slice(2, 5)}`;
        const created: ShopSubcategory = {
          ...sub,
          id: newId,
          name: {
            en: sub.name.en.trim(),
            zh: sub.name.zh.trim() || sub.name.en.trim(),
            km: sub.name.km.trim() || sub.name.en.trim(),
          },
        };
        return {
          ...prev,
          subcategories: [...prev.subcategories, created],
          auditLogs: appendAudit(
            prev.auditLogs,
            'Ram',
            'Platform CMS',
            'Created Shop Subcategory',
            `${created.name.en} (${created.id})`
          ),
        };
      });
      return { ok: true };
    };

    const toggleSubcategoryStatus = (id: string) => {
      setState((prev) => {
        const target = prev.subcategories.find((s) => s.id === id);
        if (!target) return prev;
        const nextStatus: ActiveStatus = target.status === 'active' ? 'inactive' : 'active';
        return {
          ...prev,
          subcategories: prev.subcategories.map((s) =>
            s.id === id ? { ...s, status: nextStatus } : s
          ),
          auditLogs: appendAudit(
            prev.auditLogs,
            'Ram',
            'Platform CMS',
            nextStatus === 'active' ? 'Activated Shop Subcategory' : 'Deactivated Shop Subcategory',
            `${target.name.en} (${target.id})`
          ),
        };
      });
    };

    const reorderSubcategory = (id: string, direction: 'up' | 'down') => {
      setState((prev) => {
        const target = prev.subcategories.find((s) => s.id === id);
        if (!target) return prev;
        const siblings = prev.subcategories.filter(
          (s) => s.parentCategoryId === target.parentCategoryId
        );
        const reorderedSiblings = swapOrder(siblings, id, direction, 'displayOrder');
        const reorderedMap = new Map(reorderedSiblings.map((s) => [s.id, s]));
        return {
          ...prev,
          subcategories: prev.subcategories.map((s) => reorderedMap.get(s.id) ?? s),
        };
      });
    };

    const deleteSubcategoryWithReassign: TopGoContextValue['deleteSubcategoryWithReassign'] = (
      id,
      targetSubcategoryId
    ) => {
      const linked = state.merchants.filter((m) => m.subcategoryIds.includes(id));
      if (linked.length > 0 && !targetSubcategoryId) {
        return {
          ok: false,
          error: 'Subcategory is linked to merchants. Reassign before deleting.',
        };
      }
      setState((prev) => {
        const deleted = prev.subcategories.find((s) => s.id === id);
        return {
          ...prev,
          subcategories: prev.subcategories.filter((s) => s.id !== id),
          merchants: targetSubcategoryId
            ? prev.merchants.map((m) =>
                m.subcategoryIds.includes(id)
                  ? {
                      ...m,
                      subcategoryIds: Array.from(
                        new Set(
                          m.subcategoryIds.map((sid) =>
                            sid === id ? targetSubcategoryId : sid
                          )
                        )
                      ),
                    }
                  : m
              )
            : prev.merchants,
          auditLogs: deleted
            ? appendAudit(
                prev.auditLogs,
                'Ram',
                'Platform CMS',
                'Deleted Shop Subcategory',
                `${deleted.name.en} (${deleted.id})`
              )
            : prev.auditLogs,
        };
      });
      return { ok: true };
    };

    const saveMerchantTag: TopGoContextValue['saveMerchantTag'] = (tag) => {
      syncBackend('/api/platform/shop-config/merchant-tags', 'POST', tag);
    };

    const toggleMerchantTagStatus = (id: string) => {
      syncBackend(`/api/platform/shop-config/merchant-tags/${id}/toggle`, 'PATCH');
    };

    const updateReviewTagStatus = (id: string, status: ReviewTag['status']) => {
      syncBackend(`/api/platform/reviews/tags/${id}`, 'PATCH', { status });
    };

    const savePaymentMethod: TopGoContextValue['savePaymentMethod'] = (pm) => {
      syncBackend('/api/platform/shop-config/payment-methods', 'POST', pm);
    };

    const togglePaymentMethodStatus = (id: string) => {
      syncBackend(`/api/platform/shop-config/payment-methods/${id}/toggle`, 'PATCH');
    };

    const reorderPaymentMethod = (id: string, direction: 'up' | 'down') => {
      syncBackend(`/api/platform/shop-config/payment-methods/${id}/reorder`, 'PATCH', { direction });
    };

    const saveFilterConfig: TopGoContextValue['saveFilterConfig'] = (flt) => {
      syncBackend('/api/platform/shop-config/filters', 'POST', flt);
    };

    const toggleFilterStatus = (id: string) => {
      syncBackend(`/api/platform/shop-config/filters/${id}/toggle`, 'PATCH');
    };

    const reorderFilter = (id: string, direction: 'up' | 'down') => {
      syncBackend(`/api/platform/shop-config/filters/${id}/reorder`, 'PATCH', { direction });
    };

    const saveSortingConfig = (sort: SortingConfig) => {
      syncBackend(`/api/platform/shop-config/sorting/${sort.id}`, 'PUT', sort);
    };

    const toggleSortingStatus = (id: string) => {
      const target = state.sortingOptions.find((s) => s.id === id);
      if (!target) return;
      syncBackend(`/api/platform/shop-config/sorting/${id}`, 'PUT', {
        ...target,
        status: target.status === 'active' ? 'inactive' : 'active',
      });
    };

    const reorderSorting = (id: string, direction: 'up' | 'down') => {
      syncBackend(`/api/platform/shop-config/sorting/${id}/reorder`, 'PATCH', { direction });
    };

    const saveBanner: TopGoContextValue['saveBanner'] = (banner) => {
      syncBackend('/api/platform/homepage/banners', 'POST', banner);
    };

    const toggleBannerStatus = (id: string) => {
      syncBackend(`/api/platform/homepage/banners/${id}/toggle`, 'PATCH');
    };

    const reorderBanner = (id: string, direction: 'up' | 'down') => {
      syncBackend(`/api/platform/homepage/banners/${id}/reorder`, 'PATCH', { direction });
    };

    const deleteBanner = (id: string) => {
      syncBackend(`/api/platform/homepage/banners/${id}`, 'DELETE');
    };

    const saveFeaturedShop: TopGoContextValue['saveFeaturedShop'] = (fs) => {
      syncBackend('/api/platform/homepage/featured-shops', 'POST', fs);
    };

    const toggleFeaturedShopStatus = (id: string) => {
      syncBackend(`/api/platform/homepage/featured-shops/${id}/toggle`, 'PATCH');
    };

    const deleteFeaturedShop = (id: string) => {
      syncBackend(`/api/platform/homepage/featured-shops/${id}`, 'DELETE');
    };

    const updateRecommendationSettings = (settings: RecommendationSettings) => {
      syncBackend('/api/platform/homepage/recommendations', 'PUT', settings);
    };

    const toggleHomepageSection = (id: HomepageSectionConfig['id']) => {
      const target = state.homepageSections.find((s) => s.id === id);
      if (!target) return;
      syncBackend(`/api/platform/homepage/sections/${id}`, 'PUT', {
        ...target,
        visible: !target.visible,
      });
    };

    const reorderHomepageSection = (
      id: HomepageSectionConfig['id'],
      direction: 'up' | 'down'
    ) => {
      syncBackend(`/api/platform/homepage/sections/${id}/reorder`, 'PATCH', { direction });
    };

    const updateMerchantProfile: TopGoContextValue['updateMerchantProfile'] = (
      merchantId,
      updates,
      actorSystem = 'Merchant CMS'
    ) => {
      setState((prev) => {
        const target = prev.merchants.find((m) => m.id === merchantId);
        return {
          ...prev,
          merchants: prev.merchants.map((m) =>
            m.id === merchantId ? { ...m, ...updates } : m
          ),
          auditLogs: appendAudit(
            prev.auditLogs,
            actorSystem === 'Merchant CMS' ? target?.name ?? merchantId : 'Ram',
            actorSystem,
            'Updated Shop Profile',
            updates.name ?? target?.name ?? merchantId
          ),
        };
      });
      if (
        actorSystem === 'Platform CMS' &&
        (updates.aiSummaryEnabled !== undefined || updates.aiSummaryOverride !== undefined)
      ) {
        syncBackend(`/api/platform/reviews/ai-summary/${merchantId}`, 'PATCH', {
          aiSummaryEnabled: updates.aiSummaryEnabled,
          aiSummaryOverride: updates.aiSummaryOverride,
        });
      }
    };

    const setMerchantStatus = (merchantId: string, status: Merchant['status']) => {
      syncBackend(`/api/platform/merchants/${merchantId}/status`, 'PATCH', { status });
    };

    const addMerchantPhoto = (merchantId: string, url: string, caption: string) => {
      setState((prev) => {
        const newPhoto: MerchantPhoto = {
          id: makeId('ph'),
          url,
          caption: caption.trim() || 'Store photo',
          approvalStatus: prev.platformSettings.autoApprovePhotos ? 'approved' : 'pending',
          uploadedAt: todayDate(),
        };
        return {
          ...prev,
          merchants: prev.merchants.map((m) =>
            m.id === merchantId ? { ...m, photos: [...m.photos, newPhoto] } : m
          ),
        };
      });
    };

    const updateMerchantPhoto = (
      merchantId: string,
      photoId: string,
      updates: Partial<MerchantPhoto>
    ) => {
      if (updates.approvalStatus) {
        syncBackend(`/api/platform/reviews/photos/${merchantId}/${photoId}`, 'PATCH', {
          approvalStatus: updates.approvalStatus,
        });
      }
    };

    const setMerchantCoverPhoto = (merchantId: string, photoId: string) => {
      setState((prev) => ({
        ...prev,
        merchants: prev.merchants.map((m) =>
          m.id === merchantId ? { ...m, coverPhotoId: photoId } : m
        ),
      }));
    };

    const deleteMerchantPhoto = (merchantId: string, photoId: string) => {
      setState((prev) => ({
        ...prev,
        merchants: prev.merchants.map((m) => {
          if (m.id !== merchantId) return m;
          const remaining = m.photos.filter((p) => p.id !== photoId);
          return {
            ...m,
            photos: remaining,
            coverPhotoId:
              m.coverPhotoId === photoId ? remaining[0]?.id ?? '' : m.coverPhotoId,
          };
        }),
      }));
    };

    const saveMenuItem: TopGoContextValue['saveMenuItem'] = (item) => {
      setState((prev) => {
        if (item.id) {
          return {
            ...prev,
            menuItems: prev.menuItems.map((mi) =>
              mi.id === item.id ? { ...mi, ...item, id: item.id } : mi
            ),
          };
        }
        return {
          ...prev,
          menuItems: [...prev.menuItems, { ...item, id: makeId('mi') }],
        };
      });
    };

    const toggleMenuItemAvailability = (id: string) => {
      setState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((mi) =>
          mi.id === id ? { ...mi, available: !mi.available } : mi
        ),
      }));
    };

    const toggleMenuItemStatus = (id: string) => {
      setState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((mi) =>
          mi.id === id
            ? { ...mi, status: mi.status === 'active' ? 'inactive' : 'active' }
            : mi
        ),
      }));
    };

    const deleteMenuItem = (id: string) => {
      setState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.filter((mi) => mi.id !== id),
      }));
    };

    const saveGroupDeal: TopGoContextValue['saveGroupDeal'] = (deal) => {
      setState((prev) => {
        if (deal.id) {
          return {
            ...prev,
            groupDeals: prev.groupDeals.map((d) =>
              d.id === deal.id ? { ...d, ...deal, id: deal.id } : d
            ),
          };
        }
        return {
          ...prev,
          groupDeals: [{ ...deal, id: makeId('deal') }, ...prev.groupDeals],
        };
      });
    };

    const toggleGroupDealStatus = (id: string) => {
      setState((prev) => ({
        ...prev,
        groupDeals: prev.groupDeals.map((d) =>
          d.id === id ? { ...d, status: d.status === 'active' ? 'inactive' : 'active' } : d
        ),
      }));
    };

    const createBookingAsync: TopGoContextValue['createBookingAsync'] = async (booking) => {
      if (!userSession) {
        return { ok: false, error: 'Please sign in to your TopGo account to book.' };
      }
      const res = await userApiRequest<{ booking: Booking }>('/api/app/bookings', {
        method: 'POST',
        body: booking,
      });
      if (!res.ok || !res.data?.booking) {
        return { ok: false, error: res.error ?? 'Failed to submit booking.' };
      }
      await Promise.all([refreshFromBackend(), refreshUserMe()]);
      return { ok: true, booking: res.data.booking };
    };

    const createBooking: TopGoContextValue['createBooking'] = (booking) => {
      const created: Booking = {
        ...booking,
        id: makeId('bk'),
        status: 'pending',
        createdAt: nowStamp(),
      };
      void createBookingAsync(booking).then((res) => {
        if (!res.ok && res.error) {
          showToast(res.error);
        }
      });
      return created;
    };

    const cancelUserBooking: TopGoContextValue['cancelUserBooking'] = async (bookingId, reason) => {
      if (!userSession) {
        return { ok: false, error: 'Please sign in to cancel your booking.' };
      }
      const res = await userApiRequest<{ booking: Booking }>(`/api/app/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        body: { reason },
      });
      if (!res.ok) {
        return { ok: false, error: res.error ?? 'Could not cancel booking.' };
      }
      await Promise.all([refreshFromBackend(), refreshUserMe()]);
      return { ok: true };
    };

    const updateBookingStatus: TopGoContextValue['updateBookingStatus'] = (
      bookingId,
      status,
      actorSystem
    ) => {
      if (actorSystem === 'User App' && status === 'cancelled') {
        void cancelUserBooking(bookingId).then((res) => {
          if (!res.ok && res.error) showToast(res.error);
        });
        return;
      }
      setState((prev) => {
        const booking = prev.bookings.find((b) => b.id === bookingId);
        if (!booking) return prev;
        const merchant = prev.merchants.find((m) => m.id === booking.merchantId);
        return {
          ...prev,
          bookings: prev.bookings.map((b) =>
            b.id === bookingId ? { ...b, status } : b
          ),
          notifications:
            actorSystem !== 'User App'
              ? [
                  {
                    id: makeId('notif'),
                    title: `Booking ${status.charAt(0).toUpperCase() + status.slice(1)} — ${
                      merchant?.name ?? 'Shop'
                    }`,
                    body: `Your reservation for ${booking.date} at ${booking.time} is now ${status}.`,
                    createdAt: 'Just now',
                    read: false,
                    type: 'booking',
                  },
                  ...prev.notifications,
                ]
              : prev.notifications,
          auditLogs: appendAudit(
            prev.auditLogs,
            actorSystem === 'Merchant CMS'
              ? merchant?.name ?? 'Merchant'
              : actorSystem === 'Platform CMS'
              ? 'Ram'
              : booking.customerName,
            actorSystem,
            `Booking ${status}`,
            `Booking #${bookingId}`
          ),
        };
      });
    };

    const claimDeal: TopGoContextValue['claimDeal'] = async (dealId, paymentMethodId) => {
      if (!userSession) {
        return { ok: false, error: 'Please sign in to claim deals.' };
      }
      const res = await userApiRequest<{ voucher: Voucher; deal: GroupDeal }>(`/api/app/deals/${dealId}/claim`, {
        method: 'POST',
        body: { paymentMethodId },
      });
      if (!res.ok || !res.data?.voucher) {
        return { ok: false, error: res.error ?? 'Could not claim deal.', code: res.code };
      }
      await Promise.all([refreshFromBackend(), refreshUserMe(), refreshDealsMeta()]);
      return { ok: true, voucher: res.data.voucher };
    };

    const purchaseGroupDeal: TopGoContextValue['purchaseGroupDeal'] = (
      dealId,
      paymentMethodId
    ) => {
      const deal = state.groupDeals.find((d) => d.id === dealId);
      if (!deal || deal.stock <= 0 || deal.status !== 'active') return null;
      const user = userSession?.user ?? state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
      const discountPct = Math.round(
        ((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100
      );
      const optimisticVoucher: Voucher = {
        id: makeId('vch'),
        code: `TG-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(
          1000 + Math.random() * 9000
        )}`,
        merchantId: deal.merchantId,
        dealId: deal.id,
        userId: user.id,
        customerName: user.name,
        title: deal.title,
        discountLabel: `${discountPct}% OFF`,
        pricePaid: deal.dealPrice,
        paymentMethodId,
        validUntil: deal.validTo,
        status: 'active',
        purchasedAt: todayDate(),
        type: 'group_deal',
      };
      void claimDeal(dealId, paymentMethodId).then((res) => {
        if (!res.ok && res.error) showToast(res.error);
      });
      return optimisticVoucher;
    };

    const claimShopVoucher: TopGoContextValue['claimShopVoucher'] = (
      merchantId,
      title,
      discountLabel
    ) => {
      const user = userSession?.user ?? state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
      const voucher: Voucher = {
        id: makeId('vch'),
        code: `TG-SV-${Math.floor(1000 + Math.random() * 9000)}`,
        merchantId,
        userId: user.id,
        customerName: user.name,
        title,
        discountLabel,
        pricePaid: 0,
        paymentMethodId: 'pm_aba',
        validUntil: '2026-12-31',
        status: 'active',
        purchasedAt: todayDate(),
        type: 'shop_voucher',
      };
      setState((prev) => ({
        ...prev,
        vouchers: [voucher, ...prev.vouchers],
      }));
      return voucher;
    };

    const redeemVoucher = (voucherId: string): boolean => {
      const v = state.vouchers.find((x) => x.id === voucherId);
      if (!v || v.status !== 'active') return false;
      setState((prev) => {
        const merchant = prev.merchants.find((m) => m.id === v.merchantId);
        return {
          ...prev,
          vouchers: prev.vouchers.map((item) =>
            item.id === voucherId
              ? { ...item, status: 'redeemed', redeemedAt: todayDate() }
              : item
          ),
          notifications: [
            {
              id: makeId('notif'),
              title: `Voucher Redeemed — ${v.code}`,
              body: `Redeemed at ${merchant?.name ?? 'Merchant'} on ${todayDate()}.`,
              createdAt: 'Just now',
              read: false,
              type: 'deal',
            },
            ...prev.notifications,
          ],
          auditLogs: appendAudit(
            prev.auditLogs,
            merchant?.name ?? 'Merchant',
            'Merchant CMS',
            'Redeemed Voucher',
            `${v.code} (${v.customerName})`
          ),
        };
      });
      return true;
    };

    const submitReviewAsync: TopGoContextValue['submitReviewAsync'] = async ({
      merchantId,
      rating,
      comment,
      keywords,
    }) => {
      if (!userSession) {
        return { ok: false, error: 'Please sign in to publish a review.' };
      }
      const res = await userApiRequest<{ review: Review }>('/api/app/reviews', {
        method: 'POST',
        body: { merchantId, rating, comment, keywords, language },
      });
      if (!res.ok || !res.data?.review) {
        return { ok: false, error: res.error ?? 'Failed to publish review.' };
      }
      await Promise.all([refreshFromBackend(), refreshUserMe()]);
      return { ok: true, review: res.data.review };
    };

    const submitReview: TopGoContextValue['submitReview'] = ({
      merchantId,
      rating,
      comment,
      keywords,
    }) => {
      const user = userSession?.user ?? state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
      const created: Review = {
        id: makeId('rev'),
        merchantId,
        userId: user.id,
        userName: user.name,
        rating,
        comment: comment.trim(),
        language,
        extractedKeywords: keywords,
        sentiment: rating >= 4 ? 'positive' : rating === 3 ? 'neutral' : 'negative',
        status: 'approved',
        createdAt: todayDate(),
      };
      void submitReviewAsync({ merchantId, rating, comment, keywords }).then((res) => {
        if (!res.ok && res.error) showToast(res.error);
      });
      return created;
    };

    const replyToReview = (reviewId: string, reply: string) => {
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId
            ? { ...r, merchantReply: reply.trim(), merchantReplyAt: todayDate() }
            : r
        ),
        auditLogs: appendAudit(
          prev.auditLogs,
          prev.merchants.find((m) => m.id === activeMerchantId)?.name ?? 'Merchant',
          'Merchant CMS',
          'Replied to Customer Review',
          reviewId
        ),
      }));
    };

    const moderateReview = (reviewId: string, status: Review['status']) => {
      syncBackend(`/api/platform/reviews/${reviewId}/status`, 'PATCH', { status });
    };

    const reportReview = (reviewId: string, reason: string) => {
      if (!userSession) {
        showToast('Please sign in to report reviews.');
        return;
      }
      void userApiRequest(`/api/app/reviews/${reviewId}/report`, {
        method: 'POST',
        body: { reason },
      }).then((res) => {
        if (!res.ok) {
          showToast(res.error ?? 'Could not report review.');
          return;
        }
        void refreshFromBackend();
      });
    };

    const toggleSavedShop = (merchantId: string) => {
      if (!userSession) {
        showToast('Please sign in to save places.');
        return;
      }
      void userApiRequest<{ saved: boolean; savedShopIds: string[]; favorites: number }>(
        `/api/app/saved-shops/${merchantId}/toggle`,
        { method: 'POST' }
      ).then((res) => {
        if (!res.ok) {
          showToast(res.error ?? 'Could not update saved shops.');
          return;
        }
        void Promise.all([refreshFromBackend(), refreshUserMe()]);
      });
    };

    const updateCurrentUserProfile: TopGoContextValue['updateCurrentUserProfile'] = async (
      updates
    ) => {
      if (!userSession) {
        return { ok: false, error: 'Please sign in first.' };
      }
      const res = await userApiRequest<{ user: UserAccount }>('/api/app/profile', {
        method: 'PATCH',
        body: updates,
      });
      if (!res.ok) {
        return { ok: false, error: res.error ?? 'Could not update profile.' };
      }
      if (updates.language) setLanguage(updates.language);
      if (updates.city) setSelectedCity(updates.city);
      await Promise.all([refreshFromBackend(), refreshUserMe()]);
      return { ok: true };
    };

    const updateUserPreferences: TopGoContextValue['updateUserPreferences'] = async (updates) => {
      if (!userSession) {
        return { ok: false, error: 'Please sign in first.' };
      }
      const res = await userApiRequest<{ preferences: UserPreferences }>('/api/app/preferences', {
        method: 'PATCH',
        body: updates,
      });
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error ?? 'Could not update preferences.' };
      }
      setUserMeData((prev) => (prev ? { ...prev, preferences: res.data!.preferences } : prev));
      await refreshUserMe();
      return { ok: true };
    };

    const recordShopViewed = async (merchantId: string) => {
      if (!userSession) return;
      const res = await userApiRequest('/api/app/recently-viewed/' + merchantId, {
        method: 'POST',
      });
      if (res.ok) {
        await refreshUserMe();
      }
    };

    const performDailyCheckin: TopGoContextValue['performDailyCheckin'] = async () => {
      if (!userSession) {
        return { ok: false, error: 'Please sign in to check in.' };
      }
      const res = await userApiRequest<{
        awardedPoints: number;
        streak: number;
        pointsBalance: number;
      }>('/api/app/checkin', { method: 'POST' });
      if (!res.ok || !res.data) {
        return { ok: false, error: res.error ?? 'Check-in failed.', code: res.code };
      }
      await Promise.all([refreshFromBackend(), refreshUserMe()]);
      return {
        ok: true,
        awardedPoints: res.data.awardedPoints,
        streak: res.data.streak,
      };
    };

    const redeemReward: TopGoContextValue['redeemReward'] = async (rewardId) => {
      if (!userSession) {
        return { ok: false, error: 'Please sign in to redeem rewards.' };
      }
      const res = await userApiRequest(`/api/app/rewards/${rewardId}/redeem`, {
        method: 'POST',
      });
      if (!res.ok) {
        return { ok: false, error: res.error ?? 'Reward redemption failed.', code: res.code };
      }
      await Promise.all([refreshFromBackend(), refreshUserMe()]);
      return { ok: true };
    };

    const markNotificationRead = (id: string) => {
      if (!userSession) return;
      void userApiRequest(`/api/app/notifications/${id}/read`, { method: 'PATCH' }).then(() =>
        Promise.all([refreshFromBackend(), refreshUserMe()])
      );
    };

    const markAllNotificationsRead = () => {
      if (!userSession) return;
      void userApiRequest('/api/app/notifications/read-all', { method: 'POST' }).then(() =>
        Promise.all([refreshFromBackend(), refreshUserMe()])
      );
    };

    const savePromotion: TopGoContextValue['savePromotion'] = (promo) => {
      setState((prev) => {
        if (promo.id) {
          return {
            ...prev,
            promotions: prev.promotions.map((p) =>
              p.id === promo.id ? { ...p, ...promo, id: promo.id } : p
            ),
          };
        }
        return {
          ...prev,
          promotions: [{ ...promo, id: makeId('promo') }, ...prev.promotions],
        };
      });
    };

    const togglePromotionStatus = (id: string) => {
      setState((prev) => ({
        ...prev,
        promotions: prev.promotions.map((p) =>
          p.id === id ? { ...p, status: p.status === 'active' ? 'inactive' : 'active' } : p
        ),
      }));
    };

    const saveCampaign: TopGoContextValue['saveCampaign'] = (cmp) => {
      setState((prev) => {
        if (cmp.id) {
          return {
            ...prev,
            campaigns: prev.campaigns.map((c) =>
              c.id === cmp.id ? { ...c, ...cmp, id: cmp.id } : c
            ),
          };
        }
        return {
          ...prev,
          campaigns: [{ ...cmp, id: makeId('cmp') }, ...prev.campaigns],
        };
      });
    };

    const toggleCampaignStatus = (id: string) => {
      setState((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) =>
          c.id === id ? { ...c, status: c.status === 'active' ? 'inactive' : 'active' } : c
        ),
      }));
    };

    const updateRefundStatus = (id: string, status: 'approved' | 'rejected') => {
      setState((prev) => ({
        ...prev,
        refunds: prev.refunds.map((r) => (r.id === id ? { ...r, status } : r)),
        auditLogs: appendAudit(
          prev.auditLogs,
          'Jason Wu',
          'Platform CMS',
          `Refund ${status}`,
          id
        ),
      }));
    };

    const markSettlementPaid = (id: string) => {
      setState((prev) => ({
        ...prev,
        settlements: prev.settlements.map((s) =>
          s.id === id ? { ...s, status: 'paid', paidAt: todayDate() } : s
        ),
        auditLogs: appendAudit(
          prev.auditLogs,
          'Jason Wu',
          'Platform CMS',
          'Marked Settlement Paid',
          id
        ),
      }));
    };

    const updatePlatformSettings = (updates: Partial<PlatformSettings>) => {
      setState((prev) => ({
        ...prev,
        platformSettings: { ...prev.platformSettings, ...updates },
        auditLogs: appendAudit(
          prev.auditLogs,
          'Ram',
          'Platform CMS',
          'Updated Platform Settings',
          Object.keys(updates).join(', ')
        ),
      }));
    };

    const toggleUserAccountStatus = (userId: string) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId
            ? { ...u, status: u.status === 'active' ? 'suspended' : 'active' }
            : u
        ),
      }));
    };

    const addAdminAccount: TopGoContextValue['addAdminAccount'] = (acc) => {
      setState((prev) => ({
        ...prev,
        adminAccounts: [
          ...prev.adminAccounts,
          { ...acc, id: makeId('adm'), lastActive: 'Never' },
        ],
      }));
    };

    const toggleAdminAccountStatus = (id: string) => {
      setState((prev) => ({
        ...prev,
        adminAccounts: prev.adminAccounts.map((a) =>
          a.id === id ? { ...a, status: a.status === 'active' ? 'inactive' : 'active' } : a
        ),
      }));
    };

    const updateAdminAccountRole = (id: string, roleId: string) => {
      setState((prev) => ({
        ...prev,
        adminAccounts: prev.adminAccounts.map((a) =>
          a.id === id ? { ...a, roleId } : a
        ),
      }));
    };

    const updateRoleVisibleMenus = (roleId: string, menuIds: string[]) => {
      setState((prev) => {
        const nextRoles = prev.roles.map((r) =>
          r.id === roleId
            ? {
                ...r,
                visibleMenus: roleId === 'role_super' ? ['*'] : Array.from(new Set(menuIds)),
              }
            : r
        );
        persistRoles(nextRoles);
        return { ...prev, roles: nextRoles };
      });
    };

    const addRole: TopGoContextValue['addRole'] = ({ name, description, visibleMenus }) => {
      const id = makeId('role');
      setState((prev) => {
        const nextRoles = [
          ...prev.roles,
          {
            id,
            name: name.trim(),
            description: description.trim() || 'Custom Platform CMS role',
            permissions: ['dashboard.read'],
            visibleMenus: visibleMenus ?? ['overview'],
          },
        ];
        persistRoles(nextRoles);
        return { ...prev, roles: nextRoles };
      });
      return id;
    };

    const deleteRole = (roleId: string) => {
      if (roleId === 'role_super') return;
      setState((prev) => {
        const nextRoles = prev.roles.filter((r) => r.id !== roleId);
        persistRoles(nextRoles);
        return {
          ...prev,
          roles: nextRoles,
          adminAccounts: prev.adminAccounts.map((a) =>
            a.roleId === roleId ? { ...a, roleId: 'role_viewer' } : a
          ),
        };
      });
    };

    const saveMerchantStaff: TopGoContextValue['saveMerchantStaff'] = (staff) => {
      setState((prev) => {
        if (staff.id) {
          return {
            ...prev,
            merchantStaff: prev.merchantStaff.map((s) =>
              s.id === staff.id ? { ...s, ...staff, id: staff.id } : s
            ),
          };
        }
        return {
          ...prev,
          merchantStaff: [...prev.merchantStaff, { ...staff, id: makeId('stf') }],
        };
      });
    };

    const toggleMerchantStaffStatus = (id: string) => {
      setState((prev) => ({
        ...prev,
        merchantStaff: prev.merchantStaff.map((s) =>
          s.id === id ? { ...s, status: s.status === 'active' ? 'inactive' : 'active' } : s
        ),
      }));
    };

    return {
      state,
      activeSystem,
      setActiveSystem,
      activeMerchantId,
      setActiveMerchantId,
      language,
      setLanguage,
      selectedCity,
      setSelectedCity,
      toastMessage,
      showToast,
      resetDemoData,
      saveCategory,
      toggleCategoryStatus,
      reorderCategory,
      deleteCategoryWithReassign,
      toggleHomepageCategory,
      reorderHomepageCategory,
      saveSubcategory,
      toggleSubcategoryStatus,
      reorderSubcategory,
      deleteSubcategoryWithReassign,
      saveMerchantTag,
      toggleMerchantTagStatus,
      updateReviewTagStatus,
      savePaymentMethod,
      togglePaymentMethodStatus,
      reorderPaymentMethod,
      saveFilterConfig,
      toggleFilterStatus,
      reorderFilter,
      saveSortingConfig,
      toggleSortingStatus,
      reorderSorting,
      saveBanner,
      toggleBannerStatus,
      reorderBanner,
      deleteBanner,
      saveFeaturedShop,
      toggleFeaturedShopStatus,
      deleteFeaturedShop,
      updateRecommendationSettings,
      toggleHomepageSection,
      reorderHomepageSection,
      updateMerchantProfile,
      setMerchantStatus,
      addMerchantPhoto,
      updateMerchantPhoto,
      setMerchantCoverPhoto,
      deleteMerchantPhoto,
      saveMenuItem,
      toggleMenuItemAvailability,
      toggleMenuItemStatus,
      deleteMenuItem,
      saveGroupDeal,
      toggleGroupDealStatus,
      createBooking,
      createBookingAsync,
      cancelUserBooking,
      updateBookingStatus,
      purchaseGroupDeal,
      claimDeal,
      claimShopVoucher,
      redeemVoucher,
      submitReview,
      submitReviewAsync,
      replyToReview,
      moderateReview,
      reportReview,
      toggleSavedShop,
      updateCurrentUserProfile,
      updateUserPreferences,
      recordShopViewed,
      performDailyCheckin,
      redeemReward,
      markNotificationRead,
      markAllNotificationsRead,
      savePromotion,
      togglePromotionStatus,
      saveCampaign,
      toggleCampaignStatus,
      updateRefundStatus,
      markSettlementPaid,
      updatePlatformSettings,
      toggleUserAccountStatus,
      addAdminAccount,
      toggleAdminAccountStatus,
      updateAdminAccountRole,
      updateRoleVisibleMenus,
      addRole,
      deleteRole,
      adminSession,
      setAdminAuth,
      logoutAdmin,
      hasAdminPermission,
      userSession,
      userAuthAccounts,
      userMeData,
      userCoordinates,
      setUserCoordinates,
      communityFeedPosts,
      userClaimedDealCounts,
      loginAsUser,
      logoutUser,
      refreshUserMe,
      refreshCommunityFeed,
      refreshDealsMeta,
      backendHydrated,
      backendError,
      refreshFromBackend,
      saveMerchantStaff,
      toggleMerchantStaffStatus,
    };
  }, [
    state,
    activeSystem,
    activeMerchantId,
    language,
    selectedCity,
    toastMessage,
    adminSession,
    userSession,
    userAuthAccounts,
    userMeData,
    userCoordinates,
    communityFeedPosts,
    userClaimedDealCounts,
    backendHydrated,
    backendError,
  ]);

  return <TopGoContext.Provider value={value}>{children}</TopGoContext.Provider>;
};

export function useTopGo(): TopGoContextValue {
  const ctx = useContext(TopGoContext);
  if (!ctx) throw new Error('useTopGo must be used within TopGoProvider');
  return ctx;
}
