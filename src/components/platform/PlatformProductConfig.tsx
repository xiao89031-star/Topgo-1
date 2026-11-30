import React, { useCallback, useEffect, useState } from 'react';
import { Check, Link2, Plus, Search, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type {
  ActiveStatus,
  ProductCategory,
  ProductSubcategory,
  ShopCategory,
  ShopProductCategoryMapping,
} from '../../types/topgo';
import { CategoryVisual, StatusLabel } from '../shared/TopGoBrand';
import { CategoryVisualPicker } from './CategoryVisualPicker';
import {
  PlatformEmptyState,
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPermissionDenied,
} from './PlatformUi';

interface ProductConfigPayload {
  productCategories: ProductCategory[];
  productSubcategories: ProductSubcategory[];
  shopProductMappings: ShopProductCategoryMapping[];
  shopCategories: ShopCategory[];
}

export const PlatformProductConfig: React.FC<{
  initialTab?: 'categories' | 'subcategories' | 'mappings';
}> = ({ initialTab = 'categories' }) => {
  const { hasAdminPermission, refreshFromBackend, showToast } = useTopGo();
  const [tab, setTab] = useState<'categories' | 'subcategories' | 'mappings'>(initialTab);
  const [data, setData] = useState<ProductConfigPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [parentFilter, setParentFilter] = useState<string>('all');

  // Product Category modal
  const [catOpen, setCatOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ProductCategory | null>(null);
  const [catEn, setCatEn] = useState('');
  const [catZh, setCatZh] = useState('');
  const [catKm, setCatKm] = useState('');
  const [catIcon, setCatIcon] = useState<string | undefined>(undefined);
  const [catImageUrl, setCatImageUrl] = useState<string | undefined>(undefined);
  const [catOrder, setCatOrder] = useState(1);
  const [catStatus, setCatStatus] = useState<ActiveStatus>('active');
  const [catError, setCatError] = useState('');

  // Product Subcategory modal
  const [subOpen, setSubOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<ProductSubcategory | null>(null);
  const [subParentId, setSubParentId] = useState('');
  const [subEn, setSubEn] = useState('');
  const [subZh, setSubZh] = useState('');
  const [subKm, setSubKm] = useState('');
  const [subIcon, setSubIcon] = useState<string | undefined>(undefined);
  const [subImageUrl, setSubImageUrl] = useState<string | undefined>(undefined);
  const [subOrder, setSubOrder] = useState(1);
  const [subStatus, setSubStatus] = useState<ActiveStatus>('active');
  const [subError, setSubError] = useState('');

  // Mapping state
  const [selectedShopCatId, setSelectedShopCatId] = useState<string>('');
  const [draftProductCatIds, setDraftProductCatIds] = useState<string[]>([]);
  const [savingMap, setSavingMap] = useState(false);

  const canManage = hasAdminPermission('product_config.manage');

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<ProductConfigPayload>('/api/platform/product-config');
    if (res.ok && res.data) {
      setData(res.data);
      const firstShopCat = res.data.shopCategories[0]?.id ?? '';
      setSelectedShopCatId((prev) => prev || firstShopCat);
    } else {
      setError(res.error || 'Failed to load product category configuration.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (hasAdminPermission('product_config.read')) {
      void loadConfig();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadConfig]);

  useEffect(() => {
    if (!data || !selectedShopCatId) return;
    const mapped = data.shopProductMappings
      .filter((m) => m.shopCategoryId === selectedShopCatId && m.status === 'active')
      .map((m) => m.productCategoryId);
    setDraftProductCatIds(mapped);
  }, [data, selectedShopCatId]);

  if (!hasAdminPermission('product_config.read')) {
    return (
      <PlatformPermissionDenied
        moduleName="Product Category Configuration"
        requiredPermission="product_config.read"
      />
    );
  }

  if (loading) return <PlatformLoadingState label="Loading product category configuration..." />;
  if (error || !data) {
    return <PlatformErrorState message={error || 'Unable to load product configuration.'} onRetry={loadConfig} />;
  }

  const sortedCats = [...data.productCategories].sort((a, b) => a.displayOrder - b.displayOrder);
  const sortedSubs = [...data.productSubcategories].sort((a, b) => a.displayOrder - b.displayOrder);

  const openCatModal = (cat?: ProductCategory) => {
    setCatError('');
    if (cat) {
      setEditingCat(cat);
      setCatEn(cat.name.en);
      setCatZh(cat.name.zh);
      setCatKm(cat.name.km);
      setCatIcon(cat.icon);
      setCatImageUrl(cat.imageUrl);
      setCatOrder(cat.displayOrder);
      setCatStatus(cat.status);
    } else {
      setEditingCat(null);
      setCatEn('');
      setCatZh('');
      setCatKm('');
      setCatIcon(undefined);
      setCatImageUrl(undefined);
      setCatOrder(sortedCats.length + 1);
      setCatStatus('active');
    }
    setCatOpen(true);
  };

  const handleSaveCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catEn.trim()) {
      setCatError('English name is required.');
      return;
    }
    const res = await apiRequest<{ productCategory: ProductCategory }>('/api/platform/product-config/categories', {
      method: 'POST',
      body: {
        id: editingCat?.id,
        name: { en: catEn.trim(), zh: catZh.trim() || catEn.trim(), km: catKm.trim() || catEn.trim() },
        icon: catIcon,
        imageUrl: catImageUrl,
        displayOrder: catOrder,
        status: catStatus,
      },
    });
    if (!res.ok) {
      setCatError(res.error || 'Failed to save product category.');
      return;
    }
    showToast(editingCat ? 'Product category updated.' : 'Product category created.');
    setCatOpen(false);
    await loadConfig();
    await refreshFromBackend();
  };

  const toggleCat = async (cat: ProductCategory) => {
    const res = await apiRequest(`/api/platform/product-config/categories/${cat.id}/toggle`, {
      method: 'PATCH',
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to toggle product category.');
      return;
    }
    showToast(`Product category "${cat.name.en}" updated.`);
    await loadConfig();
    await refreshFromBackend();
  };

  const openSubModal = (sub?: ProductSubcategory) => {
    setSubError('');
    if (sub) {
      setEditingSub(sub);
      setSubParentId(sub.parentCategoryId);
      setSubEn(sub.name.en);
      setSubZh(sub.name.zh);
      setSubKm(sub.name.km);
      setSubIcon(sub.icon);
      setSubImageUrl(sub.imageUrl);
      setSubOrder(sub.displayOrder);
      setSubStatus(sub.status);
    } else {
      setEditingSub(null);
      setSubParentId(sortedCats[0]?.id ?? '');
      setSubEn('');
      setSubZh('');
      setSubKm('');
      setSubIcon(undefined);
      setSubImageUrl(undefined);
      setSubOrder(sortedSubs.length + 1);
      setSubStatus('active');
    }
    setSubOpen(true);
  };

  const handleSaveSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subParentId || !subEn.trim()) {
      setSubError('Parent product category and English name are required.');
      return;
    }
    const res = await apiRequest<{ productSubcategory: ProductSubcategory }>(
      '/api/platform/product-config/subcategories',
      {
        method: 'POST',
        body: {
          id: editingSub?.id,
          parentCategoryId: subParentId,
          name: { en: subEn.trim(), zh: subZh.trim() || subEn.trim(), km: subKm.trim() || subEn.trim() },
          icon: subIcon,
          imageUrl: subImageUrl,
          displayOrder: subOrder,
          status: subStatus,
        },
      }
    );
    if (!res.ok) {
      setSubError(res.error || 'Failed to save product subcategory.');
      return;
    }
    showToast(editingSub ? 'Product subcategory updated.' : 'Product subcategory created.');
    setSubOpen(false);
    await loadConfig();
    await refreshFromBackend();
  };

  const toggleSub = async (sub: ProductSubcategory) => {
    const res = await apiRequest(`/api/platform/product-config/subcategories/${sub.id}/toggle`, {
      method: 'PATCH',
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to toggle product subcategory.');
      return;
    }
    showToast(`Product subcategory "${sub.name.en}" updated.`);
    await loadConfig();
    await refreshFromBackend();
  };

  const saveShopProductMapping = async () => {
    if (!selectedShopCatId) return;
    setSavingMap(true);
    const res = await apiRequest(`/api/platform/product-config/mappings/${selectedShopCatId}`, {
      method: 'PUT',
      body: { productCategoryIds: draftProductCatIds },
    });
    setSavingMap(false);
    if (!res.ok) {
      showToast(res.error || 'Failed to save category mapping.');
      return;
    }
    showToast('Shop-to-Product category mapping saved.');
    await loadConfig();
    await refreshFromBackend();
  };

  const totalCats = sortedCats.length;
  const activeCats = sortedCats.filter((c) => c.status === 'active').length;
  const totalSubs = sortedSubs.length;
  const activeSubs = sortedSubs.filter((s) => s.status === 'active').length;

  const filteredCats = sortedCats.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.name.en.toLowerCase().includes(q) ||
      c.name.zh.toLowerCase().includes(q) ||
      c.name.km.toLowerCase().includes(q)
    );
  });

  const filteredSubs = sortedSubs.filter((s) => {
    if (parentFilter !== 'all' && s.parentCategoryId !== parentFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.name.en.toLowerCase().includes(q) ||
      s.name.zh.toLowerCase().includes(q) ||
      s.name.km.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Product Category Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Define product categories, subcategories, and map which product categories each Shop Category may list
          </p>
        </div>
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg self-start text-xs">
          {(
            [
              { id: 'categories', label: `Product Categories (${totalCats})` },
              { id: 'subcategories', label: `Product Subcategories (${totalSubs})` },
              { id: 'mappings', label: 'Shop -> Product Mapping' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                tab === t.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">
            {tab === 'subcategories' ? 'Total Product Subcategories' : 'Total Product Categories'}
          </p>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {tab === 'subcategories' ? totalSubs : totalCats}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Active</p>
          <p className="font-display font-bold text-2xl text-emerald-600 mt-1 tabular-nums">
            {tab === 'subcategories' ? activeSubs : activeCats}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Inactive</p>
          <p className="font-display font-bold text-2xl text-slate-500 mt-1 tabular-nums">
            {tab === 'subcategories' ? totalSubs - activeSubs : totalCats - activeCats}
          </p>
        </div>
      </div>

      {/* TAB 1: PRODUCT CATEGORIES */}
      {tab === 'categories' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search English, Chinese, or Khmer name..."
                aria-label="Search product categories"
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => openCatModal()}
                className="px-3.5 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 self-start cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product Category</span>
              </button>
            )}
          </div>

          {filteredCats.length === 0 ? (
            <PlatformEmptyState title="No product categories found" description="Create a product category or adjust your search." />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Icon / Image</th>
                      <th className="px-4 py-3 font-semibold">English Name</th>
                      <th className="px-4 py-3 font-semibold">Chinese Name</th>
                      <th className="px-4 py-3 font-semibold">Khmer Name</th>
                      <th className="px-4 py-3 font-semibold text-right">Subcategories</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCats.map((cat) => {
                      const subCount = data.productSubcategories.filter((s) => s.parentCategoryId === cat.id).length;
                      return (
                        <tr key={cat.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden bg-slate-100 border border-slate-200 text-orange-600">
                              <CategoryVisual
                                icon={cat.icon}
                                imageUrl={cat.imageUrl}
                                alt={cat.name.en}
                                iconClassName="w-4 h-4"
                                emptyFallback={<span className="text-[10px] font-medium text-slate-400">—</span>}
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">{cat.name.en}</td>
                          <td className="px-4 py-3 text-slate-700">{cat.name.zh}</td>
                          <td className="px-4 py-3 text-slate-700">{cat.name.km}</td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-700">{subCount}</td>
                          <td className="px-4 py-3">
                            <StatusLabel status={cat.status} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            {canManage && (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openCatModal(cat)}
                                  className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void toggleCat(cat)}
                                  className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                                >
                                  {cat.status === 'active' ? 'Deactivate' : 'Activate'}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PRODUCT SUBCATEGORIES */}
      {tab === 'subcategories' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 justify-between">
            <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product subcategory..."
                  aria-label="Search product subcategories"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <select
                aria-label="Filter by parent product category"
                value={parentFilter}
                onChange={(e) => setParentFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Parent Categories</option>
                {sortedCats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name.en}
                  </option>
                ))}
              </select>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => openSubModal()}
                className="px-3.5 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 self-start cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Subcategory</span>
              </button>
            )}
          </div>

          {filteredSubs.length === 0 ? (
            <PlatformEmptyState title="No product subcategories found" description="Add a product subcategory under an active category." />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Icon / Image</th>
                      <th className="px-4 py-3 font-semibold">Parent Category</th>
                      <th className="px-4 py-3 font-semibold">English Name</th>
                      <th className="px-4 py-3 font-semibold">Chinese Name</th>
                      <th className="px-4 py-3 font-semibold">Khmer Name</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubs.map((sub) => {
                      const parent = data.productCategories.find((c) => c.id === sub.parentCategoryId);
                      return (
                        <tr key={sub.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden bg-slate-100 border border-slate-200 text-orange-600">
                              <CategoryVisual
                                icon={sub.icon}
                                imageUrl={sub.imageUrl}
                                alt={sub.name.en}
                                iconClassName="w-4 h-4"
                                emptyFallback={<span className="text-[10px] font-medium text-slate-400">—</span>}
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-700">{parent?.name.en ?? '—'}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">{sub.name.en}</td>
                          <td className="px-4 py-3 text-slate-700">{sub.name.zh}</td>
                          <td className="px-4 py-3 text-slate-700">{sub.name.km}</td>
                          <td className="px-4 py-3">
                            <StatusLabel status={sub.status} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            {canManage && (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openSubModal(sub)}
                                  className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void toggleSub(sub)}
                                  className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                                >
                                  {sub.status === 'active' ? 'Deactivate' : 'Activate'}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SHOP -> PRODUCT CATEGORY MAPPING */}
      {tab === 'mappings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-2">
            <h2 className="font-display font-bold text-slate-900 text-sm">Select Shop Category</h2>
            <p className="text-xs text-slate-500">
              Merchants under the selected Shop Category will only be allowed to create products in mapped Product Categories.
            </p>
            <div className="space-y-1.5 pt-2">
              {data.shopCategories.map((sc) => {
                const count = data.shopProductMappings.filter(
                  (m) => m.shopCategoryId === sc.id && m.status === 'active'
                ).length;
                const active = selectedShopCatId === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSelectedShopCatId(sc.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-colors ${
                      active
                        ? 'bg-orange-50 border-orange-400 text-orange-900 font-semibold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span>{sc.name.en}</span>
                    <span className="text-[11px] font-mono text-slate-500">{count} mapped</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-orange-500" />
                  <span>
                    Allowed Product Categories for{' '}
                    {data.shopCategories.find((s) => s.id === selectedShopCatId)?.name.en ?? 'Selected Shop Category'}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Toggle allowed product categories below and save to enforce in Merchant CMS.
                </p>
              </div>
              {canManage && (
                <button
                  type="button"
                  disabled={savingMap || !selectedShopCatId}
                  onClick={() => void saveShopProductMapping()}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {savingMap ? 'Saving...' : 'Save Mapping'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {sortedCats.map((pc) => {
                const checked = draftProductCatIds.includes(pc.id);
                return (
                  <label
                    key={pc.id}
                    className={`flex items-center justify-between gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                      checked ? 'border-orange-400 bg-orange-50/50' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        disabled={!canManage}
                        checked={checked}
                        onChange={() =>
                          setDraftProductCatIds((prev) =>
                            prev.includes(pc.id) ? prev.filter((id) => id !== pc.id) : [...prev, pc.id]
                          )
                        }
                        className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{pc.name.en}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {pc.name.zh} · {pc.name.km}
                        </p>
                      </div>
                    </div>
                    {checked && <Check className="w-4 h-4 text-orange-600 shrink-0" />}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Product Category Modal */}
      {catOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingCat ? 'Edit Product Category' : 'Add Product Category'}
        >
          <form
            onSubmit={handleSaveCat}
            className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                {editingCat ? 'Edit Product Category' : 'Add Product Category'}
              </h2>
              <button
                type="button"
                onClick={() => setCatOpen(false)}
                aria-label="Close modal"
                className="p-1 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              {catError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {catError}
                </div>
              )}
              <CategoryVisualPicker
                label="Category Icon or Image"
                icon={catIcon ?? ''}
                imageUrl={catImageUrl ?? ''}
                onChange={({ icon, imageUrl }) => {
                  setCatIcon(icon || undefined);
                  setCatImageUrl(imageUrl || undefined);
                }}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">English Name *</label>
                  <input
                    type="text"
                    required
                    value={catEn}
                    onChange={(e) => setCatEn(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Chinese Name</label>
                  <input
                    type="text"
                    value={catZh}
                    onChange={(e) => setCatZh(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Khmer Name</label>
                  <input
                    type="text"
                    value={catKm}
                    onChange={(e) => setCatKm(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={catOrder}
                    onChange={(e) => setCatOrder(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={catStatus}
                    onChange={(e) => setCatStatus(e.target.value as ActiveStatus)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCatOpen(false)}
                className="px-3.5 py-2 border border-slate-200 bg-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Save Product Category
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Product Subcategory Modal */}
      {subOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingSub ? 'Edit Product Subcategory' : 'Add Product Subcategory'}
        >
          <form
            onSubmit={handleSaveSub}
            className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                {editingSub ? 'Edit Product Subcategory' : 'Add Product Subcategory'}
              </h2>
              <button
                type="button"
                onClick={() => setSubOpen(false)}
                aria-label="Close modal"
                className="p-1 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              {subError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {subError}
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Parent Product Category *</label>
                <select
                  required
                  value={subParentId}
                  onChange={(e) => setSubParentId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {sortedCats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <CategoryVisualPicker
                label="Subcategory Icon or Image"
                icon={subIcon ?? ''}
                imageUrl={subImageUrl ?? ''}
                onChange={({ icon, imageUrl }) => {
                  setSubIcon(icon || undefined);
                  setSubImageUrl(imageUrl || undefined);
                }}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">English Name *</label>
                  <input
                    type="text"
                    required
                    value={subEn}
                    onChange={(e) => setSubEn(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Chinese Name</label>
                  <input
                    type="text"
                    value={subZh}
                    onChange={(e) => setSubZh(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Khmer Name</label>
                  <input
                    type="text"
                    value={subKm}
                    onChange={(e) => setSubKm(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={subOrder}
                    onChange={(e) => setSubOrder(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={subStatus}
                    onChange={(e) => setSubStatus(e.target.value as ActiveStatus)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSubOpen(false)}
                className="px-3.5 py-2 border border-slate-200 bg-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Save Subcategory
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
