import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Layers,
  Plus,
  Search,
  Smartphone,
  X,
} from 'lucide-react';
import { useLoyaltyPrototype } from '../../context/LoyaltyPrototypeContext';
import { useVisualHomepageBuilder } from '../../context/VisualHomepageBuilderContext';
import {
  COMPONENT_CATEGORY_META,
  createComponentFromCatalog,
} from '../../data/visualHomepageCatalog';
import { ComponentCatalogItem, ComponentCategoryId } from '../../types/visualHomepageBuilder';
import { BuilderCatalogIcon } from './visual-builder/BuilderIconHelper';
import { PreviewComponentRenderer } from './visual-builder/LivePreviewCanvas';

export const PlatformSectionLibrary: React.FC<{
  onNavigateToBuilder: () => void;
}> = ({ onNavigateToBuilder }) => {
  const {
    catalog,
    components,
    generalSettings,
    addComponent,
    resolveComponentItems,
  } = useVisualHomepageBuilder();
  const { activeLoyaltyUser } = useLoyaltyPrototype();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ComponentCategoryId>('all');
  const [previewItem, setPreviewItem] = useState<ComponentCatalogItem | null>(null);

  const categoryLabels = useMemo(
    () => new Map(COMPONENT_CATEGORY_META.map((c) => [c.id, c.label])),
    []
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.shortDescription.toLowerCase().includes(q) ||
          item.detailedSummary.toLowerCase().includes(q) ||
          (categoryLabels.get(item.category) ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [catalog, searchQuery, categoryFilter, categoryLabels]);

  const handleAddToBuilder = (item: ComponentCatalogItem) => {
    addComponent(item.type);
    onNavigateToBuilder();
  };

  const renderThumbnailPreview = (item: ComponentCatalogItem) => {
    const sampleComp = createComponentFromCatalog(item.type, 1, `thumb_${item.type}`);
    const resolved = resolveComponentItems(sampleComp).slice(0, 2);

    return (
      <div className="h-32 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden relative p-2 pointer-events-none select-none">
        <div className="origin-top-left scale-[0.58] w-[172%]">
          <PreviewComponentRenderer
            comp={sampleComp}
            items={resolved}
            generalSettings={generalSettings}
            userPoints={activeLoyaltyUser.availablePoints}
            streakDays={activeLoyaltyUser.consecutiveDays}
            checkedInToday={activeLoyaltyUser.checkedInToday}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Section Library</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Reusable TopGo homepage component templates. Add any template multiple times to Homepage Builder without duplicating underlying shops, products, deals, or events.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToBuilder}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold self-start cursor-pointer"
        >
          <Layers className="w-4 h-4" />
          <span>Open Homepage Builder ({components.length})</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-orange-500 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All ({catalog.length})
          </button>
          {COMPONENT_CATEGORY_META.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-orange-500 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label.replace(' Components', '')}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates by name or category..."
            aria-label="Search component templates"
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      {/* Template Grid */}
      {filteredCatalog.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
          <Layers className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">No matching section templates</p>
          <p className="text-xs text-slate-500">
            Clear your search or select a different category. Unsupported section types are disabled.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('all');
            }}
            className="mt-2 px-3 py-1.5 rounded-lg bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCatalog.map((item) => {
            const activeCount = components.filter((c) => c.type === item.type).length;
            const catLabel = categoryLabels.get(item.category) ?? item.category;

            return (
              <article
                key={item.type}
                className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3.5 hover:border-orange-300 hover:shadow-xs transition-all"
              >
                <div className="space-y-3">
                  {/* Live Miniature Thumbnail */}
                  {renderThumbnailPreview(item)}

                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                        <BuilderCatalogIcon name={item.iconName} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display font-bold text-slate-900 text-sm truncate">
                          {item.name}
                        </h2>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <span>{catLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Updated {item.lastUpdated}</span>
                        </div>
                      </div>
                    </div>

                    {activeCount > 0 && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold tabular-nums shrink-0">
                        {activeCount} on page
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {item.detailedSummary}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddToBuilder(item)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add to Builder</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Template Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Template Preview: ${previewItem.name}`}
        >
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-orange-600" />
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-sm">
                    {previewItem.name}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {categoryLabels.get(previewItem.category)} · Updated {previewItem.lastUpdated}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 bg-slate-100 space-y-3">
              <div className="mx-auto max-w-[340px] rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
                {(() => {
                  const comp = createComponentFromCatalog(
                    previewItem.type,
                    1,
                    `modal_${previewItem.type}`
                  );
                  const items = resolveComponentItems(comp);
                  return (
                    <PreviewComponentRenderer
                      comp={comp}
                      items={items}
                      generalSettings={generalSettings}
                      userPoints={activeLoyaltyUser.availablePoints}
                      streakDays={activeLoyaltyUser.consecutiveDays}
                      checkedInToday={activeLoyaltyUser.checkedInToday}
                    />
                  );
                })()}
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-3 text-xs space-y-1.5">
                <p className="font-semibold text-slate-800">{previewItem.shortDescription}</p>
                <p className="text-slate-600 leading-relaxed">{previewItem.detailedSummary}</p>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Supported reusable TopGo component template</span>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = previewItem;
                  setPreviewItem(null);
                  handleAddToBuilder(chosen);
                }}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Homepage Builder</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
