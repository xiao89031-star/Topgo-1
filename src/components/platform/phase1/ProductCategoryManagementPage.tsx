import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Edit3,
  FolderTree,
  Plus,
  Power,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { useTopGo } from '../../../context/TopGoContext';
import { ALL_SUPPORTED_PRODUCT_TYPES } from '../../../data/platformConfigPhase1Seed';
import {
  ListingLayoutOption,
  Phase1Status,
  PlatformProductCategory,
  SupportedProductTypeOption,
} from '../../../types/platformConfigPhase1';
import { CategoryIcon } from '../../shared/TopGoBrand';
import { PlatformConfirmDialog, PlatformEmptyState } from '../PlatformUi';
import {
  MultilingualNameFields,
  Phase1IconSelector,
  Phase1ImageSelector,
  Phase1PageHeader,
  Phase1StatusBadge,
  SafeDeleteBlockedDialog,
} from './Phase1SharedUi';

const LISTING_LAYOUT_OPTIONS: ListingLayoutOption[] = [
  'Grid Cards',
  'Menu List',
  'Compact Rows',
  'Media Showcase',
];

interface ProdCatFormState {
  id?: string;
  code: string;
  name: { en: string; km: string; zh: string };
  description: string;
  icon: string;
  imageUrl: string;
  verticalId: string;
  parentId: string;
  attributeTemplateId: string;
  applicableProductTypes: SupportedProductTypeOption[];
  availableFilters: string[];
  listingLayout: ListingLayoutOption;
  displayOrder: number;
  status: Phase1Status;
}

