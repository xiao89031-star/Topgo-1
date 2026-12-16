import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Copy,
  DollarSign,
  Edit3,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase2Catalog } from '../../../context/PlatformCatalogPhase2Context';
import { ALL_PRICING_MODELS } from '../../../data/platformCatalogPhase2Seed';
import {
  DatePriceRate,
  PricingModelType,
  ProductPricingRule,
  QuantityPriceTier,
} from '../../../types/platformCatalogPhase2';
import { Phase1Status } from '../../../types/platformConfigPhase1';
import { PlatformEmptyState } from '../PlatformUi';
import { Phase1PageHeader, Phase1StatusBadge } from '../phase1/Phase1SharedUi';
import { formatMoney } from './Phase2SharedUi';

type PricingView = 'list' | 'create' | 'edit' | 'calendar';

interface PricingDraft {
  id?: string;
  productId: string;
  pricingModel: PricingModelType;
  basePrice: number;
  originalPrice: string;
  promotionPrice: string;
  currency: 'USD' | 'KHR';
  quantityTiers: QuantityPriceTier[];
  dateRates: DatePriceRate[];
  effectiveStartDate: string;
  effectiveEndDate: string;
  status: Phase1Status;
}

function getCalendarDays(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  const pad = (n: number) => String(n).padStart(2, '0');
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(`${year}-${pad(monthIndex + 1)}-${pad(d)}`);
  }
  return cells;
}

