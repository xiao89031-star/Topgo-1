import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Edit3,
  Eye,
  Layers,
  Plus,
  Power,
  Search,
  Square,
  Store,
  Trash2,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { useTopGo } from '../../../context/TopGoContext';
import {
  ALL_SUPPORTED_FEATURES,
  ALL_SUPPORTED_PRODUCT_TYPES,
} from '../../../data/platformConfigPhase1Seed';
import {
  BusinessVertical,
  Phase1Status,
  SupportedFeatureOption,
  SupportedProductTypeOption,
} from '../../../types/platformConfigPhase1';
import { CategoryIcon, SafeImage } from '../../shared/TopGoBrand';
import { PlatformConfirmDialog, PlatformEmptyState } from '../PlatformUi';
import {
  MultilingualNameFields,
  Phase1IconSelector,
  Phase1ImageSelector,
  Phase1PageHeader,
  Phase1StatusBadge,
  SafeDeleteBlockedDialog,
} from './Phase1SharedUi';

interface VerticalFormState {
  id?: string;
  code: string;
  name: { en: string; km: string; zh: string };
  description: string;
  icon: string;
  bannerImage: string;
  supportedProductTypes: SupportedProductTypeOption[];
  supportedFeatures: SupportedFeatureOption[];
  displayOrder: number;
  status: Phase1Status;
}

function emptyVerticalForm(nextOrder: number): VerticalFormState {
  return {
    code: '',
    name: { en: '', km: '', zh: '' },
    description: '',
    icon: 'Store',
    bannerImage: '',
    supportedProductTypes: ['Physical Product'],
    supportedFeatures: ['Product Management', 'Order Management'],
    displayOrder: nextOrder,
    status: 'Active',
  };
}

function toVerticalForm(v: BusinessVertical): VerticalFormState {
  return {
    id: v.id,
    code: v.code,
    name: { ...v.name },
    description: v.description,
    icon: v.icon,
    bannerImage: v.bannerImage ?? '',
    supportedProductTypes: [...v.supportedProductTypes],
    supportedFeatures: [...v.supportedFeatures],
    displayOrder: v.displayOrder,
    status: v.status,
  };
}

