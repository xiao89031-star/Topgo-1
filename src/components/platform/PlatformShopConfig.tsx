import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  Layers,
  PauseCircle,
  Plus,
  Search,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import {
  checkCategoryDeletionGuard,
  checkSubcategoryDeletionGuard,
} from '../../logic/topgoEngine';
import {
  ActiveStatus,
  FilterConfig,
  FilterGroup,
  FilterType,
  MerchantTag,
  PaymentMethod,
  ShopCategory,
  ShopSubcategory,
  SortingConfig,
} from '../../types/topgo';
import { CategoryIcon, CategoryVisual, StatusLabel } from '../shared/TopGoBrand';
import { CategoryVisualPicker } from './CategoryVisualPicker';

export const PlatformShopConfig: React.FC<{
  subSection:
    | 'config_categories'
    | 'config_subcategories'
    | 'config_filters'
    | 'config_tags'
    | 'config_payments'
    | 'config_sorting';
}> = ({ subSection }) => {
  const {
    state,
    saveCategory,
    toggleCategoryStatus,
    reorderCategory,
    deleteCategoryWithReassign,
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
    showToast,
  } = useTopGo();

  // --- Shop Categories & Shop Subcategories State ---
  const [shopCatTab, setShopCatTab] = useState<'categories' | 'subcategories'>(
    subSection === 'config_subcategories' ? 'subcategories' : 'categories'
  );
  const [catSearch, setCatSearch] = useState('');
  const [catStatusFilter, setCatStatusFilter] = useState<'all' | ActiveStatus>('all');
  const [catDrawerOpen, setCatDrawerOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ShopCategory | null>(null);
  const [catEn, setCatEn] = useState('');
  const [catZh, setCatZh] = useState('');
  const [catKm, setCatKm] = useState('');
  const [catIcon, setCatIcon] = useState('');
  const [catImageUrl, setCatImageUrl] = useState('');
  const [catOrder, setCatOrder] = useState(1);
  const [catStatus, setCatStatus] = useState<ActiveStatus>('active');
  const [catShowHome, setCatShowHome] = useState(true);
  const [catFormError, setCatFormError] = useState('');
  const [assocShopsCatId, setAssocShopsCatId] = useState<string | null>(null);
  const [deleteCatTarget, setDeleteCatTarget] = useState<ShopCategory | null>(null);
  const [reassignCatId, setReassignCatId] = useState('');

  // --- Shop Subcategories State ---
  const [subParentFilter, setSubParentFilter] = useState<string>('all');
  const [subStatusFilter, setSubStatusFilter] = useState<'all' | ActiveStatus>('all');
  const [subDrawerOpen, setSubDrawerOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<ShopSubcategory | null>(null);
  const [subParentId, setSubParentId] = useState(state.categories[0]?.id ?? 'cat_food');
  const [subEn, setSubEn] = useState('');
  const [subZh, setSubZh] = useState('');
  const [subKm, setSubKm] = useState('');
  const [subIcon, setSubIcon] = useState('');
  const [subImageUrl, setSubImageUrl] = useState('');
  const [subOrder, setSubOrder] = useState(1);
  const [subStatus, setSubStatus] = useState<ActiveStatus>('active');
  const [subError, setSubError] = useState('');
  const [deleteSubTarget, setDeleteSubTarget] = useState<ShopSubcategory | null>(null);
  const [reassignSubId, setReassignSubId] = useState('');

  // --- Tags State ---
  const [tagsTab, setTagsTab] = useState<'merchant' | 'review'>('merchant');
  const [tagDrawerOpen, setTagDrawerOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<MerchantTag | null>(null);
  const [tagEn, setTagEn] = useState('');
  const [tagZh, setTagZh] = useState('');
  const [tagKm, setTagKm] = useState('');
  const [tagGroup, setTagGroup] = useState<MerchantTag['categoryGroup']>('amenity');
  const [tagStatus, setTagStatus] = useState<ActiveStatus>('active');

  // --- Payment Methods State ---
  const [pmDrawerOpen, setPmDrawerOpen] = useState(false);
  const [editingPm, setEditingPm] = useState<PaymentMethod | null>(null);
  const [pmName, setPmName] = useState('');
  const [pmDesc, setPmDesc] = useState('');
  const [pmIcon, setPmIcon] = useState('QrCode');
  const [pmStatus, setPmStatus] = useState<ActiveStatus>('active');

  // --- Filters State ---
  const [fltDrawerOpen, setFltDrawerOpen] = useState(false);
  const [editingFlt, setEditingFlt] = useState<FilterConfig | null>(null);
  const [fltName, setFltName] = useState('');
  const [fltGroup, setFltGroup] = useState<FilterGroup>('price');
  const [fltType, setFltType] = useState<FilterType>('multiple_select');
  const [fltLocation, setFltLocation] =
    useState<FilterConfig['displayLocation']>('explore_drawer');
  const [fltStatus, setFltStatus] = useState<ActiveStatus>('active');

  // --- Sorting State ---
  const [editingSort, setEditingSort] = useState<SortingConfig | null>(null);

  const sortedCategories = useMemo(
    () =>
      [...state.categories]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .filter((c) => {
          if (catStatusFilter !== 'all' && c.status !== catStatusFilter) return false;
          if (catSearch.trim()) {
            const q = catSearch.toLowerCase();
            return (
              c.name.en.toLowerCase().includes(q) ||
              c.name.zh.toLowerCase().includes(q) ||
              c.name.km.toLowerCase().includes(q)
            );
          }
          return true;
        }),
    [state.categories, catSearch, catStatusFilter]
  );

  const sortedSubcategories = useMemo(
    () =>
      [...state.subcategories]
        .filter((s) => {
          if (subParentFilter !== 'all' && s.parentCategoryId !== subParentFilter) {
            return false;
          }
          if (subStatusFilter !== 'all' && s.status !== subStatusFilter) {
            return false;
          }
          return true;
        })
        .sort((a, b) =>
          a.parentCategoryId === b.parentCategoryId
            ? a.displayOrder - b.displayOrder
            : a.parentCategoryId.localeCompare(b.parentCategoryId)
        ),
    [state.subcategories, subParentFilter, subStatusFilter]
  );

  // Open Add/Edit Category Drawer (strictly no default icon or image when adding)
  const openCategoryDrawer = (cat?: ShopCategory) => {
    setCatFormError('');
    if (cat) {
      setEditingCat(cat);
      setCatEn(cat.name.en);
      setCatZh(cat.name.zh);
      setCatKm(cat.name.km);
      setCatIcon(cat.icon ?? '');
      setCatImageUrl(cat.imageUrl ?? '');
      setCatOrder(cat.displayOrder);
      setCatStatus(cat.status);
      setCatShowHome(cat.showOnHomepage);
    } else {
      setEditingCat(null);
      setCatEn('');
      setCatZh('');
      setCatKm('');
      setCatIcon('');
      setCatImageUrl('');
      setCatOrder(state.categories.length + 1);
      setCatStatus('active');
      setCatShowHome(true);
    }
    setCatDrawerOpen(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveCategory({
      id: editingCat?.id,
      icon: catIcon.trim() || undefined,
      imageUrl: catImageUrl.trim() || undefined,
      name: { en: catEn, zh: catZh, km: catKm },
      displayOrder: catOrder,
      status: catStatus,
      showOnHomepage: catShowHome,
      homepageOrder: editingCat?.homepageOrder ?? catOrder,
    });
    if (!res.ok) {
      setCatFormError(res.error ?? 'Could not save category.');
      return;
    }
    setCatDrawerOpen(false);
    showToast(
      editingCat
        ? `Category "${catEn}" updated across all systems.`
        : `Category "${catEn}" created and synced to User Side & Merchant CMS.`
    );
  };

  // Open Add/Edit Subcategory Drawer (strictly no default icon or image when adding)
  const openSubDrawer = (sub?: ShopSubcategory) => {
    setSubError('');
    if (sub) {
      setEditingSub(sub);
      setSubParentId(sub.parentCategoryId);
      setSubEn(sub.name.en);
      setSubZh(sub.name.zh);
      setSubKm(sub.name.km);
      setSubIcon(sub.icon ?? '');
      setSubImageUrl(sub.imageUrl ?? '');
      setSubOrder(sub.displayOrder);
      setSubStatus(sub.status);
    } else {
      setEditingSub(null);
      setSubParentId(
        subParentFilter !== 'all' ? subParentFilter : state.categories[0]?.id ?? 'cat_food'
      );
      setSubEn('');
      setSubZh('');
      setSubKm('');
      setSubIcon('');
      setSubImageUrl('');
      setSubOrder(state.subcategories.length + 1);
      setSubStatus('active');
    }
    setSubDrawerOpen(true);
  };

  const handleSaveSub = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveSubcategory({
      id: editingSub?.id,
      parentCategoryId: subParentId,
      name: { en: subEn, zh: subZh, km: subKm },
      icon: subIcon.trim() || undefined,
      imageUrl: subImageUrl.trim() || undefined,
      displayOrder: subOrder,
      status: subStatus,
    });
    if (!res.ok) {
      setSubError(res.error ?? 'Could not save subcategory.');
      return;
    }
    setSubDrawerOpen(false);
    showToast(editingSub ? `Subcategory "${subEn}" updated.` : `Subcategory "${subEn}" added.`);
  };

  // ===================== 1. SHOP CATEGORIES (WITH SHOP SUBCATEGORIES) =====================
  if (subSection === 'config_categories' || subSection === 'config_subcategories') {
    const catDeleteGuard = deleteCatTarget
      ? checkCategoryDeletionGuard(
          deleteCatTarget.id,
          state.merchants,
          state.subcategories
        )
      : null;

    const totalCategories = state.categories.length;
    const activeCategoryCount = state.categories.filter((c) => c.status === 'active').length;
    const inactiveCategoryCount = totalCategories - activeCategoryCount;
    const activeCatPct =
      totalCategories > 0 ? Math.round((activeCategoryCount / totalCategories) * 100) : 0;

    const subGuard = deleteSubTarget
      ? checkSubcategoryDeletionGuard(deleteSubTarget.id, state.merchants)
      : null;

    const scopedSubcategories =
      subParentFilter === 'all'
        ? state.subcategories
        : state.subcategories.filter((s) => s.parentCategoryId === subParentFilter);
    const totalSubcategories = scopedSubcategories.length;
    const activeSubCount = scopedSubcategories.filter((s) => s.status === 'active').length;
    const inactiveSubCount = totalSubcategories - activeSubCount;
    const activeSubPct =
      totalSubcategories > 0 ? Math.round((activeSubCount / totalSubcategories) * 100) : 0;

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Shop Categories
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Classify shops and merchants across User App discovery, shop filters, and Merchant Shop Profiles. Independent from Product Categories.
            </p>
          </div>
          {shopCatTab === 'categories' ? (
            <button
              type="button"
              onClick={() => openCategoryDrawer()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg transition-colors self-start whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Shop Category</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openSubDrawer()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg transition-colors self-start whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Shop Subcategory</span>
            </button>
          )}
        </div>

        {/* Integrated Shop Categories / Shop Subcategories Switcher */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl">
          <button
            type="button"
            onClick={() => setShopCatTab('categories')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              shopCatTab === 'categories'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Shop Categories ({state.categories.length})
          </button>
          <button
            type="button"
            onClick={() => setShopCatTab('subcategories')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              shopCatTab === 'subcategories'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Shop Subcategories ({state.subcategories.length})
          </button>
        </div>

        {shopCatTab === 'categories' ? (
          <>
            {/* Shop Categories Summary KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => setCatStatusFilter('all')}
                className={`text-left bg-white rounded-xl border p-4 transition-colors cursor-pointer ${
                  catStatusFilter === 'all'
                    ? 'border-orange-400 ring-1 ring-orange-200'
                    : 'border-slate-200 hover:border-orange-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">Total Shop Categories</span>
                  <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                    <Layers className="w-4 h-4 text-orange-600" />
                  </div>
                </div>
                <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
                  {totalCategories}
                </p>
                <p className="text-xs text-slate-500 mt-1">All shop classification types</p>
              </button>

          <button
            type="button"
            onClick={() => setCatStatusFilter('active')}
            className={`text-left bg-white rounded-xl border p-4 transition-colors cursor-pointer ${
              catStatusFilter === 'active'
                ? 'border-emerald-400 ring-1 ring-emerald-200'
                : 'border-slate-200 hover:border-emerald-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Active</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
            <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
              {activeCategoryCount}
            </p>
            <p className="text-xs text-emerald-700 mt-1 tabular-nums">
              {activeCatPct}% live across TopGo
            </p>
          </button>

          <button
            type="button"
            onClick={() => setCatStatusFilter('inactive')}
            className={`text-left bg-white rounded-xl border p-4 transition-colors cursor-pointer ${
              catStatusFilter === 'inactive'
                ? 'border-rose-400 ring-1 ring-rose-200'
                : 'border-slate-200 hover:border-rose-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Inactive</span>
              <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center">
                <PauseCircle className="w-4 h-4 text-rose-600" />
              </div>
            </div>
            <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
              {inactiveCategoryCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">Hidden from User Side</p>
          </button>
        </div>

        {/* Search & Status Filter Bar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
              placeholder="Search by EN / 中文 / Khmer name..."
              aria-label="Search categories"
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <select
            aria-label="Filter categories by status"
            value={catStatusFilter}
            onChange={(e) => setCatStatusFilter(e.target.value as 'all' | ActiveStatus)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        {/* Categories Data Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Icon / Image</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">English Name</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Chinese Name</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Khmer Name</th>
                  <th className="px-4 py-3 font-semibold text-center whitespace-nowrap">Order</th>
                  <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Shops</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedCategories.map((cat, idx) => {
                  const shopCount = state.merchants.filter(
                    (m) => m.mainCategoryId === cat.id
                  ).length;
                  return (
                    <tr key={cat.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div
                          className={`w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center shrink-0 ${
                            cat.imageUrl
                              ? 'bg-slate-100 border border-slate-200'
                              : cat.icon
                              ? 'bg-orange-50 text-orange-600'
                              : 'bg-slate-50 border border-dashed border-slate-200 text-slate-400'
                          }`}
                        >
                          <CategoryVisual
                            icon={cat.icon}
                            imageUrl={cat.imageUrl}
                            alt={cat.name.en}
                            iconClassName="w-4 h-4"
                            emptyFallback={
                              <span className="text-[10px] font-medium">—</span>
                            }
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                        {cat.name.en || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {cat.name.zh || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {cat.name.km || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1 tabular-nums">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => reorderCategory(cat.id, 'up')}
                            aria-label={`Move ${cat.name.en} up`}
                            className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-5 text-center font-mono">{cat.displayOrder}</span>
                          <button
                            type="button"
                            disabled={idx === sortedCategories.length - 1}
                            onClick={() => reorderCategory(cat.id, 'down')}
                            aria-label={`Move ${cat.name.en} down`}
                            className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <button
                          type="button"
                          onClick={() => setAssocShopsCatId(cat.id)}
                          className="inline-flex items-center gap-1 font-semibold text-orange-600 hover:underline cursor-pointer"
                        >
                          <Store className="w-3.5 h-3.5" />
                          <span>{shopCount}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={cat.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openCategoryDrawer(cat)}
                            aria-label={`Edit ${cat.name.en}`}
                            className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              toggleCategoryStatus(cat.id);
                              showToast(
                                `${cat.name.en} ${
                                  cat.status === 'active' ? 'deactivated' : 'activated'
                                }.`
                              );
                            }}
                            className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
                          >
                            {cat.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteCatTarget(cat);
                              const fallback = state.categories.find((c) => c.id !== cat.id);
                              setReassignCatId(fallback?.id ?? '');
                            }}
                            aria-label={`Delete ${cat.name.en}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add/Edit Shop Category Right-Side Drawer */}
        {catDrawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={editingCat ? 'Edit Shop Category' : 'Add Shop Category'}
          >
            <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingCat ? 'Edit Shop Category' : 'Add Shop Category'}
                </h2>
                <button
                  type="button"
                  onClick={() => setCatDrawerOpen(false)}
                  aria-label="Close category drawer"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={handleSaveCategory}
                className="p-6 flex-1 overflow-y-auto space-y-4"
              >
                {catFormError && (
                  <p className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-lg font-medium">
                    {catFormError}
                  </p>
                )}
                <label className="block text-xs font-medium text-slate-700">
                  English Name *
                  <input
                    type="text"
                    value={catEn}
                    onChange={(e) => setCatEn(e.target.value)}
                    required
                    placeholder="e.g. Wellness & Yoga"
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Chinese Name (中文)
                  <input
                    type="text"
                    value={catZh}
                    onChange={(e) => setCatZh(e.target.value)}
                    placeholder="e.g. 健康瑜伽"
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Khmer Name (ខ្មែរ)
                  <input
                    type="text"
                    value={catKm}
                    onChange={(e) => setCatKm(e.target.value)}
                    placeholder="e.g. សុខភាព និងយូហ្គា"
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </label>
                <CategoryVisualPicker
                  label="Shop Category Icon or Image"
                  icon={catIcon}
                  imageUrl={catImageUrl}
                  onChange={({ icon, imageUrl }) => {
                    setCatIcon(icon);
                    setCatImageUrl(imageUrl);
                  }}
                />
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Display Order
                    <input
                      type="number"
                      min={1}
                      value={catOrder}
                      onChange={(e) => setCatOrder(Number(e.target.value))}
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
                <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200 cursor-pointer">
                  <span className="text-xs font-medium text-slate-700">
                    Show in Homepage Main Grid
                  </span>
                  <input
                    type="checkbox"
                    checked={catShowHome}
                    onChange={(e) => setCatShowHome(e.target.checked)}
                    className="w-4 h-4 accent-orange-500"
                  />
                </label>
                <div className="pt-4 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCatDrawerOpen(false)}
                    className="flex-1 py-2.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Save Shop Category
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Associated Shops Modal */}
        {assocShopsCatId && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Associated Shops"
          >
            <div className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  Associated Shops —{' '}
                  {state.categories.find((c) => c.id === assocShopsCatId)?.name.en}
                </h2>
                <button
                  type="button"
                  onClick={() => setAssocShopsCatId(null)}
                  aria-label="Close associated shops"
                  className="p-1 rounded hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-2.5 max-h-80 overflow-y-auto">
                {state.merchants.filter((m) => m.mainCategoryId === assocShopsCatId)
                  .length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No merchants currently assigned to this category.
                  </p>
                ) : (
                  state.merchants
                    .filter((m) => m.mainCategoryId === assocShopsCatId)
                    .map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{m.name}</p>
                          <p className="text-slate-500">
                            {m.district}, {m.city}
                          </p>
                        </div>
                        <StatusLabel status={m.status} />
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Delete Category with Migration Guard Modal */}
        {deleteCatTarget && catDeleteGuard && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Delete Category Guard"
          >
            <div className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-slate-900 text-base">
                Delete Category: {deleteCatTarget.name.en}
              </h2>
              {!catDeleteGuard.canDeleteDirectly ? (
                <div className="space-y-3 text-xs text-slate-700">
                  <p className="bg-amber-50 text-amber-800 p-3 rounded-lg font-medium">
                    Protected Category: {catDeleteGuard.linkedMerchantCount} merchants and{' '}
                    {catDeleteGuard.linkedSubcategoryCount} subcategories are linked to{' '}
                    <span className="font-semibold">{deleteCatTarget.name.en}</span>. Select a
                    target category to migrate them before deletion.
                  </p>
                  <label className="block font-medium text-slate-700">
                    Reassign Linked Records To
                    <select
                      value={reassignCatId}
                      onChange={(e) => setReassignCatId(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      {state.categories
                        .filter((c) => c.id !== deleteCatTarget.id)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name.en}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  No merchants or subcategories reference this category. Safe to remove.
                </p>
              )}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteCatTarget(null)}
                  className="flex-1 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = deleteCategoryWithReassign(
                      deleteCatTarget.id,
                      catDeleteGuard.canDeleteDirectly ? undefined : reassignCatId
                    );
                    if (res.ok) {
                      setDeleteCatTarget(null);
                      showToast(`Deleted "${deleteCatTarget.name.en}" safely.`);
                    }
                  }}
                  className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  {catDeleteGuard.canDeleteDirectly
                    ? 'Delete Category'
                    : 'Reassign & Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
          </>
        ) : (
          <>
        {/* Shop Subcategories Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setSubStatusFilter('all')}
            className={`text-left bg-white rounded-xl border p-4 transition-colors cursor-pointer ${
              subStatusFilter === 'all'
                ? 'border-orange-400 ring-1 ring-orange-200'
                : 'border-slate-200 hover:border-orange-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Total Shop Subcategories</span>
              <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                <Layers className="w-4 h-4 text-orange-600" />
              </div>
            </div>
            <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
              {totalSubcategories}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {subParentFilter === 'all'
                ? 'Across all parent categories'
                : `Under ${
                    state.categories.find((c) => c.id === subParentFilter)?.name.en ??
                    'selected category'
                  }`}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSubStatusFilter('active')}
            className={`text-left bg-white rounded-xl border p-4 transition-colors cursor-pointer ${
              subStatusFilter === 'active'
                ? 'border-emerald-400 ring-1 ring-emerald-200'
                : 'border-slate-200 hover:border-emerald-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Active</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
            <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
              {activeSubCount}
            </p>
            <p className="text-xs text-emerald-700 mt-1 tabular-nums">
              {activeSubPct}% available for selection
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSubStatusFilter('inactive')}
            className={`text-left bg-white rounded-xl border p-4 transition-colors cursor-pointer ${
              subStatusFilter === 'inactive'
                ? 'border-rose-400 ring-1 ring-rose-200'
                : 'border-slate-200 hover:border-rose-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Inactive</span>
              <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center">
                <PauseCircle className="w-4 h-4 text-rose-600" />
              </div>
            </div>
            <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
              {inactiveSubCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">Hidden from User Side</p>
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
          <label className="text-xs font-medium text-slate-600 flex items-center gap-2">
            <span>Parent Shop Category:</span>
            <select
              aria-label="Filter subcategories by parent shop category"
              value={subParentFilter}
              onChange={(e) => setSubParentFilter(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white font-medium"
            >
              <option value="all">All Shop Categories</option>
              {state.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name.en}
                </option>
              ))}
            </select>
          </label>
          <select
            aria-label="Filter subcategories by status"
            value={subStatusFilter}
            onChange={(e) => setSubStatusFilter(e.target.value as 'all' | ActiveStatus)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Icon / Image</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">English Name</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Chinese Name</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Khmer Name</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Parent Shop Category</th>
                  <th className="px-4 py-3 font-semibold text-center whitespace-nowrap">Order</th>
                  <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Merchants</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedSubcategories.map((sub) => {
                  const parent = state.categories.find((c) => c.id === sub.parentCategoryId);
                  const linkedCount = state.merchants.filter((m) =>
                    m.subcategoryIds.includes(sub.id)
                  ).length;
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div
                          className={`w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center shrink-0 ${
                            sub.imageUrl
                              ? 'bg-slate-100 border border-slate-200'
                              : sub.icon
                              ? 'bg-orange-50 text-orange-600'
                              : 'bg-slate-50 border border-dashed border-slate-200 text-slate-400'
                          }`}
                        >
                          <CategoryVisual
                            icon={sub.icon}
                            imageUrl={sub.imageUrl}
                            alt={sub.name.en}
                            iconClassName="w-4 h-4"
                            emptyFallback={
                              <span className="text-[10px] font-medium">—</span>
                            }
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                        {sub.name.en || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {sub.name.zh || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {sub.name.km || '—'}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700 whitespace-nowrap">
                        {parent?.name.en ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1 tabular-nums">
                          <button
                            type="button"
                            onClick={() => reorderSubcategory(sub.id, 'up')}
                            aria-label={`Move ${sub.name.en} up`}
                            className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-4 text-center font-mono">{sub.displayOrder}</span>
                          <button
                            type="button"
                            onClick={() => reorderSubcategory(sub.id, 'down')}
                            aria-label={`Move ${sub.name.en} down`}
                            className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {linkedCount}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={sub.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openSubDrawer(sub)}
                            aria-label={`Edit ${sub.name.en}`}
                            className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSubcategoryStatus(sub.id)}
                            className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
                          >
                            {sub.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteSubTarget(sub);
                              const sibling = state.subcategories.find(
                                (s) =>
                                  s.parentCategoryId === sub.parentCategoryId && s.id !== sub.id
                              );
                              setReassignSubId(sibling?.id ?? '');
                            }}
                            aria-label={`Delete ${sub.name.en}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add/Edit Subcategory Drawer */}
        {subDrawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={editingSub ? 'Edit Subcategory' : 'Add Subcategory'}
          >
            <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingSub ? 'Edit Shop Subcategory' : 'Add Shop Subcategory'}
                </h2>
                <button
                  type="button"
                  onClick={() => setSubDrawerOpen(false)}
                  aria-label="Close subcategory drawer"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={handleSaveSub}
                className="p-6 flex-1 overflow-y-auto space-y-4"
              >
                {subError && (
                  <p className="text-xs font-medium text-rose-700 bg-rose-50 px-3 py-2 rounded-lg">
                    {subError}
                  </p>
                )}
                <label className="block text-xs font-medium text-slate-700">
                  Parent Shop Category *
                  <select
                    value={subParentId}
                    onChange={(e) => setSubParentId(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {state.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name.en}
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
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Khmer Name (ខ្មែរ)
                  <input
                    type="text"
                    value={subKm}
                    onChange={(e) => setSubKm(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <CategoryVisualPicker
                  label="Subcategory Icon or Image"
                  icon={subIcon}
                  imageUrl={subImageUrl}
                  onChange={({ icon, imageUrl }) => {
                    setSubIcon(icon);
                    setSubImageUrl(imageUrl);
                  }}
                />
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Display Order
                    <input
                      type="number"
                      min={1}
                      value={subOrder}
                      onChange={(e) => setSubOrder(Number(e.target.value))}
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
                <div className="pt-2 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSubDrawerOpen(false)}
                    className="flex-1 py-2.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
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

        {/* Delete Subcategory Guard Modal */}
        {deleteSubTarget && subGuard && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Delete Subcategory Guard"
          >
            <div className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-slate-900 text-base">
                Delete Subcategory: {deleteSubTarget.name.en}
              </h2>
              {!subGuard.canDeleteDirectly ? (
                <div className="space-y-3 text-xs">
                  <p className="bg-amber-50 text-amber-800 p-3 rounded-lg font-medium">
                    Linked to {subGuard.linkedMerchantCount} merchant(s). Reassign them to
                    another sibling subcategory before deletion.
                  </p>
                  <select
                    value={reassignSubId}
                    onChange={(e) => setReassignSubId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {state.subcategories
                      .filter(
                        (s) =>
                          s.parentCategoryId === deleteSubTarget.parentCategoryId &&
                          s.id !== deleteSubTarget.id
                      )
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name.en}
                        </option>
                      ))}
                  </select>
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  No merchants are linked to this subcategory. Safe to delete.
                </p>
              )}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteSubTarget(null)}
                  className="flex-1 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = deleteSubcategoryWithReassign(
                      deleteSubTarget.id,
                      subGuard.canDeleteDirectly ? undefined : reassignSubId
                    );
                    if (res.ok) {
                      setDeleteSubTarget(null);
                      showToast(`Subcategory "${deleteSubTarget.name.en}" deleted.`);
                    } else {
                      showToast(res.error ?? 'Reassignment required.');
                    }
                  }}
                  className="flex-1 py-2 bg-rose-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}
          </>
        )}
      </div>
    );
  }

  // ===================== 3. FILTER MANAGEMENT =====================
  if (subSection === 'config_filters') {
    const sortedFilters = [...state.filters].sort(
      (a, b) => a.displayOrder - b.displayOrder
    );

    const openFilterDrawer = (flt?: FilterConfig) => {
      if (flt) {
        setEditingFlt(flt);
        setFltName(flt.name);
        setFltGroup(flt.group);
        setFltType(flt.type);
        setFltLocation(flt.displayLocation);
        setFltStatus(flt.status);
      } else {
        setEditingFlt(null);
        setFltName('');
        setFltGroup('price');
        setFltType('multiple_select');
        setFltLocation('explore_drawer');
        setFltStatus('active');
      }
      setFltDrawerOpen(true);
    };

    const resolveOptionSummary = (flt: FilterConfig): string => {
      if (flt.group === 'category') {
        const cats = state.categories.filter((c) => c.status === 'active');
        return `Refs ${cats.length} Shop Categories (${cats
          .slice(0, 4)
          .map((c) => c.name.en)
          .join(', ')}...)`;
      }
      if (flt.referencedEntity === 'payment_methods') {
        const linked = state.paymentMethods.filter(
          (pm) => pm.status === 'active' && flt.referencedIds?.includes(pm.id)
        );
        return `Refs Payment IDs (${linked.map((p) => p.name).join(', ')})`;
      }
      if (flt.referencedEntity === 'review_tags') {
        const linked = state.reviewTags.filter(
          (rt) => rt.status === 'approved' && flt.referencedIds?.includes(rt.id)
        );
        return `Refs Review Tag IDs (${linked.map((t) => t.keyword).join(', ')})`;
      }
      if (flt.group === 'merchant_tags') {
        const linked = state.merchantTags.filter((mt) => mt.status === 'active');
        return `Refs Merchant Tags (${linked.slice(0, 4).map((t) => t.name.en).join(', ')})`;
      }
      return flt.options?.map((o) => o.label).join(', ') ?? 'Configured';
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Search &amp; Filter Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Enable, disable, add, and reorder search filters (Business Category, Distance, Price Range, Open Status, Tags). Active changes sync live to User App Explore &amp; Nearby.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openFilterDrawer()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Filter</span>
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Filter Name</th>
                  <th className="px-4 py-3 font-semibold">Group</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Options / ID References</th>
                  <th className="px-4 py-3 font-semibold">Display Location</th>
                  <th className="px-4 py-3 font-semibold text-center">Order</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedFilters.map((flt) => (
                  <tr key={flt.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{flt.name}</td>
                    <td className="px-4 py-3 text-slate-600 capitalize">
                      {flt.group.replace('_', ' ')}
                    </td>
                    <td className="px-4 py-3 text-slate-600 capitalize">
                      {flt.type.replace('_', ' ')}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                      {resolveOptionSummary(flt)}
                    </td>
                    <td className="px-4 py-3 text-slate-600 capitalize">
                      {flt.displayLocation.replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1 tabular-nums">
                        <button
                          type="button"
                          onClick={() => reorderFilter(flt.id, 'up')}
                          aria-label={`Move ${flt.name} up`}
                          className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono">{flt.displayOrder}</span>
                        <button
                          type="button"
                          onClick={() => reorderFilter(flt.id, 'down')}
                          aria-label={`Move ${flt.name} down`}
                          className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={flt.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openFilterDrawer(flt)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFilterStatus(flt.id)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          {flt.status === 'active' ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {fltDrawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Filter Configuration"
          >
            <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingFlt ? 'Edit Filter' : 'Add Filter'}
                </h2>
                <button
                  type="button"
                  onClick={() => setFltDrawerOpen(false)}
                  aria-label="Close filter drawer"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveFilterConfig({
                    id: editingFlt?.id,
                    name: fltName.trim() || 'Custom Filter',
                    group: fltGroup,
                    type: fltType,
                    displayLocation: fltLocation,
                    displayOrder: editingFlt?.displayOrder ?? state.filters.length + 1,
                    status: fltStatus,
                    options: editingFlt?.options,
                    referencedEntity:
                      fltGroup === 'payment_methods'
                        ? 'payment_methods'
                        : fltGroup === 'reviewer_tags'
                        ? 'review_tags'
                        : fltGroup === 'category'
                        ? 'shop_categories'
                        : fltGroup === 'merchant_tags'
                        ? 'merchant_tags'
                        : undefined,
                    referencedIds:
                      fltGroup === 'payment_methods'
                        ? state.paymentMethods.map((p) => p.id)
                        : fltGroup === 'reviewer_tags'
                        ? state.reviewTags.map((r) => r.id)
                        : fltGroup === 'category'
                        ? state.categories.map((c) => c.id)
                        : fltGroup === 'merchant_tags'
                        ? state.merchantTags.map((t) => t.id)
                        : undefined,
                  });
                  setFltDrawerOpen(false);
                  showToast('Search filter configuration saved & synced to User App.');
                }}
                className="p-6 space-y-4"
              >
                <label className="block text-xs font-medium text-slate-700">
                  Filter Name *
                  <input
                    type="text"
                    value={fltName}
                    onChange={(e) => setFltName(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Filter Group
                  <select
                    value={fltGroup}
                    onChange={(e) => setFltGroup(e.target.value as FilterGroup)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="category">Business Category</option>
                    <option value="price">Price Range</option>
                    <option value="distance">Distance</option>
                    <option value="availability">Open Status &amp; Availability</option>
                    <option value="reviewer_tags">Tags &amp; Reviewer Highlights</option>
                    <option value="merchant_tags">Merchant Amenity Tags</option>
                    <option value="payment_methods">Payment Methods</option>
                    <option value="rating">Minimum Rating</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Filter Type
                  <select
                    value={fltType}
                    onChange={(e) => setFltType(e.target.value as FilterType)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="single_select">Single Select</option>
                    <option value="multiple_select">Multiple Select</option>
                    <option value="slider">Slider</option>
                    <option value="toggle">Toggle</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Display Location
                  <select
                    value={fltLocation}
                    onChange={(e) =>
                      setFltLocation(e.target.value as FilterConfig['displayLocation'])
                    }
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="explore_drawer">Explore Filter Drawer</option>
                    <option value="explore_quick_bar">Explore Quick Bar</option>
                    <option value="both">Both Drawer & Quick Bar</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Status
                  <select
                    value={fltStatus}
                    onChange={(e) => setFltStatus(e.target.value as ActiveStatus)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Save Filter
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===================== 4. TAGS MANAGEMENT =====================
  if (subSection === 'config_tags') {
    const openTagDrawer = (tag?: MerchantTag) => {
      if (tag) {
        setEditingTag(tag);
        setTagEn(tag.name.en);
        setTagZh(tag.name.zh);
        setTagKm(tag.name.km);
        setTagGroup(tag.categoryGroup);
        setTagStatus(tag.status);
      } else {
        setEditingTag(null);
        setTagEn('');
        setTagZh('');
        setTagKm('');
        setTagGroup('amenity');
        setTagStatus('active');
      }
      setTagDrawerOpen(true);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Tags Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Strict separation between Admin-defined Merchant Tags and real customer Review Tags
            </p>
          </div>
          {tagsTab === 'merchant' && (
            <button
              type="button"
              onClick={() => openTagDrawer()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Merchant Tag</span>
            </button>
          )}
        </div>

        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg">
          <button
            type="button"
            onClick={() => setTagsTab('merchant')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              tagsTab === 'merchant' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Merchant Tags ({state.merchantTags.length})
          </button>
          <button
            type="button"
            onClick={() => setTagsTab('review')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              tagsTab === 'review' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Review Tags ({state.reviewTags.length})
          </button>
        </div>

        {tagsTab === 'merchant' ? (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Tag ID</th>
                  <th className="px-4 py-3 font-semibold">English</th>
                  <th className="px-4 py-3 font-semibold">Chinese</th>
                  <th className="px-4 py-3 font-semibold">Khmer</th>
                  <th className="px-4 py-3 font-semibold">Group</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.merchantTags.map((tag) => (
                  <tr key={tag.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-slate-500">{tag.id}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{tag.name.en}</td>
                    <td className="px-4 py-3 text-slate-700">{tag.name.zh}</td>
                    <td className="px-4 py-3 text-slate-700">{tag.name.km}</td>
                    <td className="px-4 py-3 capitalize text-slate-600">{tag.categoryGroup}</td>
                    <td className="px-4 py-3">
                      <StatusLabel status={tag.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openTagDrawer(tag)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleMerchantTagStatus(tag.id);
                            showToast(`Merchant tag "${tag.name.en}" status updated.`);
                          }}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          {tag.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              Minimum public display threshold per shop:{' '}
              <strong className="text-slate-900 tabular-nums">
                {state.recommendationSettings.minReviewTagThreshold} verified mentions
              </strong>{' '}
              (configurable in Homepage Management → Recommendation Settings).
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Keyword</th>
                  <th className="px-4 py-3 font-semibold">Language</th>
                  <th className="px-4 py-3 font-semibold text-right">Mention Count</th>
                  <th className="px-4 py-3 font-semibold">Sentiment</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.reviewTags.map((rt) => (
                  <tr key={rt.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{rt.keyword}</td>
                    <td className="px-4 py-3 uppercase text-slate-600">{rt.language}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {rt.mentionCount}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={rt.sentiment} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={rt.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {rt.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateReviewTagStatus(rt.id, 'approved');
                              showToast(`Review Tag "${rt.keyword}" approved.`);
                            }}
                            className="px-2.5 py-1 rounded bg-orange-500 text-white font-medium cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {rt.status !== 'disabled' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateReviewTagStatus(rt.id, 'disabled');
                              showToast(`Review Tag "${rt.keyword}" disabled.`);
                            }}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                          >
                            Disable
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tagDrawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Merchant Tag Form"
          >
            <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingTag ? 'Edit Merchant Tag' : 'Add Merchant Tag'}
                </h2>
                <button
                  type="button"
                  onClick={() => setTagDrawerOpen(false)}
                  aria-label="Close tag drawer"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveMerchantTag({
                    id: editingTag?.id,
                    name: { en: tagEn, zh: tagZh, km: tagKm },
                    categoryGroup: tagGroup,
                    displayOrder: editingTag?.displayOrder ?? state.merchantTags.length + 1,
                    status: tagStatus,
                  });
                  setTagDrawerOpen(false);
                  showToast('Merchant Tag saved.');
                }}
                className="p-6 space-y-4"
              >
                <label className="block text-xs font-medium text-slate-700">
                  English Label *
                  <input
                    type="text"
                    value={tagEn}
                    onChange={(e) => setTagEn(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Chinese Label
                  <input
                    type="text"
                    value={tagZh}
                    onChange={(e) => setTagZh(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Khmer Label
                  <input
                    type="text"
                    value={tagKm}
                    onChange={(e) => setTagKm(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Group
                    <select
                      value={tagGroup}
                      onChange={(e) =>
                        setTagGroup(e.target.value as MerchantTag['categoryGroup'])
                      }
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="amenity">Amenity</option>
                      <option value="atmosphere">Atmosphere</option>
                      <option value="service">Service</option>
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Status
                    <select
                      value={tagStatus}
                      onChange={(e) => setTagStatus(e.target.value as ActiveStatus)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Save Merchant Tag
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===================== 5. PAYMENT METHODS =====================
  if (subSection === 'config_payments') {
    const sortedPms = [...state.paymentMethods].sort(
      (a, b) => a.displayOrder - b.displayOrder
    );

    const openPmDrawer = (pm?: PaymentMethod) => {
      if (pm) {
        setEditingPm(pm);
        setPmName(pm.name);
        setPmDesc(pm.description);
        setPmIcon(pm.icon);
        setPmStatus(pm.status);
      } else {
        setEditingPm(null);
        setPmName('');
        setPmDesc('');
        setPmIcon('QrCode');
        setPmStatus('active');
      }
      setPmDrawerOpen(true);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Payment Methods
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Merchants can only select active payment methods. User Explore filters reference these stable IDs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openPmDrawer()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Payment Method</span>
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Payment ID</th>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold text-center">Order</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedPms.map((pm) => (
                <tr key={pm.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-slate-500">{pm.id}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 font-semibold text-slate-900">
                      <CategoryIcon name={pm.icon} className="w-4 h-4 text-orange-600" />
                      <span>{pm.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{pm.description}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1 tabular-nums">
                      <button
                        type="button"
                        onClick={() => reorderPaymentMethod(pm.id, 'up')}
                        aria-label={`Move ${pm.name} up`}
                        className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono">{pm.displayOrder}</span>
                      <button
                        type="button"
                        onClick={() => reorderPaymentMethod(pm.id, 'down')}
                        aria-label={`Move ${pm.name} down`}
                        className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={pm.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openPmDrawer(pm)}
                        className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          togglePaymentMethodStatus(pm.id);
                          showToast(`${pm.name} status updated.`);
                        }}
                        className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                      >
                        {pm.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pmDrawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Payment Method Form"
          >
            <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingPm ? 'Edit Payment Method' : 'Add Payment Method'}
                </h2>
                <button
                  type="button"
                  onClick={() => setPmDrawerOpen(false)}
                  aria-label="Close payment drawer"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  savePaymentMethod({
                    id: editingPm?.id,
                    name: pmName.trim(),
                    description: pmDesc.trim(),
                    icon: pmIcon,
                    displayOrder: editingPm?.displayOrder ?? state.paymentMethods.length + 1,
                    status: pmStatus,
                  });
                  setPmDrawerOpen(false);
                  showToast('Payment method saved.');
                }}
                className="p-6 space-y-4"
              >
                <label className="block text-xs font-medium text-slate-700">
                  Name *
                  <input
                    type="text"
                    value={pmName}
                    onChange={(e) => setPmName(e.target.value)}
                    required
                    placeholder="e.g. Wing Pay"
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Description
                  <input
                    type="text"
                    value={pmDesc}
                    onChange={(e) => setPmDesc(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Icon
                  <select
                    value={pmIcon}
                    onChange={(e) => setPmIcon(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Smartphone">Smartphone</option>
                    <option value="QrCode">QR Code</option>
                    <option value="Banknote">Cash / Banknote</option>
                    <option value="CreditCard">Credit Card</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Status
                  <select
                    value={pmStatus}
                    onChange={(e) => setPmStatus(e.target.value as ActiveStatus)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Save Payment Method
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===================== 6. SORTING MANAGEMENT =====================
  const sortedOpts = [...state.sortingOptions].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Sorting Management
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Controls the sorting options and order displayed on User Side Explore
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Display Name (EN / 中文 / ខ្មែរ)</th>
              <th className="px-4 py-3 font-semibold">Sort Key</th>
              <th className="px-4 py-3 font-semibold">Direction</th>
              <th className="px-4 py-3 font-semibold text-center">Order</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedOpts.map((opt) => (
              <tr key={opt.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{opt.displayName.en}</p>
                  <p className="text-slate-500">
                    {opt.displayName.zh} · {opt.displayName.km}
                  </p>
                </td>
                <td className="px-4 py-3 font-mono text-slate-600">{opt.sortKey}</td>
                <td className="px-4 py-3 uppercase font-mono text-slate-600">
                  {opt.direction}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-center gap-1 tabular-nums">
                    <button
                      type="button"
                      onClick={() => reorderSorting(opt.id, 'up')}
                      aria-label={`Move ${opt.displayName.en} up`}
                      className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono">{opt.displayOrder}</span>
                    <button
                      type="button"
                      onClick={() => reorderSorting(opt.id, 'down')}
                      aria-label={`Move ${opt.displayName.en} down`}
                      className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusLabel status={opt.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingSort(opt)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSortingStatus(opt.id)}
                      className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                    >
                      {opt.status === 'active' ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingSort && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Sorting Option"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveSortingConfig(editingSort);
              setEditingSort(null);
              showToast('Sorting option updated.');
            }}
            className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 p-6 space-y-4"
          >
            <h2 className="font-display font-bold text-slate-900 text-base">
              Edit Sort Option ({editingSort.sortKey})
            </h2>
            <label className="block text-xs font-medium text-slate-700">
              English Display Name
              <input
                type="text"
                value={editingSort.displayName.en}
                onChange={(e) =>
                  setEditingSort({
                    ...editingSort,
                    displayName: { ...editingSort.displayName, en: e.target.value },
                  })
                }
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Direction
              <select
                value={editingSort.direction}
                onChange={(e) =>
                  setEditingSort({
                    ...editingSort,
                    direction: e.target.value as 'asc' | 'desc',
                  })
                }
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </label>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setEditingSort(null)}
                className="flex-1 py-2 border border-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-orange-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
