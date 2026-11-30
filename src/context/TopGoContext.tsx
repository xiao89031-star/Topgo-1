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
  PlatformSettings,
  RecommendationSettings,
  Review,
  ReviewTag,
  ShopCategory,
  ShopSubcategory,
  SortingConfig,
  TopGoState,
  Voucher,
} from '../types/topgo';

import {
  type AdminSessionUser,
  apiRequest,
  setInMemoryAuthToken,
} from '../services/platformApi';

interface TopGoContextValue {
  adminSession: { token: string; admin: AdminSessionUser } | null;
  setAdminAuth: (token: string, admin: AdminSessionUser) => void;
  logoutAdmin: () => Promise<void>;
  hasAdminPermission: (perm: string) => boolean;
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

  // User Actions: Bookings, Deal Purchase, Vouchers, Reviews, Saved Shops
  createBooking: (booking: Omit<Booking, 'id' | 'status' | 'createdAt'>) => Booking;
  updateBookingStatus: (
    bookingId: string,
    status: BookingStatus,
    actorSystem: 'User App' | 'Merchant CMS' | 'Platform CMS'
  ) => void;

  purchaseGroupDeal: (dealId: string, paymentMethodId: string) => Voucher | null;
  claimShopVoucher: (merchantId: string, title: string, discountLabel: string) => Voucher;
  redeemVoucher: (voucherId: string) => boolean;

  submitReview: (params: {
    merchantId: string;
    rating: number;
    comment: string;
    keywords: string[];
  }) => Review;
  replyToReview: (reviewId: string, reply: string) => void;
  moderateReview: (reviewId: string, status: Review['status']) => void;
  reportReview: (reviewId: string, reason: string) => void;

