import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  History,
  Package,
  Plus,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase2Catalog } from '../../../context/PlatformCatalogPhase2Context';
import {
  InventoryAdjustmentType,
  StockStatusLabel,
} from '../../../types/platformCatalogPhase2';
import { PlatformEmptyState } from '../PlatformUi';
import { Phase1PageHeader } from '../phase1/Phase1SharedUi';
import { CatalogStatusBadge } from './Phase2SharedUi';

type InventoryTab = 'dashboard' | 'stock_list' | 'date_avail' | 'slot_avail' | 'history';

type AdjustmentScope =
  | { kind: 'stock'; id: string; title: string; subtitle: string; currentQty: number }
  | { kind: 'date'; id: string; title: string; subtitle: string; currentQty: number }
  | { kind: 'slot'; id: string; title: string; subtitle: string; currentQty: number };

export const InventoryManagementPage: React.FC = () => {
  const { verticals } = usePhase1Config();
  const {
    products,
    variants,
    stockInventory,
    dateAvailability,
    timeSlotAvailability,
    adjustmentLogs,
    inventoryTrends,
    getStockStatus,
    toggleStockTracking,
    adjustStockQuantity,
    saveDateAvailability,
    adjustDateCapacity,
    saveTimeSlotAvailability,
    adjustTimeSlotCapacity,
  } = usePhase2Catalog();

  const [tab, setTab] = useState<InventoryTab>('dashboard');
  const [bannerMsg, setBannerMsg] = useState('');

  // Stock list filters
  const [search, setSearch] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [stockStatusFilter, setStockStatusFilter] = useState<'ALL' | StockStatusLabel>('ALL');

  // Adjustment modal + confirmation step
  const [adjTarget, setAdjTarget] = useState<AdjustmentScope | null>(null);
  const [adjType, setAdjType] = useState<InventoryAdjustmentType>('Add');
  const [adjQty, setAdjQty] = useState('10');
  const [adjReason, setAdjReason] = useState('Restock Shipment');
  const [adjNotes, setAdjNotes] = useState('');
  const [adjConfirming, setAdjConfirming] = useState(false);
  const [adjError, setAdjError] = useState('');

  // Add Date Window Modal
  const [addDateModalOpen, setAddDateModalOpen] = useState(false);
  const [newDateProductId, setNewDateProductId] = useState(
    products.find((p) => p.inventoryModel === 'Date-based Availability')?.id ?? products[0]?.id ?? ''
  );
  const [newDateVal, setNewDateVal] = useState('2026-12-26');
  const [newDateUnitLabel, setNewDateUnitLabel] = useState('Deluxe Room');
  const [newDateCapacity, setNewDateCapacity] = useState('12');
  const [newDateError, setNewDateError] = useState('');

  // Add Time-slot Modal
  const [addSlotModalOpen, setAddSlotModalOpen] = useState(false);
  const [newSlotProductId, setNewSlotProductId] = useState(
    products.find((p) => p.inventoryModel === 'Time-slot Availability')?.id ?? products[0]?.id ?? ''
  );
  const [newSlotDate, setNewSlotDate] = useState('2026-12-19');
  const [newSlotWindow, setNewSlotWindow] = useState('16:00 – 17:30');
  const [newSlotCapacity, setNewSlotCapacity] = useState('4');
  const [newSlotError, setNewSlotError] = useState('');

  // Dashboard metrics
  const metrics = useMemo(() => {
    const inStock = stockInventory.filter((s) => getStockStatus(s) === 'In Stock').length;
    const lowStock = stockInventory.filter((s) => getStockStatus(s) === 'Low Stock').length;
    const outOfStock = stockInventory.filter((s) => getStockStatus(s) === 'Out of Stock').length;
    const openDateCapacity = dateAvailability.reduce(
      (sum, d) => sum + Math.max(0, d.totalCapacity - d.reservedCount),
      0
    );
    const openTimeSlots = timeSlotAvailability.reduce(
      (sum, t) => sum + Math.max(0, t.capacity - t.reservedSlots),
      0
    );
    return {
      totalSkus: stockInventory.length,
      inStock,
      lowStock,
      outOfStock,
      openDateCapacity,
      openTimeSlots,
    };
  }, [stockInventory, dateAvailability, timeSlotAvailability, getStockStatus]);

  const filteredStock = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stockInventory.filter((s) => {
      const prod = products.find((p) => p.id === s.productId);
      if (verticalFilter !== 'ALL' && prod?.verticalId !== verticalFilter) return false;
      if (stockStatusFilter !== 'ALL' && getStockStatus(s) !== stockStatusFilter) return false;
      if (q) {
        const hit =
          s.sku.toLowerCase().includes(q) ||
          s.productId.toLowerCase().includes(q) ||
          (prod?.name.en.toLowerCase().includes(q) ?? false);
        if (!hit) return false;
      }
      return true;
    });
  }, [stockInventory, products, search, verticalFilter, stockStatusFilter, getStockStatus]);

  const openAdjustModal = (scope: AdjustmentScope) => {
    setAdjTarget(scope);
    setAdjType('Add');
    setAdjQty('5');
    setAdjReason('Restock / Capacity Update');
    setAdjNotes('');
    setAdjConfirming(false);
    setAdjError('');
  };

  const computePreviewQty = () => {
    if (!adjTarget) return 0;
    const q = Number(adjQty) || 0;
    if (adjType === 'Add') return adjTarget.currentQty + q;
    if (adjType === 'Deduct') return adjTarget.currentQty - q;
    return q;
  };

  const handleConfirmAdjustment = () => {
    if (!adjTarget) return;
    const quantity = Number(adjQty);
    if (Number.isNaN(quantity) || quantity < 0) {
      setAdjError('Quantity must be 0 or greater.');
      return;
    }
    const res =
      adjTarget.kind === 'stock'
        ? adjustStockQuantity({
            stockId: adjTarget.id,
            adjustmentType: adjType,
            quantity,
            reason: adjReason,
            notes: adjNotes,
          })
        : adjTarget.kind === 'date'
          ? adjustDateCapacity({
              recordId: adjTarget.id,
              adjustmentType: adjType,
              quantity,
              reason: adjReason,
              notes: adjNotes,
            })
          : adjustTimeSlotCapacity({
              recordId: adjTarget.id,
              adjustmentType: adjType,
              quantity,
              reason: adjReason,
              notes: adjNotes,
            });

    if (!res.ok) {
      setAdjError(res.error || 'Could not apply adjustment.');
      setAdjConfirming(false);
      return;
    }
    setBannerMsg(`Adjusted ${adjTarget.title} (${adjType} ${quantity}) and recorded audit entry.`);
    setAdjTarget(null);
  };

  const handleCreateDateWindow = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === newDateProductId);
    const cap = Number(newDateCapacity);
    if (Number.isNaN(cap) || cap < 0) {
      setNewDateError('Capacity must be non-negative.');
      return;
    }
    const res = saveDateAvailability({
      productId: newDateProductId,
      verticalId: prod?.verticalId ?? 'vert_hotel',
      unitLabel: newDateUnitLabel.trim() || prod?.name.en || 'Unit',
      date: newDateVal,
      totalCapacity: cap,
      reservedCount: 0,
    });
    if (!res.ok) {
      setNewDateError(res.error || 'Failed to add date window.');
      return;
    }
    setAddDateModalOpen(false);
    setBannerMsg(`Added availability window for ${newDateVal} (${cap} units).`);
  };

  const handleCreateSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === newSlotProductId);
    const cap = Number(newSlotCapacity);
    if (Number.isNaN(cap) || cap < 0) {
      setNewSlotError('Slot capacity must be non-negative.');
      return;
    }
    const res = saveTimeSlotAvailability({
      productId: newSlotProductId,
      verticalId: prod?.verticalId ?? 'vert_spa',
      date: newSlotDate,
      timeSlot: newSlotWindow,
      capacity: cap,
      reservedSlots: 0,
    });
    if (!res.ok) {
      setNewSlotError(res.error || 'Failed to add time slot.');
      return;
    }
    setAddSlotModalOpen(false);
    setBannerMsg(`Added time slot ${newSlotWindow} on ${newSlotDate} (${cap} capacity).`);
  };

  const maxStockTrend = Math.max(...inventoryTrends.map((t) => t.stockUnits), 1);

  return (
    <div>
      <Phase1PageHeader
        title="Inventory Management"
        subtitle="Unified control center for Stock Inventory, Hotel & Tour Date Availability, SPA & Sports Time-slots, and Stock Adjustments."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-3.5 h-3.5" /> },
                { id: 'stock_list', label: 'Stock Inventory', icon: <Package className="w-3.5 h-3.5" /> },
                { id: 'date_avail', label: 'Date Availability', icon: <CalendarDays className="w-3.5 h-3.5" /> },
                { id: 'slot_avail', label: 'Time-slot Availability', icon: <Clock className="w-3.5 h-3.5" /> },
                { id: 'history', label: `History (${adjustmentLogs.length})`, icon: <History className="w-3.5 h-3.5" /> },
              ] as { id: InventoryTab; label: string; icon: React.ReactNode }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                  tab === item.id
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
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

      {/* TAB 1: DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Managed Stock SKUs', value: metrics.totalSkus, tone: 'text-slate-900' },
              { label: 'In Stock SKUs', value: metrics.inStock, tone: 'text-emerald-700' },
              { label: 'Low Stock Alerts', value: metrics.lowStock, tone: 'text-amber-700' },
              { label: 'Out of Stock', value: metrics.outOfStock, tone: 'text-rose-700' },
              { label: 'Open Room/Tour Cap.', value: metrics.openDateCapacity, tone: 'text-slate-900' },
              { label: 'Open Time-Slots', value: metrics.openTimeSlots, tone: 'text-orange-600' },
            ].map((card) => (
              <div
                key={card.label}
                className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between"
              >
                <p className="text-[11px] font-medium text-slate-500">{card.label}</p>
                <p className={`text-2xl font-display font-bold tabular-nums mt-2 ${card.tone}`}>
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-sm">
                    7-Day Stock Units vs Service Reservations
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Simulated operational snapshot across retail stock and booking verticals.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[11px] font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-orange-500" />
                    Stock Units
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    Bookings Reserved
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
                {inventoryTrends.map((pt) => {
                  const stockH = Math.round((pt.stockUnits / maxStockTrend) * 100);
                  const bookH = Math.round((pt.bookingsReserved / maxStockTrend) * 100);
                  return (
                    <div key={pt.day} className="flex flex-col items-center h-full justify-end gap-1.5">
                      <div className="w-full flex items-end justify-center gap-1 flex-1">
                        <div
                          title={`${pt.day}: ${pt.stockUnits} units`}
                          style={{ height: `${Math.max(12, stockH)}%` }}
                          className="w-4 rounded-t bg-orange-500"
                        />
                        <div
                          title={`${pt.day}: ${pt.bookingsReserved} bookings`}
                          style={{ height: `${Math.max(8, bookH)}%` }}
                          className="w-4 rounded-t bg-emerald-500"
                        />
                      </div>
                      <span className="text-[11px] font-mono text-slate-500">{pt.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  Low & Out-of-Stock Alerts
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('stock_list')}
                  className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  Restock All →
                </button>
              </div>
              <div className="space-y-2">
                {stockInventory
                  .filter((s) => {
                    const st = getStockStatus(s);
                    return st === 'Low Stock' || st === 'Out of Stock';
                  })
                  .map((s) => {
                    const prod = products.find((p) => p.id === s.productId);
                    const status = getStockStatus(s);
                    return (
                      <div
                        key={s.id}
                        className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {prod?.name.en ?? s.productId}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">
                            {s.sku} · {s.availableQuantity} left
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <CatalogStatusBadge status={status} />
                          <button
                            type="button"
                            onClick={() =>
                              openAdjustModal({
                                kind: 'stock',
                                id: s.id,
                                title: prod?.name.en ?? s.sku,
                                subtitle: `SKU ${s.sku}`,
                                currentQty: s.availableQuantity,
                              })
                            }
                            className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            Adjust
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STOCK INVENTORY LIST */}
      {tab === 'stock_list' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product name or SKU..."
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
              value={stockStatusFilter}
              onChange={(e) => setStockStatusFilter(e.target.value as 'ALL' | StockStatusLabel)}
              aria-label="Filter by Stock Status"
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="ALL">All Stock Statuses</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
              <option value="Untracked">Untracked</option>
            </select>
          </div>

          {filteredStock.length === 0 ? (
            <PlatformEmptyState title="No inventory SKU records match your filters" />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">Variant / SKU</th>
                      <th className="py-3 px-4">Vertical</th>
                      <th className="py-3 px-4">Tracking</th>
                      <th className="py-3 px-4">Available</th>
                      <th className="py-3 px-4">Reserved</th>
                      <th className="py-3 px-4">Low Threshold</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredStock.map((s) => {
                      const prod = products.find((p) => p.id === s.productId);
                      const variant = s.variantId
                        ? variants.find((v) => v.id === s.variantId)
                        : undefined;
                      const vert = verticals.find((v) => v.id === prod?.verticalId);
                      const status = getStockStatus(s);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {prod?.name.en ?? s.productId}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-mono text-[11px] text-slate-700">{s.sku}</p>
                            {variant && <p className="text-[11px] text-slate-500">{variant.label}</p>}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                              {vert?.name.en ?? '—'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => toggleStockTracking(s.id)}
                              className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                                s.trackingEnabled
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-slate-200 bg-slate-100 text-slate-600'
                              }`}
                            >
                              {s.trackingEnabled ? 'Tracked' : 'Untracked'}
                            </button>
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900">
                            {s.trackingEnabled ? s.availableQuantity : '∞'}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                            {s.reservedQuantity}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                            {s.lowStockThreshold}
                          </td>
                          <td className="py-3 px-4">
                            <CatalogStatusBadge status={status} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                openAdjustModal({
                                  kind: 'stock',
                                  id: s.id,
                                  title: prod?.name.en ?? s.sku,
                                  subtitle: `SKU ${s.sku}`,
                                  currentQty: s.availableQuantity,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                            >
                              <Sliders className="w-3 h-3 text-orange-500" />
                              <span>Adjust Stock</span>
                            </button>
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

      {/* TAB 3: DATE-BASED AVAILABILITY (HOTEL & TOURS) */}
      {tab === 'date_avail' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200 p-4">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Date-based Availability (Hotel Rooms & Tour Departures)
              </h2>
              <p className="text-[11px] text-slate-500">
                Manage room inventory nights and group departure seats by calendar date.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setNewDateError('');
                setAddDateModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Date Window</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Vertical</th>
                    <th className="py-3 px-4">Unit / Departure Label</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Total Capacity</th>
                    <th className="py-3 px-4">Reserved</th>
                    <th className="py-3 px-4">Remaining</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {dateAvailability.map((d) => {
                    const prod = products.find((p) => p.id === d.productId);
                    const vert = verticals.find((v) => v.id === d.verticalId);
                    const remaining = Math.max(0, d.totalCapacity - d.reservedCount);
                    return (
                      <tr key={d.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {prod?.name.en ?? d.productId}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                            {vert?.name.en ?? d.verticalId}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{d.unitLabel}</td>
                        <td className="py-3 px-4 font-mono text-slate-800">{d.date}</td>
                        <td className="py-3 px-4 font-mono tabular-nums font-semibold">
                          {d.totalCapacity}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                          {d.reservedCount}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900">
                          {remaining}
                        </td>
                        <td className="py-3 px-4">
                          <CatalogStatusBadge status={d.status} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              openAdjustModal({
                                kind: 'date',
                                id: d.id,
                                title: prod?.name.en ?? d.productId,
                                subtitle: `${d.date} · ${d.unitLabel}`,
                                currentQty: d.totalCapacity,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <Sliders className="w-3 h-3 text-orange-500" />
                            <span>Adjust Capacity</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: TIME-SLOT AVAILABILITY (SPA & SPORTS) */}
      {tab === 'slot_avail' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200 p-4">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Time-slot Availability (SPA & Sports Sessions)
              </h2>
              <p className="text-[11px] text-slate-500">
                Control hourly court capacity and treatment suite windows across SPA and Sports services.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setNewSlotError('');
                setAddSlotModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Time Slot</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Service Product</th>
                    <th className="py-3 px-4">Vertical</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Time Slot</th>
                    <th className="py-3 px-4">Capacity</th>
                    <th className="py-3 px-4">Reserved</th>
                    <th className="py-3 px-4">Remaining</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {timeSlotAvailability.map((t) => {
                    const prod = products.find((p) => p.id === t.productId);
                    const vert = verticals.find((v) => v.id === t.verticalId);
                    const remaining = Math.max(0, t.capacity - t.reservedSlots);
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {prod?.name.en ?? t.productId}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                            {vert?.name.en ?? t.verticalId}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-800">{t.date}</td>
                        <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                          {t.timeSlot}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums font-semibold">
                          {t.capacity}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                          {t.reservedSlots}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900">
                          {remaining}
                        </td>
                        <td className="py-3 px-4">
                          <CatalogStatusBadge status={t.status} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              openAdjustModal({
                                kind: 'slot',
                                id: t.id,
                                title: prod?.name.en ?? t.productId,
                                subtitle: `${t.date} · ${t.timeSlot}`,
                                currentQty: t.capacity,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <Sliders className="w-3 h-3 text-orange-500" />
                            <span>Adjust Slots</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: INVENTORY HISTORY */}
      {tab === 'history' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Inventory & Capacity Adjustment Audit History
            </h2>
            <p className="text-[11px] text-slate-500">
              Simulated ledger of every manual stock, room capacity, and time-slot adjustment.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">SKU / Window</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Qty Change</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4">Admin / Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {adjustmentLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{log.productName}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                      {log.skuOrReference}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          log.adjustmentType === 'Add'
                            ? 'bg-emerald-50 text-emerald-700'
                            : log.adjustmentType === 'Deduct'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {log.adjustmentType}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                      <span className="text-slate-500">{log.previousQty}</span> →{' '}
                      <strong className="text-slate-900">{log.newQty}</strong>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">{log.reason}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                      {log.notes || '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{log.actor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STOCK / CAPACITY ADJUSTMENT MODAL WITH CONFIRMATION STEP */}
      {adjTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Stock Adjustment"
        >
          <div className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  {adjTarget.kind === 'stock' ? 'Stock Adjustment' : 'Capacity Adjustment'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  {adjTarget.title} · {adjTarget.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjTarget(null)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              {adjError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800 font-medium">
                  {adjError}
                </div>
              )}

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="text-slate-600">Current Quantity</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {adjTarget.currentQty}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['Add', 'Deduct', 'Set Quantity'] as InventoryAdjustmentType[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setAdjType(mode);
                      setAdjConfirming(false);
                    }}
                    className={`px-2.5 py-2 rounded-lg border font-semibold cursor-pointer ${
                      adjType === mode
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quantity *</label>
                <input
                  type="number"
                  min="0"
                  value={adjQty}
                  onChange={(e) => {
                    setAdjQty(e.target.value);
                    setAdjConfirming(false);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason *</label>
                <input
                  type="text"
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder="e.g., Restock Shipment, Audit Correction"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={adjNotes}
                  onChange={(e) => setAdjNotes(e.target.value)}
                  placeholder="Optional reference or batch note..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="p-3 rounded-lg border border-orange-200 bg-orange-50 flex items-center justify-between">
                <span className="font-semibold text-orange-900">Resulting Quantity Preview</span>
                <span className="font-mono font-bold text-orange-800 tabular-nums">
                  {adjTarget.currentQty} → {computePreviewQty()}
                </span>
              </div>

              {adjConfirming && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 flex items-start gap-2 text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p>
                    Confirm applying <strong>{adjType}</strong> ({adjQty}) to{' '}
                    <strong>{adjTarget.title}</strong>? New total will be{' '}
                    <strong>{computePreviewQty()}</strong>.
                  </p>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjTarget(null)}
                className="px-3.5 py-2 border border-slate-300 bg-white rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              {!adjConfirming ? (
                <button
                  type="button"
                  onClick={() => {
                    if (computePreviewQty() < 0) {
                      setAdjError('Resulting quantity cannot be negative.');
                      return;
                    }
                    setAdjError('');
                    setAdjConfirming(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Review Adjustment
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmAdjustment}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm & Save
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD DATE WINDOW MODAL */}
      {addDateModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Date Availability Window"
        >
          <form
            onSubmit={handleCreateDateWindow}
            className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Add Date Availability Window
              </h2>
              <button
                type="button"
                onClick={() => setAddDateModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              {newDateError && (
                <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                  {newDateError}
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product *</label>
                <select
                  value={newDateProductId}
                  onChange={(e) => setNewDateProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} · {p.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    value={newDateVal}
                    onChange={(e) => setNewDateVal(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Total Capacity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newDateCapacity}
                    onChange={(e) => setNewDateCapacity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Unit / Departure Label
                </label>
                <input
                  type="text"
                  value={newDateUnitLabel}
                  onChange={(e) => setNewDateUnitLabel(e.target.value)}
                  placeholder="e.g., Deluxe Room, Morning Tour"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddDateModalOpen(false)}
                className="px-3.5 py-2 border border-slate-300 bg-white rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Save Date Window
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD TIME SLOT MODAL */}
      {addSlotModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Time-slot Availability"
        >
          <form
            onSubmit={handleCreateSlot}
            className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Add Service Time Slot
              </h2>
              <button
                type="button"
                onClick={() => setAddSlotModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              {newSlotError && (
                <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                  {newSlotError}
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Service Product *
                </label>
                <select
                  value={newSlotProductId}
                  onChange={(e) => setNewSlotProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} · {p.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    value={newSlotDate}
                    onChange={(e) => setNewSlotDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Capacity *</label>
                  <input
                    type="number"
                    min="0"
                    value={newSlotCapacity}
                    onChange={(e) => setNewSlotCapacity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Time Window *</label>
                <input
                  type="text"
                  value={newSlotWindow}
                  onChange={(e) => setNewSlotWindow(e.target.value)}
                  placeholder="e.g., 16:00 – 17:30"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddSlotModalOpen(false)}
                className="px-3.5 py-2 border border-slate-300 bg-white rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Save Time Slot
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