export const PricingManagementPage: React.FC = () => {
  const { verticals, productCategories, merchants, shops } = usePhase1Config();
  const {
    products,
    pricingRules,
    savePricingRule,
    duplicatePricingRule,
    togglePricingRuleStatus,
  } = usePhase2Catalog();

  const [view, setView] = useState<PricingView>('list');
  const [bannerMsg, setBannerMsg] = useState('');

  // List Filters
  const [search, setSearch] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [merchantFilter, setMerchantFilter] = useState('ALL');
  const [shopFilter, setShopFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [modelFilter, setModelFilter] = useState<'ALL' | PricingModelType>('ALL');
  const [currencyFilter, setCurrencyFilter] = useState<'ALL' | 'USD' | 'KHR'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | Phase1Status>('ALL');

  // Form Draft
  const [draft, setDraft] = useState<PricingDraft | null>(null);
  const [formError, setFormError] = useState('');

  // Calendar State
  const dateEligibleRules = useMemo(
    () =>
      pricingRules.filter((r) => {
        const p = products.find((item) => item.id === r.productId);
        return (
          r.pricingModel === 'Per Night' ||
          r.pricingModel === 'Per Person' ||
          r.pricingModel === 'Date-based Price' ||
          p?.inventoryModel === 'Date-based Availability'
        );
      }),
    [pricingRules, products]
  );

  const [calendarRuleId, setCalendarRuleId] = useState<string>(
    dateEligibleRules[0]?.id ?? pricingRules[0]?.id ?? ''
  );
  const [calendarMonth, setCalendarMonth] = useState<'2026-12' | '2027-01'>('2026-12');
  const [selectedCalDate, setSelectedCalDate] = useState<string>('2026-12-24');
  const [calRatePrice, setCalRatePrice] = useState<string>('195');
  const [calRateLabel, setCalRateLabel] = useState<string>('Peak Holiday Rate');

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pricingRules.filter((r) => {
      const prod = products.find((p) => p.id === r.productId);
      if (!prod) return false;
      if (verticalFilter !== 'ALL' && prod.verticalId !== verticalFilter) return false;
      if (merchantFilter !== 'ALL' && prod.merchantId !== merchantFilter) return false;
      if (shopFilter !== 'ALL' && prod.shopId !== shopFilter) return false;
      if (categoryFilter !== 'ALL' && prod.productCategoryId !== categoryFilter) return false;
      if (modelFilter !== 'ALL' && r.pricingModel !== modelFilter) return false;
      if (currencyFilter !== 'ALL' && r.currency !== currencyFilter) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q) {
        const hit =
          prod.name.en.toLowerCase().includes(q) ||
          prod.id.toLowerCase().includes(q) ||
          (prod.sku && prod.sku.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [
    pricingRules,
    products,
    search,
    verticalFilter,
    merchantFilter,
    shopFilter,
    categoryFilter,
    modelFilter,
    currencyFilter,
    statusFilter,
  ]);

  const openCreate = () => {
    const firstProd = products[0];
    setFormError('');
    setDraft({
      productId: firstProd?.id ?? '',
      pricingModel: firstProd?.pricingModel ?? 'Fixed Price',
      basePrice: firstProd?.basePrice ?? 10,
      originalPrice: firstProd?.originalPrice !== undefined ? String(firstProd.originalPrice) : '',
      promotionPrice: '',
      currency: firstProd?.currency ?? 'USD',
      quantityTiers: [],
      dateRates: [],
      effectiveStartDate: '2026-12-14',
      effectiveEndDate: '2027-02-28',
      status: 'Active',
    });
    setView('create');
  };

  const openEdit = (r: ProductPricingRule) => {
    setFormError('');
    setDraft({
      id: r.id,
      productId: r.productId,
      pricingModel: r.pricingModel,
      basePrice: r.basePrice,
      originalPrice: r.originalPrice !== undefined ? String(r.originalPrice) : '',
      promotionPrice: r.promotionPrice !== undefined ? String(r.promotionPrice) : '',
      currency: r.currency,
      quantityTiers: r.quantityTiers.map((t) => ({ ...t })),
      dateRates: r.dateRates.map((d) => ({ ...d })),
      effectiveStartDate: r.effectiveStartDate,
      effectiveEndDate: r.effectiveEndDate,
      status: r.status,
    });
    setView('edit');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const res = savePricingRule({
      id: draft.id,
      productId: draft.productId,
      pricingModel: draft.pricingModel,
      basePrice: Number(draft.basePrice),
      originalPrice: draft.originalPrice.trim() ? Number(draft.originalPrice) : undefined,
      promotionPrice: draft.promotionPrice.trim() ? Number(draft.promotionPrice) : undefined,
      currency: draft.currency,
      quantityTiers: draft.quantityTiers,
      dateRates: draft.dateRates.filter((d) => d.date),
      effectiveStartDate: draft.effectiveStartDate,
      effectiveEndDate: draft.effectiveEndDate,
      status: draft.status,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not save pricing rule.');
      return;
    }
    const prod = products.find((p) => p.id === draft.productId);
    setBannerMsg(`Saved pricing configuration for "${prod?.name.en ?? draft.productId}".`);
    setView('list');
  };

  // CALENDAR VIEW
  if (view === 'calendar') {
    const activeRule =
      pricingRules.find((r) => r.id === calendarRuleId) ??
      dateEligibleRules[0] ??
      pricingRules[0];
    const activeProd = activeRule ? products.find((p) => p.id === activeRule.productId) : undefined;
    const [yr, mo] = calendarMonth.split('-').map(Number);
    const cells = getCalendarDays(yr, mo - 1);

    const handleSelectCalDay = (dateStr: string) => {
      setSelectedCalDate(dateStr);
      const existingRate = activeRule?.dateRates.find((d) => d.date === dateStr);
      setCalRatePrice(
        existingRate ? String(existingRate.price) : String(activeRule?.basePrice ?? 100)
      );
      setCalRateLabel(existingRate?.label ?? 'Seasonal / Weekend Rate');
    };

    const handleApplyDateRate = (e: React.FormEvent) => {
      e.preventDefault();
      if (!activeRule) return;
      const numeric = Number(calRatePrice);
      if (Number.isNaN(numeric) || numeric < 0) return;
      const nextRates = activeRule.dateRates.some((d) => d.date === selectedCalDate)
        ? activeRule.dateRates.map((d) =>
            d.date === selectedCalDate
              ? { ...d, price: numeric, label: calRateLabel.trim() || 'Special Rate' }
              : d
          )
        : [
            ...activeRule.dateRates,
            {
              id: `dr_${Date.now().toString(36)}`,
              date: selectedCalDate,
              label: calRateLabel.trim() || 'Special Rate',
              price: numeric,
            },
          ];
      savePricingRule({ ...activeRule, dateRates: nextRates });
      setBannerMsg(
        `Set ${formatMoney(numeric, activeRule.currency)} on ${selectedCalDate} for ${
          activeProd?.name.en ?? activeRule.productId
        }.`
      );
    };

    const handleClearDateRate = () => {
      if (!activeRule) return;
      const nextRates = activeRule.dateRates.filter((d) => d.date !== selectedCalDate);
      savePricingRule({ ...activeRule, dateRates: nextRates });
      setBannerMsg(`Reverted ${selectedCalDate} to base rate.`);
    };

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title="Pricing Calendar"
          subtitle="Configure date-dependent nightly, tour departure, and seasonal rates for Hotel, Tours, and booking services."
          backLabel="Back to Pricing Management List"
          onBack={() => setView('list')}
        />

        {bannerMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 flex items-center justify-between text-xs text-emerald-800">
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

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Select Product Pricing Rule
            </label>
            <select
              value={activeRule?.id ?? ''}
              onChange={(e) => {
                setCalendarRuleId(e.target.value);
                const nextRule = pricingRules.find((r) => r.id === e.target.value);
                if (nextRule) {
                  setCalRatePrice(String(nextRule.basePrice));
                }
              }}
              className="w-full max-w-lg px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              {pricingRules.map((r) => {
                const p = products.find((item) => item.id === r.productId);
                return (
                  <option key={r.id} value={r.id}>
                    {p?.id} · {p?.name.en} — {r.pricingModel} (Base {formatMoney(r.basePrice, r.currency)})
                  </option>
                );
              })}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCalendarMonth('2026-12')}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                calendarMonth === '2026-12'
                  ? 'border-orange-500 bg-orange-50 text-orange-700'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              December 2026
            </button>
            <button
              type="button"
              onClick={() => setCalendarMonth('2027-01')}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                calendarMonth === '2027-01'
                  ? 'border-orange-500 bg-orange-50 text-orange-700'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              January 2027
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4">
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-500 pb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((dateStr, idx) => {
                if (!dateStr) {
                  return <div key={`empty-${idx}`} className="h-16 rounded-lg bg-slate-50/40" />;
                }
                const override = activeRule?.dateRates.find((d) => d.date === dateStr);
                const priceShown = override ? override.price : activeRule?.basePrice ?? 0;
                const isSelected = selectedCalDate === dateStr;
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => handleSelectCalDay(dateStr)}
                    className={`h-16 p-1.5 rounded-lg border text-left flex flex-col justify-between cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500'
                        : override
                          ? 'border-emerald-300 bg-emerald-50/60 hover:bg-emerald-50'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-[11px] font-mono text-slate-500">
                      {dateStr.slice(-2)}
                    </span>
                    <div>
                      <p
                        className={`text-xs font-mono font-bold tabular-nums ${
                          override ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {formatMoney(priceShown, activeRule?.currency ?? 'USD')}
                      </p>
                      {override && (
                        <p className="text-[9px] text-emerald-700 truncate">{override.label}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleApplyDateRate}
            className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit"
          >
            <div>
              <h3 className="font-display font-bold text-slate-900 text-sm">
                Edit Date Rate · {selectedCalDate}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {activeProd?.name.en} (Base:{' '}
                {activeRule ? formatMoney(activeRule.basePrice, activeRule.currency) : '—'})
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Override Price ({activeRule?.currency ?? 'USD'})
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={calRatePrice}
                onChange={(e) => setCalRatePrice(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rate Label
              </label>
              <input
                type="text"
                value={calRateLabel}
                onChange={(e) => setCalRateLabel(e.target.value)}
                placeholder="e.g., Weekend Peak, Holiday Rate"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="submit"
                className="w-full px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Save Date Rate
              </button>
              {activeRule?.dateRates.some((d) => d.date === selectedCalDate) && (
                <button
                  type="button"
                  onClick={handleClearDateRate}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Revert to Base Rate
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    );
  }

  // CREATE / EDIT PRICING FORM
  if ((view === 'create' || view === 'edit') && draft) {
    return (
      <div>
        <Phase1PageHeader
          title={view === 'create' ? 'Create Pricing Rule' : 'Edit Pricing Rule'}
          subtitle="Configure base, promo, tiered quantity, and date-specific pricing rules synced with catalog products."
          backLabel="Back to Pricing Management List"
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Product <span className="text-rose-500">*</span>
              </label>
              <select
                value={draft.productId}
                onChange={(e) => {
                  const p = products.find((item) => item.id === e.target.value);
                  setDraft({
                    ...draft,
                    productId: e.target.value,
                    pricingModel: p?.pricingModel ?? draft.pricingModel,
                    basePrice: p?.basePrice ?? draft.basePrice,
                    currency: p?.currency ?? draft.currency,
                  });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {p.name.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pricing Model
              </label>
              <select
                value={draft.pricingModel}
                onChange={(e) =>
                  setDraft({ ...draft, pricingModel: e.target.value as PricingModelType })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {ALL_PRICING_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Currency</label>
              <select
                value={draft.currency}
                onChange={(e) =>
                  setDraft({ ...draft, currency: e.target.value as 'USD' | 'KHR' })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="USD">USD ($)</option>
                <option value="KHR">KHR (៛)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Base Price <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={draft.basePrice}
                onChange={(e) => setDraft({ ...draft, basePrice: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Original Price
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={draft.originalPrice}
                onChange={(e) => setDraft({ ...draft, originalPrice: e.target.value })}
                placeholder="Optional"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Promotion Price
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={draft.promotionPrice}
                onChange={(e) => setDraft({ ...draft, promotionPrice: e.target.value })}
                placeholder="Optional"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Effective Start
              </label>
              <input
                type="date"
                value={draft.effectiveStartDate}
                onChange={(e) => setDraft({ ...draft, effectiveStartDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Effective End
              </label>
              <input
                type="date"
                value={draft.effectiveEndDate}
                onChange={(e) => setDraft({ ...draft, effectiveEndDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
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

          {/* Quantity Tiers */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Quantity-based Price Tiers ({draft.quantityTiers.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    quantityTiers: [
                      ...draft.quantityTiers,
                      {
                        id: `qt_${Date.now().toString(36)}`,
                        minQty: draft.quantityTiers.length ? 3 : 1,
                        maxQty: null,
                        unitPrice: draft.basePrice,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 cursor-pointer"
              >
                <Plus className="w-3 h-3 text-orange-500" />
                <span>Add Tier</span>
              </button>
            </div>
            {draft.quantityTiers.map((tier, idx) => (
              <div
                key={tier.id}
                className="grid grid-cols-4 gap-2 items-center p-2.5 rounded-lg border border-slate-200 bg-slate-50/50"
              >
                <input
                  type="number"
                  min="1"
                  value={tier.minQty}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      quantityTiers: draft.quantityTiers.map((t, i) =>
                        i === idx ? { ...t, minQty: Number(e.target.value) } : t
                      ),
                    })
                  }
                  placeholder="Min Qty"
                  className="px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono bg-white"
                />
                <input
                  type="number"
                  min="1"
                  value={tier.maxQty ?? ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      quantityTiers: draft.quantityTiers.map((t, i) =>
                        i === idx
                          ? { ...t, maxQty: e.target.value ? Number(e.target.value) : null }
                          : t
                      ),
                    })
                  }
                  placeholder="Max Qty (blank = ∞)"
                  className="px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono bg-white"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={tier.unitPrice}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      quantityTiers: draft.quantityTiers.map((t, i) =>
                        i === idx ? { ...t, unitPrice: Number(e.target.value) } : t
                      ),
                    })
                  }
                  placeholder="Unit Price"
                  className="px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono bg-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      quantityTiers: draft.quantityTiers.filter((_, i) => i !== idx),
                    })
                  }
                  className="justify-self-end p-1.5 rounded border border-slate-200 bg-white text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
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
              {view === 'create' ? 'Create Pricing Rule' : 'Save Pricing Rule'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <Phase1PageHeader
        title="Pricing Management"
        subtitle="Manage multi-model pricing rules (Fixed, Variant, Quantity Tiers, Per Night/Person/Hour/Session, and Date Rates)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCalendarRuleId(dateEligibleRules[0]?.id ?? pricingRules[0]?.id ?? '');
                setView('calendar');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <CalendarIcon className="w-3.5 h-3.5 text-orange-500" />
              <span>Pricing Calendar</span>
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Pricing Rule</span>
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

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product or SKU..."
              className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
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
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value as 'ALL' | PricingModelType)}
            aria-label="Filter by Pricing Model"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
          >
            <option value="ALL">All Pricing Models</option>
            {ALL_PRICING_MODELS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            value={merchantFilter}
            onChange={(e) => setMerchantFilter(e.target.value)}
            aria-label="Filter by Merchant"
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
          >
            <option value="ALL">All Merchants</option>
            {merchants.map((m) => (
              <option key={m.id} value={m.id}>
                {m.businessName}
              </option>
            ))}
          </select>
          <select
            value={shopFilter}
            onChange={(e) => setShopFilter(e.target.value)}
            aria-label="Filter by Shop"
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
          >
            <option value="ALL">All Shops</option>
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name.en}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by Product Category"
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
          >
            <option value="ALL">All Categories</option>
            {productCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name.en}
              </option>
            ))}
          </select>
          <select
            value={currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value as 'ALL' | 'USD' | 'KHR')}
            aria-label="Filter by Currency"
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
          >
            <option value="ALL">All Currencies</option>
            <option value="USD">USD</option>
            <option value="KHR">KHR</option>
          </select>
        </div>
      </div>

      {filteredRules.length === 0 ? (
        <PlatformEmptyState
          title="No pricing rules match your filters"
          description="Adjust filters or create a new pricing rule."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Vertical</th>
                  <th className="py-3 px-4">Pricing Model</th>
                  <th className="py-3 px-4">Base Price</th>
                  <th className="py-3 px-4">Promo / Original</th>
                  <th className="py-3 px-4">Tiers / Date Rates</th>
                  <th className="py-3 px-4">Effective Window</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredRules.map((r) => {
                  const prod = products.find((p) => p.id === r.productId);
                  const vert = verticals.find((v) => v.id === prod?.verticalId);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{prod?.name.en ?? r.productId}</p>
                        <p className="font-mono text-[11px] text-slate-500">{r.productId}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                          {vert?.name.en ?? '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-slate-800">
                        <span className="inline-flex items-center gap-1">
                          <DollarSign className="w-3 h-3 text-orange-500" />
                          {r.pricingModel}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {formatMoney(r.basePrice, r.currency)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                        {r.promotionPrice !== undefined && (
                          <span className="text-emerald-700 font-semibold mr-2">
                            Promo {formatMoney(r.promotionPrice, r.currency)}
                          </span>
                        )}
                        {r.originalPrice !== undefined && (
                          <span className="text-slate-400 line-through">
                            {formatMoney(r.originalPrice, r.currency)}
                          </span>
                        )}
                        {r.promotionPrice === undefined && r.originalPrice === undefined && '—'}
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-600 whitespace-nowrap">
                        {r.quantityTiers.length > 0 && `${r.quantityTiers.length} qty tier(s)`}
                        {r.dateRates.length > 0 && `${r.dateRates.length} date rate(s)`}
                        {r.quantityTiers.length === 0 && r.dateRates.length === 0 && 'Standard'}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {r.effectiveStartDate} → {r.effectiveEndDate}
                      </td>
                      <td className="py-3 px-4">
                        <Phase1StatusBadge status={r.status} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Edit Pricing Rule"
                            onClick={() => openEdit(r)}
                            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Pricing Calendar"
                            onClick={() => {
                              setCalendarRuleId(r.id);
                              setView('calendar');
                            }}
                            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                          >
                            <CalendarIcon className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate Pricing Rule"
                            onClick={() => {
                              const res = duplicatePricingRule(r.id);
                              if (res.ok) {
                                setBannerMsg(`Duplicated pricing rule for ${prod?.name.en}.`);
                              }
                            }}
                            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title={r.status === 'Active' ? 'Deactivate' : 'Activate'}
                            onClick={() => togglePricingRuleStatus(r.id)}
                            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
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
