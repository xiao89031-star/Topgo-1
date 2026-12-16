import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Edit3,
  Layers,
  Plus,
  Power,
  Search,
  Square,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase2Catalog } from '../../../context/PlatformCatalogPhase2Context';
import {
  ALL_INVENTORY_MODELS,
  ALL_PRICING_MODELS,
  ALL_PRODUCT_TYPE_FEATURES,
} from '../../../data/platformCatalogPhase2Seed';
import {
  CatalogProductType,
  InventoryModelType,
  PricingModelType,
  ProductTypeFeatureFlag,
} from '../../../types/platformCatalogPhase2';
import { Phase1Status } from '../../../types/platformConfigPhase1';
import { CategoryIcon } from '../../shared/TopGoBrand';
import { PlatformEmptyState } from '../PlatformUi';
import {
  MultilingualNameFields,
  Phase1IconSelector,
  Phase1PageHeader,
  Phase1StatusBadge,
} from '../phase1/Phase1SharedUi';

type ViewMode = 'list' | 'create' | 'edit';

interface TypeDraft {
  id?: string;
  code: string;
  name: { en: string; km: string; zh: string };
  description: string;
  verticalIds: string[];
  applicableCategoryIds: string[];
  icon: string;
  supportedFeatures: ProductTypeFeatureFlag[];
  defaultPricingModel: PricingModelType;
  defaultInventoryModel: InventoryModelType;
  status: Phase1Status;
}

function createEmptyDraft(defaultVerticalId: string): TypeDraft {
  return {
    code: '',
    name: { en: '', km: '', zh: '' },
    description: '',
    verticalIds: defaultVerticalId ? [defaultVerticalId] : [],
    applicableCategoryIds: [],
    icon: 'UtensilsCrossed',
    supportedFeatures: ['Variants', 'Stock Inventory'],
    defaultPricingModel: 'Fixed Price',
    defaultInventoryModel: 'Stock Inventory',
    status: 'Active',
  };
}

