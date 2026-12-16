import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Search,
  Settings2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useLoyaltyPrototype } from '../../../context/LoyaltyPrototypeContext';
import { useTopGo } from '../../../context/TopGoContext';
import { useVisualHomepageBuilder } from '../../../context/VisualHomepageBuilderContext';
import { IMG } from '../../../data/seed';
import { getCatalogItem, PRESET_IMAGE_OPTIONS } from '../../../data/visualHomepageCatalog';
import { getLocalizedName } from '../../../logic/i18n';
import {
  BuilderBgTone,
  BuilderCardStyle,
  BuilderContentSource,
  BuilderImageRatio,
  BuilderLayoutStyle,
  BuilderRadius,
  BuilderSpacing,
  BuilderTitleAlign,
  GeneralHomepageSettings,
  HomepagePublishStatus,
} from '../../../types/visualHomepageBuilder';
import { SafeImage } from '../../shared/TopGoBrand';

export const ComponentSettingsPanel: React.FC = () => {
  const { state } = useTopGo();
  const { rewards, activeLoyaltyUser } = useLoyaltyPrototype();
  const {
    components,
    generalSettings,
    selectedComponent,
    selectComponent,
    updateGeneralSettings,
    updateComponentContent,
    updateComponentStyle,
    moveComponent,
    mockEvents,
  } = useVisualHomepageBuilder();

  const [activeTab, setActiveTab] = useState<'content' | 'style'>('content');
  const [itemSearch, setItemSearch] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [activeSlideEditIdx, setActiveSlideEditIdx] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const bodyComponents = useMemo(
    () => components.filter((c) => !c.lockedPosition),
    [components]
  );

  // ============================================================================
  // Case A: General Homepage Settings (No Component Selected)
  // ============================================================================
  if (!selectedComponent) {
    return (
      <aside
        aria-label="General Homepage Settings"
        className="w-80 xl:w-96 shrink-0 bg-white border-l border-slate-200 flex flex-col h-full"
      >
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <Settings2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-slate-900 text-sm truncate">
              General Homepage Settings
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              Page metadata, status, localization & canvas background
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <label className="block font-semibold text-slate-700">
            Homepage Name
            <input
              type="text"
              value={generalSettings.homepageName}
              onChange={(e) => updateGeneralSettings({ homepageName: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </label>

          <div>
            <p className="font-semibold text-slate-700 mb-1.5">Homepage Status</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'draft', label: 'Draft' },
                  { id: 'published', label: 'Published' },
                  { id: 'scheduled', label: 'Scheduled' },
                ] as { id: HomepagePublishStatus; label: string }[]
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => updateGeneralSettings({ status: st.id })}
                  className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    generalSettings.status === st.id
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {generalSettings.status === 'scheduled' && (
            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200">
              <label className="block font-semibold text-slate-700">
                Start Date
                <input
                  type="date"
                  value={generalSettings.startDate ?? ''}
                  onChange={(e) => updateGeneralSettings({ startDate: e.target.value })}
                  className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                />
              </label>
              <label className="block font-semibold text-slate-700">
                End Date
                <input
                  type="date"
                  value={generalSettings.endDate ?? ''}
                  onChange={(e) => updateGeneralSettings({ endDate: e.target.value })}
                  className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                />
              </label>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="block font-semibold text-slate-700">
              Default Language
              <select
                value={generalSettings.defaultLanguage}
                onChange={(e) =>
                  updateGeneralSettings({
                    defaultLanguage: e.target.value as GeneralHomepageSettings['defaultLanguage'],
                  })
                }
                className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
              >
                <option value="en">English (EN)</option>
                <option value="zh">Chinese (ZH)</option>
                <option value="km">Khmer (KM)</option>
              </select>
            </label>

            <label className="block font-semibold text-slate-700">
              Default Location
              <select
                value={generalSettings.defaultLocation}
                onChange={(e) => updateGeneralSettings({ defaultLocation: e.target.value })}
                className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
              >
                <option value="Phnom Penh">Phnom Penh</option>
                <option value="Siem Reap">Siem Reap</option>
                <option value="Sihanoukville">Sihanoukville</option>
                <option value="Kampot">Kampot</option>
                <option value="All Cities">All Cities</option>
              </select>
            </label>
          </div>

          <div>
            <p className="font-semibold text-slate-700 mb-1.5">Homepage Background</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'slate_50', label: 'Soft Neutral', swatch: 'bg-slate-100' },
                  { id: 'white', label: 'Crisp White', swatch: 'bg-white' },
                  { id: 'warm_ivory', label: 'Warm Ivory', swatch: 'bg-amber-50' },
                  { id: 'emerald_mist', label: 'Fresh Emerald Tint', swatch: 'bg-emerald-50' },
                ] as {
                  id: GeneralHomepageSettings['backgroundTone'];
                  label: string;
                  swatch: string;
                }[]
              ).map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => updateGeneralSettings({ backgroundTone: bg.id })}
                  className={`p-2 rounded-lg border flex items-center gap-2 text-left cursor-pointer ${
                    generalSettings.backgroundTone === bg.id
                      ? 'border-orange-500 bg-orange-50/70 text-orange-900 font-semibold'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className={`w-4 h-4 rounded border border-slate-300 shrink-0 ${bg.swatch}`} />
                  <span className="truncate text-[11px]">{bg.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-800">Bottom Navigation Preview</p>
              <p className="text-[11px] text-slate-500">
                Show sticky 5-tab User App bottom bar
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updateGeneralSettings({
                  showBottomNavPreview: !generalSettings.showBottomNavPreview,
                })
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                generalSettings.showBottomNavPreview
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {generalSettings.showBottomNavPreview ? 'Visible' : 'Hidden'}
            </button>
          </div>

          <div className="pt-2 border-t border-slate-200">
            <p className="font-semibold text-slate-700 mb-2">
              Quick Outline ({components.length} components)
            </p>
            <div className="space-y-1">
              {components.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectComponent(c.id)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-orange-300 hover:bg-orange-50/50 flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="truncate font-medium text-slate-800">
                    {idx + 1}. {c.content.sectionName}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      c.content.visibility === 'enabled' ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {c.content.visibility === 'enabled' ? 'Shown' : 'Hidden'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // ============================================================================
  // Case B: Selected Component Settings
  // ============================================================================
  const catalogMeta = getCatalogItem(selectedComponent.type);
  const { content, style, type } = selectedComponent;
  const bodyIdx = bodyComponents.findIndex((c) => c.id === selectedComponent.id);

  const isShopType =
    type === 'featured_shops' ||
    type === 'nearby_shops' ||
    type === 'top_rated_shops' ||
    type === 'popular_shops' ||
    type === 'new_shops';
  const isProductType =
    type === 'product_collection' ||
    type === 'product_grid' ||
    type === 'product_carousel' ||
    type === 'recommended_products';
  const isDealType =
    type === 'group_deals' || type === 'best_deals' || type === 'promotional_campaign';
  const isEventType = type === 'event_collection';
  const isCommunityType =
    type === 'trending_posts' || type === 'popular_videos' || type === 'recommended_posts';
  const isRewardsType = type === 'rewards_collection';
  const isBannerOrImageType =
    type === 'promotional_banner' ||
    type === 'custom_promotion_banner' ||
    type === 'image_block' ||
    type === 'promotional_campaign';

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (type === 'promotional_banner' && content.slides?.length) {
          const nextSlides = content.slides.map((s, idx) =>
            idx === activeSlideEditIdx % content.slides!.length
              ? { ...s, image: reader.result as string }
              : s
          );
          updateComponentContent(selectedComponent.id, { slides: nextSlides });
        } else {
          updateComponentContent(selectedComponent.id, { bannerImage: reader.result });
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleManualId = (id: string) => {
    const exists = content.selectedIds.includes(id);
    const next = exists
      ? content.selectedIds.filter((x) => x !== id)
      : [...content.selectedIds, id];
    updateComponentContent(selectedComponent.id, { selectedIds: next });
  };

  const reorderSelectedId = (id: string, dir: 'up' | 'down') => {
    const idx = content.selectedIds.indexOf(id);
    if (idx === -1) return;
    const swap = dir === 'up' ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= content.selectedIds.length) return;
    const copy = [...content.selectedIds];
    const [item] = copy.splice(idx, 1);
    copy.splice(swap, 0, item);
    updateComponentContent(selectedComponent.id, { selectedIds: copy });
  };

  const renderEntityPicker = (
    label: string,
    candidates: { id: string; title: string; subtitle: string; image?: string }[]
  ) => {
    const q = itemSearch.trim().toLowerCase();
    const filtered = candidates.filter(
      (c) =>
        !q || c.title.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q)
    );

    const selectedObjects = content.selectedIds
      .map((id) => candidates.find((c) => c.id === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return (
      <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-800">{label}</span>
          <span className="text-[11px] text-slate-500 tabular-nums">
            {selectedObjects.length} selected
          </span>
        </div>

        {/* Selected ordered chips */}
        {selectedObjects.length > 0 && (
          <div className="space-y-1">
            {selectedObjects.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white border border-slate-200"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] font-mono text-slate-400">{idx + 1}.</span>
                  {item.image && (
                    <div className="w-7 h-7 rounded overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage src={item.image} alt={item.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-900 truncate">{item.title}</p>
                    <p className="text-[10px] text-slate-500 truncate">{item.subtitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => reorderSelectedId(item.id, 'up')}
                    aria-label="Move item up"
                    className="p-1 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === selectedObjects.length - 1}
                    onClick={() => reorderSelectedId(item.id, 'down')}
                    aria-label="Move item down"
                    className="p-1 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleManualId(item.id)}
                    aria-label="Remove item"
                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Search & Add list */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={itemSearch}
            onChange={(e) => setItemSearch(e.target.value)}
            placeholder="Search to add or remove..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
          />
        </div>

        <div className="max-h-40 overflow-y-auto space-y-1">
          {filtered.map((item) => {
            const picked = content.selectedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleManualId(item.id)}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer ${
                  picked
                    ? 'border-orange-300 bg-orange-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-800 truncate">{item.title}</p>
                  <p className="text-[10px] text-slate-500 truncate">{item.subtitle}</p>
                </div>
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                    picked ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {picked ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const presets = catalogMeta?.presetLabels ?? [
    { id: 'preset_a' as const, label: 'Style 1', caption: 'Default layout' },
    { id: 'preset_b' as const, label: 'Style 2', caption: 'Alternate compact look' },
  ];

  const activeSlide =
    type === 'promotional_banner' && content.slides?.length
      ? content.slides[activeSlideEditIdx % content.slides.length]
      : null;

  return (
    <aside
      aria-label="Component Settings"
      className="w-80 xl:w-96 shrink-0 bg-white border-l border-slate-200 flex flex-col h-full"
    >
      {/* Top Component Settings Header */}
      <div className="px-4 py-3 border-b border-slate-200 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-slate-900 text-sm truncate">
              {content.sectionName || catalogMeta?.name || 'Component Settings'}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              {catalogMeta?.shortDescription || 'Configure component content and presentation'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => selectComponent(null)}
            className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>Page</span>
          </button>
        </div>

        {/* Style Presets (like 样式一 / 样式二 in screenshot 1) */}
        <div className="grid grid-cols-2 gap-1.5">
          {presets.slice(0, 2).map((p) => {
            const active = style.preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => updateComponentStyle(selectedComponent.id, { preset: p.id })}
                className={`px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-orange-500 bg-orange-50 text-orange-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <p className="text-[11px] font-bold truncate">{p.label}</p>
                <p className="text-[10px] text-slate-500 truncate">{p.caption}</p>
              </button>
            );
          })}
        </div>

        {/* Content Settings | Style Settings Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-lg bg-slate-100">
          <button
            type="button"
            onClick={() => setActiveTab('content')}
            className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'content'
                ? 'bg-white text-orange-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Content Settings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('style')}
            className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'style'
                ? 'bg-white text-orange-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Style Settings
          </button>
        </div>
      </div>

      {/* Scrollable Settings Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {linkError && (
          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="text-[11px] font-medium">{linkError}</span>
          </div>
        )}

        {activeTab === 'content' ? (
          <>
            {/* General Component Identity & Visibility */}
            <div className="space-y-3">
              <label className="block font-semibold text-slate-700">
                Section Name
                <input
                  type="text"
                  value={content.sectionName}
                  onChange={(e) =>
                    updateComponentContent(selectedComponent.id, { sectionName: e.target.value })
                  }
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </label>

              {type !== 'divider_block' && type !== 'spacer_block' && (
                <label className="block font-semibold text-slate-700">
                  Subtitle
                  <input
                    type="text"
                    value={content.subtitle}
                    onChange={(e) =>
                      updateComponentContent(selectedComponent.id, { subtitle: e.target.value })
                    }
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </label>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <p className="font-semibold text-slate-700 mb-1">Visibility</p>
                  <button
                    type="button"
                    onClick={() =>
                      updateComponentContent(selectedComponent.id, {
                        visibility: content.visibility === 'enabled' ? 'disabled' : 'enabled',
                      })
                    }
                    className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      content.visibility === 'enabled'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-100 text-slate-600'
                    }`}
                  >
                    {content.visibility === 'enabled' ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Enabled</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hidden</span>
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <p className="font-semibold text-slate-700 mb-1">Display Order</p>
                  {selectedComponent.lockedPosition ? (
                    <div className="py-2 px-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 text-center">
                      Pinned ({selectedComponent.lockedPosition})
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <span className="flex-1 py-2 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-center font-mono font-bold text-slate-700 tabular-nums">
                        #{selectedComponent.displayOrder}
                      </span>
                      <button
                        type="button"
                        disabled={bodyIdx <= 0}
                        onClick={() => moveComponent(selectedComponent.id, 'up')}
                        aria-label="Move section up"
                        className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={bodyIdx === -1 || bodyIdx >= bodyComponents.length - 1}
                        onClick={() => moveComponent(selectedComponent.id, 'down')}
                        aria-label="Move section down"
                        className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block font-semibold text-slate-700">
                  Start Date (Opt.)
                  <input
                    type="date"
                    value={content.startDate ?? ''}
                    onChange={(e) =>
                      updateComponentContent(selectedComponent.id, { startDate: e.target.value })
                    }
                    className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                  />
                </label>
                <label className="block font-semibold text-slate-700">
                  End Date (Opt.)
                  <input
                    type="date"
                    value={content.endDate ?? ''}
                    onChange={(e) =>
                      updateComponentContent(selectedComponent.id, { endDate: e.target.value })
                    }
                    className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                  />
                </label>
              </div>
            </div>

            {/* Header Component Specifics */}
            {type === 'topgo_header' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-slate-800">Header Controls</p>
                {[
                  { key: 'showLocationSelector' as const, label: 'Location Selector (Phnom Penh)' },
                  { key: 'showLanguageSelector' as const, label: 'Language Selector (EN / ZH / KM)' },
                  { key: 'showNotificationIcon' as const, label: 'Notification Icon & Badge' },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between gap-2 text-slate-700 cursor-pointer"
                  >
                    <span>{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={content[opt.key] !== false}
                      onChange={(e) =>
                        updateComponentContent(selectedComponent.id, {
                          [opt.key]: e.target.checked,
                        })
                      }
                      className="accent-orange-500"
                    />
                  </label>
                ))}
                <label className="block font-semibold text-slate-700 pt-1">
                  Unread Notification Count
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={content.notificationCount ?? 2}
                    onChange={(e) =>
                      updateComponentContent(selectedComponent.id, {
                        notificationCount: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                  />
                </label>
              </div>
            )}

            {/* Search & Ask AI Bar Specifics */}
            {type === 'search_ask_ai' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block font-semibold text-slate-700">
                  Search Placeholder
                  <input
                    type="text"
                    value={content.searchPlaceholder ?? ''}
                    onChange={(e) =>
                      updateComponentContent(selectedComponent.id, {
                        searchPlaceholder: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                  />
                </label>
                <label className="flex items-center justify-between text-slate-700 cursor-pointer">
                  <span>Show Ask AI Button</span>
                  <input
                    type="checkbox"
                    checked={content.showAskAiButton !== false}
                    onChange={(e) =>
                      updateComponentContent(selectedComponent.id, {
                        showAskAiButton: e.target.checked,
                      })
                    }
                    className="accent-orange-500"
                  />
                </label>
              </div>
            )}

            {/* Bottom Navigation Specifics */}
            {type === 'bottom_navigation' && (
              <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-slate-800">Active Highlighted Tab (Preview)</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'home', label: 'Home' },
                      { id: 'nearby', label: 'Nearby' },
                      { id: 'feed', label: 'Feed' },
                      { id: 'best_deal', label: 'Best Deal' },
                      { id: 'profile', label: 'Profile' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        updateComponentContent(selectedComponent.id, { activeNavTab: t.id })
                      }
                      className={`py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        (content.activeNavTab || 'home') === t.id
                          ? 'border-orange-500 bg-orange-50 text-orange-700'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Promotional Banner Slides & Image Upload / Replace / Remove */}
            {isBannerOrImageType && (
              <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">
                    {type === 'promotional_banner' ? 'Banner Slides & Media' : 'Banner / Image Asset'}
                  </span>
                  {type === 'promotional_banner' && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextSlides = [
                          ...(content.slides ?? []),
                          {
                            id: `slide_${Date.now()}`,
                            image: IMG.mall,
                            title: 'New Seasonal Spotlight',
                            subtitle: 'Curated destinations across Phnom Penh.',
                            buttonText: 'Explore',
                            clickDestination: 'Explore Shops',
                          },
                        ];
                        updateComponentContent(selectedComponent.id, { slides: nextSlides });
                        setActiveSlideEditIdx(nextSlides.length - 1);
                      }}
                      className="px-2 py-1 rounded-md bg-orange-500 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Slide</span>
                    </button>
                  )}
                </div>

                {type === 'promotional_banner' && content.slides && content.slides.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {content.slides.map((s, idx) => (
                      <div key={s.id} className="inline-flex items-center">
                        <button
                          type="button"
                          onClick={() => setActiveSlideEditIdx(idx)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            idx === activeSlideEditIdx % content.slides!.length
                              ? 'bg-orange-500 text-white'
                              : 'bg-white border border-slate-200 text-slate-700'
                          }`}
                        >
                          Slide {idx + 1}
                        </button>
                        {content.slides!.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = content.slides!.filter((_, i) => i !== idx);
                              updateComponentContent(selectedComponent.id, { slides: next });
                              setActiveSlideEditIdx(0);
                            }}
                            aria-label={`Remove slide ${idx + 1}`}
                            className="ml-0.5 p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />

                {(() => {
                  const currentImg = activeSlide ? activeSlide.image : content.bannerImage;
                  return (
                    <div className="space-y-2">
                      <div className="h-24 rounded-lg border border-slate-200 bg-white overflow-hidden relative flex items-center justify-center">
                        {currentImg ? (
                          <SafeImage
                            src={currentImg}
                            alt="Banner asset"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center text-slate-400 space-y-1">
                            <ImageIcon className="w-5 h-5 mx-auto" />
                            <p className="text-[10px]">No image selected</p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>{currentImg ? 'Replace Image' : 'Upload Image'}</span>
                        </button>
                        {currentImg && !activeSlide && (
                          <button
                            type="button"
                            onClick={() =>
                              updateComponentContent(selectedComponent.id, {
                                bannerImage: undefined,
                              })
                            }
                            className="py-1.5 px-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold text-slate-500 mb-1">
                          Preset TopGo Photos
                        </p>
                        <div className="grid grid-cols-6 gap-1">
                          {PRESET_IMAGE_OPTIONS.map((opt) => (
                            <button
                              key={opt.url}
                              type="button"
                              title={opt.label}
                              onClick={() => {
                                if (activeSlide && content.slides) {
                                  const nextSlides = content.slides.map((s, idx) =>
                                    idx === activeSlideEditIdx % content.slides!.length
                                      ? { ...s, image: opt.url }
                                      : s
                                  );
                                  updateComponentContent(selectedComponent.id, {
                                    slides: nextSlides,
                                  });
                                } else {
                                  updateComponentContent(selectedComponent.id, {
                                    bannerImage: opt.url,
                                  });
                                }
                              }}
                              className={`h-8 rounded overflow-hidden border cursor-pointer ${
                                currentImg === opt.url
                                  ? 'border-orange-500 ring-2 ring-orange-200'
                                  : 'border-slate-200'
                              }`}
                            >
                              <SafeImage
                                src={opt.url}
                                alt={opt.label}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Title, Subtitle, Button, Click Destination */}
                {type !== 'image_block' && (
                  <div className="space-y-2 pt-1">
                    <label className="block font-semibold text-slate-700">
                      Banner Title
                      <input
                        type="text"
                        value={activeSlide ? activeSlide.title : content.bannerTitle ?? ''}
                        onChange={(e) => {
                          if (activeSlide && content.slides) {
                            const nextSlides = content.slides.map((s, idx) =>
                              idx === activeSlideEditIdx % content.slides!.length
                                ? { ...s, title: e.target.value }
                                : s
                            );
                            updateComponentContent(selectedComponent.id, { slides: nextSlides });
                          } else {
                            updateComponentContent(selectedComponent.id, {
                              bannerTitle: e.target.value,
                            });
                          }
                        }}
                        className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                      />
                    </label>

                    <label className="block font-semibold text-slate-700">
                      Banner Subtitle
                      <input
                        type="text"
                        value={activeSlide ? activeSlide.subtitle : content.bannerSubtitle ?? ''}
                        onChange={(e) => {
                          if (activeSlide && content.slides) {
                            const nextSlides = content.slides.map((s, idx) =>
                              idx === activeSlideEditIdx % content.slides!.length
                                ? { ...s, subtitle: e.target.value }
                                : s
                            );
                            updateComponentContent(selectedComponent.id, { slides: nextSlides });
                          } else {
                            updateComponentContent(selectedComponent.id, {
                              bannerSubtitle: e.target.value,
                            });
                          }
                        }}
                        className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block font-semibold text-slate-700">
                        Button Text
                        <input
                          type="text"
                          value={
                            activeSlide ? activeSlide.buttonText : content.buttonText ?? ''
                          }
                          onChange={(e) => {
                            if (activeSlide && content.slides) {
                              const nextSlides = content.slides.map((s, idx) =>
                                idx === activeSlideEditIdx % content.slides!.length
                                  ? { ...s, buttonText: e.target.value }
                                  : s
                              );
                              updateComponentContent(selectedComponent.id, { slides: nextSlides });
                            } else {
                              updateComponentContent(selectedComponent.id, {
                                buttonText: e.target.value,
                              });
                            }
                          }}
                          className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                        />
                      </label>

                      <label className="block font-semibold text-slate-700">
                        Click Destination
                        <input
                          type="text"
                          value={
                            activeSlide
                              ? activeSlide.clickDestination
                              : content.clickDestination ?? ''
                          }
                          onChange={(e) => {
                            if (activeSlide && content.slides) {
                              const nextSlides = content.slides.map((s, idx) =>
                                idx === activeSlideEditIdx % content.slides!.length
                                  ? { ...s, clickDestination: e.target.value }
                                  : s
                              );
                              updateComponentContent(selectedComponent.id, { slides: nextSlides });
                            } else {
                              updateComponentContent(selectedComponent.id, {
                                clickDestination: e.target.value,
                              });
                            }
                          }}
                          className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                        />
                      </label>
                    </div>

                    {type === 'promotional_banner' && (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={content.autoSlide !== false}
                            onChange={(e) =>
                              updateComponentContent(selectedComponent.id, {
                                autoSlide: e.target.checked,
                              })
                            }
                            className="accent-orange-500"
                          />
                          <span>Auto Slide</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-slate-700">
                          <span>Duration (s)</span>
                          <input
                            type="number"
                            min={2}
                            max={15}
                            value={content.slideDurationSec ?? 5}
                            onChange={(e) =>
                              updateComponentContent(selectedComponent.id, {
                                slideDurationSec: Number(e.target.value),
                              })
                            }
                            className="w-14 px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Text / Button / Divider / Spacer Specifics */}
            {type === 'text_block' && (
              <label className="block font-semibold text-slate-700">
                Body Copy
                <textarea
                  rows={3}
                  value={content.bodyText ?? ''}
                  onChange={(e) =>
                    updateComponentContent(selectedComponent.id, { bodyText: e.target.value })
                  }
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </label>
            )}

            {type === 'button_block' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block font-semibold text-slate-700">
                  Button Label
                  <input
                    type="text"
                    value={content.buttonText ?? ''}
                    onChange={(e) =>
                      updateComponentContent(selectedComponent.id, { buttonText: e.target.value })
                    }
                    className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                  />
                </label>
                <label className="block font-semibold text-slate-700">
                  Click Destination
                  <input
                    type="text"
                    value={content.clickDestination ?? ''}
                    onChange={(e) =>
                      updateComponentContent(selectedComponent.id, {
                        clickDestination: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                  />
                </label>
              </div>
            )}

            {type === 'divider_block' && (
              <label className="block font-semibold text-slate-700">
                Optional Center Label
                <input
                  type="text"
                  value={content.dividerLabel ?? ''}
                  onChange={(e) =>
                    updateComponentContent(selectedComponent.id, { dividerLabel: e.target.value })
                  }
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </label>
            )}

            {type === 'spacer_block' && (
              <label className="block font-semibold text-slate-700">
                Spacer Height ({content.spacerHeightPx ?? 16} px)
                <input
                  type="range"
                  min={8}
                  max={64}
                  step={4}
                  value={content.spacerHeightPx ?? 16}
                  onChange={(e) =>
                    updateComponentContent(selectedComponent.id, {
                      spacerHeightPx: Number(e.target.value),
                    })
                  }
                  className="mt-2 w-full accent-orange-500"
                />
              </label>
            )}

            {/* Main Categories Selection */}
            {type === 'main_categories' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Category Source</span>
                  <select
                    value={content.contentSource}
                    onChange={(e) =>
                      updateComponentContent(selectedComponent.id, {
                        contentSource: e.target.value as BuilderContentSource,
                      })
                    }
                    className="px-2 py-1 border border-slate-300 rounded-lg bg-white text-[11px]"
                  >
                    <option value="linked_collection">CMS Homepage Categories</option>
                    <option value="manual">Manual Category Pick</option>
                  </select>
                </div>

                {content.contentSource === 'manual' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {state.categories
                      .filter((c) => c.status === 'active')
                      .map((cat) => {
                        const selected = (content.selectedCategoryIds ?? []).includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              const curr = content.selectedCategoryIds ?? [];
                              const next = selected
                                ? curr.filter((x) => x !== cat.id)
                                : [...curr, cat.id];
                              updateComponentContent(selectedComponent.id, {
                                selectedCategoryIds: next,
                              });
                            }}
                            className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold text-left truncate cursor-pointer ${
                              selected
                                ? 'border-orange-500 bg-orange-50 text-orange-800'
                                : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            {getLocalizedName(cat.name, generalSettings.defaultLanguage)}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            )}

            {/* Quick Links & Navigation Grid */}
            {(type === 'quick_links' || type === 'navigation_grid') && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Shortcut Items</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [
                        ...(content.quickLinks ?? []),
                        {
                          id: `ql_${Date.now()}`,
                          label: 'New Link',
                          subtitle: 'Explore offers',
                          destination: 'Explore Page',
                          iconName: 'Compass',
                        },
                      ];
                      updateComponentContent(selectedComponent.id, { quickLinks: next });
                    }}
                    className="px-2 py-1 rounded-md bg-orange-500 text-white text-[10px] font-bold cursor-pointer"
                  >
                    + Add Link
                  </button>
                </div>
                {(content.quickLinks ?? []).map((lk, idx) => (
                  <div
                    key={lk.id}
                    className="p-2 rounded-lg bg-white border border-slate-200 space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={lk.label}
                        onChange={(e) => {
                          const next = (content.quickLinks ?? []).map((x, i) =>
                            i === idx ? { ...x, label: e.target.value } : x
                          );
                          updateComponentContent(selectedComponent.id, { quickLinks: next });
                        }}
                        className="flex-1 px-2 py-1 border border-slate-300 rounded text-[11px] font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (content.quickLinks ?? []).filter((_, i) => i !== idx);
                          updateComponentContent(selectedComponent.id, { quickLinks: next });
                        }}
                        aria-label="Remove shortcut"
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={lk.destination}
                      placeholder="Destination..."
                      onChange={(e) => {
                        const next = (content.quickLinks ?? []).map((x, i) =>
                          i === idx ? { ...x, destination: e.target.value } : x
                        );
                        updateComponentContent(selectedComponent.id, { quickLinks: next });
                      }}
                      className="w-full px-2 py-1 border border-slate-200 rounded text-[10px] text-slate-600"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Loyalty Points Summary Settings */}
            {type === 'points_summary' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <p className="font-bold text-emerald-950">Simulated User Loyalty Data</p>
                <p className="text-[11px] text-emerald-800">
                  Previewing {activeLoyaltyUser.name} ({activeLoyaltyUser.availablePoints.toLocaleString()} pts ·{' '}
                  {activeLoyaltyUser.consecutiveDays}-day streak)
                </p>
                {[
                  { key: 'showPointsStreak' as const, label: 'Show Check-In Streak Text' },
                  { key: 'showCheckInButton' as const, label: 'Show Check In CTA Button' },
                  { key: 'showRewardsButton' as const, label: 'Show Rewards CTA Button' },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between text-emerald-900 cursor-pointer"
                  >
                    <span>{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={content[opt.key] !== false}
                      onChange={(e) =>
                        updateComponentContent(selectedComponent.id, {
                          [opt.key]: e.target.checked,
                        })
                      }
                      className="accent-emerald-600"
                    />
                  </label>
                ))}
              </div>
            )}

            {/* Content Source + Rules + Pickers for Collection Components */}
            {catalogMeta?.supportsContentSource && type !== 'main_categories' && (
              <div className="space-y-3">
                <div>
                  <p className="font-semibold text-slate-700 mb-1.5">Content Source</p>
                  <div className="grid grid-cols-3 gap-1">
                    {catalogMeta.supportedSources.map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => {
                          setLinkError(null);
                          updateComponentContent(selectedComponent.id, { contentSource: src });
                        }}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          content.contentSource === src
                            ? 'border-orange-500 bg-orange-50 text-orange-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {src === 'manual'
                          ? 'Manual'
                          : src === 'dynamic'
                          ? 'Dynamic'
                          : 'Linked'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Circular-safe Link Existing Collection */}
                {content.contentSource === 'linked_collection' && (
                  <label className="block font-semibold text-slate-700">
                    Linked Collection Source
                    <select
                      value={content.linkedCollectionId ?? ''}
                      onChange={(e) => {
                        const res = updateComponentContent(selectedComponent.id, {
                          linkedCollectionId: e.target.value || undefined,
                        });
                        setLinkError(res.ok ? null : res.error || 'Circular link blocked');
                      }}
                      className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                    >
                      <option value="">Platform Default ({catalogMeta.name})</option>
                      {components
                        .filter((c) => c.id !== selectedComponent.id && !c.lockedPosition)
                        .map((other) => (
                          <option key={other.id} value={other.id}>
                            Mirror: {other.content.sectionName}
                          </option>
                        ))}
                    </select>
                  </label>
                )}

                {/* Shop Filtering & Sorting */}
                {isShopType && (
                  <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block font-semibold text-slate-700">
                        Sort By
                        <select
                          value={content.sortBy}
                          onChange={(e) =>
                            updateComponentContent(selectedComponent.id, {
                              sortBy: e.target.value as typeof content.sortBy,
                            })
                          }
                          className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                        >
                          <option value="featured">Featured Order</option>
                          <option value="rating_desc">Highest Rated</option>
                          <option value="popularity_desc">Most Popular</option>
                          <option value="distance_asc">Nearest Distance</option>
                          <option value="recent_desc">Newest Shops</option>
                        </select>
                      </label>
                      <label className="block font-semibold text-slate-700">
                        Max Items
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={content.maxItems}
                          onChange={(e) =>
                            updateComponentContent(selectedComponent.id, {
                              maxItems: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                        />
                      </label>
                    </div>

                    {content.contentSource === 'dynamic' && (
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block font-semibold text-slate-700">
                          Distance Radius (km)
                          <input
                            type="number"
                            min={1}
                            max={25}
                            value={content.distanceKm ?? 5}
                            onChange={(e) =>
                              updateComponentContent(selectedComponent.id, {
                                distanceKm: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                          />
                        </label>
                        <label className="block font-semibold text-slate-700">
                          Min Rating
                          <input
                            type="number"
                            min={1}
                            max={5}
                            step={0.1}
                            value={content.minRating ?? 4.0}
                            onChange={(e) =>
                              updateComponentContent(selectedComponent.id, {
                                minRating: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                )}

                {/* Non-shop Max Items & Sort */}
                {!isShopType && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block font-semibold text-slate-700">
                      Sort By
                      <select
                        value={content.sortBy}
                        onChange={(e) =>
                          updateComponentContent(selectedComponent.id, {
                            sortBy: e.target.value as typeof content.sortBy,
                          })
                        }
                        className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                      >
                        <option value="featured">Curated Order</option>
                        <option value="popularity_desc">Most Popular</option>
                        <option value="discount_desc">Highest Savings</option>
                        <option value="price_asc">Lowest Price</option>
                        <option value="recent_desc">Most Recent</option>
                      </select>
                    </label>
                    <label className="block font-semibold text-slate-700">
                      Max Items
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={content.maxItems}
                        onChange={(e) =>
                          updateComponentContent(selectedComponent.id, {
                            maxItems: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                      />
                    </label>
                  </div>
                )}

                {/* Community Topic Filter */}
                {isCommunityType && (
                  <label className="block font-semibold text-slate-700">
                    Community Topic Filter
                    <select
                      value={content.communityFilterTopic ?? 'All Topics'}
                      onChange={(e) =>
                        updateComponentContent(selectedComponent.id, {
                          communityFilterTopic: e.target.value,
                        })
                      }
                      className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                    >
                      <option value="All Topics">All Topics</option>
                      <option value="Food">Food & Dining</option>
                      <option value="Coffee">Coffee & Cafes</option>
                      <option value="Wellness">SPA & Wellness</option>
                    </select>
                  </label>
                )}

                {/* Manual Entity Pickers */}
                {content.contentSource === 'manual' &&
                  isShopType &&
                  renderEntityPicker(
                    'Select Shops',
                    state.merchants
                      .filter((m) => m.status === 'active')
                      .map((m) => ({
                        id: m.id,
                        title: m.name,
                        subtitle: `${m.district} · ★ ${m.rating.toFixed(1)}`,
                        image:
                          m.photos.find((p) => p.id === m.coverPhotoId)?.url ??
                          m.photos[0]?.url,
                      }))
                  )}

                {content.contentSource === 'manual' &&
                  isProductType &&
                  renderEntityPicker(
                    'Select Products',
                    state.products
                      .filter((p) => p.status !== 'rejected' && p.status !== 'inactive')
                      .map((p) => ({
                        id: p.id,
                        title: p.name,
                        subtitle: `$${p.price.toFixed(2)} · ${p.shopName || 'Merchant'}`,
                        image: p.images[0],
                      }))
                  )}

                {content.contentSource === 'manual' &&
                  isDealType &&
                  renderEntityPicker(
                    'Select Deals & Campaigns',
                    state.groupDeals
                      .filter((d) => d.status === 'active')
                      .map((d) => ({
                        id: d.id,
                        title: d.title,
                        subtitle: `$${d.dealPrice} (was $${d.originalPrice})`,
                        image: d.image,
                      }))
                  )}

                {content.contentSource === 'manual' &&
                  isEventType &&
                  renderEntityPicker(
                    'Select City Events',
                    mockEvents.map((e) => ({
                      id: e.id,
                      title: e.title,
                      subtitle: `${e.district} · ${e.dateLabel}`,
                      image: e.image,
                    }))
                  )}

                {content.contentSource === 'manual' &&
                  isCommunityType &&
                  renderEntityPicker(
                    'Select Community Posts',
                    state.communityPosts
                      .filter((p) => p.status === 'published' || p.status === 'approved')
                      .map((p) => ({
                        id: p.id,
                        title: p.title,
                        subtitle: `${p.authorName} · ${p.likesCount} likes`,
                        image: p.media[0]?.thumbnailUrl || p.media[0]?.url,
                      }))
                  )}

                {content.contentSource === 'manual' &&
                  isRewardsType &&
                  renderEntityPicker(
                    'Select Loyalty Rewards',
                    rewards
                      .filter((r) => r.status === 'Approved')
                      .map((r) => ({
                        id: r.id,
                        title: r.name,
                        subtitle: `${r.requiredPoints} pts · ${r.merchantName}`,
                        image: r.image,
                      }))
                  )}
              </div>
            )}

            {/* View All Destination */}
            {!selectedComponent.lockedPosition &&
              type !== 'divider_block' &&
              type !== 'spacer_block' &&
              type !== 'text_block' &&
              type !== 'image_block' &&
              type !== 'points_summary' && (
                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200">
                  <label className="block font-semibold text-slate-700">
                    View All Text
                    <input
                      type="text"
                      value={content.viewAllLabel ?? 'View all'}
                      onChange={(e) =>
                        updateComponentContent(selectedComponent.id, {
                          viewAllLabel: e.target.value,
                        })
                      }
                      className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                  </label>
                  <label className="block font-semibold text-slate-700">
                    View All Destination
                    <input
                      type="text"
                      value={content.viewAllDestination ?? ''}
                      onChange={(e) =>
                        updateComponentContent(selectedComponent.id, {
                          viewAllDestination: e.target.value,
                        })
                      }
                      className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                  </label>
                </div>
              )}
          </>
        ) : (
          /* ============================================================================
             Style Settings Tab (Predefined Options Only)
             ============================================================================ */
          <div className="space-y-4">
            <label className="block font-semibold text-slate-700">
              Layout Style
              <select
                value={style.layoutStyle}
                onChange={(e) =>
                  updateComponentStyle(selectedComponent.id, {
                    layoutStyle: e.target.value as BuilderLayoutStyle,
                  })
                }
                className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
              >
                {(
                  catalogMeta?.supportedLayouts ?? [
                    { value: 'horizontal_carousel', label: 'Horizontal Carousel' },
                    { value: 'grid', label: 'Grid' },
                    { value: 'vertical_list', label: 'Vertical List' },
                    { value: 'banner_with_cards', label: 'Banner + Cards' },
                  ]
                ).map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <p className="font-semibold text-slate-700 mb-1.5">Card Style</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'elevated', label: 'Elevated White' },
                    { id: 'hairline', label: 'Hairline Border' },
                    { id: 'tinted', label: 'Soft Tinted' },
                    { id: 'overlay', label: 'Dark Contrast' },
                  ] as { id: BuilderCardStyle; label: string }[]
                ).map((cs) => (
                  <button
                    key={cs.id}
                    type="button"
                    onClick={() =>
                      updateComponentStyle(selectedComponent.id, { cardStyle: cs.id })
                    }
                    className={`py-2 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      style.cardStyle === cs.id
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {cs.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="font-semibold text-slate-700 mb-1.5">Section Background</p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'white', label: 'White' },
                    { id: 'soft_gray', label: 'Soft Gray' },
                    { id: 'warm_cream', label: 'Warm Cream' },
                    { id: 'emerald_tint', label: 'Emerald Tint' },
                    { id: 'orange_tint', label: 'Orange Tint' },
                  ] as { id: BuilderBgTone; label: string }[]
                ).map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() =>
                      updateComponentStyle(selectedComponent.id, { backgroundTone: bg.id })
                    }
                    className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      style.backgroundTone === bg.id
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block font-semibold text-slate-700">
                Section Spacing
                <select
                  value={style.sectionSpacing}
                  onChange={(e) =>
                    updateComponentStyle(selectedComponent.id, {
                      sectionSpacing: e.target.value as BuilderSpacing,
                    })
                  }
                  className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value="compact">Compact</option>
                  <option value="comfortable">Comfortable</option>
                  <option value="spacious">Spacious</option>
                </select>
              </label>

              <label className="block font-semibold text-slate-700">
                Image Ratio
                <select
                  value={style.imageRatio}
                  onChange={(e) =>
                    updateComponentStyle(selectedComponent.id, {
                      imageRatio: e.target.value as BuilderImageRatio,
                    })
                  }
                  className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value="16:9">16:9 Landscape</option>
                  <option value="4:3">4:3 Standard</option>
                  <option value="1:1">1:1 Square</option>
                  <option value="3:4">3:4 Portrait</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block font-semibold text-slate-700">
                Number of Columns
                <select
                  value={style.columns}
                  onChange={(e) => {
                    const val = Number(e.target.value) as 1 | 2 | 3 | 4;
                    updateComponentStyle(selectedComponent.id, {
                      columns: val,
                      itemsPerRow: val,
                    });
                  }}
                  className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value={1}>1 Column</option>
                  <option value={2}>2 Columns</option>
                  <option value={3}>3 Columns</option>
                  <option value={4}>4 Columns</option>
                </select>
              </label>

              <label className="block font-semibold text-slate-700">
                Items Per Row
                <select
                  value={style.itemsPerRow}
                  onChange={(e) =>
                    updateComponentStyle(selectedComponent.id, {
                      itemsPerRow: Number(e.target.value) as 1 | 2 | 3 | 4,
                    })
                  }
                  className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value={1}>1 Item / Row</option>
                  <option value={2}>2 Items / Row</option>
                  <option value={3}>3 Items / Row</option>
                  <option value={4}>4 Items / Row</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block font-semibold text-slate-700">
                Border Radius
                <select
                  value={style.borderRadius}
                  onChange={(e) =>
                    updateComponentStyle(selectedComponent.id, {
                      borderRadius: e.target.value as BuilderRadius,
                    })
                  }
                  className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value="sm">Soft (8px)</option>
                  <option value="md">Medium (12px)</option>
                  <option value="lg">Rounded (16px)</option>
                  <option value="xl">Extra (24px)</option>
                </select>
              </label>

              <label className="block font-semibold text-slate-700">
                Title Alignment
                <select
                  value={style.titleAlignment}
                  onChange={(e) =>
                    updateComponentStyle(selectedComponent.id, {
                      titleAlignment: e.target.value as BuilderTitleAlign,
                    })
                  }
                  className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value="left">Left Aligned</option>
                  <option value="center">Centered</option>
                </select>
              </label>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-800">View All Button</p>
                <p className="text-[10px] text-slate-500">Show header shortcut link</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateComponentStyle(selectedComponent.id, { showViewAll: !style.showViewAll })
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  style.showViewAll
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {style.showViewAll ? 'Visible' : 'Hidden'}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
