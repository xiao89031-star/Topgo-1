import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  INITIAL_MOCK_EVENTS,
  MockEventItem,
} from './HomepageBuilderPrototypeContext';
import { useLoyaltyPrototype } from './LoyaltyPrototypeContext';
import { useTopGo } from './TopGoContext';
import { IMG } from '../data/seed';
import {
  createComponentFromCatalog,
  createInitialHomepageComponents,
  createInitialPublishingHistory,
  getCatalogItem,
  INITIAL_GENERAL_HOMEPAGE_SETTINGS,
  VISUAL_COMPONENT_CATALOG,
} from '../data/visualHomepageCatalog';
import { getLocalizedName } from '../logic/i18n';
import { isBannerLive, isFeaturedShopLive } from '../logic/topgoEngine';
import {
  BuilderComponentType,
  BuilderViewport,
  ComponentCatalogItem,
  GeneralHomepageSettings,
  HomepagePublishStatus,
  HomepageVersionSnapshot,
  ResolvedBuilderItem,
  VisualComponentContent,
  VisualComponentStyle,
  VisualHomepageComponent,
} from '../types/visualHomepageBuilder';

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function normalizeComponents(list: VisualHomepageComponent[]): VisualHomepageComponent[] {
  const tops = list.filter((c) => c.lockedPosition === 'top');
  const middles = list.filter((c) => !c.lockedPosition);
  const bottoms = list.filter((c) => c.lockedPosition === 'bottom');
  return [...tops, ...middles, ...bottoms].map((item, idx) => ({
    ...item,
    displayOrder: idx + 1,
  }));
}

export function wouldCreateCircularLink(
  sourceId: string,
  targetLinkedId: string | undefined,
  components: VisualHomepageComponent[]
): boolean {
  if (!targetLinkedId) return false;
  if (targetLinkedId === sourceId) return true;
  const visited = new Set<string>([sourceId]);
  let curr: string | undefined = targetLinkedId;
  while (curr) {
    if (visited.has(curr)) return true;
    visited.add(curr);
    const nextComp = components.find((c) => c.id === curr);
    if (!nextComp || nextComp.content.contentSource !== 'linked_collection') break;
    curr = nextComp.content.linkedCollectionId;
  }
  return false;
}

interface VisualHomepageBuilderContextValue {
  catalog: ComponentCatalogItem[];
  components: VisualHomepageComponent[];
  generalSettings: GeneralHomepageSettings;
  publishedComponents: VisualHomepageComponent[];
  publishedGeneralSettings: GeneralHomepageSettings;
  selectedComponentId: string | null;
  selectedComponent: VisualHomepageComponent | null;
  isPreviewMode: boolean;
  previewViewport: BuilderViewport;
  hasUnsavedChanges: boolean;
  publishingHistory: HomepageVersionSnapshot[];
  mockEvents: MockEventItem[];

  selectComponent: (id: string | null) => void;
  setPreviewMode: (val: boolean) => void;
  setPreviewViewport: (vp: BuilderViewport) => void;

  updateGeneralSettings: (patch: Partial<GeneralHomepageSettings>) => void;
  addComponent: (type: BuilderComponentType, insertAtBodyIndex?: number) => VisualHomepageComponent | null;
  duplicateComponent: (id: string) => void;
  toggleComponentVisibility: (id: string) => void;
  deleteComponent: (id: string) => void;
  moveComponent: (id: string, direction: 'up' | 'down') => void;
  reorderBodyComponents: (draggedId: string, targetBodyIndex: number) => void;
  updateComponentContent: (
    id: string,
    patch: Partial<VisualComponentContent>
  ) => { ok: boolean; error?: string };
  updateComponentStyle: (id: string, patch: Partial<VisualComponentStyle>) => void;

  saveDraft: (note?: string) => void;
  publishHomepage: (options?: {
    status?: HomepagePublishStatus;
    startDate?: string;
    endDate?: string;
    note?: string;
  }) => void;
  restoreVersionSnapshot: (snapshotId: string) => void;
  discardChanges: () => void;

