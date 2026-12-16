import React, { useMemo, useState } from 'react';
import { RefreshCw, RotateCcw, Search } from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase4Transactions } from '../../../context/PlatformTransactionPhase4Context';
import { CurrencyCode, TransactionEntityType } from '../../../types/platformTransactionPhase4';
import { Phase1PageHeader } from '../phase1/Phase1SharedUi';
import { PlatformEmptyState, PlatformLoadingState, PlatformPagination } from '../PlatformUi';
import {
  CurrencyTotalsDisplay,
  downloadMockCsv,
  formatTxMoney,
  MockCsvExportButton,
  Phase4DeepLink,
  sumByCurrency,
  TxStatusBadge,
} from './Phase4SharedUi';

interface UnifiedTxRow {
  id: string;
  type: TransactionEntityType;
  customerId: string;
  customerName: string;
  merchantId: string;
  merchantName: string;
  verticalId: string;
  verticalName: string;
  amount: number;
  currency: CurrencyCode;
  paymentStatus: string;
  transactionStatus: string;
  createdAt: string;
  dateOnly: string;
}

export const TransactionDashboardPage: React.FC<{
  onNavigateDeepLink: (target: Phase4DeepLink) => void;
}> = ({ onNavigateDeepLink }) => {
  const { verticals, merchants } = usePhase1Config();
  const {
    orders,
    bookings,
    payments,
    cancellations,
    refunds,
    settlements,
    getCustomerById,
    getPaymentsForEntity,
  } = usePhase4Transactions();

  const [dateRange, setDateRange] = useState<'ALL' | 'TODAY' | '3D' | '7D'>('ALL');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [merchantFilter, setMerchantFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionEntityType>('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');
  const [txStatusFilter, setTxStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const verticalMap = useMemo(
    () => new Map(verticals.map((v) => [v.id, v.name.en])),
    [verticals]
  );
  const merchantMap = useMemo(
    () => new Map(merchants.map((m) => [m.id, m.merchantName])),
    [merchants]
  );

  const matchesDateRange = (dateStr: string) => {
    if (dateRange === 'ALL') return true;
    if (dateRange === 'TODAY') return dateStr === '2026-12-14';
    if (dateRange === '3D') return dateStr >= '2026-12-12' && dateStr <= '2026-12-14';
    return dateStr >= '2026-12-08' && dateStr <= '2026-12-14';
  };

  const unifiedRows = useMemo<UnifiedTxRow[]>(() => {
    const orderRows: UnifiedTxRow[] = orders.map((o) => {
      const pList = getPaymentsForEntity('Order', o.id);
      const payStatus = pList[0]?.paymentStatus ?? 'Pending';
      return {
        id: o.id,
        type: 'Order',
        customerId: o.customerId,
        customerName: getCustomerById(o.customerId)?.name ?? o.customerId,
        merchantId: o.merchantId,
        merchantName: merchantMap.get(o.merchantId) ?? o.merchantId,
        verticalId: o.verticalId,
        verticalName: verticalMap.get(o.verticalId) ?? o.verticalId,
        amount: o.finalTotal,
        currency: o.currency,
        paymentStatus: payStatus,
        transactionStatus: o.orderStatus,
        createdAt: o.createdAt,
        dateOnly: o.orderDate,
      };
    });

    const bookingRows: UnifiedTxRow[] = bookings.map((b) => {
      const pList = getPaymentsForEntity('Booking', b.id);
      const payStatus = pList[0]?.paymentStatus ?? 'Pending';
      return {
        id: b.id,
        type: 'Booking',
        customerId: b.customerId,
        customerName: getCustomerById(b.customerId)?.name ?? b.customerId,
        merchantId: b.merchantId,
        merchantName: merchantMap.get(b.merchantId) ?? b.merchantId,
        verticalId: b.verticalId,
        verticalName: verticalMap.get(b.verticalId) ?? b.verticalId,
        amount: b.totalAmount,
        currency: b.currency,
        paymentStatus: payStatus,
        transactionStatus: b.bookingStatus,
        createdAt: b.createdAt,
        dateOnly: b.bookingDate,
      };
    });

    return [...orderRows, ...bookingRows].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [orders, bookings, payments, merchantMap, verticalMap]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedRows.filter((row) => {
      if (!matchesDateRange(row.dateOnly)) return false;
      if (verticalFilter !== 'ALL' && row.verticalId !== verticalFilter) return false;
      if (merchantFilter !== 'ALL' && row.merchantId !== merchantFilter) return false;
      if (typeFilter !== 'ALL' && row.type !== typeFilter) return false;
      if (paymentStatusFilter !== 'ALL' && row.paymentStatus !== paymentStatusFilter) return false;
      if (txStatusFilter !== 'ALL' && row.transactionStatus !== txStatusFilter) return false;
      if (q) {
        const hay =
          `${row.id} ${row.customerName} ${row.merchantName} ${row.verticalName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    unifiedRows,
    dateRange,
    verticalFilter,
    merchantFilter,
    typeFilter,
    paymentStatusFilter,
    txStatusFilter,
    searchQuery,
  ]);

  const filteredIds = useMemo(() => new Set(filteredRows.map((r) => r.id)), [filteredRows]);

  const filteredPayments = useMemo(
    () => payments.filter((p) => filteredIds.has(p.relatedEntityId)),
    [payments, filteredIds]
  );

  const filteredCancellations = useMemo(
    () =>
      cancellations.filter((c) => {
        if (verticalFilter !== 'ALL' && c.verticalId !== verticalFilter) return false;
        if (merchantFilter !== 'ALL' && c.merchantId !== merchantFilter) return false;
        if (typeFilter !== 'ALL' && c.relatedEntityType !== typeFilter) return false;
        if (!matchesDateRange(c.requestedAt.slice(0, 10))) return false;
        return true;
      }),
    [cancellations, verticalFilter, merchantFilter, typeFilter, dateRange]
  );

  const filteredRefunds = useMemo(
    () =>
      refunds.filter((r) => {
        if (verticalFilter !== 'ALL' && r.verticalId !== verticalFilter) return false;
        if (merchantFilter !== 'ALL' && r.merchantId !== merchantFilter) return false;
        if (typeFilter !== 'ALL' && r.relatedEntityType !== typeFilter) return false;
        if (!matchesDateRange(r.requestedAt.slice(0, 10))) return false;
        return true;
      }),
    [refunds, verticalFilter, merchantFilter, typeFilter, dateRange]
  );

  const filteredSettlements = useMemo(
    () =>
      settlements.filter((s) => {
        if (verticalFilter !== 'ALL' && s.verticalId !== verticalFilter) return false;
        if (merchantFilter !== 'ALL' && s.merchantId !== merchantFilter) return false;
        return true;
      }),
    [settlements, verticalFilter, merchantFilter]
  );

  // KPI computations (strict USD / KHR separation)
  const kpis = useMemo(() => {
    const orderCount = filteredRows.filter((r) => r.type === 'Order').length;
    const bookingCount = filteredRows.filter((r) => r.type === 'Booking').length;
    const totalValue = sumByCurrency(
      filteredRows,
      (r) => r.amount,
      (r) => r.currency
    );
    const paidRows = filteredPayments.filter(
      (p) =>
        p.paymentStatus === 'Paid' ||
        p.paymentStatus === 'Partially Refunded' ||
        p.paymentStatus === 'Refunded'
    );
    const paidTotals = sumByCurrency(
      paidRows,
      (p) => p.amount,
      (p) => p.currency
    );
    const pendingPayRows = filteredPayments.filter(
      (p) => p.paymentStatus === 'Pending' || p.paymentStatus === 'Processing'
    );
    const pendingTotals = sumByCurrency(
      pendingPayRows,
      (p) => p.amount,
      (p) => p.currency
    );
    const completedRefunds = filteredRefunds.filter((r) => r.refundStatus !== 'Rejected');
    const refundTotals = sumByCurrency(
      completedRefunds,
      (r) => r.requestedRefundAmount,
      (r) => r.currency
    );
    const pendingSettleRows = filteredSettlements.filter(
      (s) => s.settlementStatus !== 'Completed' && s.settlementStatus !== 'Failed'
    );
    const pendingSettleTotals = sumByCurrency(
      pendingSettleRows,
      (s) => s.netSettlementAmount,
      (s) => s.currency
    );

    return {
      orderCount,
      bookingCount,
      totalValue,
      paidTotals,
      pendingTotals,
      pendingPayCount: pendingPayRows.length,
      cancellationCount: filteredCancellations.length,
      refundTotals,
      pendingSettleTotals,
      pendingSettleCount: pendingSettleRows.length,
    };
  }, [filteredRows, filteredPayments, filteredCancellations, filteredRefunds, filteredSettlements]);

  // Charts data
  const ordersByVertical = useMemo(
    () =>
      verticals
        .map((v) => ({
          id: v.id,
          label: v.name.en,
          count: filteredRows.filter((r) => r.type === 'Order' && r.verticalId === v.id).length,
        }))
        .filter((x) => x.count > 0 || ['vert_food', 'vert_drinks', 'vert_mall', 'vert_sports'].includes(x.id)),
    [verticals, filteredRows]
  );

  const bookingsByVertical = useMemo(
    () =>
      verticals
        .map((v) => ({
          id: v.id,
          label: v.name.en,
          count: filteredRows.filter((r) => r.type === 'Booking' && r.verticalId === v.id).length,
        }))
        .filter((x) => x.count > 0 || ['vert_hotel', 'vert_tours', 'vert_sports', 'vert_spa'].includes(x.id)),
    [verticals, filteredRows]
  );

  const revenueTrend = useMemo(() => {
    const dates = [
      '2026-12-08',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
    ];
    return dates.map((d) => {
      const dayUsd = filteredRows
        .filter((r) => r.dateOnly === d && r.currency === 'USD')
        .reduce((acc, r) => acc + r.amount, 0);
      return { date: d.slice(5), usd: Math.round(dayUsd * 100) / 100 };
    });
  }, [filteredRows]);

  const paymentDist = useMemo(() => {
    const statuses = ['Paid', 'Processing', 'Pending', 'Partially Refunded', 'Refunded', 'Failed'];
    return statuses
      .map((st) => ({
        status: st,
        count: filteredPayments.filter((p) => p.paymentStatus === st).length,
      }))
      .filter((x) => x.count > 0);
  }, [filteredPayments]);

  const cancellationTrend = useMemo(() => {
    const groups = [
      { label: 'Requested', count: filteredCancellations.filter((c) => c.cancellationStatus === 'Requested').length },
      { label: 'Under Review', count: filteredCancellations.filter((c) => c.cancellationStatus === 'Under Review').length },
      { label: 'Approved', count: filteredCancellations.filter((c) => c.cancellationStatus === 'Approved' || c.cancellationStatus === 'Cancelled / Completed').length },
      { label: 'Rejected', count: filteredCancellations.filter((c) => c.cancellationStatus === 'Rejected').length },
    ];
    return groups;
  }, [filteredCancellations]);

  const allStatuses = useMemo(
    () => Array.from(new Set(unifiedRows.map((r) => r.transactionStatus))),
    [unifiedRows]
  );

  const pageSize = 8;
  const pagedRows = useMemo(
    () => filteredRows.slice((page - 1) * pageSize, page * pageSize),
    [filteredRows, page]
  );

  const handleSimulatedRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 180);
  };

  const resetFilters = () => {
    setDateRange('ALL');
    setVerticalFilter('ALL');
    setMerchantFilter('ALL');
    setTypeFilter('ALL');
    setPaymentStatusFilter('ALL');
    setTxStatusFilter('ALL');
    setSearchQuery('');
    setPage(1);
  };

  const maxOrderVert = Math.max(1, ...ordersByVertical.map((x) => x.count));
  const maxBookingVert = Math.max(1, ...bookingsByVertical.map((x) => x.count));
  const maxRev = Math.max(1, ...revenueTrend.map((x) => x.usd));
  const totalPayCount = Math.max(1, filteredPayments.length);

  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Transaction Dashboard"
        subtitle="Unified monitoring across Orders, Bookings, Payments, Cancellations, Refunds, and Merchant Settlements across all 7 TopGo verticals."
        actions={
          <>
            <button
              type="button"
              onClick={handleSimulatedRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <MockCsvExportButton
              label="Export Summary CSV"
              onExport={() =>
                downloadMockCsv(
                  'topgo-transactions-summary.csv',
                  ['ID', 'Type', 'Customer', 'Merchant', 'Vertical', 'Amount', 'Currency', 'Payment Status', 'Transaction Status', 'Created At'],
                  filteredRows.map((r) => [
                    r.id,
                    r.type,
                    r.customerName,
                    r.merchantName,
                    r.verticalName,
                    r.amount,
                    r.currency,
                    r.paymentStatus,
                    r.transactionStatus,
                    r.createdAt,
                  ])
                )
              }
            />
          </>
        }
      />

      {/* Dashboard Filters */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <select
            aria-label="Date Range"
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value as 'ALL' | 'TODAY' | '3D' | '7D');
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Dates</option>
            <option value="TODAY">Today (2026-12-14)</option>
            <option value="3D">Last 3 Days</option>
            <option value="7D">Last 7 Days</option>
          </select>

          <select
            aria-label="Business Vertical"
            value={verticalFilter}
            onChange={(e) => {
              setVerticalFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All 7 Verticals</option>
            {verticals.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name.en}
              </option>
            ))}
          </select>

          <select
            aria-label="Merchant"
            value={merchantFilter}
            onChange={(e) => {
              setMerchantFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Merchants</option>
            {merchants.map((m) => (
              <option key={m.id} value={m.id}>
                {m.merchantName}
              </option>
            ))}
          </select>

          <select
            aria-label="Transaction Type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as 'ALL' | TransactionEntityType);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Types (Orders & Bookings)</option>
            <option value="Order">Orders Only</option>
            <option value="Booking">Bookings Only</option>
          </select>

          <select
            aria-label="Payment Status"
            value={paymentStatusFilter}
            onChange={(e) => {
              setPaymentStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Processing">Processing</option>
            <option value="Pending">Pending</option>
            <option value="Partially Refunded">Partially Refunded</option>
            <option value="Refunded">Refunded</option>
          </select>

          <select
            aria-label="Transaction Status"
            value={txStatusFilter}
            onChange={(e) => {
              setTxStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Transaction Statuses</option>
            {allStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by ID, customer, merchant..."
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-orange-600 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Filters</span>
          </button>
        </div>
      </section>

      {isRefreshing ? (
        <PlatformLoadingState label="Recalculating mock transaction metrics..." />
      ) : (
        <>
          {/* 8 Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onNavigateDeepLink({ section: 'phase4_orders' })}
              className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-orange-300 transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-medium text-slate-500">Total Orders</p>
              <p className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
                {kpis.orderCount}
              </p>
              <p className="text-[11px] text-orange-600 font-semibold mt-1">
                Open Order Management →
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateDeepLink({ section: 'phase4_bookings' })}
              className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-orange-300 transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-medium text-slate-500">Total Bookings</p>
              <p className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
                {kpis.bookingCount}
              </p>
              <p className="text-[11px] text-orange-600 font-semibold mt-1">
                Open Booking Management →
              </p>
            </button>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-medium text-slate-500">Total Transaction Value</p>
              <div className="mt-1">
                <CurrencyTotalsDisplay totals={kpis.totalValue} />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Currencies listed explicitly</p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-medium text-slate-500">Paid Amount</p>
              <div className="mt-1">
                <CurrencyTotalsDisplay
                  totals={kpis.paidTotals}
                  primaryClassName="text-xl font-display font-bold text-emerald-700 tabular-nums"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Collected across Orders & Bookings</p>
            </div>

            <button
              type="button"
              onClick={() => onNavigateDeepLink({ section: 'phase4_payments' })}
              className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-orange-300 transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-medium text-slate-500">
                Pending Payments ({kpis.pendingPayCount})
              </p>
              <div className="mt-1">
                <CurrencyTotalsDisplay
                  totals={kpis.pendingTotals}
                  primaryClassName="text-xl font-display font-bold text-amber-700 tabular-nums"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Pending or processing hold</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateDeepLink({ section: 'phase4_cancellations' })}
              className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-orange-300 transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-medium text-slate-500">Cancellation Requests</p>
              <p className="text-2xl font-display font-bold text-rose-700 tabular-nums mt-1">
                {kpis.cancellationCount}
              </p>
              <p className="text-[11px] text-orange-600 font-semibold mt-1">
                Review Requests →
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateDeepLink({ section: 'phase4_refunds' })}
              className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-orange-300 transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-medium text-slate-500">Refund Amount (Active + Done)</p>
              <div className="mt-1">
                <CurrencyTotalsDisplay
                  totals={kpis.refundTotals}
                  primaryClassName="text-xl font-display font-bold text-slate-900 tabular-nums"
                />
              </div>
              <p className="text-[11px] text-orange-600 font-semibold mt-1">
                Open Refund Desk →
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateDeepLink({ section: 'phase4_settlements' })}
              className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-orange-300 transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-medium text-slate-500">
                Pending Settlements ({kpis.pendingSettleCount})
              </p>
              <div className="mt-1">
                <CurrencyTotalsDisplay
                  totals={kpis.pendingSettleTotals}
                  primaryClassName="text-xl font-display font-bold text-slate-900 tabular-nums"
                />
              </div>
              <p className="text-[11px] text-orange-600 font-semibold mt-1">
                Open Merchant Settlement →
              </p>
            </button>
          </div>

          {/* 6 Dashboard Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Chart 1: Orders by Vertical */}
            <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <h2 className="font-display font-bold text-slate-900 text-xs">
                Orders by Vertical
              </h2>
              <div className="space-y-2 text-xs">
                {ordersByVertical.map((item) => (
                  <div key={item.id} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-700 font-medium">{item.label}</span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 rounded bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded"
                        style={{ width: `${(item.count / maxOrderVert) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Chart 2: Bookings by Vertical */}
            <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <h2 className="font-display font-bold text-slate-900 text-xs">
                Bookings by Vertical
              </h2>
              <div className="space-y-2 text-xs">
                {bookingsByVertical.map((item) => (
                  <div key={item.id} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-700 font-medium">{item.label}</span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 rounded bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded"
                        style={{ width: `${(item.count / maxBookingVert) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Chart 3: Transaction Revenue Trend */}
            <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <h2 className="font-display font-bold text-slate-900 text-xs">
                Transaction Revenue Trend (USD)
              </h2>
              <div className="space-y-2 text-xs">
                {revenueTrend.map((pt) => (
                  <div key={pt.date} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="font-mono text-slate-600">{pt.date}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatTxMoney(pt.usd, 'USD')}
                      </span>
                    </div>
                    <div className="h-2 rounded bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-slate-800 rounded"
                        style={{ width: `${(pt.usd / maxRev) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Chart 4: Payment Status Distribution */}
            <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <h2 className="font-display font-bold text-slate-900 text-xs">
                Payment Status Distribution
              </h2>
              <div className="space-y-2 text-xs">
                {paymentDist.map((item) => (
                  <div key={item.status} className="space-y-1">
                    <div className="flex justify-between items-center">
                      <TxStatusBadge status={item.status} />
                      <span className="font-mono tabular-nums font-semibold text-slate-800">
                        {item.count} ({Math.round((item.count / totalPayCount) * 100)}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded"
                        style={{ width: `${(item.count / totalPayCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Chart 5: Cancellation Trend */}
            <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <h2 className="font-display font-bold text-slate-900 text-xs">
                Cancellation Workflow Breakdown
              </h2>
              <div className="space-y-2 text-xs">
                {cancellationTrend.map((c) => (
                  <div
                    key={c.label}
                    className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-b-0"
                  >
                    <TxStatusBadge status={c.label} />
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {c.count} requests
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Chart 6: Merchant Settlement Overview */}
            <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <h2 className="font-display font-bold text-slate-900 text-xs">
                Merchant Settlement Overview
              </h2>
              <div className="space-y-2 text-xs">
                {filteredSettlements.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {merchantMap.get(s.merchantId) ?? s.merchantId}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">
                        {s.id} · Net {formatTxMoney(s.netSettlementAmount, s.currency)}
                      </p>
                    </div>
                    <TxStatusBadge status={s.settlementStatus} />
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Recent Transactions Table */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  Recent Transactions
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Click any Order or Booking row to inspect details, timeline, and linked financial records.
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {filteredRows.length} total
              </span>
            </div>

            {pagedRows.length === 0 ? (
              <div className="p-6">
                <PlatformEmptyState
                  title="No transactions match your filters"
                  description="Clear or adjust the date range, vertical, merchant, or status filters."
                  action={
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-3.5 py-2 rounded-lg bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  }
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Transaction ID</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Merchant</th>
                        <th className="py-3 px-4">Vertical</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                        <th className="py-3 px-4">Payment Status</th>
                        <th className="py-3 px-4">Transaction Status</th>
                        <th className="py-3 px-4">Created At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {pagedRows.map((row) => (
                        <tr
                          key={row.id}
                          onClick={() =>
                            onNavigateDeepLink({
                              section: row.type === 'Order' ? 'phase4_orders' : 'phase4_bookings',
                              entityId: row.id,
                            })
                          }
                          className="hover:bg-orange-50/40 cursor-pointer"
                        >
                          <td className="py-3 px-4 font-mono font-semibold text-orange-600">
                            {row.id}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-800">{row.type}</td>
                          <td className="py-3 px-4 text-slate-700">{row.customerName}</td>
                          <td className="py-3 px-4 text-slate-700">{row.merchantName}</td>
                          <td className="py-3 px-4 text-slate-700">{row.verticalName}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {formatTxMoney(row.amount, row.currency)}
                          </td>
                          <td className="py-3 px-4">
                            <TxStatusBadge status={row.paymentStatus} />
                          </td>
                          <td className="py-3 px-4">
                            <TxStatusBadge status={row.transactionStatus} />
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            {row.createdAt}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PlatformPagination
                  page={page}
                  pageSize={pageSize}
                  total={filteredRows.length}
                  onPageChange={setPage}
                />
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
};
