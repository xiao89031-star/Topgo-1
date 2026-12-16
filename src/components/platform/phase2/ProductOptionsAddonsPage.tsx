import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Edit3,
  Plus,
  Power,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase2Catalog } from '../../../context/PlatformCatalogPhase2Context';
import {
  OptionSelectionType,
  ProductOptionGroup,
  ProductOptionValue,
} from '../../../types/platformCatalogPhase2';
import { Phase1Status } from '../../../types/platformConfigPhase1';
import { PlatformEmptyState } from '../PlatformUi';
import {
  MultilingualNameFields,
  Phase1PageHeader,
  Phase1StatusBadge,
} from '../phase1/Phase1SharedUi';

type ViewMode = 'list' | 'create' | 'edit';

interface OptionGroupDraft {
  id?: string;
  code: string;
  name: { en: string; km: string; zh: string };
  verticalId: string;
  productCategoryIds: string[];
  selectionType: OptionSelectionType;
  required: boolean;
  minSelection: number;
  maxSelection: number;
  values: ProductOptionValue[];
  status: Phase1Status;
  assignedProductIds: string[];
}

export const ProductOptionsAddonsPage: React.FC = () => {
  const { verticals, productCategories } = usePhase1Config();
  const { optionGroups, products, saveOptionGroup, toggleOptionGroupStatus } =
    usePhase2Catalog();

  const [view, setView] = useState<ViewMode>('list');
  const [bannerMsg, setBannerMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [selectionFilter, setSelectionFilter] = useState<'ALL' | OptionSelectionType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | Phase1Status>('ALL');

  const [draft, setDraft] = useState<OptionGroupDraft | null>(null);
  const [formError, setFormError] = useState('');

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return optionGroups.filter((g) => {
      if (verticalFilter !== 'ALL' && g.verticalId !== verticalFilter) return false;
      if (selectionFilter !== 'ALL' && g.selectionType !== selectionFilter) return false;
      if (statusFilter !== 'ALL' && g.status !== statusFilter) return false;
      if (q) {
        const hit =
          g.name.en.toLowerCase().includes(q) ||
          g.name.km.toLowerCase().includes(q) ||
          g.name.zh.toLowerCase().includes(q) ||
          g.code.toLowerCase().includes(q) ||
          g.values.some((v) => v.name.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [optionGroups, search, verticalFilter, selectionFilter, statusFilter]);

  const openCreate = () => {
    const defaultVert = verticals[0]?.id ?? 'vert_food';
    setFormError('');
    setDraft({
      code: '',
      name: { en: '', km: '', zh: '' },
      verticalId: defaultVert,
      productCategoryIds: [],
      selectionType: 'Single Selection',
      required: false,
      minSelection: 0,
      maxSelection: 1,
      values: [
        {
          id: `ov_${Date.now().toString(36)}_1`,
          name: '',
          additionalPrice: 0,
          status: 'Active',
          displayOrder: 1,
        },
      ],
      status: 'Active',
      assignedProductIds: [],
    });
    setView('create');
  };

  const openEdit = (g: ProductOptionGroup) => {
    const assignedIds = products
      .filter((p) => p.optionGroupIds.includes(g.id))
      .map((p) => p.id);
    setFormError('');
    setDraft({
      id: g.id,
      code: g.code,
      name: { ...g.name },
      verticalId: g.verticalId,
      productCategoryIds: [...g.productCategoryIds],
      selectionType: g.selectionType,
      required: g.required,
      minSelection: g.minSelection,
      maxSelection: g.maxSelection,
      values: g.values.map((v) => ({ ...v })),
      status: g.status,
      assignedProductIds: assignedIds,
    });
    setView('edit');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const res = saveOptionGroup({
      id: draft.id,
      code: draft.code,
      name: draft.name,
      verticalId: draft.verticalId,
      productCategoryIds: draft.productCategoryIds,
      selectionType: draft.selectionType,
      required: draft.required,
      minSelection: Number(draft.minSelection),
      maxSelection: Number(draft.maxSelection),
      values: draft.values,
      status: draft.status,
      assignedProductIds: draft.assignedProductIds,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not save option group.');
      return;
    }
    setBannerMsg(
      draft.id
        ? `Updated Option Group "${draft.name.en.trim()}" and synced to ${draft.assignedProductIds.length} product(s).`
        : `Created Option Group "${draft.name.en.trim()}" and linked to ${draft.assignedProductIds.length} product(s).`
    );
    setView('list');
  };

  if ((view === 'create' || view === 'edit') && draft) {
    const vertCategories = productCategories.filter((c) => c.verticalId === draft.verticalId);
    const vertProducts = products.filter((p) => p.verticalId === draft.verticalId);

    return (
      <div>
        <Phase1PageHeader
          title={
            view === 'create'
              ? 'Create Option Group'
              : `Edit Option Group — ${draft.name.en || draft.code}`
          }
          subtitle="Define customer modifiers, add-ons, selection limits, extra pricing, and assign to matching catalog products."
          backLabel="Back to Options & Add-ons List"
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
                label="Option Group Name"
                value={draft.name}
                onChange={(name) => setDraft({ ...draft, name })}
                enPlaceholder="e.g., Spicy Level, Drink Sugar Level, Room Add-ons"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Option Group Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={draft.code}
                onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                placeholder="e.g., DRINK_SUGAR_LEVEL"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Business Vertical <span className="text-rose-500">*</span>
              </label>
              <select
                value={draft.verticalId}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    verticalId: e.target.value,
                    productCategoryIds: [],
                    assignedProductIds: [],
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {verticals.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Selection Type
              </label>
              <select
                value={draft.selectionType}
                onChange={(e) => {
                  const st = e.target.value as OptionSelectionType;
                  setDraft({
                    ...draft,
                    selectionType: st,
                    maxSelection: st === 'Single Selection' ? 1 : Math.max(2, draft.maxSelection),
                  });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="Single Selection">Single Selection</option>
                <option value="Multiple Selection">Multiple Selection</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Requirement</label>
              <button
                type="button"
                onClick={() => {
                  const nextReq = !draft.required;
                  setDraft({
                    ...draft,
                    required: nextReq,
                    minSelection: nextReq ? Math.max(1, draft.minSelection) : 0,
                  });
                }}
                className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold text-left cursor-pointer ${
                  draft.required
                    ? 'border-orange-500 bg-orange-50 text-orange-800'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                {draft.required ? 'Required' : 'Optional'}
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Min / Max Selection
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  min="0"
                  value={draft.minSelection}
                  onChange={(e) => setDraft({ ...draft, minSelection: Number(e.target.value) })}
                  aria-label="Minimum selection"
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                />
                <input
                  type="number"
                  min="1"
                  value={draft.maxSelection}
                  onChange={(e) => setDraft({ ...draft, maxSelection: Number(e.target.value) })}
                  aria-label="Maximum selection"
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as Phase1Status })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Applicable Categories */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700">
              Applicable Product Categories ({draft.productCategoryIds.length})
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {vertCategories.map((c) => {
                const checked = draft.productCategoryIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        productCategoryIds: checked
                          ? draft.productCategoryIds.filter((id) => id !== c.id)
                          : [...draft.productCategoryIds, c.id],
                      })
                    }
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs text-left cursor-pointer ${
                      checked
                        ? 'border-orange-500 bg-orange-50 text-orange-900 font-medium'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <span className="truncate">{c.name.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Option Values Editor */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Option Values ({draft.values.length}) <span className="text-rose-500">*</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    values: [
                      ...draft.values,
                      {
                        id: `ov_${Date.now().toString(36)}_${draft.values.length + 1}`,
                        name: '',
                        additionalPrice: 0,
                        status: 'Active',
                        displayOrder: draft.values.length + 1,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
              >
                <Plus className="w-3 h-3 text-orange-500" />
                <span>Add Option Value</span>
              </button>
            </div>

            <div className="space-y-2">
              {draft.values.map((val, idx) => (
                <div
                  key={val.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg border border-slate-200 bg-slate-50/50"
                >
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      value={val.name}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          values: draft.values.map((v, i) =>
                            i === idx ? { ...v, name: e.target.value } : v
                          ),
                        })
                      }
                      placeholder={`Option value #${idx + 1} (e.g., Extra Cheese, 50% Sugar)`}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                        +$
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.05"
                        value={val.additionalPrice}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            values: draft.values.map((v, i) =>
                              i === idx
                                ? { ...v, additionalPrice: Number(e.target.value) }
                                : v
                            ),
                          })
                        }
                        aria-label="Additional price"
                        className="w-full pl-7 pr-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-mono bg-white"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <select
                      value={val.status}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          values: draft.values.map((v, i) =>
                            i === idx ? { ...v, status: e.target.value as Phase1Status } : v
                          ),
                        })
                      }
                      className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                    <span className="text-[11px] font-mono text-slate-400">#{idx + 1}</span>
                    {draft.values.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            values: draft.values.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label="Remove option value"
                        className="p-1.5 rounded border border-slate-200 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Assign to Multiple Products */}
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <span className="block text-xs font-semibold text-slate-700">
              Assign Option Group to Products ({draft.assignedProductIds.length} linked)
            </span>
            {vertProducts.length === 0 ? (
              <p className="text-xs text-slate-500">No products under this vertical yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {vertProducts.map((p) => {
                  const checked = draft.assignedProductIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          assignedProductIds: checked
                            ? draft.assignedProductIds.filter((id) => id !== p.id)
                            : [...draft.assignedProductIds, p.id],
                        })
                      }
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs text-left cursor-pointer ${
                        checked
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-medium'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate">{p.name.en}</p>
                        <p className="text-[10px] font-mono text-slate-500">{p.id}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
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
              {view === 'create' ? 'Create Option Group' : 'Save Option Group'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <Phase1PageHeader
        title="Options & Add-ons"
        subtitle="Manage reusable single/multi-select modifiers, drink customizations, food toppings, and hotel or spa add-ons."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Option Group</span>
          </button>
        }
      />

      {bannerMsg && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 flex items-center justify-between text-xs text-emerald-800">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {bannerMsg}
          </span>
          <button
            type="button"
            onClick={() => setBannerMsg('')}
            className="font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search option group, code, or value..."
            className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <select
          value={verticalFilter}
          onChange={(e) => setVerticalFilter(e.target.value)}
          aria-label="Filter by Vertical"
          className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
        >
          <option value="ALL">All Verticals</option>
          {verticals.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name.en}
            </option>
          ))}
        </select>
        <select
          value={selectionFilter}
          onChange={(e) => setSelectionFilter(e.target.value as 'ALL' | OptionSelectionType)}
          aria-label="Filter by Selection Type"
          className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
        >
          <option value="ALL">All Selection Types</option>
          <option value="Single Selection">Single Selection</option>
          <option value="Multiple Selection">Multiple Selection</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | Phase1Status)}
          aria-label="Filter by Status"
          className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
        >
          <option value="ALL">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {filteredGroups.length === 0 ? (
        <PlatformEmptyState
          title="No Option Groups found"
          description="Create a new modifier or add-on group to attach to Food, Drinks, Hotel, or SPA products."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Option Group</th>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Vertical</th>
                  <th className="py-3 px-4">Selection Rules</th>
                  <th className="py-3 px-4">Option Values</th>
                  <th className="py-3 px-4">Assigned Products</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredGroups.map((g) => {
                  const vert = verticals.find((v) => v.id === g.verticalId);
                  const assignedCount = products.filter((p) =>
                    p.optionGroupIds.includes(g.id)
                  ).length;
                  return (
                    <tr key={g.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{g.name.en}</p>
                        <p className="text-[11px] text-slate-500">
                          {g.name.zh || g.name.km || '—'}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                        {g.code}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                          {vert?.name.en ?? g.verticalId}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-medium text-slate-800">{g.selectionType}</p>
                        <p className="text-[11px] text-slate-500">
                          {g.required ? 'Required' : 'Optional'} · Min {g.minSelection} / Max{' '}
                          {g.maxSelection}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {g.values.map((v) => (
                            <span
                              key={v.id}
                              className="inline-flex items-center px-2 py-0.5 rounded border border-slate-200 bg-white text-[11px] text-slate-700"
                            >
                              {v.name}
                              {v.additionalPrice > 0 && (
                                <span className="ml-1 font-mono text-orange-600">
                                  +${v.additionalPrice.toFixed(2)}
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                        {assignedCount} product(s)
                      </td>
                      <td className="py-3 px-4">
                        <Phase1StatusBadge status={g.status} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(g)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit / Assign</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              toggleOptionGroupStatus(g.id);
                              setBannerMsg(
                                `Option Group "${g.name.en}" is now ${
                                  g.status === 'Active' ? 'Inactive' : 'Active'
                                }.`
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <Power className="w-3 h-3" />
                            <span>{g.status === 'Active' ? 'Disable' : 'Enable'}</span>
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
