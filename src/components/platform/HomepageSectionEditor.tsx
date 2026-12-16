import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Database,
  FileEdit,
  Image as ImageIcon,
  Layers,
  Link2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ContentSourceType,
  DYNAMIC_RULE_METADATA,
  DynamicRuleConfig,
  DynamicRuleKey,
  LINKED_MODULE_LABELS,
  LinkedModuleKey,
  ManualEntityKind,
  ManualSelectedItemRef,
  PublishingStatus,
  SectionLayoutStyle,
  SectionTemplateType,
  getTemplateByType,
  useHomepageBuilderPrototype,
  wouldCreateCircularModuleRef,
} from '../../context/HomepageBuilderPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { IMG } from '../../data/seed';
import { SafeImage } from '../shared/TopGoBrand';
import { SectionTypeBadge, SectionTypeIcon } from './HomepageSectionIcons';

const SAMPLE_BANNER_PRESETS = [
  { label: 'Mekong Riverside Dining', url: IMG.bannerDining },
  { label: 'Specialty Coffee Roastery', url: IMG.roastery },
  { label: 'Botanical Spa Sanctuary', url: IMG.spa },
  { label: 'Skyline Luxury Hotel', url: IMG.hotel },
  { label: 'Timber Lifestyle Mall', url: IMG.mall },
  { label: 'Courtyard Khmer Cuisine', url: IMG.malis },
];

const ENTITY_KIND_LABELS: Record<ManualEntityKind, string> = {
  shop: 'Shops',
  product: 'Products',
  deal: 'Deals',
  event: 'Events',
  location: 'Locations',
  category: 'Categories',
  banner: 'Banners',
};

const VIEW_ALL_DESTINATIONS = [
  'Explore Shops',
  'Explore Products',
  'Best Deals',
  'Nearby Map & List',
  'Events Hub',
  'All Categories',
  'Feed Highlights',
  'Custom Collection Page',
];