export const ProductCategoryManagementPage: React.FC = () => {
  const { showToast } = useTopGo();
  const {
    verticals,
    productCategories,
    attributeTemplates,
    attributes,
    mockProducts,
    getVerticalById,
    getProductCategoryProductCount,
    saveProductCategory,
    toggleProductCategoryStatus,
    deleteProductCategory,
  } = usePhase1Config();

  const [view, setView] = useState<'list' | 'form'>('list');
  const [search, setSearch] = useState('');
  const [verticalFilter, setVerticalFilter] = useState<string>('ALL');
  const [parentFilter, setParentFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'All' | Phase1Status>('All');
  const [collapsedParents, setCollapsedParents] = useState<Record<string, boolean>>({});

  const defaultVertical = verticals.find((v) => v.status === 'Active') ?? verticals[0];

  const [form, setForm] = useState<ProdCatFormState>({
    code: '',
    name: { en: '', km: '', zh: '' },
    description: '',
    icon: 'ShoppingBag',
    imageUrl: '',
    verticalId: defaultVertical?.id ?? '',
    parentId: '',
    attributeTemplateId: '',
    applicableProductTypes: defaultVertical?.supportedProductTypes ?? ['Physical Product'],
    availableFilters: [],
    listingLayout: 'Grid Cards',
    displayOrder: 1,
    status: 'Active',
  });
  const [newFilterInput, setNewFilterInput] = useState('');
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [formError, setFormError] = useState('');
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);

  const [deleteCandidate, setDeleteCandidate] = useState<PlatformProductCategory | null>(null);
  const [blockedDialog, setBlockedDialog] = useState<{
    open: boolean;
    category: PlatformProductCategory | null;
    reason: string;
  }>({ open: false, category: null, reason: '' });

  const parentCategoriesAll = useMemo(
    () =>
      productCategories
        .filter((c) => !c.parentId)
        .filter((c) => verticalFilter === 'ALL' || c.verticalId === verticalFilter)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [productCategories, verticalFilter]
  );

  const treeRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matchesSearch = (c: PlatformProductCategory) =>
      !q ||
      c.name.en.toLowerCase().includes(q) ||
      c.name.km.toLowerCase().includes(q) ||
      c.name.zh.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q);
    const matchesStatus = (c: PlatformProductCategory) =>
      statusFilter === 'All' || c.status === statusFilter;
    const matchesVertical = (c: PlatformProductCategory) =>
      verticalFilter === 'ALL' || c.verticalId === verticalFilter;

    const parents = productCategories
      .filter((c) => !c.parentId && matchesVertical(c))
      .filter((p) => parentFilter === 'ALL' || parentFilter === 'TOP_ONLY' || p.id === parentFilter)
      .sort((a, b) => {
        const va = getVerticalById(a.verticalId)?.displayOrder ?? 99;
        const vb = getVerticalById(b.verticalId)?.displayOrder ?? 99;
        if (va !== vb) return va - vb;
        return a.displayOrder - b.displayOrder;
      });

    const rows: {
      category: PlatformProductCategory;
      level: 0 | 1;
      childrenCount: number;
    }[] = [];

    for (const parent of parents) {
      const allChildren = productCategories
        .filter((c) => c.parentId === parent.id)
        .sort((a, b) => a.displayOrder - b.displayOrder);
      const filteredChildren =
        parentFilter === 'TOP_ONLY'
          ? []
          : allChildren.filter((ch) => matchesSearch(ch) && matchesStatus(ch));
      const parentMatches = matchesSearch(parent) && matchesStatus(parent);
      if (!parentMatches && filteredChildren.length === 0) continue;

      rows.push({
        category: parent,
        level: 0,
        childrenCount: allChildren.length,
      });

      const isCollapsed = Boolean(collapsedParents[parent.id]) && !q;
      if (!isCollapsed) {
        for (const child of filteredChildren) {
          rows.push({
            category: child,
            level: 1,
            childrenCount: 0,
          });
        }
      }
    }

    return rows;
  }, [
    productCategories,
    search,
    verticalFilter,
    parentFilter,
    statusFilter,
    collapsedParents,
    getVerticalById,
  ]);

  const openCreateForm = (presetParent?: PlatformProductCategory) => {
    const vertId =
      presetParent?.verticalId ??
      (verticalFilter !== 'ALL' ? verticalFilter : defaultVertical?.id ?? '');
    const vert = getVerticalById(vertId);
    const defaultTpl =
      presetParent?.attributeTemplateId ??
      attributeTemplates.find((t) => t.verticalId === vertId && t.status === 'Active')?.id ??
      '';
    const siblingCount = productCategories.filter(
      (c) => c.verticalId === vertId && (presetParent ? c.parentId === presetParent.id : !c.parentId)
    ).length;

    const next: ProdCatFormState = {
      code: '',
      name: { en: '', km: '', zh: '' },
      description: '',
      icon: presetParent?.icon ?? vert?.icon ?? 'ShoppingBag',
      imageUrl: '',
      verticalId: vertId,
      parentId: presetParent?.id ?? '',
      attributeTemplateId: defaultTpl,
      applicableProductTypes: vert?.supportedProductTypes ?? ['Physical Product'],
      availableFilters: [],
      listingLayout: presetParent?.listingLayout ?? 'Grid Cards',
      displayOrder: siblingCount + 1,
      status: 'Active',
    };
    setForm(next);
    setInitialSnapshot(JSON.stringify(next));
    setNewFilterInput('');
    setFormError('');
    setView('form');
  };

  const openEditForm = (cat: PlatformProductCategory) => {
    const next: ProdCatFormState = {
      id: cat.id,
      code: cat.code,
      name: { ...cat.name },
      description: cat.description,
      icon: cat.icon,
      imageUrl: cat.imageUrl ?? '',
      verticalId: cat.verticalId,
      parentId: cat.parentId ?? '',
      attributeTemplateId: cat.attributeTemplateId ?? '',
      applicableProductTypes: [...cat.applicableProductTypes],
      availableFilters: [...cat.availableFilters],
      listingLayout: cat.listingLayout,
      displayOrder: cat.displayOrder,
      status: cat.status,
    };
    setForm(next);
    setInitialSnapshot(JSON.stringify(next));
    setNewFilterInput('');
    setFormError('');
    setView('form');
  };

  const isDirty = useMemo(
    () => view === 'form' && JSON.stringify(form) !== initialSnapshot,
    [view, form, initialSnapshot]
  );

  const handleBackFromForm = () => {
    if (isDirty) setDiscardDialogOpen(true);
    else setView('list');
  };

  const eligibleParents = useMemo(
    () =>
      productCategories.filter(
        (c) => c.verticalId === form.verticalId && !c.parentId && c.id !== form.id
      ),
    [productCategories, form.verticalId, form.id]
  );

  const eligibleTemplates = useMemo(
    () => attributeTemplates.filter((t) => t.verticalId === form.verticalId),
    [attributeTemplates, form.verticalId]
  );

  const selectedVertical = getVerticalById(form.verticalId);

  const editingHasDependencies = useMemo(() => {
    if (!form.id) return false;
    const hasChildren = productCategories.some((c) => c.parentId === form.id);
    const hasProds = mockProducts.some((p) => p.productCategoryId === form.id);
    const hasAttrs = attributes.some((a) => a.applicableProductCategoryIds.includes(form.id!));
    return hasChildren || hasProds || hasAttrs;
  }, [form.id, productCategories, mockProducts, attributes]);

  const handleAddFilterTag = () => {
    const val = newFilterInput.trim();
    if (!val) return;
    if (!form.availableFilters.includes(val)) {
      setForm((prev) => ({ ...prev, availableFilters: [...prev.availableFilters, val] }));
    }
    setNewFilterInput('');
  };

  const toggleProductType = (pt: SupportedProductTypeOption) => {
    setForm((prev) => ({
      ...prev,
      applicableProductTypes: prev.applicableProductTypes.includes(pt)
        ? prev.applicableProductTypes.filter((x) => x !== pt)
        : [...prev.applicableProductTypes, pt],
    }));
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = saveProductCategory({
      id: form.id,
      code: form.code,
      name: form.name,
      description: form.description,
      icon: form.icon,
      imageUrl: form.imageUrl || undefined,
      verticalId: form.verticalId,
      parentId: form.parentId || null,
      attributeTemplateId: form.attributeTemplateId || undefined,
      applicableProductTypes: form.applicableProductTypes,
      availableFilters: form.availableFilters,
      listingLayout: form.listingLayout,
      displayOrder: form.displayOrder,
      status: form.status,
    });
    if (!res.ok) {
      setFormError(res.error || 'Failed to save Product Category.');
      return;
    }
    showToast(
      form.id
        ? `Updated Product Category "${form.name.en.trim()}"`
        : `Created Product Category "${form.name.en.trim()}"`
    );
    setView('list');
  };

  const handleAttemptDelete = (cat: PlatformProductCategory) => {
    const hasChildren = productCategories.some((c) => c.parentId === cat.id);
    const hasProds = mockProducts.some((p) => p.productCategoryId === cat.id);
    const hasAttrs = attributes.some((a) => a.applicableProductCategoryIds.includes(cat.id));
    if (hasChildren || hasProds || hasAttrs) {
      const res = deleteProductCategory(cat.id);
      setBlockedDialog({
        open: true,
        category: cat,
        reason: res.error || 'Cannot delete this Product Category due to existing references.',
      });
      return;
    }
    setDeleteCandidate(cat);
  };

  if (view === 'form') {
    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={
            form.id
              ? `Edit Product Category — ${form.name.en || form.code}`
              : 'Create Product Category'
          }
          subtitle="Classify products, dishes, rooms, tours, fitness sessions, and spa treatments with linked Attribute Templates."
          backLabel="Back to Product Categories"
          onBack={handleBackFromForm}
        />

        <form
          onSubmit={handleSubmitForm}
          className="bg-white rounded-xl border border-slate-200 overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-6">
            {formError && (
              <div
                role="alert"
                className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-800"
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Vertical *
                </label>
                <select
                  value={form.verticalId}
                  disabled={editingHasDependencies}
                  onChange={(e) => {
                    const nextVertId = e.target.value;
                    const v = getVerticalById(nextVertId);
                    const nextTpl =
                      attributeTemplates.find(
                        (t) => t.verticalId === nextVertId && t.status === 'Active'
                      )?.id ?? '';
                    setForm((prev) => ({
                      ...prev,
                      verticalId: nextVertId,
                      parentId: '',
                      attributeTemplateId: nextTpl,
                      applicableProductTypes: v?.supportedProductTypes ?? prev.applicableProductTypes,
                    }));
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {verticals.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name.en} ({v.code})
                    </option>
                  ))}
                </select>
                {editingHasDependencies && (
                  <p className="text-[11px] text-amber-700 mt-1">
                    Vertical locked due to child categories, attributes, or products.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Parent Product Category
                </label>
                <select
                  value={form.parentId}
                  onChange={(e) => setForm((prev) => ({ ...prev, parentId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">None (Top-Level Category)</option>
                  {eligibleParents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name.en} ({p.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned Attribute Template
                </label>
                <select
                  value={form.attributeTemplateId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, attributeTemplateId: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">No Template Assigned</option>
                  {eligibleTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name} ({tpl.attributeIds.length} attrs)
                      {tpl.status === 'Inactive' ? ' [Inactive]' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <MultilingualNameFields
              label="Product Category Name"
              value={form.name}
              onChange={(name) => setForm((prev) => ({ ...prev, name }))}
              enPlaceholder="e.g., Main Course, Coffee, Deluxe Room"
            />

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category Code *
                </label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                  }
                  placeholder="e.g., FOOD_MAIN_COURSE"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Listing Layout
                </label>
                <select
                  value={form.listingLayout}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      listingLayout: e.target.value as ListingLayoutOption,
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {LISTING_LAYOUT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.displayOrder}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      displayOrder: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, status: e.target.value as Phase1Status }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Describe products, services, or packages listed under this category..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              <div className="space-y-2.5">
                <div>
                  <h2 className="text-xs font-bold text-slate-900">Applicable Product Types</h2>
                  <p className="text-[11px] text-slate-500">
                    {selectedVertical
                      ? `${selectedVertical.name.en} recommends: ${selectedVertical.supportedProductTypes.join(', ')}`
                      : 'Select product types supported by this category.'}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_SUPPORTED_PRODUCT_TYPES.map((pt) => {
                    const checked = form.applicableProductTypes.includes(pt);
                    const supportedByVert =
                      selectedVertical?.supportedProductTypes.includes(pt) ?? false;
                    return (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => toggleProductType(pt)}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                          checked
                            ? 'border-orange-500 bg-orange-50 text-orange-900 font-semibold'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-orange-600 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{pt}</span>
                        </span>
                        {supportedByVert && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 shrink-0">
                            Vertical
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <h2 className="text-xs font-bold text-slate-900">Available Search Filters</h2>
                  <p className="text-[11px] text-slate-500">
                    Filter chips surfaced to users browsing this product category.
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newFilterInput}
                    onChange={(e) => setNewFilterInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFilterTag();
                      }
                    }}
                    placeholder="Add filter label (e.g., Price Range, Spicy Level)..."
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddFilterTag}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Add Filter
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.availableFilters.length === 0 ? (
                    <span className="text-[11px] text-slate-400">No custom filters added yet.</span>
                  ) : (
                    form.availableFilters.map((f) => (
                      <span
                        key={f}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700"
                      >
                        <span>{f}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              availableFilters: prev.availableFilters.filter((x) => x !== f),
                            }))
                          }
                          aria-label={`Remove filter ${f}`}
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              <Phase1IconSelector
                label="Category Icon"
                value={form.icon}
                onChange={(icon) => setForm((prev) => ({ ...prev, icon }))}
              />
              <Phase1ImageSelector
                label="Category Cover Image"
                value={form.imageUrl}
                onChange={(imageUrl) => setForm((prev) => ({ ...prev, imageUrl }))}
              />
            </div>
          </div>

          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleBackFromForm}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              {form.id ? 'Save Category Changes' : 'Create Product Category'}
            </button>
          </div>
        </form>

        <PlatformConfirmDialog
          open={discardDialogOpen}
          title="Discard Unsaved Changes?"
          description="You have unsaved changes in this Product Category form. Leave without saving?"
          confirmLabel="Discard Changes"
          tone="danger"
          onCancel={() => setDiscardDialogOpen(false)}
          onConfirm={() => {
            setDiscardDialogOpen(false);
            setView('list');
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Product Category Management"
        subtitle="Manage vertical-specific Product & Service categories, listing layouts, filters, and assigned Attribute Templates."
        actions={
          <button
            type="button"
            onClick={() => openCreateForm()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Product Category</span>
          </button>
        }
      />

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product category name or code..."
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={verticalFilter}
            onChange={(e) => {
              setVerticalFilter(e.target.value);
              setParentFilter('ALL');
            }}
            aria-label="Filter by Business Vertical"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="ALL">All Verticals</option>
            {verticals.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name.en} ({v.code})
              </option>
            ))}
          </select>

          <select
            value={parentFilter}
            onChange={(e) => setParentFilter(e.target.value)}
            aria-label="Filter by Parent Category"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="ALL">All Levels</option>
            <option value="TOP_ONLY">Top-Level Categories Only</option>
            {parentCategoriesAll.map((p) => (
              <option key={p.id} value={p.id}>
                Parent: {p.name.en}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | Phase1Status)}
            aria-label="Filter by Status"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <button
            type="button"
            onClick={() => {
              const allCollapsed = parentCategoriesAll.every((p) => collapsedParents[p.id]);
              if (allCollapsed) setCollapsedParents({});
              else {
                const next: Record<string, boolean> = {};
                parentCategoriesAll.forEach((p) => {
                  next[p.id] = true;
                });
                setCollapsedParents(next);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span>Toggle Tree</span>
          </button>
        </div>
      </div>

      {/* Hierarchical Product Category List */}
      {treeRows.length === 0 ? (
        <PlatformEmptyState
          title="No Product Categories match your filters"
          description="Adjust your vertical or search filters, or create a new Product Category."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Category Name</th>
                  <th className="py-3 px-4 font-semibold">Code</th>
                  <th className="py-3 px-4 font-semibold">Business Vertical</th>
                  <th className="py-3 px-4 font-semibold">Attribute Template</th>
                  <th className="py-3 px-4 font-semibold">Layout</th>
                  <th className="py-3 px-4 font-semibold">Products</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {treeRows.map(({ category: cat, level, childrenCount }) => {
                  const vert = getVerticalById(cat.verticalId);
                  const tpl = attributeTemplates.find((t) => t.id === cat.attributeTemplateId);
                  const prodCount = getProductCategoryProductCount(cat.id);
                  const isCollapsed = Boolean(collapsedParents[cat.id]);

                  return (
                    <tr
                      key={cat.id}
                      className={
                        level === 0
                          ? 'bg-slate-50/45 hover:bg-slate-50'
                          : 'hover:bg-orange-50/25'
                      }
                    >
                      <td className="py-3 px-4">
                        <div className={`flex items-center gap-2 ${level === 1 ? 'pl-7' : ''}`}>
                          {level === 0 && childrenCount > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedParents((prev) => ({
                                  ...prev,
                                  [cat.id]: !prev[cat.id],
                                }))
                              }
                              aria-label={isCollapsed ? 'Expand subcategories' : 'Collapse subcategories'}
                              className="p-0.5 rounded hover:bg-slate-200 text-slate-500 cursor-pointer"
                            >
                              {isCollapsed ? (
                                <ChevronRight className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="w-4 text-slate-300 text-center">
                              {level === 1 ? '↳' : '•'}
                            </span>
                          )}
                          <div className="w-7 h-7 rounded-md bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                            <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <span
                              className={
                                level === 0
                                  ? 'font-bold text-slate-900'
                                  : 'font-medium text-slate-800'
                              }
                            >
                              {cat.name.en}
                            </span>
                            <p className="text-[11px] text-slate-400 truncate max-w-[180px]">
                              {[cat.name.km, cat.name.zh].filter(Boolean).join(' · ') || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                        {cat.code}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                          {vert?.name.en ?? cat.verticalId}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {tpl ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-orange-800 text-[11px] font-medium">
                            {tpl.name}
                          </span>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {cat.listingLayout}
                      </td>
                      <td className="py-3 px-4 tabular-nums font-medium text-slate-700">
                        {prodCount}
                      </td>
                      <td className="py-3 px-4">
                        <Phase1StatusBadge status={cat.status} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {level === 0 && (
                            <button
                              type="button"
                              onClick={() => openCreateForm(cat)}
                              title="Add Child Category"
                              className="px-2 py-1 rounded text-[11px] font-semibold text-orange-600 hover:bg-orange-50 cursor-pointer"
                            >
                              + Child
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditForm(cat)}
                            title="Edit Product Category"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              toggleProductCategoryStatus(cat.id);
                              showToast(
                                `Product Category "${cat.name.en}" ${cat.status === 'Active' ? 'disabled' : 'enabled'}`
                              );
                            }}
                            title={cat.status === 'Active' ? 'Disable' : 'Enable'}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAttemptDelete(cat)}
                            title="Delete Product Category"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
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

      <PlatformConfirmDialog
        open={Boolean(deleteCandidate)}
        title={`Delete Product Category "${deleteCandidate?.name.en}"?`}
        description="This Product Category has no child categories, linked attributes, or products and will be removed."
        confirmLabel="Delete Category"
        tone="danger"
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (!deleteCandidate) return;
          const res = deleteProductCategory(deleteCandidate.id);
          if (res.ok) {
            showToast(`Deleted Product Category "${deleteCandidate.name.en}"`);
          } else {
            setBlockedDialog({
              open: true,
              category: deleteCandidate,
              reason: res.error || 'Cannot delete category.',
            });
          }
          setDeleteCandidate(null);
        }}
      />

      <SafeDeleteBlockedDialog
        open={blockedDialog.open}
        title={`Cannot Delete "${blockedDialog.category?.name.en ?? ''}"`}
        reason={blockedDialog.reason}
        onClose={() => setBlockedDialog({ open: false, category: null, reason: '' })}
        onDisableInstead={
          blockedDialog.category && blockedDialog.category.status === 'Active'
            ? () => {
                toggleProductCategoryStatus(blockedDialog.category!.id);
                showToast(`Disabled Product Category "${blockedDialog.category!.name.en}"`);
              }
            : undefined
        }
        disableLabel="Disable Category Instead"
      />
    </div>
  );
};