export const ProductTypesPage: React.FC = () => {
  const { verticals, productCategories } = usePhase1Config();
  const { productTypes, products, saveProductType, toggleProductTypeStatus } = usePhase2Catalog();

  const [view, setView] = useState<ViewMode>('list');
  const [search, setSearch] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | Phase1Status>('ALL');
  const [bannerMsg, setBannerMsg] = useState('');

  const [draft, setDraft] = useState<TypeDraft>(() =>
    createEmptyDraft(verticals[0]?.id ?? 'vert_food')
  );
  const [formError, setFormError] = useState('');

  const filteredTypes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return productTypes.filter((pt) => {
      if (verticalFilter !== 'ALL' && !pt.verticalIds.includes(verticalFilter)) return false;
      if (statusFilter !== 'ALL' && pt.status !== statusFilter) return false;
      if (q) {
        const hit =
          pt.name.en.toLowerCase().includes(q) ||
          pt.name.km.toLowerCase().includes(q) ||
          pt.name.zh.toLowerCase().includes(q) ||
          pt.code.toLowerCase().includes(q) ||
          pt.description.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [productTypes, search, verticalFilter, statusFilter]);

  const availableCategoriesForDraft = useMemo(
    () => productCategories.filter((cat) => draft.verticalIds.includes(cat.verticalId)),
    [productCategories, draft.verticalIds]
  );

  const openCreate = () => {
    setFormError('');
    setDraft(createEmptyDraft(verticals[0]?.id ?? 'vert_food'));
    setView('create');
  };

  const openEdit = (pt: CatalogProductType) => {
    setFormError('');
    setDraft({
      id: pt.id,
      code: pt.code,
      name: { ...pt.name },
      description: pt.description,
      verticalIds: [...pt.verticalIds],
      applicableCategoryIds: [...pt.applicableCategoryIds],
      icon: pt.icon,
      supportedFeatures: [...pt.supportedFeatures],
      defaultPricingModel: pt.defaultPricingModel,
      defaultInventoryModel: pt.defaultInventoryModel,
      status: pt.status,
    });
    setView('edit');
  };

  const toggleVerticalSelection = (vertId: string) => {
    setDraft((prev) => {
      const exists = prev.verticalIds.includes(vertId);
      const nextVerts = exists
        ? prev.verticalIds.filter((id) => id !== vertId)
        : [...prev.verticalIds, vertId];
      const validCatIds = new Set(
        productCategories.filter((c) => nextVerts.includes(c.verticalId)).map((c) => c.id)
      );
      return {
        ...prev,
        verticalIds: nextVerts,
        applicableCategoryIds: prev.applicableCategoryIds.filter((cid) => validCatIds.has(cid)),
      };
    });
  };

  const toggleCategorySelection = (catId: string) => {
    setDraft((prev) => ({
      ...prev,
      applicableCategoryIds: prev.applicableCategoryIds.includes(catId)
        ? prev.applicableCategoryIds.filter((id) => id !== catId)
        : [...prev.applicableCategoryIds, catId],
    }));
  };

  const toggleFeature = (feature: ProductTypeFeatureFlag) => {
    setDraft((prev) => ({
      ...prev,
      supportedFeatures: prev.supportedFeatures.includes(feature)
        ? prev.supportedFeatures.filter((f) => f !== feature)
        : [...prev.supportedFeatures, feature],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveProductType(draft);
    if (!res.ok) {
      setFormError(res.error || 'Could not save product type.');
      return;
    }
    setBannerMsg(
      draft.id
        ? `Updated Product Type "${draft.name.en.trim()}".`
        : `Created Product Type "${draft.name.en.trim()}".`
    );
    setView('list');
  };

  if (view === 'create' || view === 'edit') {
    return (
      <div>
        <Phase1PageHeader
          title={view === 'create' ? 'Create Product Type' : `Edit Product Type — ${draft.name.en || draft.code}`}
          subtitle="Define vertical assignments, applicable product categories, supported capabilities, and default pricing/inventory behavior."
          backLabel="Back to Product Types List"
          onBack={() => setView('list')}
        />

        <form
          onSubmit={handleSave}
          className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-6"
        >
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <MultilingualNameFields
                label="Product Type Name"
                value={draft.name}
                onChange={(name) => setDraft((p) => ({ ...p, name }))}
                enPlaceholder="e.g., Food Item, Room, Tour Package"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Product Type Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={draft.code}
                onChange={(e) => setDraft((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                placeholder="e.g., FOOD_ITEM"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">Unique uppercase catalog code.</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Description</label>
            <textarea
              rows={2}
              value={draft.description}
              onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
              placeholder="Explain how merchants use this product type in TopGo catalog..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700">
                Applicable Business Vertical(s) <span className="text-rose-500">*</span>
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {verticals.map((v) => {
                  const selected = draft.verticalIds.includes(v.id);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => toggleVerticalSelection(v.id)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium text-left cursor-pointer transition-colors ${
                        selected
                          ? 'border-orange-500 bg-orange-50 text-orange-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {selected ? (
                        <CheckSquare className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span className="truncate">{v.name.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <Phase1IconSelector
              label="Catalog Type Icon"
              value={draft.icon}
              onChange={(icon) => setDraft((p) => ({ ...p, icon }))}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Applicable Product Categories ({draft.applicableCategoryIds.length} selected)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      applicableCategoryIds: availableCategoriesForDraft.map((c) => c.id),
                    }))
                  }
                  className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, applicableCategoryIds: [] }))}
                  className="text-[11px] font-semibold text-slate-500 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
            {availableCategoriesForDraft.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">
                Select one or more Business Verticals above to map Phase 1 Product Categories.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                {availableCategoriesForDraft.map((cat) => {
                  const selected = draft.applicableCategoryIds.includes(cat.id);
                  const vertName = verticals.find((v) => v.id === cat.verticalId)?.name.en;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategorySelection(cat.id)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs text-left cursor-pointer ${
                        selected
                          ? 'border-orange-500 bg-orange-50 text-orange-900 font-medium'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {selected ? (
                        <CheckSquare className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate leading-tight">{cat.name.en}</p>
                        <p className="text-[10px] text-slate-500 truncate">{vertName}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700">Supported Features</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {ALL_PRODUCT_TYPE_FEATURES.map((feat) => {
                const selected = draft.supportedFeatures.includes(feat);
                return (
                  <button
                    key={feat}
                    type="button"
                    onClick={() => toggleFeature(feat)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium text-left cursor-pointer ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {selected ? (
                      <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <span className="truncate">{feat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Default Pricing Model
              </label>
              <select
                value={draft.defaultPricingModel}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    defaultPricingModel: e.target.value as PricingModelType,
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {ALL_PRICING_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Default Inventory / Availability Model
              </label>
              <select
                value={draft.defaultInventoryModel}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    defaultInventoryModel: e.target.value as InventoryModelType,
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {ALL_INVENTORY_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
              <select
                value={draft.status}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, status: e.target.value as Phase1Status }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="Active">Active (Selectable for new products)</option>
                <option value="Inactive">Inactive (Blocked for new products)</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setView('list')}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              {view === 'create' ? 'Create Product Type' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <Phase1PageHeader
        title="Product Types"
        subtitle="Configure shared catalog types across all TopGo verticals, driving dynamic product details, pricing, and availability."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Product Type</span>
          </button>
        }
      />

      {bannerMsg && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 flex items-center justify-between text-xs text-emerald-800">
          <span>{bannerMsg}</span>
          <button
            type="button"
            onClick={() => setBannerMsg('')}
            className="font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product type name or code..."
            className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <select
          value={verticalFilter}
          onChange={(e) => setVerticalFilter(e.target.value)}
          aria-label="Filter by Business Vertical"
          className="px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
        >
          <option value="ALL">All Verticals</option>
          {verticals.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name.en}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | Phase1Status)}
          aria-label="Filter by Status"
          className="px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
        >
          <option value="ALL">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {filteredTypes.length === 0 ? (
        <PlatformEmptyState
          title="No Product Types match your filters"
          description="Adjust your search or vertical filter, or create a new catalog product type."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setVerticalFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Product Type</th>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Business Verticals</th>
                  <th className="py-3 px-4">Default Models</th>
                  <th className="py-3 px-4">Supported Features</th>
                  <th className="py-3 px-4">Products</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredTypes.map((pt) => {
                  const linkedCount = products.filter((p) => p.productTypeId === pt.id).length;
                  return (
                    <tr key={pt.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg border border-slate-200 bg-orange-50/70 text-orange-600 flex items-center justify-center shrink-0">
                            <CategoryIcon name={pt.icon} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">{pt.name.en}</p>
                            <p className="text-[11px] text-slate-500 truncate max-w-xs">
                              {pt.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                        {pt.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {pt.verticalIds.map((vid) => {
                            const v = verticals.find((item) => item.id === vid);
                            return (
                              <span
                                key={vid}
                                className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium"
                              >
                                {v?.name.en ?? vid}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-medium text-slate-800">{pt.defaultPricingModel}</p>
                        <p className="text-[11px] text-slate-500">{pt.defaultInventoryModel}</p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {pt.supportedFeatures.slice(0, 3).map((f) => (
                            <span
                              key={f}
                              className="inline-flex items-center px-1.5 py-0.5 rounded border border-slate-200 bg-white text-[10px] font-medium text-slate-600"
                            >
                              {f}
                            </span>
                          ))}
                          {pt.supportedFeatures.length > 3 && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-600">
                              +{pt.supportedFeatures.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="w-3 h-3 text-slate-400" />
                          {linkedCount}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <Phase1StatusBadge status={pt.status} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(pt)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              toggleProductTypeStatus(pt.id);
                              setBannerMsg(
                                `Product Type "${pt.name.en}" is now ${
                                  pt.status === 'Active' ? 'Inactive (blocked from new products)' : 'Active'
                                }.`
                              );
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                              pt.status === 'Active'
                                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            <span>{pt.status === 'Active' ? 'Disable' : 'Enable'}</span>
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
      )}
    </div>
  );
};