export const HomepageSectionEditor: React.FC = () => {
  const { state } = useTopGo();
  const {
    templates,
    sections,
    mockEvents,
    mockLocations,
    editingSectionId,
    draftTemplateType,
    cancelEdit,
    saveSection,
    getManualItemDetails,
  } = useHomepageBuilderPrototype();

  const existing = editingSectionId
    ? sections.find((s) => s.id === editingSectionId) ?? null
    : null;

  const initialType: SectionTemplateType =
    existing?.sectionType ?? draftTemplateType ?? 'shop_collection';
  const initialTemplate = getTemplateByType(initialType);

  const [name, setName] = useState(existing?.name ?? '');
  const [sectionType, setSectionType] = useState<SectionTemplateType>(initialType);
  const [subtitle, setSubtitle] = useState(existing?.subtitle ?? '');
  const [bannerImage, setBannerImage] = useState<string | undefined>(existing?.bannerImage);
  const [visibility, setVisibility] = useState<'enabled' | 'disabled'>(
    existing?.visibility ?? 'enabled'
  );
  const [publishingStatus, setPublishingStatus] = useState<PublishingStatus>(
    existing?.publishingStatus ?? 'published'
  );
  const [displayOrder, setDisplayOrder] = useState<number>(
    existing?.displayOrder ?? sections.length + 1
  );

  const [contentSource, setContentSource] = useState<ContentSourceType>(
    existing?.contentSource ?? initialTemplate.supportedSources[0]
  );
  const [manualItems, setManualItems] = useState<ManualSelectedItemRef[]>(
    existing?.manualItems ?? []
  );
  const [dynamicConfig, setDynamicConfig] = useState<DynamicRuleConfig>(
    existing?.dynamicConfig ?? {
      ruleKey: initialTemplate.supportedDynamicRules[0] ?? 'top_rated_shops',
      minRating: 4.5,
      maxDistanceKm: 3,
      openNowOnly: false,
      dealTypeFilter: 'all',
      minDiscountPercent: 10,
    }
  );
  const [linkedModuleKey, setLinkedModuleKey] = useState<LinkedModuleKey | undefined>(
    existing?.linkedModuleKey ?? initialTemplate.supportedLinkedModules[0]
  );

  const [layoutStyle, setLayoutStyle] = useState<SectionLayoutStyle>(
    existing?.layoutStyle ?? initialTemplate.defaultLayout
  );
  const [itemsPerRow, setItemsPerRow] = useState<1 | 2 | 3 | 4>(
    existing?.itemsPerRow ?? initialTemplate.defaultItemsPerRow
  );
  const [maxItems, setMaxItems] = useState<number>(
    existing?.maxItems ?? initialTemplate.defaultMaxItems
  );
  const [showViewAll, setShowViewAll] = useState<boolean>(
    existing?.showViewAll ?? initialTemplate.supportsViewAll
  );
  const [viewAllDestination, setViewAllDestination] = useState<string>(
    existing?.viewAllDestination ?? initialTemplate.defaultViewAllDestination
  );
  const [startDate, setStartDate] = useState<string>(existing?.startDate ?? '');
  const [endDate, setEndDate] = useState<string>(existing?.endDate ?? '');

  // UI Helpers
  const [manualSearch, setManualSearch] = useState('');
  const [activeManualKind, setActiveManualKind] = useState<ManualEntityKind>(
    initialTemplate.supportedManualKinds[0] ?? 'shop'
  );
  const [replacingLinkedModule, setReplacingLinkedModule] = useState(!existing?.linkedModuleKey);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeTemplate = getTemplateByType(sectionType);

  // When changing section type on an unsaved/edited section, smoothly adapt defaults
  const handleSectionTypeChange = (nextType: SectionTemplateType) => {
    const nextTpl = getTemplateByType(nextType);
    setSectionType(nextType);
    if (!nextTpl.supportedSources.includes(contentSource)) {
      setContentSource(nextTpl.supportedSources[0]);
    }
    setActiveManualKind(nextTpl.supportedManualKinds[0] ?? 'shop');
    setManualItems((prev) =>
      prev.filter((item) => nextTpl.supportedManualKinds.includes(item.kind))
    );
    if (nextTpl.supportedDynamicRules.length > 0) {
      if (!nextTpl.supportedDynamicRules.includes(dynamicConfig.ruleKey)) {
        setDynamicConfig((prev) => ({
          ...prev,
          ruleKey: nextTpl.supportedDynamicRules[0],
        }));
      }
    }
    if (nextTpl.supportedLinkedModules.length > 0) {
      setLinkedModuleKey(nextTpl.supportedLinkedModules[0]);
    } else {
      setLinkedModuleKey(undefined);
    }
    if (!nextTpl.supportedLayouts.some((l) => l.value === layoutStyle)) {
      setLayoutStyle(nextTpl.defaultLayout);
    }
    setItemsPerRow(nextTpl.defaultItemsPerRow);
    setMaxItems(nextTpl.defaultMaxItems);
    setShowViewAll(nextTpl.supportsViewAll);
    setViewAllDestination(nextTpl.defaultViewAllDestination);
  };

  // Handle banner image upload via FileReader (no database/backend)
  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBannerImage(reader.result);
        setFormError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Manual catalog items for picker
  const availableManualCatalog = useMemo(() => {
    const q = manualSearch.trim().toLowerCase();
    const list: { id: string; kind: ManualEntityKind; title: string; subtitle: string; image?: string }[] = [];

    if (activeManualKind === 'shop') {
      state.merchants
        .filter((m) => m.status === 'active')
        .forEach((m) => {
          const img =
            m.photos.find((p) => p.id === m.coverPhotoId)?.url ?? m.photos[0]?.url ?? IMG.malis;
          list.push({
            id: m.id,
            kind: 'shop',
            title: m.name,
            subtitle: `${m.district}, ${m.city} · ★ ${m.rating.toFixed(1)}`,
            image: img,
          });
        });
    } else if (activeManualKind === 'product') {
      state.products
        .filter((p) => p.status !== 'rejected' && p.status !== 'inactive')
        .forEach((p) => {
          const m = state.merchants.find((x) => x.id === p.merchantId);
          list.push({
            id: p.id,
            kind: 'product',
            title: p.name,
            subtitle: `${m?.name ?? 'Merchant'} · $${p.price.toFixed(2)}`,
            image: p.images[0] ?? IMG.malis,
          });
        });
    } else if (activeManualKind === 'deal') {
      state.groupDeals
        .filter((d) => d.status === 'active')
        .forEach((d) => {
          list.push({
            id: d.id,
            kind: 'deal',
            title: d.title,
            subtitle: `$${d.dealPrice.toFixed(0)} (was $${d.originalPrice.toFixed(0)}) · ${d.soldCount} sold`,
            image: d.image,
          });
        });
    } else if (activeManualKind === 'event') {
      mockEvents
        .filter((ev) => ev.status === 'active')
        .forEach((ev) => {
          list.push({
            id: ev.id,
            kind: 'event',
            title: ev.title,
            subtitle: `${ev.district} · ${ev.dateLabel}`,
            image: ev.image,
          });
        });
    } else if (activeManualKind === 'location') {
      mockLocations
        .filter((loc) => loc.status === 'active')
        .forEach((loc) => {
          list.push({
            id: loc.id,
            kind: 'location',
            title: loc.name,
            subtitle: `${loc.city} · ${loc.spotsCount} spots`,
            image: loc.image,
          });
        });
    } else if (activeManualKind === 'category') {
      state.categories
        .filter((c) => c.status === 'active')
        .forEach((c) => {
          list.push({
            id: c.id,
            kind: 'category',
            title: `${c.name.en} (${c.name.zh})`,
            subtitle: 'Shop Category',
            image: c.imageUrl,
          });
        });
    } else if (activeManualKind === 'banner') {
      state.banners
        .filter((b) => b.status === 'active')
        .forEach((b) => {
          list.push({
            id: b.id,
            kind: 'banner',
            title: b.title,
            subtitle: `${b.startDate} → ${b.endDate}`,
            image: b.image,
          });
        });
    }

    if (!q) return list;
    return list.filter(
      (item) =>
        item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q)
    );
  }, [
    activeManualKind,
    manualSearch,
    state.merchants,
    state.products,
    state.groupDeals,
    state.categories,
    state.banners,
    mockEvents,
    mockLocations,
  ]);

  const toggleManualItem = (kind: ManualEntityKind, id: string) => {
    setManualItems((prev) => {
      const exists = prev.some((x) => x.kind === kind && x.id === id);
      if (exists) {
        return prev.filter((x) => !(x.kind === kind && x.id === id));
      }
      return [...prev, { kind, id }];
    });
  };

  // Dynamic Rule Live Match Count
  const dynamicLiveMatchCount = useMemo(() => {
    const rk = dynamicConfig.ruleKey;
    if (rk === 'top_rated_shops') {
      const minR = dynamicConfig.minRating ?? 4.0;
      return state.merchants.filter(
        (m) =>
          m.status === 'active' &&
          m.rating >= minR &&
          (!dynamicConfig.categoryFilterId || m.mainCategoryId === dynamicConfig.categoryFilterId)
      ).length;
    }
    if (rk === 'nearby_shops') {
      const maxKm = dynamicConfig.maxDistanceKm ?? 5;
      return state.merchants.filter(
        (m) =>
          m.status === 'active' &&
          m.distanceKm <= maxKm &&
          (!dynamicConfig.openNowOnly || m.isOpenNow)
      ).length;
    }
    if (rk === 'most_popular_shops' || rk === 'new_shops') {
      return state.merchants.filter(
        (m) =>
          m.status === 'active' &&
          (!dynamicConfig.categoryFilterId || m.mainCategoryId === dynamicConfig.categoryFilterId) &&
          (!dynamicConfig.cityFilter || m.city === dynamicConfig.cityFilter)
      ).length;
    }
    if (rk === 'best_deals') {
      return state.groupDeals.filter((d) => {
        if (d.status !== 'active') return false;
        if (
          dynamicConfig.dealTypeFilter &&
          dynamicConfig.dealTypeFilter !== 'all' &&
          (d.dealType ?? 'group_buy') !== dynamicConfig.dealTypeFilter
        ) {
          return false;
        }
        const pct = ((d.originalPrice - d.dealPrice) / d.originalPrice) * 100;
        if (dynamicConfig.minDiscountPercent && pct < dynamicConfig.minDiscountPercent) return false;
        return true;
      }).length;
    }
    if (rk === 'all_active_categories') {
      return state.categories.filter((c) => c.status === 'active').length;
    }
    if (rk === 'upcoming_events') {
      return mockEvents.filter((e) => e.status === 'active').length;
    }
    return 0;
  }, [dynamicConfig, state.merchants, state.groupDeals, state.categories, mockEvents]);

  // Compatible Existing Sections for Link Existing Module (strictly preventing circular refs!)
  const compatibleLinkableSections = useMemo(() => {
    return sections.filter(
      (s) =>
        s.id !== existing?.id &&
        s.sectionType === sectionType &&
        !wouldCreateCircularModuleRef(existing?.id, `section:${s.id}`, sections)
    );
  }, [sections, existing?.id, sectionType]);

  const handleSubmit = (overrideStatus?: PublishingStatus) => {
    setFormError(null);
    if (!name.trim()) {
      setFormError('Please enter a Section Name.');
      return;
    }
    if (contentSource === 'linked_module' && !linkedModuleKey) {
      setFormError('Please select a module to link.');
      return;
    }
    const finalStatus = overrideStatus ?? publishingStatus;
    if (finalStatus === 'scheduled' && !startDate && !endDate) {
      setFormError('Please set at least a Start Date or End Date for a Scheduled section.');
      return;
    }

    const res = saveSection({
      id: existing?.id,
      legacySectionKey: existing?.legacySectionKey,
      name: name.trim(),
      subtitle: subtitle.trim() || undefined,
      sectionType,
      bannerImage,
      visibility,
      publishingStatus: finalStatus,
      displayOrder: Math.max(1, Number(displayOrder) || 1),
      contentSource,
      manualItems,
      dynamicConfig,
      linkedModuleKey: contentSource === 'linked_module' ? linkedModuleKey : undefined,
      layoutStyle,
      itemsPerRow,
      maxItems: Math.max(1, Number(maxItems) || 4),
      showViewAll: activeTemplate.supportsViewAll ? showViewAll : false,
      viewAllDestination:
        activeTemplate.supportsViewAll && showViewAll ? viewAllDestination : '',
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });

    if (!res.ok && res.error) {
      setFormError(res.error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={cancelEdit}
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
            aria-label="Back to Homepage Builder"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display font-bold text-slate-900 text-xl">
                {existing ? `Edit Section: ${existing.name}` : 'Create Homepage Section'}
              </h1>
              <SectionTypeBadge type={sectionType} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure basic details, optional section banner, content source, and display layout using Mock Data.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={cancelEdit}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleSubmit('draft')}
            className="px-3.5 py-2 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-xs font-semibold text-orange-800 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>Save as Draft</span>
          </button>
          <button
            type="button"
            onClick={() => handleSubmit()}
            className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Section</span>
          </button>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-center gap-2 text-xs font-medium text-rose-800"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: A, B, C */}
        <div className="lg:col-span-8 space-y-6">
          {/* A. Basic Information */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  A. Basic Information
                </h2>
                <p className="text-[11px] text-slate-500">
                  Identity, template type, visibility, and publishing controls
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-xs font-medium text-slate-700">
                Section Name *
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Featured Coffee Shops"
                  required
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </label>

              <label className="block text-xs font-medium text-slate-700">
                Section Type (Template) *
                <select
                  aria-label="Section Type"
                  value={sectionType}
                  onChange={(e) => handleSectionTypeChange(e.target.value as SectionTemplateType)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {templates.map((tpl) => (
                    <option key={tpl.type} value={tpl.type}>
                      {tpl.name} — {tpl.description}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-xs font-medium text-slate-700">
              Subtitle (Optional)
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Short subtitle shown under the section heading on User App"
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block text-xs font-medium text-slate-700">
                Visibility *
                <select
                  aria-label="Section Visibility"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as 'enabled' | 'disabled')}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="enabled">Enabled (Active)</option>
                  <option value="disabled">Disabled (Hidden)</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-700">
                Publishing State
                <select
                  aria-label="Publishing State"
                  value={publishingStatus}
                  onChange={(e) => setPublishingStatus(e.target.value as PublishingStatus)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="scheduled">Scheduled</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-700">
                Display Order *
                <input
                  type="number"
                  min={1}
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(Math.max(1, Number(e.target.value)))}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
                />
              </label>
            </div>
          </section>

          {/* B. Banner Settings */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-sm">
                    B. Banner Settings (Optional)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Upload a section header banner or leave empty to use a clean text header
                  </p>
                </div>
              </div>
              {bannerImage && (
                <button
                  type="button"
                  onClick={() => setBannerImage(undefined)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Banner</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleBannerUpload}
              className="hidden"
            />

            {bannerImage ? (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden border border-slate-200 h-40 bg-slate-100">
                  <SafeImage
                    src={bannerImage}
                    alt="Section banner preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-3">
                    <div className="text-white">
                      <p className="text-xs font-bold">{name || 'Section Title Preview'}</p>
                      {subtitle && <p className="text-[11px] text-white/85">{subtitle}</p>}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Replace Image</span>
                  </button>
                  <select
                    aria-label="Or choose sample banner image"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setBannerImage(e.target.value);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700"
                  >
                    <option value="">Switch to Sample Preset...</option>
                    {SAMPLE_BANNER_PRESETS.map((p) => (
                      <option key={p.label} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-800">
                    No banner image uploaded (Standard Section Header Layout)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    User App will cleanly display only the title & items without an empty banner placeholder.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-orange-600" />
                    <span>Upload Banner</span>
                  </button>
                  <select
                    aria-label="Use sample banner preset"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setBannerImage(e.target.value);
                    }}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-700"
                  >
                    <option value="">Use Sample Banner...</option>
                    {SAMPLE_BANNER_PRESETS.map((p) => (
                      <option key={p.label} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </section>

          {/* C. Content Source */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  C. Content Source
                </h2>
                <p className="text-[11px] text-slate-500">
                  Choose how this section populates items on User App
                </p>
              </div>
            </div>

            {/* 3 Content Source Options */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'manual' as ContentSourceType,
                    label: 'Manual Selection',
                    desc: 'Pick specific items manually',
                    icon: <Check className="w-4 h-4" />,
                  },
                  {
                    id: 'dynamic' as ContentSourceType,
                    label: 'Dynamic Content',
                    desc: 'Automatic live ranking rule',
                    icon: <Sparkles className="w-4 h-4" />,
                  },
                  {
                    id: 'linked_module' as ContentSourceType,
                    label: 'Link Existing Module',
                    desc: 'Connect CMS module collection',
                    icon: <Link2 className="w-4 h-4" />,
                  },
                ] as const
              ).map((opt) => {
                const supported = activeTemplate.supportedSources.includes(opt.id);
                const selected = contentSource === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!supported}
                    onClick={() => setContentSource(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      !supported
                        ? 'opacity-45 bg-slate-50 border-slate-200 cursor-not-allowed'
                        : selected
                        ? 'border-orange-500 bg-orange-50/70 ring-1 ring-orange-500 cursor-pointer'
                        : 'border-slate-200 hover:border-slate-300 bg-white cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center ${
                          selected
                            ? 'bg-orange-500 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {opt.icon}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{opt.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      {supported ? opt.desc : 'Not used by this template'}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* 1. Manual Selection */}
            {contentSource === 'manual' && (
              <div className="space-y-4 pt-2">
                {activeTemplate.supportedManualKinds.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeTemplate.supportedManualKinds.map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setActiveManualKind(kind)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          activeManualKind === kind
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {ENTITY_KIND_LABELS[kind]}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Available Items Picker */}
                  <div className="rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                    <div className="p-2.5 bg-slate-50 border-b border-slate-200">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={manualSearch}
                          onChange={(e) => setManualSearch(e.target.value)}
                          placeholder={`Search ${ENTITY_KIND_LABELS[activeManualKind].toLowerCase()}...`}
                          className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs"
                        />
                      </div>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {availableManualCatalog.length === 0 ? (
                        <p className="p-4 text-xs text-slate-500 text-center">
                          No matching items found.
                        </p>
                      ) : (
                        availableManualCatalog.map((item) => {
                          const isSelected = manualItems.some(
                            (x) => x.kind === item.kind && x.id === item.id
                          );
                          return (
                            <button
                              key={`${item.kind}:${item.id}`}
                              type="button"
                              onClick={() => toggleManualItem(item.kind, item.id)}
                              className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                                isSelected ? 'bg-orange-50/60' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {item.image && (
                                  <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                                    <SafeImage
                                      src={item.image}
                                      alt={item.title}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900 truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {item.subtitle}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`px-2 py-1 rounded-md text-[11px] font-semibold shrink-0 ${
                                  isSelected
                                    ? 'bg-orange-500 text-white'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {isSelected ? 'Selected' : '+ Add'}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Selected Items Preview */}
                  <div className="rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                    <div className="px-3 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        Selected Items ({manualItems.length})
                      </span>
                      {manualItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setManualItems([])}
                          className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Clear All
                        </button>
                      )}
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 flex-1">
                      {manualItems.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500">
                          Select one or more items from the list to feature in this section.
                        </div>
                      ) : (
                        manualItems.map((ref, idx) => {
                          const detail = getManualItemDetails(ref);
                          return (
                            <div
                              key={`${ref.kind}:${ref.id}`}
                              className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="font-mono text-[11px] text-slate-400 w-4">
                                  {idx + 1}.
                                </span>
                                {detail?.image && (
                                  <div className="w-8 h-8 rounded-md overflow-hidden bg-slate-100 shrink-0">
                                    <SafeImage
                                      src={detail.image}
                                      alt={detail.title}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900 truncate">
                                    {detail?.title ?? `Unavailable (${ref.id})`}
                                  </p>
                                  <p className="text-[10px] text-slate-500 truncate">
                                    {ENTITY_KIND_LABELS[ref.kind]}
                                    {detail ? ` · ${detail.subtitle}` : ' · Hidden in preview'}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleManualItem(ref.kind, ref.id)}
                                aria-label={`Remove ${detail?.title ?? ref.id}`}
                                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Dynamic Content */}
            {contentSource === 'dynamic' && (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                    Dynamic Content Rule
                    <select
                      aria-label="Dynamic Content Rule"
                      value={dynamicConfig.ruleKey}
                      onChange={(e) =>
                        setDynamicConfig((prev) => ({
                          ...prev,
                          ruleKey: e.target.value as DynamicRuleKey,
                        }))
                      }
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      {activeTemplate.supportedDynamicRules.map((rk) => (
                        <option key={rk} value={rk}>
                          {DYNAMIC_RULE_METADATA[rk].label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-800">
                      {DYNAMIC_RULE_METADATA[dynamicConfig.ruleKey]?.description}
                    </p>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold whitespace-nowrap">
                      {dynamicLiveMatchCount} matching items
                    </span>
                  </div>

                  {/* Rule-specific fields */}
                  {dynamicConfig.ruleKey === 'top_rated_shops' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block text-xs font-medium text-slate-700">
                        Minimum Rating
                        <select
                          value={dynamicConfig.minRating ?? 4.5}
                          onChange={(e) =>
                            setDynamicConfig((prev) => ({
                              ...prev,
                              minRating: Number(e.target.value),
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                        >
                          <option value={4.0}>4.0+ Stars</option>
                          <option value={4.5}>4.5+ Stars</option>
                          <option value={4.7}>4.7+ Stars</option>
                        </select>
                      </label>
                      <label className="block text-xs font-medium text-slate-700">
                        Shop Category Filter (Optional)
                        <select
                          value={dynamicConfig.categoryFilterId ?? ''}
                          onChange={(e) =>
                            setDynamicConfig((prev) => ({
                              ...prev,
                              categoryFilterId: e.target.value || undefined,
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                        >
                          <option value="">All Shop Categories</option>
                          {state.categories
                            .filter((c) => c.status === 'active')
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name.en}
                              </option>
                            ))}
                        </select>
                      </label>
                    </div>
                  )}

                  {dynamicConfig.ruleKey === 'nearby_shops' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                      <label className="block text-xs font-medium text-slate-700">
                        Max Distance Radius (km)
                        <input
                          type="number"
                          min={1}
                          max={25}
                          value={dynamicConfig.maxDistanceKm ?? 3}
                          onChange={(e) =>
                            setDynamicConfig((prev) => ({
                              ...prev,
                              maxDistanceKm: Math.max(1, Number(e.target.value)),
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white font-mono"
                        />
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 pb-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(dynamicConfig.openNowOnly)}
                          onChange={(e) =>
                            setDynamicConfig((prev) => ({
                              ...prev,
                              openNowOnly: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 accent-orange-500"
                        />
                        <span>Show Open Now Shops Only</span>
                      </label>
                    </div>
                  )}

                  {dynamicConfig.ruleKey === 'most_popular_shops' && (
                    <label className="block text-xs font-medium text-slate-700 max-w-xs">
                      Shop Category Filter (Optional)
                      <select
                        value={dynamicConfig.categoryFilterId ?? ''}
                        onChange={(e) =>
                          setDynamicConfig((prev) => ({
                            ...prev,
                            categoryFilterId: e.target.value || undefined,
                          }))
                        }
                        className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                      >
                        <option value="">All Categories</option>
                        {state.categories
                          .filter((c) => c.status === 'active')
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name.en}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}

                  {dynamicConfig.ruleKey === 'best_deals' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block text-xs font-medium text-slate-700">
                        Deal Type
                        <select
                          value={dynamicConfig.dealTypeFilter ?? 'all'}
                          onChange={(e) =>
                            setDynamicConfig((prev) => ({
                              ...prev,
                              dealTypeFilter: e.target.value as 'all' | 'group_buy' | 'coupon',
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                        >
                          <option value="all">All Active Deals</option>
                          <option value="group_buy">Group Buy Packages</option>
                          <option value="coupon">Instant Coupons</option>
                        </select>
                      </label>
                      <label className="block text-xs font-medium text-slate-700">
                        Min Discount %
                        <input
                          type="number"
                          min={0}
                          max={90}
                          value={dynamicConfig.minDiscountPercent ?? 10}
                          onChange={(e) =>
                            setDynamicConfig((prev) => ({
                              ...prev,
                              minDiscountPercent: Math.max(0, Number(e.target.value)),
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white font-mono"
                        />
                      </label>
                    </div>
                  )}

                  {dynamicConfig.ruleKey === 'new_shops' && (
                    <label className="block text-xs font-medium text-slate-700 max-w-xs">
                      City Filter (Optional)
                      <select
                        value={dynamicConfig.cityFilter ?? ''}
                        onChange={(e) =>
                          setDynamicConfig((prev) => ({
                            ...prev,
                            cityFilter: e.target.value || undefined,
                          }))
                        }
                        className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                      >
                        <option value="">All Cities</option>
                        <option value="Phnom Penh">Phnom Penh</option>
                        <option value="Siem Reap">Siem Reap</option>
                      </select>
                    </label>
                  )}
                </div>
              </div>
            )}

            {/* 3. Link Existing Module */}
            {contentSource === 'linked_module' && (
              <div className="space-y-3 pt-2">
                {linkedModuleKey && !replacingLinkedModule ? (
                  <div className="p-4 rounded-xl border border-orange-200 bg-orange-50/50 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-orange-500 text-white flex items-center justify-center shrink-0">
                        <Link2 className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          Linked Module:{' '}
                          {linkedModuleKey.startsWith('section:')
                            ? sections.find(
                                (s) => s.id === linkedModuleKey.replace('section:', '')
                              )?.name ?? linkedModuleKey
                            : LINKED_MODULE_LABELS[
                                linkedModuleKey as Exclude<LinkedModuleKey, `section:${string}`>
                              ]?.label ?? linkedModuleKey}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          {linkedModuleKey.startsWith('section:')
                            ? 'Linked compatible homepage section configuration'
                            : LINKED_MODULE_LABELS[
                                linkedModuleKey as Exclude<LinkedModuleKey, `section:${string}`>
                              ]?.description}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplacingLinkedModule(true)}
                      className="px-3 py-1.5 rounded-lg border border-orange-300 bg-white hover:bg-orange-100 text-xs font-semibold text-orange-800 cursor-pointer shrink-0"
                    >
                      Replace Module
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-slate-700">
                      Select a Supported Module for {activeTemplate.name}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeTemplate.supportedLinkedModules.map((mk) => {
                        const info = LINKED_MODULE_LABELS[mk];
                        const isSelected = linkedModuleKey === mk;
                        return (
                          <button
                            key={mk}
                            type="button"
                            onClick={() => {
                              setLinkedModuleKey(mk);
                              setReplacingLinkedModule(false);
                            }}
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'border-orange-500 bg-orange-50'
                                : 'border-slate-200 hover:border-slate-300 bg-white'
                            }`}
                          >
                            <p className="text-xs font-bold text-slate-900">{info.label}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">{info.description}</p>
                          </button>
                        );
                      })}
                      {compatibleLinkableSections.map((sec) => {
                        const key: LinkedModuleKey = `section:${sec.id}`;
                        const isSelected = linkedModuleKey === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              setLinkedModuleKey(key);
                              setReplacingLinkedModule(false);
                            }}
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'border-orange-500 bg-orange-50'
                                : 'border-slate-200 hover:border-slate-300 bg-white'
                            }`}
                          >
                            <p className="text-xs font-bold text-slate-900">
                              Section: {sec.name}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Reuse configuration from existing {getTemplateByType(sec.sectionType).name}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Self-references, unsupported modules, and circular section references are automatically prevented.
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: D. Display Settings & Quick Summary */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  D. Display Settings
                </h2>
                <p className="text-[11px] text-slate-500">
                  Options tailored for {activeTemplate.name}
                </p>
              </div>
            </div>

            <label className="block text-xs font-medium text-slate-700">
              Layout Style
              <select
                aria-label="Layout Style"
                value={layoutStyle}
                onChange={(e) => setLayoutStyle(e.target.value as SectionLayoutStyle)}
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {activeTemplate.supportedLayouts.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>

            {activeTemplate.supportsItemsPerRow && (
              <label className="block text-xs font-medium text-slate-700">
                Items Per Row
                <select
                  aria-label="Items Per Row"
                  value={itemsPerRow}
                  onChange={(e) => setItemsPerRow(Number(e.target.value) as 1 | 2 | 3 | 4)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {sectionType === 'category_section' ? (
                    <>
                      <option value={3}>3 Columns</option>
                      <option value={4}>4 Columns</option>
                    </>
                  ) : (
                    <>
                      <option value={1}>1 Per Row (Full Width)</option>
                      <option value={2}>2 Per Row</option>
                      <option value={3}>3 Per Row</option>
                    </>
                  )}
                </select>
              </label>
            )}

            <label className="block text-xs font-medium text-slate-700">
              Maximum Items
              <input
                type="number"
                min={1}
                max={20}
                value={maxItems}
                onChange={(e) => setMaxItems(Math.max(1, Number(e.target.value)))}
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </label>

            {activeTemplate.supportsViewAll && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer">
                  <span>Show "View All" Button</span>
                  <input
                    type="checkbox"
                    checked={showViewAll}
                    onChange={(e) => setShowViewAll(e.target.checked)}
                    className="w-4 h-4 accent-orange-500"
                  />
                </label>

                {showViewAll && (
                  <label className="block text-xs font-medium text-slate-700">
                    View All Destination
                    <select
                      aria-label="View All Destination"
                      value={viewAllDestination}
                      onChange={(e) => setViewAllDestination(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      {VIEW_ALL_DESTINATIONS.map((dest) => (
                        <option key={dest} value={dest}>
                          {dest}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-800">
                Schedule Window {publishingStatus === 'scheduled' ? '(Required)' : '(Optional)'}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-[11px] font-medium text-slate-700">
                  Start Date
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                  />
                </label>
                <label className="block text-[11px] font-medium text-slate-700">
                  End Date
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Config Readiness Card */}
          <section className="bg-slate-900 text-white rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <SectionTypeIcon type={sectionType} className="w-4 h-4 text-orange-400" />
              <h3 className="font-display font-bold text-sm">Section Summary</h3>
            </div>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-400">Template:</dt>
                <dd className="font-semibold">{activeTemplate.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Source:</dt>
                <dd className="font-semibold capitalize">{contentSource.replace('_', ' ')}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Status:</dt>
                <dd className="font-semibold capitalize">
                  {visibility} · {publishingStatus}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Banner:</dt>
                <dd className="font-semibold">{bannerImage ? 'Included' : 'Standard Header'}</dd>
              </div>
            </dl>
            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => handleSubmit('published')}
                className="flex-1 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{existing ? 'Save & Publish' : 'Create & Publish'}</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