  toggleSavedShop: (merchantId: string) => void;
  updateCurrentUserProfile: (updates: { name?: string; email?: string; phone?: string; city?: string }) => void;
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

function loadInitialState(): TopGoState {
  return {
    ...INITIAL_TOPGO_STATE,
    reviewTags: syncReviewTagMentionCounts(
      INITIAL_TOPGO_STATE.reviews,
      INITIAL_TOPGO_STATE.reviewTags
    ),
  };
}

export const TopGoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<TopGoState>(loadInitialState);
  const [activeSystem, setActiveSystem] = useState<ActiveSystem>('user');
  const [activeMerchantId, setActiveMerchantId] = useState<string>('m_malis');
  const [language, setLanguage] = useState<Language>('en');
  const [selectedCity, setSelectedCity] = useState<string>('Phnom Penh');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [adminSession, setAdminSession] = useState<{ token: string; admin: AdminSessionUser } | null>(null);
  const [backendHydrated, setBackendHydrated] = useState<boolean>(false);
  const [backendError, setBackendError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const refreshFromBackend = async () => {
    const res = await apiRequest<{ state: TopGoState }>('/api/bootstrap');
    if (res.ok && res.data?.state) {
      setState(res.data.state);
      setBackendError(null);
    } else if (res.error) {
      setBackendError(res.error);
    }
    setBackendHydrated(true);
  };

  useEffect(() => {
    void refreshFromBackend();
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
              'Vannak Chhim',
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
            'Vannak Chhim',
            'Platform CMS',
            'Created Main Category',
            `${created.name.en} (${created.id})`
          ),
        };
      });
      syncBackend('/api/platform/shop-config/categories', 'POST', cat);
      return { ok: true };
    };

    const toggleCategoryStatus = (id: string) => {
      syncBackend(`/api/platform/shop-config/categories/${id}/toggle`, 'PATCH');
    };

    const reorderCategory = (id: string, direction: 'up' | 'down') => {
      syncBackend(`/api/platform/shop-config/categories/${id}/reorder`, 'PATCH', {
        direction,
        field: 'displayOrder',
      });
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
      const qs = targetCategoryId ? `?targetCategoryId=${encodeURIComponent(targetCategoryId)}` : '';
      syncBackend(`/api/platform/shop-config/categories/${id}${qs}`, 'DELETE');
      return { ok: true };
    };

    const toggleHomepageCategory = (id: string) => {
      syncBackend(`/api/platform/homepage/categories/${id}/toggle`, 'PATCH');
    };

    const reorderHomepageCategory = (id: string, direction: 'up' | 'down') => {
      syncBackend(`/api/platform/shop-config/categories/${id}/reorder`, 'PATCH', {
        direction,
        field: 'homepageOrder',
      });
    };

    const saveSubcategory: TopGoContextValue['saveSubcategory'] = (sub) => {
      const check = validateSubcategoryName(
        sub.parentCategoryId,
        sub.name.en,
        state.subcategories,
        sub.id
      );
      if (!check.valid) return { ok: false, error: check.error };
      syncBackend('/api/platform/shop-config/subcategories', 'POST', sub);
      return { ok: true };
    };

    const toggleSubcategoryStatus = (id: string) => {
      syncBackend(`/api/platform/shop-config/subcategories/${id}/toggle`, 'PATCH');
    };

    const reorderSubcategory = (id: string, direction: 'up' | 'down') => {
      syncBackend(`/api/platform/shop-config/subcategories/${id}/reorder`, 'PATCH', { direction });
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
      const qs = targetSubcategoryId ? `?targetSubcategoryId=${encodeURIComponent(targetSubcategoryId)}` : '';
      syncBackend(`/api/platform/shop-config/subcategories/${id}${qs}`, 'DELETE');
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
            actorSystem === 'Merchant CMS' ? target?.name ?? merchantId : 'Vannak Chhim',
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

    const createBooking: TopGoContextValue['createBooking'] = (booking) => {
      const created: Booking = {
        ...booking,
        id: makeId('bk'),
        status: 'pending',
        createdAt: nowStamp(),
      };
      setState((prev) => {
        const merchant = prev.merchants.find((m) => m.id === booking.merchantId);
        return {
          ...prev,
          bookings: [created, ...prev.bookings],
          notifications: [
            {
              id: makeId('notif'),
              title: `Booking Requested — ${merchant?.name ?? 'Shop'}`,
              body: `Table for ${created.guests} on ${created.date} at ${created.time} is awaiting merchant confirmation.`,
              createdAt: 'Just now',
              read: false,
              type: 'booking',
            },
            ...prev.notifications,
          ],
          auditLogs: appendAudit(
            prev.auditLogs,
            created.customerName,
            'User App',
            'Created Booking',
            `${merchant?.name ?? booking.merchantId} (${created.date} ${created.time})`
          ),
        };
      });
      return created;
    };

    const updateBookingStatus: TopGoContextValue['updateBookingStatus'] = (
      bookingId,
      status,
      actorSystem
    ) => {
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
              ? 'Vannak Chhim'
              : booking.customerName,
            actorSystem,
            `Booking ${status}`,
            `Booking #${bookingId}`
          ),
        };
      });
    };

    const purchaseGroupDeal: TopGoContextValue['purchaseGroupDeal'] = (
      dealId,
      paymentMethodId
    ) => {
      const deal = state.groupDeals.find((d) => d.id === dealId);
      if (!deal || deal.stock <= 0 || deal.status !== 'active') return null;
      const user = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
      const discountPct = Math.round(
        ((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100
      );
      const code = `TG-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      const voucher: Voucher = {
        id: makeId('vch'),
        code,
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

      setState((prev) => {
        const commRate = prev.platformSettings.commissionRatePercent / 100;
        const commission = Number((deal.dealPrice * commRate).toFixed(2));
        const netAmount = Number((deal.dealPrice - commission).toFixed(2));
        return {
          ...prev,
          groupDeals: prev.groupDeals.map((d) =>
            d.id === dealId ? { ...d, stock: d.stock - 1, soldCount: d.soldCount + 1 } : d
          ),
          vouchers: [voucher, ...prev.vouchers],
          transactions: [
            {
              id: makeId('txn'),
              merchantId: deal.merchantId,
              userId: user.id,
              type: 'deal_purchase',
              amount: deal.dealPrice,
              commission,
              netAmount,
              paymentMethodId,
              status: 'completed',
              createdAt: nowStamp(),
              reference: code,
            },
            ...prev.transactions,
          ],
          notifications: [
            {
              id: makeId('notif'),
              title: `Deal Purchased — ${voucher.code}`,
              body: `Your voucher for "${deal.title}" is active until ${deal.validTo}.`,
              createdAt: 'Just now',
              read: false,
              type: 'deal',
            },
            ...prev.notifications,
          ],
          auditLogs: appendAudit(
            prev.auditLogs,
            user.name,
            'User App',
            'Purchased Group Deal',
            `${deal.title} (${code})`
          ),
        };
      });
      return voucher;
    };

    const claimShopVoucher: TopGoContextValue['claimShopVoucher'] = (
      merchantId,
      title,
      discountLabel
    ) => {
      const user = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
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

    const submitReview: TopGoContextValue['submitReview'] = ({
      merchantId,
      rating,
      comment,
      keywords,
    }) => {
      const user = state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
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
      setState((prev) => {
        const nextReviews = [created, ...prev.reviews];
        const merchantApproved = nextReviews.filter(
          (r) => r.merchantId === merchantId && r.status === 'approved'
        );
        const avgRating =
          merchantApproved.reduce((sum, r) => sum + r.rating, 0) /
          (merchantApproved.length || 1);
        const nextReviewTags = syncReviewTagMentionCounts(nextReviews, prev.reviewTags);

        return {
          ...prev,
          reviews: nextReviews,
          reviewTags: nextReviewTags,
          merchants: prev.merchants.map((m) =>
            m.id === merchantId
              ? {
                  ...m,
                  reviewCount: m.reviewCount + 1,
                  rating: Number(((m.rating * 4 + avgRating) / 5).toFixed(1)),
                }
              : m
          ),
          auditLogs: appendAudit(
            prev.auditLogs,
            user.name,
            'User App',
            'Published Review',
            `Merchant ${merchantId} (${rating}★)`
          ),
        };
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
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId ? { ...r, status: 'reported', reportedReason: reason } : r
        ),
      }));
    };

    const toggleSavedShop = (merchantId: string) => {
      setState((prev) => {
        const user = prev.users.find((u) => u.id === prev.currentUserId);
        if (!user) return prev;
        const alreadySaved = user.savedShopIds.includes(merchantId);
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === prev.currentUserId
              ? {
                  ...u,
                  savedShopIds: alreadySaved
                    ? u.savedShopIds.filter((id) => id !== merchantId)
                    : [...u.savedShopIds, merchantId],
                }
              : u
          ),
          merchants: prev.merchants.map((m) =>
            m.id === merchantId
              ? { ...m, favorites: Math.max(0, m.favorites + (alreadySaved ? -1 : 1)) }
              : m
          ),
        };
      });
    };

    const updateCurrentUserProfile: TopGoContextValue['updateCurrentUserProfile'] = (
      updates
    ) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === prev.currentUserId ? { ...u, ...updates } : u
        ),
      }));
    };

    const markNotificationRead = (id: string) => {
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
      }));
    };

    const markAllNotificationsRead = () => {
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      }));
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
          'Vannak Chhim',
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
      updateBookingStatus,
      purchaseGroupDeal,
      claimShopVoucher,
      redeemVoucher,
      submitReview,
      replyToReview,
      moderateReview,
      reportReview,
      toggleSavedShop,
      updateCurrentUserProfile,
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
      adminSession,
      setAdminAuth,
      logoutAdmin,
      hasAdminPermission,
      backendHydrated,
      backendError,
      refreshFromBackend,
      saveMerchantStaff,
      toggleMerchantStaffStatus,
    };
  }, [state, activeSystem, activeMerchantId, language, selectedCity, toastMessage, adminSession, backendHydrated, backendError]);

  return <TopGoContext.Provider value={value}>{children}</TopGoContext.Provider>;
};

export function useTopGo(): TopGoContextValue {
  const ctx = useContext(TopGoContext);
  if (!ctx) throw new Error('useTopGo must be used within TopGoProvider');
  return ctx;
}
