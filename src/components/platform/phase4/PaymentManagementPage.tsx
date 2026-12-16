import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Eye,
  Landmark,
  QrCode,
  Search,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase4Transactions } from '../../../context/PlatformTransactionPhase4Context';
import { PaymentStatus } from '../../../types/platformTransactionPhase4';
import { Phase1PageHeader } from '../phase1/Phase1SharedUi';
import { PlatformEmptyState, PlatformPagination } from '../PlatformUi';
import {
  downloadMockCsv,
  formatTxMoney,
  MockCsvExportButton,
  Phase4DeepLink,
  TxStatusBadge,
  TxTimelineList,
} from './Phase4SharedUi';

const METHOD_ICONS: Record<string, React.ReactNode> = {
  QrCode: <QrCode className="w-4 h-4" />,
  Landmark: <Landmark className="w-4 h-4" />,
  Building2: <Building2 className="w-4 h-4" />,
  Smartphone: <Smartphone className="w-4 h-4" />,
  CreditCard: <CreditCard className="w-4 h-4" />,
  Banknote: <Banknote className="w-4 h-4" />,
  Wallet: <Wallet className="w-4 h-4" />,
};

export const PaymentManagementPage: React.FC<{
  initialSelectedId?: string;
  onConsumeInitialId?: () => void;
  onNavigateDeepLink: (target: Phase4DeepLink) => void;
}> = ({ initialSelectedId, onConsumeInitialId, onNavigateDeepLink }) => {
  const { verticals, merchants } = usePhase1Config();
  const {
    payments,
    paymentMethods,
    orders,
    bookings,
    getCustomerById,
    getRemainingRefundableAmount,
    simulatePaymentStatusChange,
    togglePaymentMethodStatus,
  } = usePhase4Transactions();

  const [tab, setTab] = useState<'list' | 'methods'>('list');
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
    initialSelectedId ?? null
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [txIdQuery, setTxIdQuery] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [merchantFilter, setMerchantFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currencyFilter, setCurrencyFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Detail transition state
  const [nextPayStatus, setNextPayStatus] = useState<PaymentStatus>('Paid');
  const [statusNote, setStatusNote] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedPaymentId(initialSelectedId);
      setTab('list');
      onConsumeInitialId?.();
    }
  }, [initialSelectedId, onConsumeInitialId]);

  const verticalMap = useMemo(
    () => new Map(verticals.map((v) => [v.id, v.name.en])),
    [verticals]
  );
  const merchantMap = useMemo(
    () => new Map(merchants.map((m) => [m.id, m.merchantName])),
    [merchants]
  );

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const txq = txIdQuery.trim().toLowerCase();
    return payments
      .filter((p) => {
        if (verticalFilter !== 'ALL' && p.verticalId !== verticalFilter) return false;
        if (merchantFilter !== 'ALL' && p.merchantId !== merchantFilter) return false;
        if (methodFilter !== 'ALL' && p.paymentMethod !== methodFilter) return false;
        if (statusFilter !== 'ALL' && p.paymentStatus !== statusFilter) return false;
        if (currencyFilter !== 'ALL' && p.currency !== currencyFilter) return false;
        const payDate = (p.paidAt ?? p.createdAt).slice(0, 10);
        if (dateFrom && payDate < dateFrom) return false;
        if (dateTo && payDate > dateTo) return false;
        if (txq && !p.relatedEntityId.toLowerCase().includes(txq)) return false;
        if (q) {
          const cust = getCustomerById(p.customerId)?.name ?? '';
          const hay = `${p.id} ${p.paymentReference} ${p.relatedEntityId} ${cust}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [
    payments,
    searchQuery,
    txIdQuery,
    verticalFilter,
    merchantFilter,
    methodFilter,
    statusFilter,
    currencyFilter,
    dateFrom,
    dateTo,
  ]);

  const pageSize = 8;
  const pagedPayments = useMemo(
    () => filteredPayments.slice((page - 1) * pageSize, page * pageSize),
    [filteredPayments, page]
  );

  const selectedPayment = payments.find((p) => p.id === selectedPaymentId) ?? null;

  useEffect(() => {
    if (selectedPayment) {
      setNextPayStatus(selectedPayment.paymentStatus);
      setStatusNote('');
      setErrorMsg('');
    }
  }, [selectedPayment?.id]);

  // Payment Detail View
  if (selectedPayment) {
    const customer = getCustomerById(selectedPayment.customerId);
    const merchantName = merchantMap.get(selectedPayment.merchantId) ?? selectedPayment.merchantId;
    const verticalName = verticalMap.get(selectedPayment.verticalId) ?? selectedPayment.verticalId;
    const relatedOrder =
      selectedPayment.relatedEntityType === 'Order'
        ? orders.find((o) => o.id === selectedPayment.relatedEntityId)
        : undefined;
    const relatedBooking =
      selectedPayment.relatedEntityType === 'Booking'
        ? bookings.find((b) => b.id === selectedPayment.relatedEntityId)
        : undefined;
    const relatedTxStatus =
      relatedOrder?.orderStatus ?? relatedBooking?.bookingStatus ?? 'Unknown';
    const remaining = getRemainingRefundableAmount(selectedPayment.id);

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={`Payment ${selectedPayment.id}`}
          subtitle={`${selectedPayment.paymentMethod} · ${selectedPayment.relatedEntityType} ${selectedPayment.relatedEntityId} · ${verticalName}`}
          backLabel="Back to Payment List"
          onBack={() => setSelectedPaymentId(null)}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <TxStatusBadge status={selectedPayment.paymentStatus} />
              <button
                type="button"
                onClick={() =>
                  onNavigateDeepLink({
                    section:
                      selectedPayment.relatedEntityType === 'Order'
                        ? 'phase4_orders'
                        : 'phase4_bookings',
                    entityId: selectedPayment.relatedEntityId,
                  })
                }
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Open {selectedPayment.relatedEntityType} ({selectedPayment.relatedEntityId})
              </button>
              {(selectedPayment.paymentStatus === 'Paid' ||
                selectedPayment.paymentStatus === 'Partially Refunded') &&
                remaining > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateDeepLink({
                        section: 'phase4_refunds',
                        entityId: selectedPayment.id,
                      })
                    }
                    className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Manage / Request Refund
                  </button>
                )}
            </div>
          }
        />

        {bannerMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 flex items-center justify-between text-xs text-emerald-800">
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

        {errorMsg && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
            {errorMsg}
          </div>
        )}

        {/* Independence Notice + Simulated Payment Status Change */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Simulated Payment Status Control
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Payment Status is tracked independently from {selectedPayment.relatedEntityType}{' '}
                Status (currently “{relatedTxStatus}”). No real payment gateways are connected.
              </p>
            </div>
            <TxStatusBadge status={selectedPayment.paymentStatus} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end text-xs">
            <div className="sm:col-span-4">
              <label className="block font-semibold text-slate-700 mb-1">
                Simulated Payment Status
              </label>
              <select
                value={nextPayStatus}
                onChange={(e) => setNextPayStatus(e.target.value as PaymentStatus)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {[
                  'Pending',
                  'Processing',
                  'Paid',
                  'Failed',
                  'Expired',
                  'Partially Refunded',
                  'Refunded',
                ].map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-5">
              <label className="block font-semibold text-slate-700 mb-1">
                Audit / Reference Note
              </label>
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Simulated bank verification or status note..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const res = simulatePaymentStatusChange(
                  selectedPayment.id,
                  nextPayStatus,
                  statusNote
                );
                if (!res.ok) setErrorMsg(res.error || 'Could not update payment status.');
                else {
                  setErrorMsg('');
                  setBannerMsg(
                    `Simulated ${selectedPayment.id} status changed to ${nextPayStatus}. ${selectedPayment.relatedEntityType} ${selectedPayment.relatedEntityId} remains "${relatedTxStatus}".`
                  );
                }
              }}
              className="sm:col-span-3 py-2 px-4 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
            >
              Apply Simulated Status
            </button>
          </div>
        </section>

        {/* Payment Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              Payment Record Information
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Payment ID</dt>
              <dd className="font-mono font-semibold text-slate-900">{selectedPayment.id}</dd>
              <dt className="text-slate-500">Related {selectedPayment.relatedEntityType}</dt>
              <dd className="font-mono font-semibold text-orange-600">
                {selectedPayment.relatedEntityId}
              </dd>
              <dt className="text-slate-500">Related {selectedPayment.relatedEntityType} Status</dt>
              <dd>
                <TxStatusBadge status={relatedTxStatus} />
              </dd>
              <dt className="text-slate-500">Payment Method</dt>
              <dd className="font-semibold text-slate-900">{selectedPayment.paymentMethod}</dd>
              <dt className="text-slate-500">Payment Reference</dt>
              <dd className="font-mono text-slate-800">{selectedPayment.paymentReference}</dd>
              <dt className="text-slate-500">Created At</dt>
              <dd className="font-mono text-slate-700">{selectedPayment.createdAt}</dd>
              <dt className="text-slate-500">Paid At</dt>
              <dd className="font-mono text-slate-700">{selectedPayment.paidAt ?? '—'}</dd>
            </dl>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              Counterparties & Amount Breakdown ({selectedPayment.currency})
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Customer</dt>
              <dd className="font-semibold text-slate-900">
                {customer?.name ?? selectedPayment.customerId}
              </dd>
              <dt className="text-slate-500">Merchant</dt>
              <dd className="font-semibold text-slate-900">{merchantName}</dd>
              <dt className="text-slate-500">Vertical</dt>
              <dd className="text-slate-800">{verticalName}</dd>
              <dt className="text-slate-500">Payment Amount</dt>
              <dd className="font-mono tabular-nums font-bold text-slate-900">
                {formatTxMoney(selectedPayment.amount, selectedPayment.currency)}
              </dd>
              <dt className="text-slate-500">Refunded To Date</dt>
              <dd className="font-mono tabular-nums text-rose-700">
                {formatTxMoney(selectedPayment.refundedAmount, selectedPayment.currency)}
              </dd>
              <dt className="text-slate-500">Remaining Refundable</dt>
              <dd className="font-mono tabular-nums font-semibold text-emerald-700">
                {formatTxMoney(remaining, selectedPayment.currency)}
              </dd>
            </dl>
            <div className="pt-2 border-t border-slate-100">
              <p className="text-slate-500 mb-1">Payment Notes</p>
              <p className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                {selectedPayment.notes}
              </p>
            </div>
          </section>
        </div>

        <TxTimelineList title="Payment Event History" events={selectedPayment.history} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Payment Management"
        subtitle="Centralized payment monitoring across Cash, KHQR, ABA, ACLEDA, Wing, and Cards (simulated UI prototype)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setTab('list')}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  tab === 'list'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Payment Records
              </button>
              <button
                type="button"
                onClick={() => setTab('methods')}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  tab === 'methods'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Payment Methods ({paymentMethods.length})
              </button>
            </div>

            {tab === 'list' && (
              <MockCsvExportButton
                label="Export Payments CSV"
                onExport={() =>
                  downloadMockCsv(
                    'topgo-payments-export.csv',
                    ['Payment ID', 'Related Type', 'Related ID', 'Customer', 'Merchant', 'Vertical', 'Method', 'Amount', 'Currency', 'Status', 'Reference', 'Date'],
                    filteredPayments.map((p) => [
                      p.id,
                      p.relatedEntityType,
                      p.relatedEntityId,
                      getCustomerById(p.customerId)?.name ?? p.customerId,
                      merchantMap.get(p.merchantId) ?? p.merchantId,
                      verticalMap.get(p.verticalId) ?? p.verticalId,
                      p.paymentMethod,
                      p.amount,
                      p.currency,
                      p.paymentStatus,
                      p.paymentReference,
                      p.paidAt ?? p.createdAt,
                    ])
                  )
                }
              />
            )}
          </div>
        }
      />

      {tab === 'methods' ? (
        <section className="space-y-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            Payment method configuration is strictly for UI demonstration. No real gateway API keys or bank credentials are stored.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paymentMethods.map((method) => (
              <div
                key={method.id}
                className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                        {METHOD_ICONS[method.iconKey] ?? <Wallet className="w-4 h-4" />}
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-slate-900 text-sm">
                          {method.name}
                        </h3>
                        <p className="text-[11px] font-mono text-slate-500">{method.code}</p>
                      </div>
                    </div>
                    <TxStatusBadge status={method.status} />
                  </div>
                  <p className="text-xs text-slate-600">{method.description}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <span>Currencies: {method.supportedCurrencies.join(' / ')}</span>
                    <span className="font-mono">{method.settlementLagLabel}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => togglePaymentMethodStatus(method.id)}
                  className={`w-full py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    method.status === 'Active'
                      ? 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                      : 'border-emerald-500 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {method.status === 'Active' ? 'Set Inactive (Demo)' : 'Set Active (Demo)'}
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* Filters */}
          <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search Payment ID, reference, customer..."
                  className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <input
                type="text"
                value={txIdQuery}
                onChange={(e) => {
                  setTxIdQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Transaction ID (ORD-4001 / BKG-5001)"
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
              <select
                aria-label="Vertical Filter"
                value={verticalFilter}
                onChange={(e) => {
                  setVerticalFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Verticals</option>
                {verticals.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name.en}
                  </option>
                ))}
              </select>
              <select
                aria-label="Merchant Filter"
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <select
                aria-label="Payment Method Filter"
                value={methodFilter}
                onChange={(e) => {
                  setMethodFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Payment Methods</option>
                {paymentMethods.map((m) => (
                  <option key={m.id} value={m.code}>
                    {m.code}
                  </option>
                ))}
              </select>
              <select
                aria-label="Payment Status Filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Payment Statuses</option>
                {[
                  'Pending',
                  'Processing',
                  'Paid',
                  'Failed',
                  'Expired',
                  'Partially Refunded',
                  'Refunded',
                ].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                aria-label="Currency Filter"
                value={currencyFilter}
                onChange={(e) => {
                  setCurrencyFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Currencies (USD & KHR)</option>
                <option value="USD">USD ($)</option>
                <option value="KHR">KHR (៛)</option>
              </select>
              <input
                type="date"
                aria-label="Date From"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="date"
                aria-label="Date To"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </section>

          {/* Table */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {pagedPayments.length === 0 ? (
              <div className="p-6">
                <PlatformEmptyState
                  title="No matching payments found"
                  description="Adjust your search or payment filters."
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Payment ID</th>
                        <th className="py-3 px-4">Order / Booking</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Merchant</th>
                        <th className="py-3 px-4">Vertical</th>
                        <th className="py-3 px-4">Method</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                        <th className="py-3 px-4">Currency</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Reference</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {pagedPayments.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                            {p.id}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() =>
                                onNavigateDeepLink({
                                  section:
                                    p.relatedEntityType === 'Order'
                                      ? 'phase4_orders'
                                      : 'phase4_bookings',
                                  entityId: p.relatedEntityId,
                                })
                              }
                              className="font-mono font-semibold text-orange-600 hover:underline cursor-pointer"
                            >
                              {p.relatedEntityId}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-slate-800">
                            {getCustomerById(p.customerId)?.name ?? p.customerId}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {merchantMap.get(p.merchantId) ?? p.merchantId}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {verticalMap.get(p.verticalId) ?? p.verticalId}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-800">
                            {p.paymentMethod}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                            {formatTxMoney(p.amount, p.currency)}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-600">{p.currency}</td>
                          <td className="py-3 px-4">
                            <TxStatusBadge status={p.paymentStatus} />
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                            {p.paymentReference}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                            {p.paidAt ?? p.createdAt}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedPaymentId(p.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-orange-600 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Details</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PlatformPagination
                  page={page}
                  pageSize={pageSize}
                  total={filteredPayments.length}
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
