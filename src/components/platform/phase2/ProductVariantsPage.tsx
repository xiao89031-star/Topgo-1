import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Grid2x2,
  Layers,
  Plus,
  Power,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase2Catalog } from '../../../context/PlatformCatalogPhase2Context';
import {
  ProductVariantGroup,
  ProductVariantItem,
} from '../../../types/platformCatalogPhase2';
import { Phase1Status } from '../../../types/platformConfigPhase1';
import { PlatformConfirmDialog, PlatformEmptyState } from '../PlatformUi';
import { Phase1PageHeader } from '../phase1/Phase1SharedUi';
import { CatalogStatusBadge, formatMoney } from './Phase2SharedUi';

type VariantTab = 'variants_list' | 'group_config';

export const ProductVariantsPage: React.FC = () => {
  const { verticals } = usePhase1Config();
  const {
    products,
    variantGroups,
    variants,
    saveVariantGroup,
    deleteVariantGroup,
    generateVariantMatrix,
    saveVariantItem,
    toggleVariantStatus,
    deleteVariantItem,
  } = usePhase2Catalog();

  const [tab, setTab] = useState<VariantTab>('variants_list');
  const [bannerMsg, setBannerMsg] = useState('');

  // List filters
  const [search, setSearch] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [productFilter, setProductFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | Phase1Status>('ALL');

  // Edit / Create Variant Modal
  const [variantModalOpen, setVariantModalOpen] = useState(false);
  const [editingVariantId, setEditingVariantId] = useState<string | undefined>(undefined);
  const [varProductId, setVarProductId] = useState(products[0]?.id ?? '');
  const [varLabel, setVarLabel] = useState('');
  const [varSku, setVarSku] = useState('');
  const [varPriceAdj, setVarPriceAdj] = useState('0');
  const [varTrackStock, setVarTrackStock] = useState(true);
  const [varStockQty, setVarStockQty] = useState('15');
  const [varStatus, setVarStatus] = useState<Phase1Status>('Active');
  const [varError, setVarError] = useState('');
  const [deleteVariantTarget, setDeleteVariantTarget] = useState<ProductVariantItem | null>(null);

  // Group Configuration state
  const [configProductId, setConfigProductId] = useState(
    products.find((p) => p.id === 'PRD-6004')?.id ?? products[0]?.id ?? ''
  );
  const [editingGroupId, setEditingGroupId] = useState<string | undefined>(undefined);
  const [groupName, setGroupName] = useState('');
  const [groupValuesText, setGroupValuesText] = useState('');
  const [groupError, setGroupError] = useState('');
  const [matrixTrackStock, setMatrixTrackStock] = useState(true);
  const [matrixDefaultStock, setMatrixDefaultStock] = useState('20');
  const [matrixMsg, setMatrixMsg] = useState('');
  const [deleteGroupTarget, setDeleteGroupTarget] = useState<ProductVariantGroup | null>(null);

  const filteredVariants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return variants.filter((v) => {
      const prod = products.find((p) => p.id === v.productId);
      if (verticalFilter !== 'ALL' && prod?.verticalId !== verticalFilter) return false;
      if (productFilter !== 'ALL' && v.productId !== productFilter) return false;
      if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
      if (q) {
        const hit =
          v.label.toLowerCase().includes(q) ||
          v.sku.toLowerCase().includes(q) ||
          v.productId.toLowerCase().includes(q) ||
          (prod?.name.en.toLowerCase().includes(q) ?? false);
        if (!hit) return false;
      }
      return true;
    });
  }, [variants, products, search, verticalFilter, productFilter, statusFilter]);

  const openEditVariant = (v: ProductVariantItem) => {
    setEditingVariantId(v.id);
    setVarProductId(v.productId);
    setVarLabel(v.label);
    setVarSku(v.sku);
    setVarPriceAdj(String(v.priceAdjustment));
    setVarTrackStock(v.trackInventory);
    setVarStockQty(v.stockQuantity !== null ? String(v.stockQuantity) : '0');
    setVarStatus(v.status);
    setVarError('');
    setVariantModalOpen(true);
  };

  const openCreateVariant = () => {
    const prod = products.find((p) => p.id === (productFilter !== 'ALL' ? productFilter : products[0]?.id));
    setEditingVariantId(undefined);
    setVarProductId(prod?.id ?? products[0]?.id ?? '');
    setVarLabel('');
    setVarSku('');
    setVarPriceAdj('0');
    setVarTrackStock(true);
    setVarStockQty('15');
    setVarStatus('Active');
    setVarError('');
    setVariantModalOpen(true);
  };

  const handleSaveVariantModal = (e: React.FormEvent) => {
    e.preventDefault();
    const adj = Number(varPriceAdj);
    if (Number.isNaN(adj)) {
      setVarError('Price adjustment must be a valid number.');
      return;
    }
    const qty = varTrackStock ? Number(varStockQty) : null;
    if (varTrackStock && (qty === null || Number.isNaN(qty) || qty < 0)) {
      setVarError('Stock quantity must be 0 or greater.');
      return;
    }

    const existing = editingVariantId ? variants.find((v) => v.id === editingVariantId) : undefined;
    const res = saveVariantItem({
      id: editingVariantId,
      productId: varProductId,
      combination: existing?.combination ?? { Variant: varLabel.trim() },
      label: varLabel,
      sku: varSku,
      priceAdjustment: adj,
      stockQuantity: qty,
      trackInventory: varTrackStock,
      status: varStatus,
    });
    if (!res.ok) {
      setVarError(res.error || 'Failed to save variant.');
      return;
    }
    setVariantModalOpen(false);
    setBannerMsg(
      editingVariantId
        ? `Updated variant "${varLabel.trim()}" (${varSku.toUpperCase()}).`
        : `Created variant "${varLabel.trim()}" (${varSku.toUpperCase()}).`
    );
  };

  const selectedConfigProduct = products.find((p) => p.id === configProductId);
  const configGroups = variantGroups.filter((g) => g.productId === configProductId);
  const configVariants = variants.filter((v) => v.productId === configProductId);

  const matrixPreviewCombos = useMemo(() => {
    if (configGroups.length === 0) return [];
    let combos: string[][] = [[]];
    for (const grp of configGroups) {
      if (grp.values.length === 0) continue;
      const next: string[][] = [];
      for (const base of combos) {
        for (const val of grp.values) {
          next.push([...base, val]);
        }
      }
      combos = next;
    }
    const existingLabels = new Set(configVariants.map((v) => v.label.toLowerCase()));
    return combos.map((parts) => {
      const label = parts.join(' / ');
      return { label, exists: existingLabels.has(label.toLowerCase()) };
    });
  }, [configGroups, configVariants]);

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const values = groupValuesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = saveVariantGroup(configProductId, groupName, values, editingGroupId);
    if (!res.ok) {
      setGroupError(res.error || 'Could not save variant group.');
      return;
    }
    setGroupError('');
    setEditingGroupId(undefined);
    setGroupName('');
    setGroupValuesText('');
    setMatrixMsg('Variant group saved. Click "Generate Matrix Combinations" to create missing SKUs.');
  };

  const handleGenerateMatrix = () => {
    const qty = Number(matrixDefaultStock);
    if (Number.isNaN(qty) || qty < 0) {
      setGroupError('Default stock quantity must be non-negative.');
      return;
    }
    const res = generateVariantMatrix(configProductId, matrixTrackStock, qty);
    if (!res.ok) {
      setGroupError(res.error || 'Could not generate combinations.');
      return;
    }
    setGroupError('');
    setMatrixMsg(`Generated ${res.data} new variant combination(s) for ${selectedConfigProduct?.name.en}.`);
  };

  return (
    <div>
      <Phase1PageHeader
        title="Product Variants"
        subtitle="Manage variant SKUs, price adjustments, and multi-attribute combination matrices across all catalog products."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('variants_list')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                tab === 'variants_list'
                  ? 'border-orange-500 bg-orange-50 text-orange-700'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All Variants ({variants.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('group_config')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                tab === 'group_config'
                  ? 'border-orange-500 bg-orange-50 text-orange-700'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Grid2x2 className="w-3.5 h-3.5" />
              <span>Variant Group Configuration</span>
            </button>
            <button
              type="button"
              onClick={openCreateVariant}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Variant SKU</span>
            </button>
          </div>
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

      {tab === 'variants_list' ? (
        <>
          <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search variant, SKU, or product..."
                className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <select
              value={verticalFilter}
              onChange={(e) => setVerticalFilter(e.target.value)}
              aria-label="Filter by Vertical"
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white"
            >
              <option value="ALL">All Verticals</option>
              {verticals.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name.en}
                </option>
              ))}
            </select>
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              aria-label="Filter by Product"
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white"
            >
              <option value="ALL">All Products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} · {p.name.en}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | Phase1Status)}
              aria-label="Filter by Status"
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white"
            >
              <option value="ALL">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {filteredVariants.length === 0 ? (
            <PlatformEmptyState
              title="No variants match your filters"
              description="Try clearing filters or configure Variant Groups to generate combinations."
              action={
                <button
                  type="button"
                  onClick={() => setTab('group_config')}
                  className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Open Variant Group Configuration
                </button>
              }
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Product Name</th>
                      <th className="py-3 px-4">Product ID</th>
                      <th className="py-3 px-4">Vertical</th>
                      <th className="py-3 px-4">Variant Group</th>
                      <th className="py-3 px-4">Variant Options</th>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4">Price Adj.</th>
                      <th className="py-3 px-4">Final Price</th>
                      <th className="py-3 px-4">Inventory</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {filteredVariants.map((v) => {
                      const prod = products.find((p) => p.id === v.productId);
                      const vert = verticals.find((vt) => vt.id === prod?.verticalId);
                      const groupNames = Object.keys(v.combination).join(' × ') || 'Variant';
                      return (
                        <tr key={v.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {prod?.name.en ?? v.productId}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                            {v.productId}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                              {vert?.name.en ?? '—'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{groupNames}</td>
                          <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                            {v.label}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                            {v.sku}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {v.priceAdjustment >= 0 ? `+$${v.priceAdjustment.toFixed(2)}` : `-$${Math.abs(v.priceAdjustment).toFixed(2)}`}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                            {formatMoney(v.finalPrice, prod?.currency ?? 'USD')}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                            {v.trackInventory ? (
                              <span
                                className={
                                  (v.stockQuantity ?? 0) === 0
                                    ? 'text-rose-600 font-semibold'
                                    : (v.stockQuantity ?? 0) <= 8
                                      ? 'text-amber-700 font-semibold'
                                      : 'text-slate-800'
                                }
                              >
                                {v.stockQuantity ?? 0} units
                              </span>
                            ) : (
                              <span className="text-slate-400">Untracked</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <CatalogStatusBadge status={v.status} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                title="Edit Variant"
                                onClick={() => openEditVariant(v)}
                                className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title={v.status === 'Active' ? 'Disable Variant' : 'Enable Variant'}
                                onClick={() => {
                                  toggleVariantStatus(v.id);
                                  setBannerMsg(
                                    `Variant "${v.label}" (${v.sku}) set to ${
                                      v.status === 'Active' ? 'Inactive' : 'Active'
                                    }.`
                                  );
                                }}
                                className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Delete Variant"
                                onClick={() => setDeleteVariantTarget(v)}
                                className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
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
          )}
        </>
      ) : (
        /* VARIANT GROUP CONFIGURATION VIEW */
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Target Product for Variant Group Configuration
              </label>
              <select
                value={configProductId}
                onChange={(e) => {
                  setConfigProductId(e.target.value);
                  setEditingGroupId(undefined);
                  setGroupName('');
                  setGroupValuesText('');
                  setGroupError('');
                  setMatrixMsg('');
                }}
                className="w-full max-w-lg px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {products.map((p) => {
                  const v = verticals.find((vt) => vt.id === p.verticalId);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.id} · {p.name.en} ({v?.name.en}) — Base {formatMoney(p.basePrice, p.currency)}
                    </option>
                  );
                })}
              </select>
            </div>
            {selectedConfigProduct && (
              <div className="text-xs text-slate-600 sm:text-right">
                <p>
                  Base Price:{' '}
                  <strong className="font-mono text-slate-900">
                    {formatMoney(selectedConfigProduct.basePrice, selectedConfigProduct.currency)}
                  </strong>
                </p>
                <p className="text-[11px] text-slate-500">
                  {configGroups.length} group(s) · {configVariants.length} generated SKU(s)
                </p>
              </div>
            )}
          </div>

          {matrixMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 flex items-center justify-between">
              <span>{matrixMsg}</span>
              <button
                type="button"
                onClick={() => setMatrixMsg('')}
                className="font-semibold hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Left: Create/Edit Variant Group + Existing Groups */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                {editingGroupId ? 'Edit Variant Group' : 'Add Variant Group'}
              </h2>
              {groupError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {groupError}
                </div>
              )}
              <form onSubmit={handleSaveGroup} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Variant Group Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="e.g., Color, Size, Cup Size, Room Configuration"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Variant Values (comma-separated) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={groupValuesText}
                    onChange={(e) => setGroupValuesText(e.target.value)}
                    placeholder="e.g., Black, White  or  S, M, L"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {editingGroupId ? 'Update Group' : 'Save Variant Group'}
                  </button>
                  {editingGroupId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGroupId(undefined);
                        setGroupName('');
                        setGroupValuesText('');
                      }}
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>

              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <p className="text-xs font-semibold text-slate-700">
                  Configured Groups ({configGroups.length})
                </p>
                {configGroups.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No variant groups yet. Add groups like Color and Size above.
                  </p>
                ) : (
                  configGroups.map((g) => (
                    <div
                      key={g.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{g.name}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {g.values.map((val) => (
                            <span
                              key={val}
                              className="px-2 py-0.5 rounded border border-slate-200 bg-white text-[11px] font-medium text-slate-700"
                            >
                              {val}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGroupId(g.id);
                            setGroupName(g.name);
                            setGroupValuesText(g.values.join(', '));
                          }}
                          className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteGroupTarget(g)}
                          className="p-1.5 rounded border border-slate-200 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right: Combination Matrix Generator */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-sm">
                    Combination Matrix Generator
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Auto-generates unique non-duplicate variant SKUs from active groups.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Track Stock on Generated Variants
                  </label>
                  <button
                    type="button"
                    onClick={() => setMatrixTrackStock((v) => !v)}
                    className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold text-left cursor-pointer ${
                      matrixTrackStock
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {matrixTrackStock ? 'Track Inventory: Yes' : 'Track Inventory: No'}
                  </button>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Default Opening Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={!matrixTrackStock}
                    value={matrixDefaultStock}
                    onChange={(e) => setMatrixDefaultStock(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono bg-white disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Matrix Preview ({matrixPreviewCombos.length} total combinations)
                </p>
                {matrixPreviewCombos.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                    Add at least one Variant Group with values to preview matrix combinations.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-2.5 rounded-lg border border-slate-200">
                    {matrixPreviewCombos.map((c) => (
                      <span
                        key={c.label}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium ${
                          c.exists
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-orange-200 bg-orange-50 text-orange-800'
                        }`}
                      >
                        <span>{c.label}</span>
                        <span className="text-[10px] opacity-75">
                          {c.exists ? '(Active)' : '(New)'}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={matrixPreviewCombos.every((c) => c.exists) || matrixPreviewCombos.length === 0}
                onClick={handleGenerateMatrix}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Generate Missing Matrix Combinations</span>
              </button>
            </div>
          </div>

          {/* Generated Variants Table for Selected Product */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                Variants on {selectedConfigProduct?.name.en ?? configProductId} ({configVariants.length})
              </h3>
            </div>
            {configVariants.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No variants generated for this product yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-2.5 px-4">Combination</th>
                      <th className="py-2.5 px-4">SKU</th>
                      <th className="py-2.5 px-4">Price Adj.</th>
                      <th className="py-2.5 px-4">Final Price</th>
                      <th className="py-2.5 px-4">Stock</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {configVariants.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{v.label}</td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-slate-700">{v.sku}</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                          {v.priceAdjustment >= 0 ? `+$${v.priceAdjustment.toFixed(2)}` : `-$${Math.abs(v.priceAdjustment).toFixed(2)}`}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums font-bold text-slate-900">
                          {formatMoney(v.finalPrice, selectedConfigProduct?.currency ?? 'USD')}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                          {v.trackInventory ? `${v.stockQuantity ?? 0} units` : 'Untracked'}
                        </td>
                        <td className="py-2.5 px-4">
                          <CatalogStatusBadge status={v.status} />
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditVariant(v)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer mr-1"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleVariantStatus(v.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <Power className="w-3 h-3" />
                            <span>{v.status === 'Active' ? 'Disable' : 'Enable'}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit / Add Variant Modal */}
      {variantModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Product Variant"
        >
          <form
            onSubmit={handleSaveVariantModal}
            className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                {editingVariantId ? 'Edit Product Variant' : 'Add Product Variant'}
              </h2>
              <button
                type="button"
                onClick={() => setVariantModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              {varError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800 font-medium">
                  {varError}
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product</label>
                <select
                  disabled={Boolean(editingVariantId)}
                  value={varProductId}
                  onChange={(e) => setVarProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} · {p.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Variant Option Label *
                </label>
                <input
                  type="text"
                  value={varLabel}
                  onChange={(e) => setVarLabel(e.target.value)}
                  placeholder="e.g., Black / XL"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unique SKU *</label>
                  <input
                    type="text"
                    value={varSku}
                    onChange={(e) => setVarSku(e.target.value.toUpperCase())}
                    placeholder="e.g., TSHIRT-BLK-XL"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Price Adjustment ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={varPriceAdj}
                    onChange={(e) => setVarPriceAdj(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stock Tracking</label>
                  <button
                    type="button"
                    onClick={() => setVarTrackStock((v) => !v)}
                    className={`w-full px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer ${
                      varTrackStock
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {varTrackStock ? 'Tracked' : 'Untracked'}
                  </button>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    min="0"
                    disabled={!varTrackStock}
                    value={varStockQty}
                    onChange={(e) => setVarStockQty(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono disabled:bg-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={varStatus}
                  onChange={(e) => setVarStatus(e.target.value as Phase1Status)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVariantModalOpen(false)}
                className="px-3.5 py-2 border border-slate-300 bg-white rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Save Variant
              </button>
            </div>
          </form>
        </div>
      )}

      <PlatformConfirmDialog
        open={Boolean(deleteVariantTarget)}
        title="Delete Variant SKU"
        description={
          deleteVariantTarget
            ? `Delete variant "${deleteVariantTarget.label}" (${deleteVariantTarget.sku})?`
            : ''
        }
        confirmLabel="Delete Variant"
        tone="danger"
        onCancel={() => setDeleteVariantTarget(null)}
        onConfirm={() => {
          if (deleteVariantTarget) {
            deleteVariantItem(deleteVariantTarget.id);
            setBannerMsg(`Deleted variant ${deleteVariantTarget.sku}.`);
          }
          setDeleteVariantTarget(null);
        }}
      />

      <PlatformConfirmDialog
        open={Boolean(deleteGroupTarget)}
        title="Remove Variant Group"
        description={
          deleteGroupTarget
            ? `Remove variant group "${deleteGroupTarget.name}" from matrix configuration? Existing generated SKUs stay untouched until deleted individually.`
            : ''
        }
        confirmLabel="Remove Group"
        tone="danger"
        onCancel={() => setDeleteGroupTarget(null)}
        onConfirm={() => {
          if (deleteGroupTarget) {
            deleteVariantGroup(deleteGroupTarget.id);
            setMatrixMsg(`Removed variant group "${deleteGroupTarget.name}".`);
          }
          setDeleteGroupTarget(null);
        }}
      />
    </div>
  );
};
