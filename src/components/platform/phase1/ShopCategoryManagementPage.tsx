import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Edit3,
  FolderTree,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { useTopGo } from '../../../context/TopGoContext';
import { Phase1Status, PlatformShopCategory } from '../../../types/platformConfigPhase1';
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

interface ShopCatFormState {
  id?: string;
  code: string;
  name: { en: string; km: string; zh: string };
  description: string;
  icon: string;
  imageUrl: string;
  verticalId: string;
  parentId: string;
  displayOrder: number;
  status: Phase1Status;
}

export const ShopCategoryManagementPage: React.FC = () => {
  const { showToast } = useTopGo();
  const {
    verticals,
    shopCategories,
    shops,
    getVerticalById,
    getShopCategoryShopCount,
    saveShopCategory,
    toggleShopCategoryStatus,
    deleteShopCategory,
  } = usePhase1Config();

  const [view, setView] = useState<'list' | 'form'>('list');
  const [search, setSearch] = useState('');
  const [verticalFilter, setVerticalFilter] = useState<string>('ALL');
  const [parentFilter, setParentFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'All' | Phase1Status>('All');
  const [collapsedParents, setCollapsedParents] = useState<Record<string, boolean>>({});

  const defaultVerticalId = verticals.find((v) => v.status === 'Active')?.id ?? verticals[0]?.id ?? '';

  const [form, setForm] = useState<ShopCatFormState>({
    code: '',
    name: { en: '', km: '', zh: '' },
    description: '',
    icon: 'Store',
    imageUrl: '',
    verticalId: defaultVerticalId,
    parentId: '',
    displayOrder: 1,
    status: 'Active',
  });
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [formError, setFormError] = useState('');
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);

  const [deleteCandidate, setDeleteCandidate] = useState<PlatformShopCategory | null>(null);
  const [blockedDialog, setBlockedDialog] = useState<{
    open: boolean;
    category: PlatformShopCategory | null;
    reason: string;
  }>({ open: false, category: null, reason: '' });

  const parentCategoriesAll = useMemo(
    () =>
      shopCategories
        .filter((c) => !c.parentId)
        .filter((c) => verticalFilter === 'ALL' || c.verticalId === verticalFilter)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [shopCategories, verticalFilter]
  );

  // Build hierarchical display rows
  const treeRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matchesSearch = (c: PlatformShopCategory) =>
      !q ||
      c.name.en.toLowerCase().includes(q) ||
      c.name.km.toLowerCase().includes(q) ||
      c.name.zh.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q);

    const matchesStatus = (c: PlatformShopCategory) =>
      statusFilter === 'All' || c.status === statusFilter;

    const matchesVertical = (c: PlatformShopCategory) =>
      verticalFilter === 'ALL' || c.verticalId === verticalFilter;

    const parents = shopCategories
      .filter((c) => !c.parentId && matchesVertical(c))
      .filter((p) => parentFilter === 'ALL' || parentFilter === 'TOP_ONLY' || p.id === parentFilter)
      .sort((a, b) => {
        const va = getVerticalById(a.verticalId)?.displayOrder ?? 99;
        const vb = getVerticalById(b.verticalId)?.displayOrder ?? 99;
        if (va !== vb) return va - vb;
        return a.displayOrder - b.displayOrder;
      });

    const rows: {
      category: PlatformShopCategory;
      level: 0 | 1;
      childrenCount: number;
    }[] = [];

    for (const parent of parents) {
      const allChildren = shopCategories
        .filter((c) => c.parentId === parent.id)
        .sort((a, b) => a.displayOrder - b.displayOrder);

      const filteredChildren =
        parentFilter === 'TOP_ONLY'
          ? []
          : allChildren.filter((ch) => matchesSearch(ch) && matchesStatus(ch));

      const parentMatchesSelf = matchesSearch(parent) && matchesStatus(parent);

      if (!parentMatchesSelf && filteredChildren.length === 0) {
        continue;
      }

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
    shopCategories,
    search,
    verticalFilter,
    parentFilter,
    statusFilter,
    collapsedParents,
    getVerticalById,
  ]);

  const openCreateForm = (presetParent?: PlatformShopCategory) => {
    const vertId = presetParent?.verticalId ?? (verticalFilter !== 'ALL' ? verticalFilter : defaultVerticalId);
    const siblingCount = shopCategories.filter(
      (c) => c.verticalId === vertId && (presetParent ? c.parentId === presetParent.id : !c.parentId)
    ).length;
    const next: ShopCatFormState = {
      code: '',
      name: { en: '', km: '', zh: '' },
      description: '',
      icon: presetParent?.icon ?? getVerticalById(vertId)?.icon ?? 'Store',
      imageUrl: '',
      verticalId: vertId,
      parentId: presetParent?.id ?? '',
      displayOrder: siblingCount + 1,
      status: 'Active',
    };
    setForm(next);
    setInitialSnapshot(JSON.stringify(next));
    setFormError('');
    setView('form');
  };

  const openEditForm = (cat: PlatformShopCategory) => {
    const next: ShopCatFormState = {
      id: cat.id,
      code: cat.code,
      name: { ...cat.name },
      description: cat.description,
      icon: cat.icon,
      imageUrl: cat.imageUrl ?? '',
      verticalId: cat.verticalId,
      parentId: cat.parentId ?? '',
      displayOrder: cat.displayOrder,
      status: cat.status,
    };
    setForm(next);
    setInitialSnapshot(JSON.stringify(next));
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

  const eligibleParentOptions = useMemo(() => {
    return shopCategories.filter(
      (c) =>
        c.verticalId === form.verticalId &&
        !c.parentId &&
        c.id !== form.id
    );
  }, [shopCategories, form.verticalId, form.id]);

  const editingCategoryHasDependencies = useMemo(() => {
    if (!form.id) return false;
    const hasChildren = shopCategories.some((c) => c.parentId === form.id);
    const usedByShops = shops.some((s) => s.shopCategoryIds.includes(form.id!));
    return hasChildren || usedByShops;
  }, [form.id, shopCategories, shops]);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = saveShopCategory({
      id: form.id,
      code: form.code,
      name: form.name,
      description: form.description,
      icon: form.icon,
      imageUrl: form.imageUrl || undefined,
      verticalId: form.verticalId,
      parentId: form.parentId || null,
      displayOrder: form.displayOrder,
      status: form.status,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not save Shop Category.');
      return;
    }
    showToast(
      form.id
        ? `Updated Shop Category "${form.name.en.trim()}"`
        : `Created Shop Category "${form.name.en.trim()}"`
    );
    setView('list');
  };

  const handleAttemptDelete = (cat: PlatformShopCategory) => {
    const childCount = shopCategories.filter((c) => c.parentId === cat.id).length;
    const shopCount = shops.filter((s) => s.shopCategoryIds.includes(cat.id)).length;
    if (childCount > 0 || shopCount > 0) {
      const res = deleteShopCategory(cat.id);
      setBlockedDialog({
        open: true,
        category: cat,
        reason: res.error || 'This Shop Category is referenced by subcategories or shops.',
      });
      return;
    }
    setDeleteCandidate(cat);
  };

  if (view === 'form') {
    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={form.id ? `Edit Shop Category — ${form.name.en || form.code}` : 'Create Shop Category'}
          subtitle="Shop Categories classify Merchants & Shops under a specific Business Vertical (separate from Product Categories)."
          backLabel="Back to Shop Categories"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Vertical *
                </label>
                <select
                  value={form.verticalId}
                  disabled={editingCategoryHasDependencies}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      verticalId: e.target.value,
                      parentId: '',
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {verticals.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name.en} ({v.code}){v.status === 'Inactive' ? ' [Inactive]' : ''}
                    </option>
                  ))}
                </select>
                {editingCategoryHasDependencies && (
                  <p className="text-[11px] text-amber-700 mt-1">
                    Locked while category has subcategories or assigned shops.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Parent Category
                </label>
                <select
                  value={form.parentId}
                  onChange={(e) => setForm((prev) => ({ ...prev, parentId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">None (Top-Level Parent Category)</option>
                  {eligibleParentOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name.en} ({p.code})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Parent options are scoped to the selected Business Vertical.
                </p>
              </div>
            </div>

            <MultilingualNameFields
              label="Category Name"
              value={form.name}
              onChange={(name) => setForm((prev) => ({ ...prev, name }))}
              enPlaceholder="e.g., Chinese Restaurant, Coffee Shop"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  placeholder="e.g., FOOD_CHINESE"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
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
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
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
                placeholder="Describe which types of shops belong in this category..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              <Phase1IconSelector
                label="Category Icon"
                value={form.icon}
                onChange={(icon) => setForm((prev) => ({ ...prev, icon }))}
              />
              <Phase1ImageSelector
                label="Category Image"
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
              {form.id ? 'Save Category Changes' : 'Create Shop Category'}
            </button>
          </div>
        </form>

        <PlatformConfirmDialog
          open={discardDialogOpen}
          title="Discard Unsaved Changes?"
          description="You have unsaved edits in this Shop Category form. Leave without saving?"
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
        title="Shop Category Management"
        subtitle="Organize parent shop categories and subcategories per Business Vertical for Merchant & Shop classification."
        actions={
          <button
            type="button"
            onClick={() => openCreateForm()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Shop Category</span>
          </button>
        }
      />

      {/* Filter Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shop category name or code..."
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
            <option value="TOP_ONLY">Parent Categories Only</option>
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
              if (allCollapsed) {
                setCollapsedParents({});
              } else {
                const map: Record<string, boolean> = {};
                parentCategoriesAll.forEach((p) => {
                  map[p.id] = true;
                });
                setCollapsedParents(map);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span>Toggle Tree</span>
          </button>
        </div>
      </div>

      {/* Hierarchical Table */}
      {treeRows.length === 0 ? (
        <PlatformEmptyState
          title="No Shop Categories match your filters"
          description="Adjust the vertical, parent, or search filter, or create a new Shop Category."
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
                  <th className="py-3 px-4 font-semibold">Subcategories</th>
                  <th className="py-3 px-4 font-semibold">Assigned Shops</th>
                  <th className="py-3 px-4 font-semibold">Order</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {treeRows.map(({ category: cat, level, childrenCount }) => {
                  const vert = getVerticalById(cat.verticalId);
                  const shopCount = getShopCategoryShopCount(cat.id);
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
                        <div
                          className={`flex items-center gap-2 ${level === 1 ? 'pl-7' : ''}`}
                        >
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
                              className={`${
                                level === 0
                                  ? 'font-bold text-slate-900'
                                  : 'font-medium text-slate-800'
                              }`}
                            >
                              {cat.name.en}
                            </span>
                            <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                              {[cat.name.km, cat.name.zh].filter(Boolean).join(' · ') || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                        {cat.code}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                          <span>{vert?.name.en ?? cat.verticalId}</span>
                          {vert?.status === 'Inactive' && (
                            <span className="text-amber-700">(Inactive)</span>
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-600">
                        {level === 0 ? childrenCount : '—'}
                      </td>
                      <td className="py-3 px-4 tabular-nums font-medium text-slate-700">
                        {shopCount}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-500">
                        #{cat.displayOrder}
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
                              title="Add Subcategory"
                              className="px-2 py-1 rounded text-[11px] font-semibold text-orange-600 hover:bg-orange-50 cursor-pointer"
                            >
                              + Sub
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditForm(cat)}
                            title="Edit Shop Category"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              toggleShopCategoryStatus(cat.id);
                              showToast(
                                `Shop Category "${cat.name.en}" ${cat.status === 'Active' ? 'disabled' : 'enabled'}`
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
                            title="Delete Shop Category"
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
        title={`Delete Shop Category "${deleteCandidate?.name.en}"?`}
        description="This Shop Category has no child subcategories or assigned shops and will be removed from this session."
        confirmLabel="Delete Category"
        tone="danger"
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (!deleteCandidate) return;
          const res = deleteShopCategory(deleteCandidate.id);
          if (res.ok) {
            showToast(`Deleted Shop Category "${deleteCandidate.name.en}"`);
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
                toggleShopCategoryStatus(blockedDialog.category!.id);
                showToast(`Disabled Shop Category "${blockedDialog.category!.name.en}"`);
              }
            : undefined
        }
        disableLabel="Disable Category Instead"
      />
    </div>
  );
};