  resolveComponentItems: (
    comp: VisualHomepageComponent,
    visitedIds?: Set<string>
  ) => ResolvedBuilderItem[];
}

const VisualHomepageBuilderContext =
  createContext<VisualHomepageBuilderContextValue | null>(null);

export const VisualHomepageBuilderProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { state, showToast } = useTopGo();
  const { rewards, membershipLevels } = useLoyaltyPrototype();

  const [initialSavedState, setInitialSavedState] = useState<{
    general: GeneralHomepageSettings;
    components: VisualHomepageComponent[];
  }>(() => ({
    general: INITIAL_GENERAL_HOMEPAGE_SETTINGS,
    components: createInitialHomepageComponents(),
  }));

  const [generalSettings, setGeneralSettings] = useState<GeneralHomepageSettings>(
    () => initialSavedState.general
  );
  const [components, setComponents] = useState<VisualHomepageComponent[]>(
    () => initialSavedState.components
  );
  const [publishedGeneralSettings, setPublishedGeneralSettings] =
    useState<GeneralHomepageSettings>(() => initialSavedState.general);
  const [publishedComponents, setPublishedComponents] = useState<VisualHomepageComponent[]>(
    () => initialSavedState.components
  );
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    'init_promotional_banner'
  );
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<BuilderViewport>('mobile');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [publishingHistory, setPublishingHistory] = useState<HomepageVersionSnapshot[]>(
    () => createInitialPublishingHistory()
  );

  const mockEvents = INITIAL_MOCK_EVENTS;

  const selectedComponent = useMemo(
    () => components.find((c) => c.id === selectedComponentId) ?? null,
    [components, selectedComponentId]
  );

  const selectComponent = useCallback((id: string | null) => {
    setSelectedComponentId(id);
  }, []);

  const updateGeneralSettings = useCallback((patch: Partial<GeneralHomepageSettings>) => {
    setGeneralSettings((prev) => ({ ...prev, ...patch }));
    setHasUnsavedChanges(true);
  }, []);

  const addComponent = useCallback(
    (type: BuilderComponentType, insertAtBodyIndex?: number): VisualHomepageComponent | null => {
      const catItem = getCatalogItem(type);
      if (!catItem) {
        showToast('Unsupported component type cannot be added.');
        return null;
      }

      const created = createComponentFromCatalog(type, components.length + 1);
      setComponents((prev) => {
        const tops = prev.filter((c) => c.lockedPosition === 'top');
        const middles = prev.filter((c) => !c.lockedPosition);
        const bottoms = prev.filter((c) => c.lockedPosition === 'bottom');
        const nextMiddles = [...middles];
        if (
          insertAtBodyIndex !== undefined &&
          insertAtBodyIndex >= 0 &&
          insertAtBodyIndex <= nextMiddles.length
        ) {
          nextMiddles.splice(insertAtBodyIndex, 0, created);
        } else {
          nextMiddles.push(created);
        }
        return normalizeComponents([...tops, ...nextMiddles, ...bottoms]);
      });

      setSelectedComponentId(created.id);
      setIsPreviewMode(false);
      setHasUnsavedChanges(true);
      showToast(`Added "${created.content.sectionName}" to homepage canvas.`);
      return created;
    },
    [components.length, showToast]
  );

  const duplicateComponent = useCallback(
    (id: string) => {
      const source = components.find((c) => c.id === id);
      if (!source || source.lockedPosition) {
        showToast('Header and Bottom Navigation cannot be duplicated.');
        return;
      }
      const copy: VisualHomepageComponent = {
        ...source,
        id: `${source.type}_${Math.random().toString(36).slice(2, 7)}`,
        content: {
          ...source.content,
          sectionName: `${source.content.sectionName} (Copy)`,
          selectedIds: [...source.content.selectedIds],
          selectedCategoryIds: source.content.selectedCategoryIds
            ? [...source.content.selectedCategoryIds]
            : undefined,
          quickLinks: source.content.quickLinks
            ? source.content.quickLinks.map((q) => ({ ...q }))
            : undefined,
          slides: source.content.slides
            ? source.content.slides.map((s) => ({ ...s }))
            : undefined,
        },
        style: { ...source.style },
      };

      setComponents((prev) => {
        const idx = prev.findIndex((c) => c.id === id);
        const next = [...prev];
        next.splice(idx === -1 ? next.length - 1 : idx + 1, 0, copy);
        return normalizeComponents(next);
      });
      setSelectedComponentId(copy.id);
      setHasUnsavedChanges(true);
      showToast(`Duplicated "${source.content.sectionName}" with independent settings.`);
    },
    [components, showToast]
  );

  const toggleComponentVisibility = useCallback(
    (id: string) => {
      const target = components.find((c) => c.id === id);
      if (!target) return;
      const nextVis = target.content.visibility === 'enabled' ? 'disabled' : 'enabled';
      setComponents((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, content: { ...c.content, visibility: nextVis } } : c
        )
      );
      setHasUnsavedChanges(true);
      showToast(
        nextVis === 'enabled'
          ? `Visible: "${target.content.sectionName}"`
          : `Hidden: "${target.content.sectionName}"`
      );
    },
    [components, showToast]
  );

  const deleteComponent = useCallback(
    (id: string) => {
      const target = components.find((c) => c.id === id);
      if (!target) return;
      if (target.lockedPosition) {
        showToast('Core Header and Bottom Navigation can be hidden, not deleted.');
        return;
      }
      setComponents((prev) => normalizeComponents(prev.filter((c) => c.id !== id)));
      if (selectedComponentId === id) {
        setSelectedComponentId(null);
      }
      setHasUnsavedChanges(true);
      showToast(
        `Removed "${target.content.sectionName}" from homepage. Underlying shops, products & deals stay untouched.`
      );
    },
    [components, selectedComponentId, showToast]
  );

  const moveComponent = useCallback((id: string, direction: 'up' | 'down') => {
    setComponents((prev) => {
      const tops = prev.filter((c) => c.lockedPosition === 'top');
      const middles = prev.filter((c) => !c.lockedPosition);
      const bottoms = prev.filter((c) => c.lockedPosition === 'bottom');

      const idx = middles.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= middles.length) return prev;

      const copy = [...middles];
      const [moved] = copy.splice(idx, 1);
      copy.splice(swapIdx, 0, moved);
      return normalizeComponents([...tops, ...copy, ...bottoms]);
    });
    setHasUnsavedChanges(true);
  }, []);

  const reorderBodyComponents = useCallback((draggedId: string, targetBodyIndex: number) => {
    setComponents((prev) => {
      const tops = prev.filter((c) => c.lockedPosition === 'top');
      const middles = prev.filter((c) => !c.lockedPosition);
      const bottoms = prev.filter((c) => c.lockedPosition === 'bottom');

      const fromIdx = middles.findIndex((c) => c.id === draggedId);
      if (fromIdx === -1) return prev;
      const copy = [...middles];
      const [moved] = copy.splice(fromIdx, 1);
      const clampedIdx = Math.max(0, Math.min(copy.length, targetBodyIndex > fromIdx ? targetBodyIndex - 1 : targetBodyIndex));
      copy.splice(clampedIdx, 0, moved);
      return normalizeComponents([...tops, ...copy, ...bottoms]);
    });
    setHasUnsavedChanges(true);
  }, []);

  const updateComponentContent = useCallback(
    (id: string, patch: Partial<VisualComponentContent>): { ok: boolean; error?: string } => {
      if (patch.contentSource === 'linked_collection' && patch.linkedCollectionId) {
        if (wouldCreateCircularLink(id, patch.linkedCollectionId, components)) {
          return {
            ok: false,
            error: 'Circular collection reference blocked. Select a different source section.',
          };
        }
      }
      if (patch.linkedCollectionId && wouldCreateCircularLink(id, patch.linkedCollectionId, components)) {
        return {
          ok: false,
          error: 'Circular collection reference blocked. Select a different source section.',
        };
      }

      setComponents((prev) =>
        prev.map((c) => (c.id === id ? { ...c, content: { ...c.content, ...patch } } : c))
      );
      setHasUnsavedChanges(true);
      return { ok: true };
    },
    [components]
  );

  const updateComponentStyle = useCallback((id: string, patch: Partial<VisualComponentStyle>) => {
    setComponents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, style: { ...c.style, ...patch } } : c))
    );
    setHasUnsavedChanges(true);
  }, []);

  const appendHistorySnapshot = useCallback(
    (status: HomepagePublishStatus, nextGeneral: GeneralHomepageSettings, note: string) => {
      const nextNum = publishingHistory.length + 1;
      const versionStr = `v1.${nextNum}`;
      const snapshot: HomepageVersionSnapshot = {
        id: `ver_${Date.now()}`,
        version: versionStr,
        homepageName: nextGeneral.homepageName.trim() || 'TopGo Homepage',
        status,
        updatedBy: 'Ram (Super Admin)',
        updatedDate: nowStamp(),
        note,
        generalSettings: { ...nextGeneral, status },
        components: components.map((c) => ({
          ...c,
          content: { ...c.content },
          style: { ...c.style },
        })),
      };
      setPublishingHistory((prev) => [snapshot, ...prev]);
    },
    [publishingHistory.length, components]
  );

  const saveDraft = useCallback(
    (note = 'Saved layout changes as draft in Visual Homepage Builder.') => {
      const nextGeneral: GeneralHomepageSettings = {
        ...generalSettings,
        status: 'draft',
      };
      setGeneralSettings(nextGeneral);
      setInitialSavedState({
        general: nextGeneral,
        components: components.map((c) => ({ ...c })),
      });
      appendHistorySnapshot('draft', nextGeneral, note);
      setHasUnsavedChanges(false);
      showToast(`Saved "${nextGeneral.homepageName}" as Draft.`);
    },
    [generalSettings, components, appendHistorySnapshot, showToast]
  );

  const publishHomepage = useCallback(
    (options?: {
      status?: HomepagePublishStatus;
      startDate?: string;
      endDate?: string;
      note?: string;
    }) => {
      const nextStatus: HomepagePublishStatus = options?.status ?? 'published';
      const nextGeneral: GeneralHomepageSettings = {
        ...generalSettings,
        status: nextStatus,
        startDate: options?.startDate ?? generalSettings.startDate,
        endDate: options?.endDate ?? generalSettings.endDate,
      };
      const snapshotClone = components.map((c) => ({
        ...c,
        content: { ...c.content },
        style: { ...c.style },
      }));
      setGeneralSettings(nextGeneral);
      setInitialSavedState({
        general: nextGeneral,
        components: snapshotClone,
      });
      if (nextStatus === 'published') {
        setPublishedGeneralSettings(nextGeneral);
        setPublishedComponents(snapshotClone);
      }
      appendHistorySnapshot(
        nextStatus,
        nextGeneral,
        options?.note ||
          (nextStatus === 'scheduled'
            ? `Scheduled homepage (${nextGeneral.startDate || 'Now'} → ${nextGeneral.endDate || 'Ongoing'}).`
            : 'Published visual homepage layout to TopGo User App.')
      );
      setHasUnsavedChanges(false);
      showToast(
        nextStatus === 'scheduled'
          ? `Scheduled "${nextGeneral.homepageName}" cleanly.`
          : `Published "${nextGeneral.homepageName}" live to User App.`
      );
    },
    [generalSettings, components, appendHistorySnapshot, showToast]
  );

  const restoreVersionSnapshot = useCallback(
    (snapshotId: string) => {
      const snap = publishingHistory.find((v) => v.id === snapshotId);
      if (!snap) return;
      setGeneralSettings({ ...snap.generalSettings, status: 'draft' });
      setComponents(
        normalizeComponents(
          snap.components.map((c) => ({
            ...c,
            content: { ...c.content },
            style: { ...c.style },
          }))
        )
      );
      setSelectedComponentId(null);
      setIsPreviewMode(false);
      setHasUnsavedChanges(true);
      showToast(`Loaded ${snap.version} (${snap.homepageName}) into Homepage Builder.`);
    },
    [publishingHistory, showToast]
  );

  const discardChanges = useCallback(() => {
    setGeneralSettings(initialSavedState.general);
    setComponents(initialSavedState.components);
    setHasUnsavedChanges(false);
    showToast('Reverted unsaved builder changes.');
  }, [initialSavedState, showToast]);

  const resolveComponentItems = useCallback(
    (
      comp: VisualHomepageComponent,
      visitedIds = new Set<string>()
    ): ResolvedBuilderItem[] => {
      if (visitedIds.has(comp.id)) return [];
      const { type, content } = comp;
      const limit = Math.max(1, content.maxItems || 4);

      if (
        content.contentSource === 'linked_collection' &&
        content.linkedCollectionId
      ) {
        const linked =
          components.find((c) => c.id === content.linkedCollectionId) ??
          publishedComponents.find((c) => c.id === content.linkedCollectionId);
        if (linked) {
          const nextVisited = new Set(visitedIds);
          nextVisited.add(comp.id);
          return resolveComponentItems(linked, nextVisited).slice(0, limit);
        }
      }

      const toShopItem = (mId: string, badge?: string): ResolvedBuilderItem | null => {
        const m = state.merchants.find((x) => x.id === mId && x.status === 'active');
        if (!m) return null;
        const cat = state.categories.find((c) => c.id === m.mainCategoryId);
        const img =
          m.photos.find((p) => p.id === m.coverPhotoId)?.url ??
          m.photos[0]?.url ??
          IMG.malis;
        return {
          id: m.id,
          kind: 'shop',
          title: m.name,
          subtitle: `${cat ? getLocalizedName(cat.name, generalSettings.defaultLanguage) : 'Shop'} · ${m.district}`,
          meta: `${m.distanceKm.toFixed(1)} km · ~$${m.avgPriceUsd}`,
          rating: m.rating,
          distanceLabel: `${m.distanceKm.toFixed(1)} km`,
          isOpenNow: m.isOpenNow,
          viewsLabel: `${m.views.toLocaleString()} views`,
          priceLabel: `~$${m.avgPriceUsd} · ${'$'.repeat(m.priceLevel)}`,
          badge: badge ?? (m.rankingLabel || undefined),
          image: img,
        };
      };

      const toProductItem = (pId: string): ResolvedBuilderItem | null => {
        const p = state.products.find(
          (x) => x.id === pId && x.status !== 'rejected' && x.status !== 'inactive'
        );
        if (!p) return null;
        const merchant = state.merchants.find((m) => m.id === p.merchantId);
        return {
          id: p.id,
          kind: 'product',
          title: p.name,
          subtitle: merchant?.name ?? 'TopGo Merchant',
          meta: p.description,
          priceLabel: `$${p.price.toFixed(2)}`,
          badge: p.price <= 10 ? 'Under $10' : 'Featured',
          image: p.images[0] ?? IMG.malis,
        };
      };

      const toDealItem = (dId: string): ResolvedBuilderItem | null => {
        const d = state.groupDeals.find((x) => x.id === dId && x.status === 'active');
        if (!d) return null;
        const merchant = state.merchants.find((m) => m.id === d.merchantId);
        const pct = Math.round(((d.originalPrice - d.dealPrice) / d.originalPrice) * 100);
        return {
          id: d.id,
          kind: 'deal',
          title: d.title,
          subtitle: merchant?.name ?? 'TopGo Partner',
          meta: `${d.soldCount} claimed`,
          priceLabel: `$${d.dealPrice.toFixed(0)} (was $${d.originalPrice.toFixed(0)})`,
          badge: pct > 0 ? `-${pct}%` : 'Deal',
          image: d.image,
        };
      };

      const toEventItem = (eId: string): ResolvedBuilderItem | null => {
        const e = mockEvents.find((x) => x.id === eId && x.status === 'active');
        if (!e) return null;
        return {
          id: e.id,
          kind: 'event',
          title: e.title,
          subtitle: `${e.district} · ${e.city}`,
          meta: e.dateLabel,
          priceLabel: e.priceLabel,
          badge: 'Event',
          image: e.image,
        };
      };

      const toPostItem = (postId: string): ResolvedBuilderItem | null => {
        const post = state.communityPosts.find(
          (p) => p.id === postId && (p.status === 'published' || p.status === 'approved')
        );
        if (!post) return null;
        const hasVideo = post.media.some((m) => m.type === 'video');
        return {
          id: post.id,
          kind: 'post',
          title: post.title,
          subtitle: `${post.authorName} · ${post.topic || 'City Guide'}`,
          meta: `${post.likesCount} likes · ${post.commentsCount} comments`,
          badge: hasVideo ? 'Video Reel' : post.topic || 'Feed',
          image: post.media[0]?.thumbnailUrl || post.media[0]?.url || IMG.roastery,
          isVideo: hasVideo,
        };
      };

      // Category resolution
      if (type === 'main_categories') {
        if (content.contentSource === 'manual' && content.selectedCategoryIds?.length) {
          return content.selectedCategoryIds
            .map((id) => state.categories.find((c) => c.id === id && c.status === 'active'))
            .filter((c): c is NonNullable<typeof c> => Boolean(c))
            .slice(0, limit)
            .map((c) => ({
              id: c.id,
              kind: 'category',
              title: getLocalizedName(c.name, generalSettings.defaultLanguage),
              subtitle: c.name.zh,
              meta: 'Category',
              icon: c.icon,
              image: c.imageUrl,
            }));
        }
        return state.categories
          .filter((c) => c.status === 'active' && c.showOnHomepage)
          .sort((a, b) => a.homepageOrder - b.homepageOrder)
          .slice(0, limit)
          .map((c) => ({
            id: c.id,
            kind: 'category',
            title: getLocalizedName(c.name, generalSettings.defaultLanguage),
            subtitle: c.name.zh,
            meta: 'Category',
            icon: c.icon,
            image: c.imageUrl,
          }));
      }

      // Banners from CMS Banner Management when no custom slides
      if (type === 'promotional_banner') {
        if (content.slides && content.slides.length > 0) {
          return [];
        }
        return state.banners
          .filter((b) => isBannerLive(b, '2026-12-09'))
          .slice(0, limit)
          .map((b) => ({
            id: b.id,
            kind: 'event',
            title: b.title,
            subtitle: b.subtitle,
            meta: `${b.startDate} → ${b.endDate}`,
            image: b.image,
          }));
      }

      // Shops
      if (
        type === 'featured_shops' ||
        type === 'nearby_shops' ||
        type === 'top_rated_shops' ||
        type === 'popular_shops' ||
        type === 'new_shops'
      ) {
        if (content.contentSource === 'manual') {
          return content.selectedIds
            .map((id) => toShopItem(id))
            .filter((x): x is ResolvedBuilderItem => Boolean(x))
            .slice(0, limit);
        }
        if (type === 'featured_shops' && content.contentSource === 'linked_collection') {
          const live = state.featuredShops
            .filter((fs) => isFeaturedShopLive(fs, '2026-12-09'))
            .sort((a, b) => a.displayPosition - b.displayPosition)
            .map((fs) => toShopItem(fs.merchantId, 'Featured'))
            .filter((x): x is ResolvedBuilderItem => Boolean(x));
          if (live.length > 0) return live.slice(0, limit);
        }
        let filtered = state.merchants.filter((m) => m.status === 'active');
        if (content.categoryFilterId) {
          filtered = filtered.filter((m) => m.mainCategoryId === content.categoryFilterId);
        }
        if (content.openNowOnly) {
          filtered = filtered.filter((m) => m.isOpenNow);
        }
        if (content.minRating) {
          filtered = filtered.filter((m) => m.rating >= (content.minRating ?? 0));
        }
        if (type === 'nearby_shops' && content.distanceKm) {
          filtered = filtered.filter((m) => m.distanceKm <= (content.distanceKm ?? 5));
        }
        if (type === 'nearby_shops' || content.sortBy === 'distance_asc') {
          filtered.sort((a, b) => a.distanceKm - b.distanceKm);
        } else if (type === 'top_rated_shops' || content.sortBy === 'rating_desc') {
          filtered.sort((a, b) => b.rating - a.rating);
        } else if (type === 'new_shops' || content.sortBy === 'recent_desc') {
          filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        } else {
          filtered.sort((a, b) => b.popularityScore - a.popularityScore);
        }
        return filtered
          .map((m) => toShopItem(m.id, type === 'new_shops' ? 'New' : undefined))
          .filter((x): x is ResolvedBuilderItem => Boolean(x))
          .slice(0, limit);
      }

      // Products
      if (
        type === 'product_collection' ||
        type === 'product_grid' ||
        type === 'product_carousel' ||
        type === 'recommended_products'
      ) {
        if (content.contentSource === 'manual') {
          return content.selectedIds
            .map(toProductItem)
            .filter((x): x is ResolvedBuilderItem => Boolean(x))
            .slice(0, limit);
        }
        let prods = state.products.filter(
          (p) => p.status !== 'rejected' && p.status !== 'inactive'
        );
        if (content.maxPriceUsd !== undefined) {
          prods = prods.filter((p) => p.price <= (content.maxPriceUsd ?? Infinity));
        }
        if (content.sortBy === 'price_asc') {
          prods.sort((a, b) => a.price - b.price);
        }
        return prods
          .map((p) => toProductItem(p.id))
          .filter((x): x is ResolvedBuilderItem => Boolean(x))
          .slice(0, limit);
      }

      // Deals & Campaigns
      if (type === 'group_deals' || type === 'best_deals' || type === 'promotional_campaign') {
        if (content.contentSource === 'manual' && content.selectedIds.length > 0) {
          return content.selectedIds
            .map(toDealItem)
            .filter((x): x is ResolvedBuilderItem => Boolean(x))
            .slice(0, limit);
        }
        const deals = state.groupDeals
          .filter((d) => d.status === 'active')
          .sort((a, b) => {
            if (content.sortBy === 'price_asc') return a.dealPrice - b.dealPrice;
            const pctA = (a.originalPrice - a.dealPrice) / a.originalPrice;
            const pctB = (b.originalPrice - b.dealPrice) / b.originalPrice;
            return pctB - pctA;
          });
        return deals
          .map((d) => toDealItem(d.id))
          .filter((x): x is ResolvedBuilderItem => Boolean(x))
          .slice(0, limit);
      }

      // Events
      if (type === 'event_collection') {
        const list =
          content.contentSource === 'manual' && content.selectedIds.length > 0
            ? content.selectedIds.map(toEventItem)
            : mockEvents.map((e) => toEventItem(e.id));
        return list.filter((x): x is ResolvedBuilderItem => Boolean(x)).slice(0, limit);
      }

      // Community
      if (
        type === 'trending_posts' ||
        type === 'popular_videos' ||
        type === 'recommended_posts'
      ) {
        if (content.contentSource === 'manual' && content.selectedIds.length > 0) {
          return content.selectedIds
            .map(toPostItem)
            .filter((x): x is ResolvedBuilderItem => Boolean(x))
            .slice(0, limit);
        }
        let posts = state.communityPosts.filter(
          (p) => p.status === 'published' || p.status === 'approved'
        );
        if (content.communityFilterTopic && content.communityFilterTopic !== 'All Topics') {
          posts = posts.filter((p) => p.topic === content.communityFilterTopic);
        }
        if (type === 'popular_videos') {
          const videoPosts = posts.filter((p) => p.media.some((m) => m.type === 'video'));
          if (videoPosts.length > 0) posts = videoPosts;
        }
        if (content.sortBy === 'recent_desc') {
          posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        } else {
          posts.sort((a, b) => b.likesCount - a.likesCount);
        }
        return posts
          .map((p) => toPostItem(p.id))
          .filter((x): x is ResolvedBuilderItem => Boolean(x))
          .slice(0, limit);
      }

      // Loyalty Rewards & Membership
      if (type === 'rewards_collection') {
        const approved = rewards.filter((r) => r.status === 'Approved');
        const list =
          content.contentSource === 'manual' && content.selectedIds.length > 0
            ? approved.filter((r) => content.selectedIds.includes(r.id))
            : approved;
        return list.slice(0, limit).map((r) => ({
          id: r.id,
          kind: 'reward',
          title: r.name,
          subtitle: r.merchantName,
          meta: `${r.availableQuantity} left`,
          priceLabel: `${r.requiredPoints.toLocaleString()} pts`,
          badge: r.categoryTag,
          image: r.image,
        }));
      }

      if (type === 'membership_benefits') {
        return membershipLevels
          .filter((m) => m.status === 'Active')
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .slice(0, limit)
          .map((m) => ({
            id: m.id,
            kind: 'membership',
            title: m.name,
            subtitle: m.benefits[0] ?? 'Member perk unlocked',
            meta: `${m.benefits.length} perks included`,
            priceLabel: `${m.pointsThreshold.toLocaleString()} pts`,
            badge: m.icon,
          }));
      }

      return [];
    },
    [
      components,
      publishedComponents,
      state.merchants,
      state.categories,
      state.banners,
      state.featuredShops,
      state.products,
      state.groupDeals,
      state.communityPosts,
      mockEvents,
      rewards,
      membershipLevels,
      generalSettings.defaultLanguage,
    ]
  );

  const value = useMemo<VisualHomepageBuilderContextValue>(
    () => ({
      catalog: VISUAL_COMPONENT_CATALOG,
      components,
      generalSettings,
      publishedComponents,
      publishedGeneralSettings,
      selectedComponentId,
      selectedComponent,
      isPreviewMode,
      previewViewport,
      hasUnsavedChanges,
      publishingHistory,
      mockEvents,
      selectComponent,
      setPreviewMode: setIsPreviewMode,
      setPreviewViewport,
      updateGeneralSettings,
      addComponent,
      duplicateComponent,
      toggleComponentVisibility,
      deleteComponent,
      moveComponent,
      reorderBodyComponents,
      updateComponentContent,
      updateComponentStyle,
      saveDraft,
      publishHomepage,
      restoreVersionSnapshot,
      discardChanges,
      resolveComponentItems,
    }),
    [
      components,
      generalSettings,
      publishedComponents,
      publishedGeneralSettings,
      selectedComponentId,
      selectedComponent,
      isPreviewMode,
      previewViewport,
      hasUnsavedChanges,
      publishingHistory,
      mockEvents,
      selectComponent,
      updateGeneralSettings,
      addComponent,
      duplicateComponent,
      toggleComponentVisibility,
      deleteComponent,
      moveComponent,
      reorderBodyComponents,
      updateComponentContent,
      updateComponentStyle,
      saveDraft,
      publishHomepage,
      restoreVersionSnapshot,
      discardChanges,
      resolveComponentItems,
    ]
  );

  return (
    <VisualHomepageBuilderContext.Provider value={value}>
      {children}
    </VisualHomepageBuilderContext.Provider>
  );
};

export function useVisualHomepageBuilder(): VisualHomepageBuilderContextValue {
  const ctx = useContext(VisualHomepageBuilderContext);
  if (!ctx) {
    throw new Error(
      'useVisualHomepageBuilder must be used within VisualHomepageBuilderProvider'
    );
  }
  return ctx;
}
