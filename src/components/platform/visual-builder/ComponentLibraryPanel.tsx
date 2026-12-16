import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, GripVertical, Plus, Search } from 'lucide-react';
import { useVisualHomepageBuilder } from '../../../context/VisualHomepageBuilderContext';
import { COMPONENT_CATEGORY_META } from '../../../data/visualHomepageCatalog';
import { BuilderComponentType, ComponentCategoryId } from '../../../types/visualHomepageBuilder';
import { BuilderCatalogIcon } from './BuilderIconHelper';

export const ComponentLibraryPanel: React.FC<{
  onDragStartType: (type: BuilderComponentType) => void;
  onDragEndAll: () => void;
}> = ({ onDragStartType, onDragEndAll }) => {
  const { catalog, addComponent } = useVisualHomepageBuilder();
  const [searchQuery, setSearchQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<ComponentCategoryId, boolean>>({
    basic: true,
    navigation: true,
    shop: true,
    product: false,
    marketing: true,
    community: false,
    loyalty: true,
  });

  const q = searchQuery.trim().toLowerCase();

  const grouped = useMemo(() => {
    return COMPONENT_CATEGORY_META.map((cat) => {
      const items = catalog.filter((item) => {
        if (item.category !== cat.id) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.shortDescription.toLowerCase().includes(q) ||
          cat.label.toLowerCase().includes(q)
        );
      });
      return { cat, items };
    }).filter((group) => group.items.length > 0);
  }, [catalog, q]);

  const toggleCategory = (id: ComponentCategoryId) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <aside
      aria-label="Component Library"
      className="w-72 shrink-0 bg-white border-r border-slate-200 flex flex-col h-full select-none"
    >
      <div className="p-3.5 border-b border-slate-200 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-slate-900 text-xs tracking-wide">
            Component Library
          </h2>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums">
            {catalog.length} blocks
          </span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search components..."
            aria-label="Search components"
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <p className="text-[11px] text-slate-500 leading-snug">
          Drag any component into the phone preview or click <strong className="text-slate-700">+ Add</strong>.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {grouped.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-2">
            <p className="text-xs font-semibold text-slate-800">No matching components</p>
            <p className="text-[11px] text-slate-500">
              Only approved TopGo platform components can be added to the homepage.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-3 py-1.5 rounded-lg bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
            >
              Reset search
            </button>
          </div>
        ) : (
          grouped.map(({ cat, items }) => {
            const isOpen = q ? true : expanded[cat.id];
            return (
              <div key={cat.id} className="rounded-xl border border-slate-200/80 bg-slate-50/50">
                <button
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{cat.label}</p>
                    <p className="text-[10px] text-slate-500 truncate">{cat.description}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-semibold text-slate-500 tabular-nums">
                      {items.length}
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-2 pb-2 pt-1 grid grid-cols-2 gap-1.5">
                    {items.map((item) => (
                      <div
                        key={item.type}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('application/topgo-component-type', item.type);
                          e.dataTransfer.effectAllowed = 'copy';
                          onDragStartType(item.type);
                        }}
                        onDragEnd={onDragEndAll}
                        className="group relative rounded-lg border border-slate-200 bg-white p-2 hover:border-orange-400 hover:shadow-xs transition-all cursor-grab active:cursor-grabbing flex flex-col justify-between gap-1.5"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                            <BuilderCatalogIcon name={item.iconName} className="w-3.5 h-3.5" />
                          </div>
                          <GripVertical className="w-3 h-3 text-slate-300 group-hover:text-orange-400 shrink-0" />
                        </div>

                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-slate-900 leading-tight line-clamp-1">
                            {item.name}
                          </p>
                          <p className="text-[10px] text-slate-500 leading-tight line-clamp-2 mt-0.5">
                            {item.shortDescription}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            addComponent(item.type);
                          }}
                          className="w-full py-1 rounded-md bg-slate-100 hover:bg-orange-500 hover:text-white text-slate-700 text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