export const BusinessVerticalManagementPage: React.FC = () => {
  const { showToast } = useTopGo();
  const {
    verticals,
    shopCategories,
    productCategories,
    attributeTemplates,
    merchants,
    shops,
    getVerticalStats,
    saveVertical,
    toggleVerticalStatus,
    deleteVertical,
  } = usePhase1Config();

  const [view, setView] = useState<'list' | 'form' | 'details'>('list');
  const [selectedVerticalId, setSelectedVerticalId] = useState<string | null>(null);
  const [detailsTab, setDetailsTab] = useState<
    'overview' | 'shop_categories' | 'product_categories' | 'templates' | 'merchants_shops'
  >('overview');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | Phase1Status>('All');
  const [sortBy, setSortBy] = useState<'order' | 'name' | 'updated'>('order');

  const [form, setForm] = useState<VerticalFormState>(() => emptyVerticalForm(verticals.length + 1));
  const [initialFormSnapshot, setInitialFormSnapshot] = useState('');
  const [formError, setFormError] = useState('');

  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<BusinessVertical | null>(null);
  const [blockedDialog, setBlockedDialog] = useState<{
    open: boolean;
    vertical: BusinessVertical | null;
    reason: string;
  }>({ open: false, vertical: null, reason: '' });

  const filteredVerticals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return verticals
      .filter((v) => {
        if (statusFilter !== 'All' && v.status !== statusFilter) return false;
        if (!q) return true;
        return (
          v.name.en.toLowerCase().includes(q) ||
          v.name.km.toLowerCase().includes(q) ||
          v.name.zh.toLowerCase().includes(q) ||
          v.code.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.en.localeCompare(b.name.en);
        if (sortBy === 'updated') return b.updatedAt.localeCompare(a.updatedAt);
        return a.displayOrder - b.displayOrder;
      });
  }, [verticals, search, statusFilter, sortBy]);

  const activeVerticalCount = verticals.filter((v) => v.status === 'Active').length;
  const totalShopCategories = shopCategories.length;
  const totalProductCategories = productCategories.length;

  const isDirty = useMemo(
    () => view === 'form' && JSON.stringify(form) !== initialFormSnapshot,
    [view, form, initialFormSnapshot]
  );

  const openCreateForm = () => {
    const next = emptyVerticalForm(verticals.length + 1);
    setForm(next);
    setInitialFormSnapshot(JSON.stringify(next));
    setFormError('');
    setView('form');
  };

  const openEditForm = (v: BusinessVertical) => {
    const next = toVerticalForm(v);
    setForm(next);
    setInitialFormSnapshot(JSON.stringify(next));
    setFormError('');
    setView('form');
  };

  const openDetails = (id: string) => {
    setSelectedVerticalId(id);
    setDetailsTab('overview');
    setView('details');
  };

  const handleBackFromForm = () => {
    if (isDirty) {
      setDiscardDialogOpen(true);
    } else {
      setView('list');
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const result = saveVertical(form);
    if (!result.ok) {
      setFormError(result.error || 'Could not save Business Vertical.');
      return;
    }
    showToast(
      form.id
        ? `Updated Business Vertical "${form.name.en.trim()}"`
        : `Created Business Vertical "${form.name.en.trim()}"`
    );
    setView('list');
  };

  const handleAttemptDelete = (v: BusinessVertical) => {
    const stats = getVerticalStats(v.id);
    if (stats.totalReferences > 0) {
      const check = deleteVertical(v.id);
      setBlockedDialog({
        open: true,
        vertical: v,
        reason: check.error || 'This vertical is linked to existing configuration records.',
      });
      return;
    }
    setDeleteCandidate(v);
  };

  const toggleProductType = (pt: SupportedProductTypeOption) => {
    setForm((prev) => ({
      ...prev,
      supportedProductTypes: prev.supportedProductTypes.includes(pt)
        ? prev.supportedProductTypes.filter((x) => x !== pt)
        : [...prev.supportedProductTypes, pt],
    }));
  };

  const toggleFeature = (feat: SupportedFeatureOption) => {
    setForm((prev) => ({
      ...prev,
      supportedFeatures: prev.supportedFeatures.includes(feat)
        ? prev.supportedFeatures.filter((x) => x !== feat)
        : [...prev.supportedFeatures, feat],
    }));
  };

  if (view === 'form') {
    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={form.id ? `Edit Business Vertical — ${form.name.en || form.code}` : 'Create Business Vertical'}
          subtitle="Define industry-level product types, platform capabilities, and multilingual display settings."
          backLabel="Back to Vertical List"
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

            <MultilingualNameFields
              label="Vertical Name"
              value={form.name}
              onChange={(name) => setForm((prev) => ({ ...prev, name }))}
              enPlaceholder="e.g., Food, Drinks, Hotel"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vertical Code *
                </label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                  }
                  placeholder="e.g., FOOD, WELLNESS"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">Unique uppercase code</p>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Describe business models, merchants, and user offerings inside this vertical..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              <Phase1IconSelector
                label="Vertical Icon"
                value={form.icon}
                onChange={(icon) => setForm((prev) => ({ ...prev, icon }))}
              />
              <Phase1ImageSelector
                label="Banner / Cover Image"
                value={form.bannerImage}
                onChange={(bannerImage) => setForm((prev) => ({ ...prev, bannerImage }))}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
              <div className="space-y-2.5">
                <div>
                  <h2 className="text-xs font-bold text-slate-900">Supported Product Types</h2>
                  <p className="text-[11px] text-slate-500">
                    Select offering formats merchants in this vertical can publish.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_SUPPORTED_PRODUCT_TYPES.map((pt) => {
                    const checked = form.supportedProductTypes.includes(pt);
                    return (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => toggleProductType(pt)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                          checked
                            ? 'border-orange-500 bg-orange-50 text-orange-900 font-semibold'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-orange-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{pt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <h2 className="text-xs font-bold text-slate-900">Supported Features</h2>
                  <p className="text-[11px] text-slate-500">
                    Enable commerce, booking, and fulfillment workflows for this vertical.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_SUPPORTED_FEATURES.map((feat) => {
                    const checked = form.supportedFeatures.includes(feat);
                    return (
                      <button
                        key={feat}
                        type="button"
                        onClick={() => toggleFeature(feat)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                          checked
                            ? 'border-orange-500 bg-orange-50 text-orange-900 font-semibold'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-orange-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{feat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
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
              {form.id ? 'Save Vertical Changes' : 'Create Business Vertical'}
            </button>
          </div>
        </form>

        <PlatformConfirmDialog
          open={discardDialogOpen}
          title="Discard Unsaved Changes?"
          description="You have unsaved changes in this Business Vertical form. Leave without saving?"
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

  if (view === 'details' && selectedVerticalId) {
    const v = verticals.find((item) => item.id === selectedVerticalId);
    if (!v) {
      setView('list');
      return null;
    }
    const stats = getVerticalStats(v.id);
    const linkedShopCats = shopCategories.filter((c) => c.verticalId === v.id);
    const linkedProdCats = productCategories.filter((c) => c.verticalId === v.id);
    const linkedTemplates = attributeTemplates.filter((t) => t.verticalId === v.id);
    const linkedMerchants = merchants.filter((m) => m.verticalIds.includes(v.id));
    const linkedShops = shops.filter((s) => s.verticalId === v.id);

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={`${v.name.en} (${v.code})`}
          subtitle={v.description || 'Business Vertical architecture summary and linked entities.'}
          backLabel="Back to Vertical List"
          onBack={() => setView('list')}
          actions={
            <>
              <button
                type="button"
                onClick={() => {
                  toggleVerticalStatus(v.id);
                  showToast(
                    `${v.name.en} is now ${v.status === 'Active' ? 'Inactive' : 'Active'}`
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" />
                <span>{v.status === 'Active' ? 'Disable Vertical' : 'Enable Vertical'}</span>
              </button>
              <button
                type="button"
                onClick={() => openEditForm(v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Vertical</span>
              </button>
            </>
          }
        />

        {/* Hero Summary */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col md:flex-row gap-5 items-start">
          <div className="w-full md:w-52 h-32 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
            <SafeImage
              src={v.bannerImage}
              alt={v.name.en}
              fallbackTitle={v.name.en}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
                <CategoryIcon name={v.icon} className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-bold text-slate-900 text-base">{v.name.en}</h2>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {v.code}
                  </span>
                  <Phase1StatusBadge status={v.status} />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  KH: {v.name.km || '—'} · CN: {v.name.zh || '—'} · Display Order #{v.displayOrder}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
                <p className="text-[11px] text-slate-500">Shop Categories</p>
                <p className="font-display font-bold text-slate-900 text-base tabular-nums">
                  {stats.shopCategoryCount}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
                <p className="text-[11px] text-slate-500">Product Categories</p>
                <p className="font-display font-bold text-slate-900 text-base tabular-nums">
                  {stats.productCategoryCount}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
                <p className="text-[11px] text-slate-500">Templates / Attrs</p>
                <p className="font-display font-bold text-slate-900 text-base tabular-nums">
                  {stats.templateCount} / {stats.attributeCount}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
                <p className="text-[11px] text-slate-500">Merchants / Shops</p>
                <p className="font-display font-bold text-slate-900 text-base tabular-nums">
                  {stats.merchantCount} / {stats.shopCount}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Details Tabs */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="border-b border-slate-200 px-4 flex flex-wrap gap-1 bg-slate-50/70">
            {[
              { id: 'overview', label: 'Capabilities & Features' },
              { id: 'shop_categories', label: `Shop Categories (${linkedShopCats.length})` },
              { id: 'product_categories', label: `Product Categories (${linkedProdCats.length})` },
              { id: 'templates', label: `Attribute Templates (${linkedTemplates.length})` },
              {
                id: 'merchants_shops',
                label: `Merchants (${linkedMerchants.length}) & Shops (${linkedShops.length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDetailsTab(tab.id as typeof detailsTab)}
                className={`px-3.5 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                  detailsTab === tab.id
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5">
            {detailsTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-2.5">
                    Supported Product Types ({v.supportedProductTypes.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {v.supportedProductTypes.map((pt) => (
                      <span
                        key={pt}
                        className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-orange-800 text-xs font-medium"
                      >
                        {pt}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-2.5">
                    Enabled Platform Features ({v.supportedFeatures.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {v.supportedFeatures.map((feat) => (
                      <span
                        key={feat}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-medium"
                      >
                        {feat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {detailsTab === 'shop_categories' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4 font-semibold">Category</th>
                      <th className="py-2 pr-4 font-semibold">Code</th>
                      <th className="py-2 pr-4 font-semibold">Level</th>
                      <th className="py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {linkedShopCats.map((sc) => (
                      <tr key={sc.id}>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          {sc.parentId ? '↳ ' : ''}
                          {sc.name.en}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-slate-500">{sc.code}</td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {sc.parentId ? 'Subcategory' : 'Parent Category'}
                        </td>
                        <td className="py-2.5">
                          <Phase1StatusBadge status={sc.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {detailsTab === 'product_categories' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4 font-semibold">Product Category</th>
                      <th className="py-2 pr-4 font-semibold">Code</th>
                      <th className="py-2 pr-4 font-semibold">Attribute Template</th>
                      <th className="py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {linkedProdCats.map((pc) => {
                      const tpl = attributeTemplates.find((t) => t.id === pc.attributeTemplateId);
                      return (
                        <tr key={pc.id}>
                          <td className="py-2.5 pr-4 font-medium text-slate-900">
                            {pc.parentId ? '↳ ' : ''}
                            {pc.name.en}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-slate-500">{pc.code}</td>
                          <td className="py-2.5 pr-4 text-slate-700">
                            {tpl ? tpl.name : <span className="text-slate-400">Unassigned</span>}
                          </td>
                          <td className="py-2.5">
                            <Phase1StatusBadge status={pc.status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {detailsTab === 'templates' && (
              <div className="space-y-3">
                {linkedTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-lg border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-slate-900">{tpl.name}</span>
                        <span className="font-mono text-[11px] text-slate-500">{tpl.code}</span>
                        <Phase1StatusBadge status={tpl.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{tpl.description}</p>
                    </div>
                    <span className="text-xs font-semibold text-orange-600 tabular-nums">
                      {tpl.attributeIds.length} Attributes
                    </span>
                  </div>
                ))}
              </div>
            )}

            {detailsTab === 'merchants_shops' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-2">Assigned Merchants</h3>
                  <div className="space-y-2">
                    {linkedMerchants.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-lg border border-slate-200 px-3.5 py-2.5 flex items-center justify-between"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{m.merchantName}</p>
                          <p className="text-[11px] text-slate-500">
                            {m.id} · {m.contactPerson}
                          </p>
                        </div>
                        <Phase1StatusBadge status={m.verificationStatus} />
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-2">Shops in {v.name.en}</h3>
                  <div className="space-y-2">
                    {linkedShops.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-lg border border-slate-200 px-3.5 py-2.5 flex items-center justify-between"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{s.name.en}</p>
                          <p className="text-[11px] text-slate-500">
                            {s.id} · {s.district}, {s.city}
                          </p>
                        </div>
                        <Phase1StatusBadge status={s.status} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Business Vertical Management"
        subtitle="Configure core TopGo industry verticals, supported product formats, and platform capabilities."
        actions={
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Vertical</span>
          </button>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Verticals</span>
            <Layers className="w-4 h-4 text-orange-500" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {verticals.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Verticals</span>
            <Power className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {activeVerticalCount}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Shop Categories</span>
            <Store className="w-4 h-4 text-sky-600" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {totalShopCategories}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Product Categories</span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {totalProductCategories}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vertical name (EN/KH/CN) or code..."
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | Phase1Status)}
            aria-label="Filter verticals by status"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'order' | 'name' | 'updated')}
            aria-label="Sort verticals"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="order">Sort: Display Order</option>
            <option value="name">Sort: Name (A–Z)</option>
            <option value="updated">Sort: Recently Updated</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {filteredVerticals.length === 0 ? (
        <PlatformEmptyState
          title="No Business Verticals found"
          description="Try clearing your search or status filter, or create a new Business Vertical."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Order</th>
                  <th className="py-3 px-4 font-semibold">Vertical</th>
                  <th className="py-3 px-4 font-semibold">Code</th>
                  <th className="py-3 px-4 font-semibold">Supported Product Types</th>
                  <th className="py-3 px-4 font-semibold">Shop Cats</th>
                  <th className="py-3 px-4 font-semibold">Prod Cats</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Last Updated</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVerticals.map((v) => {
                  const stats = getVerticalStats(v.id);
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                        #{v.displayOrder}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-lg bg-orange-50 border border-orange-200/70 text-orange-600 flex items-center justify-center shrink-0">
                            <CategoryIcon name={v.icon} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openDetails(v.id)}
                              className="font-semibold text-slate-900 hover:text-orange-600 text-left cursor-pointer"
                            >
                              {v.name.en}
                            </button>
                            <p className="text-[11px] text-slate-400 truncate max-w-[180px]">
                              {[v.name.km, v.name.zh].filter(Boolean).join(' · ') || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-700">
                        {v.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[240px]">
                          {v.supportedProductTypes.slice(0, 2).map((pt) => (
                            <span
                              key={pt}
                              className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] whitespace-nowrap"
                            >
                              {pt}
                            </span>
                          ))}
                          {v.supportedProductTypes.length > 2 && (
                            <span className="px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 text-[11px] font-medium">
                              +{v.supportedProductTypes.length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 tabular-nums font-medium text-slate-700">
                        {stats.shopCategoryCount}
                      </td>
                      <td className="py-3 px-4 tabular-nums font-medium text-slate-700">
                        {stats.productCategoryCount}
                      </td>
                      <td className="py-3 px-4">
                        <Phase1StatusBadge status={v.status} />
                      </td>
                      <td className="py-3 px-4 text-slate-500 tabular-nums whitespace-nowrap">
                        {v.updatedAt}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openDetails(v.id)}
                            title="View Vertical Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(v)}
                            title="Edit Vertical"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              toggleVerticalStatus(v.id);
                              showToast(
                                `Vertical "${v.name.en}" ${v.status === 'Active' ? 'disabled' : 'enabled'}`
                              );
                            }}
                            title={v.status === 'Active' ? 'Disable Vertical' : 'Enable Vertical'}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAttemptDelete(v)}
                            title="Delete Vertical"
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
        title={`Delete Business Vertical "${deleteCandidate?.name.en}"?`}
        description="This Business Vertical has no linked categories, templates, or merchants and will be permanently removed from this prototype session."
        confirmLabel="Delete Vertical"
        tone="danger"
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (!deleteCandidate) return;
          const res = deleteVertical(deleteCandidate.id);
          if (res.ok) {
            showToast(`Deleted Business Vertical "${deleteCandidate.name.en}"`);
          } else {
            setBlockedDialog({
              open: true,
              vertical: deleteCandidate,
              reason: res.error || 'Vertical cannot be deleted.',
            });
          }
          setDeleteCandidate(null);
        }}
      />

      <SafeDeleteBlockedDialog
        open={blockedDialog.open}
        title={`Cannot Delete "${blockedDialog.vertical?.name.en ?? ''}"`}
        reason={blockedDialog.reason}
        onClose={() => setBlockedDialog({ open: false, vertical: null, reason: '' })}
        onDisableInstead={
          blockedDialog.vertical && blockedDialog.vertical.status === 'Active'
            ? () => {
                toggleVerticalStatus(blockedDialog.vertical!.id);
                showToast(`Disabled Vertical "${blockedDialog.vertical!.name.en}"`);
              }
            : undefined
        }
        disableLabel="Disable Vertical Instead"
      />
    </div>
  );
};
