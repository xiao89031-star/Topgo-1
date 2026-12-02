import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  FolderTree,
  Layers,
  PauseCircle,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATALOG_ITEM_TYPES,
  CatalogItemType,
  ProtoMenuCategory,
  ProtoProductCategory,
  ProtoProductSubcategory,
  useCategoryPrototype,
} from '../../context/CategoryPrototypeContext';
import { ActiveStatus } from '../../types/topgo';
import { StatusLabel } from '../shared/TopGoBrand';

type ArchitectureSubSection = 'prod_categories' | 'menu_categories';

export const PlatformCategoryArchitecture: React.FC<{
  subSection: ArchitectureSubSection;
}> = ({ subSection }) => {
  const {
    productCategories,
    productSubcategories,
    menuCategories,
    saveProductCategory,
    toggleProductCategoryStatus,
    reorderProductCategory,
    deleteProductCategory,
    saveProductSubcategory,
    toggleProductSubcategoryStatus,
    reorderProductSubcategory,
    deleteProductSubcategory,
    saveMenuCategory,
    toggleMenuCategoryStatus,
    reorderMenuCategory,
    deleteMenuCategory,
  } = useCategoryPrototype();

  // =========================================================================
  // A. PRODUCT CATEGORIES (2-Level: Product Category -> Product Subcategory)
  // =========================================================================
  const [treeSearch, setTreeSearch] = useState('');
  const [treeStatusFilter, setTreeStatusFilter] = useState<'all' | ActiveStatus>('all');
  const [expandedCatIds, setExpandedCatIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const c of productCategories) {
      initial[c.id] = true;
    }
    return initial;
  });

  // Add/Edit Product Category Drawer
  const [catDrawerOpen, setCatDrawerOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ProtoProductCategory | null>(null);
  const [catEn, setCatEn] = useState('');
  const [catZh, setCatZh] = useState('');
  const [catKm, setCatKm] = useState('');
  const [catOrder, setCatOrder] = useState(1);
  const [catStatus, setCatStatus] = useState<ActiveStatus>('active');
  const [catTypes, setCatTypes] = useState<CatalogItemType[]>(['Product']);
  const [catError, setCatError] = useState('');

  // Add/Edit Product Subcategory Drawer
  const [subDrawerOpen, setSubDrawerOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<ProtoProductSubcategory | null>(null);
  const [subParentId, setSubParentId] = useState('');
  const [subEn, setSubEn] = useState('');
  const [subZh, setSubZh] = useState('');
  const [subKm, setSubKm] = useState('');
  const [subOrder, setSubOrder] = useState(1);
  const [subStatus, setSubStatus] = useState<ActiveStatus>('active');
  const [subTypes, setSubTypes] = useState<CatalogItemType[]>(['Product']);
  const [subError, setSubError] = useState('');

  const [confirmDeleteCat, setConfirmDeleteCat] = useState<ProtoProductCategory | null>(null);
  const [confirmDeleteSub, setConfirmDeleteSub] = useState<ProtoProductSubcategory | null>(null);

  // =========================================================================
  // B. MENU CATEGORIES STATE (Independent Storefront Display Grouping)
  // =========================================================================
  const [menuSearch, setMenuSearch] = useState('');
  const [menuStatusFilter, setMenuStatusFilter] = useState<'all' | ActiveStatus>('all');
  const [menuTypeFilter, setMenuTypeFilter] = useState<'all' | CatalogItemType>('all');
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [editingMenuCat, setEditingMenuCat] = useState<ProtoMenuCategory | null>(null);
  const [mcEn, setMcEn] = useState('');
  const [mcZh, setMcZh] = useState('');
  const [mcKm, setMcKm] = useState('');
  const [mcOrder, setMcOrder] = useState(1);
  const [mcStatus, setMcStatus] = useState<ActiveStatus>('active');
  const [mcTypes, setMcTypes] = useState<CatalogItemType[]>(['Product', 'Experience']);
  const [mcError, setMcError] = useState('');
  const [confirmDeleteMenuCat, setConfirmDeleteMenuCat] = useState<ProtoMenuCategory | null>(null);

  // =========================================================================
  // SORTED HELPERS
  // =========================================================================
  const sortedCategories = useMemo(
    () => [...productCategories].sort((a, b) => a.displayOrder - b.displayOrder),
    [productCategories]
  );

  const sortedSubcategories = useMemo(
    () => [...productSubcategories].sort((a, b) => a.displayOrder - b.displayOrder),
    [productSubcategories]
  );

  const matchesSearchAndStatus = (
    item: { name: { en: string; zh: string; km: string }; status: ActiveStatus }
  ) => {
    const q = treeSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.en.toLowerCase().includes(q) ||
      item.name.zh.toLowerCase().includes(q) ||
      item.name.km.toLowerCase().includes(q);
    const matchesStatus = treeStatusFilter === 'all' || item.status === treeStatusFilter;
    return matchesSearch && matchesStatus;
  };

  // Category Form Handlers
  const openAddCatDrawer = () => {
    setEditingCat(null);
    setCatEn('');
    setCatZh('');
    setCatKm('');
    setCatOrder(productCategories.length + 1);
    setCatStatus('active');
    setCatTypes(['Product']);
    setCatError('');
    setCatDrawerOpen(true);
  };

  const openEditCatDrawer = (cat: ProtoProductCategory) => {
    setEditingCat(cat);
    setCatEn(cat.name.en);
    setCatZh(cat.name.zh);
    setCatKm(cat.name.km);
    setCatOrder(cat.displayOrder);
    setCatStatus(cat.status);
    setCatTypes(cat.compatibleItemTypes);
    setCatError('');
    setCatDrawerOpen(true);
  };

  const handleSaveCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (catTypes.length === 0) {
      setCatError('Select at least one compatible Item Type.');
      return;
    }
    const res = saveProductCategory({
      id: editingCat?.id,
      name: {
        en: catEn.trim(),
        zh: catZh.trim() || catEn.trim(),
        km: catKm.trim() || catEn.trim(),
      },
      displayOrder: Math.max(1, Number(catOrder) || 1),
      status: catStatus,
      compatibleItemTypes: catTypes,
    });
    if (!res.ok) {
      setCatError(res.error || 'Failed to save Product Category.');
      return;
    }
    if (res.category) {
      setExpandedCatIds((prev) => ({ ...prev, [res.category!.id]: true }));
    }
    setCatDrawerOpen(false);
  };

  // Subcategory Form Handlers
  const openAddSubDrawer = (parentCategoryId: string) => {
    const parent = productCategories.find((c) => c.id === parentCategoryId);
    const siblingCount = productSubcategories.filter(
      (s) => s.productCategoryId === parentCategoryId
    ).length;
    setEditingSub(null);
    setSubParentId(parentCategoryId);
    setSubEn('');
    setSubZh('');
    setSubKm('');
    setSubOrder(siblingCount + 1);
    setSubStatus('active');
    setSubTypes(parent?.compatibleItemTypes ?? ['Product']);
    setSubError('');
    setSubDrawerOpen(true);
  };

  const openEditSubDrawer = (sub: ProtoProductSubcategory) => {
    setEditingSub(sub);
    setSubParentId(sub.productCategoryId);
    setSubEn(sub.name.en);
    setSubZh(sub.name.zh);
    setSubKm(sub.name.km);
    setSubOrder(sub.displayOrder);
    setSubStatus(sub.status);
    setSubTypes(sub.compatibleItemTypes);
    setSubError('');
    setSubDrawerOpen(true);
  };

  const handleSaveSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subParentId) {
      setSubError('Please choose a parent Product Category.');
      return;
    }
    if (subTypes.length === 0) {
      setSubError('Select at least one compatible Item Type.');
      return;
    }
    const res = saveProductSubcategory({
      id: editingSub?.id,
      productCategoryId: subParentId,
      name: {
        en: subEn.trim(),
        zh: subZh.trim() || subEn.trim(),
        km: subKm.trim() || subEn.trim(),
      },
      displayOrder: Math.max(1, Number(subOrder) || 1),
      status: subStatus,
      compatibleItemTypes: subTypes,
    });
    if (!res.ok) {
      setSubError(res.error || 'Failed to save Product Subcategory.');
      return;
    }
    setExpandedCatIds((prev) => ({ ...prev, [subParentId]: true }));
    setSubDrawerOpen(false);
  };

  // Menu Category Handlers
  const openAddMenuCatDrawer = () => {
    setEditingMenuCat(null);
    setMcEn('');
    setMcZh('');
    setMcKm('');
    setMcOrder(menuCategories.length + 1);
    setMcStatus('active');
    setMcTypes(['Product', 'Experience']);
    setMcError('');
    setMenuDrawerOpen(true);
  };

  const openEditMenuCatDrawer = (cat: ProtoMenuCategory) => {
    setEditingMenuCat(cat);
    setMcEn(cat.name.en);
    setMcZh(cat.name.zh);
    setMcKm(cat.name.km);
    setMcOrder(cat.displayOrder);
    setMcStatus(cat.status);
    setMcTypes(cat.compatibleItemTypes);
    setMcError('');
    setMenuDrawerOpen(true);
  };

  const handleSaveMenuCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (mcTypes.length === 0) {
      setMcError('Select at least one compatible Item Type.');
      return;
    }
    const res = saveMenuCategory({
      id: editingMenuCat?.id,
      name: {
        en: mcEn.trim(),
        zh: mcZh.trim() || mcEn.trim(),
        km: mcKm.trim() || mcEn.trim(),
      },
      displayOrder: Math.max(1, Number(mcOrder) || 1),
      status: mcStatus,
      compatibleItemTypes: mcTypes,
    });
    if (!res.ok) {
      setMcError(res.error || 'Failed to save menu category.');
      return;
    }
    setMenuDrawerOpen(false);
  };

  // =========================================================================
  // VIEW 1: PRODUCT CATEGORIES (2-LEVEL)
  // =========================================================================
  if (subSection === 'prod_categories') {
    const visibleCategories = sortedCategories.filter((cat) => {
      const subs = sortedSubcategories.filter((s) => s.productCategoryId === cat.id);
      return matchesSearchAndStatus(cat) || subs.some(matchesSearchAndStatus);
    });

    const setAllExpanded = (open: boolean) => {
      const next: Record<string, boolean> = {};
      for (const c of productCategories) next[c.id] = open;
      setExpandedCatIds(next);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Product Categories
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              2-level public Product taxonomy (Product Category → Product Subcategory). Managed exclusively by Platform CMS and available to all merchants regardless of Shop Category. Existing merchant items are preserved as Needs Review if deactivated.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddCatDrawer}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product Category</span>
          </button>
        </div>

        {/* Search, Status Filter & Expand Controls */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={treeSearch}
                onChange={(e) => setTreeSearch(e.target.value)}
                placeholder="Search EN, 中文, or ខ្មែរ category..."
                aria-label="Search product categories"
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'active', 'inactive'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setTreeStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    treeStatusFilter === status
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status === 'all' ? 'All Status' : status}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500 tabular-nums mr-1">
              {productCategories.length} product categories · {productSubcategories.length}{' '}
              subcategories
            </span>
            <button
              type="button"
              onClick={() => setAllExpanded(true)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={() => setAllExpanded(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
            >
              Collapse All
            </button>
          </div>
        </div>

        {/* 2-Level Category Tree */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {visibleCategories.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <FolderTree className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">
                No matching product categories
              </p>
              <p className="text-xs text-slate-500">
                Clear search or status filters, or add a new Product Category.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {visibleCategories.map((cat, catIdx) => {
                const subs = sortedSubcategories
                  .filter((s) => s.productCategoryId === cat.id)
                  .filter((s) =>
                    treeSearch.trim() || treeStatusFilter !== 'all'
                      ? matchesSearchAndStatus(s)
                      : true
                  );
                const isExpanded =
                  Boolean(treeSearch.trim()) || (expandedCatIds[cat.id] ?? true);

                return (
                  <div key={cat.id}>
                    {/* Level 1: Product Category */}
                    <div className="px-4 py-3.5 bg-slate-50/75 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCatIds((prev) => ({
                              ...prev,
                              [cat.id]: !isExpanded,
                            }))
                          }
                          aria-label={
                            isExpanded
                              ? `Collapse ${cat.name.en}`
                              : `Expand ${cat.name.en}`
                          }
                          className="p-1 rounded-md text-slate-500 hover:bg-slate-200/70 cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-orange-600">
                              Product Category
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="text-sm font-bold text-slate-900">
                              {cat.name.en}
                            </span>
                            <span className="text-xs text-slate-500 tabular-nums">
                              #{cat.displayOrder}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {cat.name.zh} · {cat.name.km} · Types:{' '}
                            {cat.compatibleItemTypes.join(' / ')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <StatusLabel status={cat.status} />
                        <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden">
                          <button
                            type="button"
                            onClick={() => reorderProductCategory(cat.id, 'up')}
                            disabled={catIdx === 0}
                            aria-label={`Move ${cat.name.en} up`}
                            className="p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => reorderProductCategory(cat.id, 'down')}
                            disabled={catIdx === visibleCategories.length - 1}
                            aria-label={`Move ${cat.name.en} down`}
                            className="p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30 border-l border-slate-200 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => openAddSubDrawer(cat.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Subcategory</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditCatDrawer(cat)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleProductCategoryStatus(cat.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                        >
                          {cat.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCat(cat)}
                          aria-label={`Delete ${cat.name.en}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Level 2: Product Subcategories */}
                    {isExpanded && (
                      <div className="divide-y divide-slate-100 border-t border-slate-100 bg-white">
                        {subs.length === 0 ? (
                          <div className="pl-12 pr-4 py-3 text-xs text-slate-500 flex items-center justify-between">
                            <span>No subcategories under {cat.name.en}.</span>
                            <button
                              type="button"
                              onClick={() => openAddSubDrawer(cat.id)}
                              className="text-orange-600 font-semibold hover:underline cursor-pointer"
                            >
                              + Add Subcategory
                            </button>
                          </div>
                        ) : (
                          subs.map((sub, subIdx) => (
                            <div
                              key={sub.id}
                              className="pl-12 pr-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[11px] font-medium text-slate-400">
                                    Product Subcategory
                                  </span>
                                  <span className="text-slate-300">·</span>
                                  <span className="text-xs font-bold text-slate-900">
                                    {sub.name.en}
                                  </span>
                                  <span className="text-[11px] text-slate-400 tabular-nums">
                                    #{sub.displayOrder}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {sub.name.zh} · {sub.name.km} · Types:{' '}
                                  {sub.compatibleItemTypes.join(' / ')}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                                <StatusLabel status={sub.status} />
                                <div className="inline-flex items-center border border-slate-200 rounded-md bg-white overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => reorderProductSubcategory(sub.id, 'up')}
                                    disabled={subIdx === 0}
                                    aria-label={`Move ${sub.name.en} up`}
                                    className="p-1 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => reorderProductSubcategory(sub.id, 'down')}
                                    disabled={subIdx === subs.length - 1}
                                    aria-label={`Move ${sub.name.en} down`}
                                    className="p-1 text-slate-500 hover:bg-slate-50 disabled:opacity-30 border-l border-slate-200 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openEditSubDrawer(sub)}
                                  className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleProductSubcategoryStatus(sub.id)}
                                  className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                                >
                                  {sub.status === 'active' ? 'Deactivate' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSub(sub)}
                                  aria-label={`Delete ${sub.name.en}`}
                                  className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Add/Edit Product Category Drawer */}
        {catDrawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Product Category Form"
          >
            <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-base">
                    {editingCat ? 'Edit Product Category' : 'Add Product Category'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Public Level 1 Product Category managed by Platform CMS.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCatDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveCat} className="p-6 space-y-4 overflow-y-auto flex-1">
                <label className="block text-xs font-medium text-slate-700">
                  English Name *
                  <input
                    type="text"
                    value={catEn}
                    onChange={(e) => setCatEn(e.target.value)}
                    placeholder="e.g. Drinks"
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Chinese Name (中文)
                  <input
                    type="text"
                    value={catZh}
                    onChange={(e) => setCatZh(e.target.value)}
                    placeholder="e.g. 饮品"
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Khmer Name (ភាសាខ្មែរ)
                  <input
                    type="text"
                    value={catKm}
                    onChange={(e) => setCatKm(e.target.value)}
                    placeholder="e.g. ភេសជ្ជៈ"
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Display Order *
                    <input
                      type="number"
                      min={1}
                      value={catOrder}
                      onChange={(e) => setCatOrder(Number(e.target.value))}
                      required
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Status
                    <select
                      value={catStatus}
                      onChange={(e) => setCatStatus(e.target.value as ActiveStatus)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-700">
                    Compatible Item Types *
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {CATALOG_ITEM_TYPES.map((type) => {
                      const checked = catTypes.includes(type);
                      return (
                        <label
                          key={type}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                            checked
                              ? 'border-orange-500 bg-orange-50 text-orange-800'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCatTypes((prev) =>
                                prev.includes(type)
                                  ? prev.filter((t) => t !== type)
                                  : [...prev, type]
                              )
                            }
                            className="accent-orange-500"
                          />
                          <span>{type}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {catError && (
                  <p role="alert" className="text-xs text-rose-600 font-medium">
                    {catError}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCatDrawerOpen(false)}
                    className="flex-1 py-2.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Save Product Category
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Add/Edit Product Subcategory Drawer */}
        {subDrawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Product Subcategory Form"
          >
            <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-base">
                    {editingSub ? 'Edit Product Subcategory' : 'Add Product Subcategory'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Level 2 Product Subcategory under a Product Category.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveSub} className="p-6 space-y-4 overflow-y-auto flex-1">
                <label className="block text-xs font-medium text-slate-700">
                  Parent Product Category *
                  <select
                    value={subParentId}
                    onChange={(e) => setSubParentId(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">Select Product Category...</option>
                    {sortedCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name.en} ({c.name.zh})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  English Name *
                  <input
                    type="text"
                    value={subEn}
                    onChange={(e) => setSubEn(e.target.value)}
                    placeholder="e.g. Matcha & Cold Brew"
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Chinese Name (中文)
                  <input
                    type="text"
                    value={subZh}
                    onChange={(e) => setSubZh(e.target.value)}
                    placeholder="e.g. 抹茶与冷萃"
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Khmer Name (ភាសាខ្មែរ)
                  <input
                    type="text"
                    value={subKm}
                    onChange={(e) => setSubKm(e.target.value)}
                    placeholder="e.g. តែបៃតង"
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Display Order *
                    <input
                      type="number"
                      min={1}
                      value={subOrder}
                      onChange={(e) => setSubOrder(Number(e.target.value))}
                      required
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Status
                    <select
                      value={subStatus}
                      onChange={(e) => setSubStatus(e.target.value as ActiveStatus)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-700">
                    Compatible Item Types *
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {CATALOG_ITEM_TYPES.map((type) => {
                      const checked = subTypes.includes(type);
                      return (
                        <label
                          key={type}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                            checked
                              ? 'border-orange-500 bg-orange-50 text-orange-800'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSubTypes((prev) =>
                                prev.includes(type)
                                  ? prev.filter((t) => t !== type)
                                  : [...prev, type]
                              )
                            }
                            className="accent-orange-500"
                          />
                          <span>{type}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {subError && (
                  <p role="alert" className="text-xs text-rose-600 font-medium">
                    {subError}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSubDrawerOpen(false)}
                    className="flex-1 py-2.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Save Subcategory
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Category Confirmation */}
        {confirmDeleteCat && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm delete product category"
          >
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
              <h3 className="font-display font-bold text-slate-900 text-base">
                Delete Product Category &ldquo;{confirmDeleteCat.name.en}&rdquo;?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                This removes the Product Category and its subcategories from Platform CMS. Existing merchant catalog items will be preserved and marked as Needs Review.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteCat(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteProductCategory(confirmDeleteCat.id);
                    setConfirmDeleteCat(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Subcategory Confirmation */}
        {confirmDeleteSub && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm delete product subcategory"
          >
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
              <h3 className="font-display font-bold text-slate-900 text-base">
                Delete Subcategory &ldquo;{confirmDeleteSub.name.en}&rdquo;?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Existing merchant catalog items referencing this subcategory will be preserved and marked as Needs Review.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteSub(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteProductSubcategory(confirmDeleteSub.id);
                    setConfirmDeleteSub(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: MENU CATEGORIES (INDEPENDENT STOREFRONT SECTIONS)
  // =========================================================================
  const filteredMenuCats = [...menuCategories]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .filter((c) => {
      const q = menuSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        c.name.en.toLowerCase().includes(q) ||
        c.name.zh.toLowerCase().includes(q) ||
        c.name.km.toLowerCase().includes(q);
      const matchStatus =
        menuStatusFilter === 'all' || c.status === menuStatusFilter;
      const matchType =
        menuTypeFilter === 'all' || c.compatibleItemTypes.includes(menuTypeFilter);
      return matchSearch && matchStatus && matchType;
    });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Menu Categories
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Storefront display sections (e.g. Main Dishes, Beverages, Desserts, Signature Items) for organizing merchant menus. Independent from Shop Categories and Product Categories.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddMenuCatDrawer}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Menu Category</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="Search EN, 中文, or ខ្មែរ..."
              aria-label="Search menu categories"
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'active', 'inactive'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setMenuStatusFilter(status)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                  menuStatusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'all' ? 'All Status' : status}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by compatible item type"
            value={menuTypeFilter}
            onChange={(e) => setMenuTypeFilter(e.target.value as 'all' | CatalogItemType)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
          >
            <option value="all">All Item Types</option>
            {CATALOG_ITEM_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          {filteredMenuCats.length} of {menuCategories.length} menu categories
        </span>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {filteredMenuCats.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Layers className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">
              No menu categories found
            </p>
            <p className="text-xs text-slate-500">
              Adjust filters or add a new public Menu Category.
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">English / 中文 / ខ្មែរ</th>
                <th className="px-4 py-3 font-semibold">Compatible Item Types</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMenuCats.map((cat, idx) => (
                <tr key={cat.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-slate-700 tabular-nums w-5">
                        {cat.displayOrder}
                      </span>
                      <div className="inline-flex border border-slate-200 rounded bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => reorderMenuCategory(cat.id, 'up')}
                          disabled={idx === 0}
                          aria-label={`Move ${cat.name.en} up`}
                          className="p-1 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => reorderMenuCategory(cat.id, 'down')}
                          disabled={idx === filteredMenuCats.length - 1}
                          aria-label={`Move ${cat.name.en} down`}
                          className="p-1 text-slate-500 hover:bg-slate-50 disabled:opacity-30 border-l border-slate-200 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{cat.name.en}</p>
                    <p className="text-slate-500 mt-0.5">
                      {cat.name.zh} · {cat.name.km}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {cat.compatibleItemTypes.join(' · ')}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={cat.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditMenuCatDrawer(cat)}
                        className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleMenuCategoryStatus(cat.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                      >
                        {cat.status === 'active' ? (
                          <>
                            <PauseCircle className="w-3 h-3 text-amber-600" />
                            <span>Deactivate</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Activate</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteMenuCat(cat)}
                        aria-label={`Delete ${cat.name.en}`}
                        className="p-1.5 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Menu Category Drawer */}
      {menuDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Category Form"
        >
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingMenuCat ? 'Edit Menu Category' : 'Add Menu Category'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Storefront menu display sections managed by Platform CMS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuDrawerOpen(false)}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMenuCat} className="p-6 space-y-4 overflow-y-auto flex-1">
              <label className="block text-xs font-medium text-slate-700">
                English Name *
                <input
                  type="text"
                  value={mcEn}
                  onChange={(e) => setMcEn(e.target.value)}
                  placeholder="e.g. Seasonal Specials"
                  required
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Chinese Name (中文)
                <input
                  type="text"
                  value={mcZh}
                  onChange={(e) => setMcZh(e.target.value)}
                  placeholder="e.g. 当季特选"
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Khmer Name (ភាសាខ្មែរ)
                <input
                  type="text"
                  value={mcKm}
                  onChange={(e) => setMcKm(e.target.value)}
                  placeholder="e.g. មុខម្ហូបពិសេសតាមរដូវ"
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-slate-700">
                  Display Order *
                  <input
                    type="number"
                    min={1}
                    value={mcOrder}
                    onChange={(e) => setMcOrder(Number(e.target.value))}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Status
                  <select
                    value={mcStatus}
                    onChange={(e) => setMcStatus(e.target.value as ActiveStatus)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-700">
                  Compatible Item Types *
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {CATALOG_ITEM_TYPES.map((type) => {
                    const checked = mcTypes.includes(type);
                    return (
                      <label
                        key={type}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                          checked
                            ? 'border-orange-500 bg-orange-50 text-orange-800'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setMcTypes((prev) =>
                              prev.includes(type)
                                ? prev.filter((t) => t !== type)
                                : [...prev, type]
                            )
                          }
                          className="accent-orange-500"
                        />
                        <span>{type}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {mcError && (
                <p role="alert" className="text-xs text-rose-600 font-medium">
                  {mcError}
                </p>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMenuDrawerOpen(false)}
                  className="flex-1 py-2.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Save Menu Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Menu Category Confirmation */}
      {confirmDeleteMenuCat && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete menu category"
        >
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display font-bold text-slate-900 text-base">
              Delete Menu Category &ldquo;{confirmDeleteMenuCat.name.en}&rdquo;?
            </h3>
            <p className="text-xs text-slate-600">
              It will be removed from Menu Categories while existing merchant items remain preserved.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteMenuCat(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteMenuCategory(confirmDeleteMenuCat.id);
                  setConfirmDeleteMenuCat(null);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
