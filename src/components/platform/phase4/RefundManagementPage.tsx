import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, Plus, Search, X } from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase4Transactions } from '../../../context/PlatformTransactionPhase4Context';
import { RefundStatus, RefundType } from '../../../types/platformTransactionPhase4';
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

export const RefundManagementPage: React.FC<{
  initialSelectedId?: string;
  onConsumeInitialId?: () => void;
  onNavigateDeepLink: (target: Phase4DeepLink) => void;
}> = ({ initialSelectedId, onConsumeInitialId, onNavigateDeepLink }) => {
  const { verticals, merchants } = usePhase1Config();
  const {
    refunds,
    payments,
    getCustomerById,
    getRemainingRefundableAmount,
    createRefundRequest,
    updateRefundWorkflow,
  } = usePhase4Transactions();

  const [selectedRefundId, setSelectedRefundId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Create Modal Form State
  const [newPaymentId, setNewPaymentId] = useState('');
  const [newRefundType, setNewRefundType] = useState<RefundType>('Partial Refund');
  const [newRefundAmount, setNewRefundAmount] = useState('');
  const [newRefundReason, setNewRefundReason] = useState('');
  const [modalError, setModalError] = useState('');

  // List Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [merchantFilter, setMerchantFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Detail State
  const [reviewNote, setReviewNote] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const eligiblePayments = useMemo(
    () =>
      payments.filter(
        (p) =>
          (p.paymentStatus === 'Paid' || p.paymentStatus === 'Partially Refunded') &&
          getRemainingRefundableAmount(p.id) > 0
      ),
    [payments]
  );

  useEffect(() => {
    if (initialSelectedId) {
      if (initialSelectedId.startsWith('PAY-')) {
        setNewPaymentId(initialSelectedId);
        const rem = getRemainingRefundableAmount(initialSelectedId);
        setNewRefundType('Partial Refund');
        setNewRefundAmount(String(rem));
        setNewRefundReason('');
        setModalError('');
        setCreateModalOpen(true);
      } else {
        setSelectedRefundId(initialSelectedId);
      }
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

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pq = paymentFilter.trim().toLowerCase();
    return refunds
      .filter((r) => {
        if (verticalFilter !== 'ALL' && r.verticalId !== verticalFilter) return false;
        if (merchantFilter !== 'ALL' && r.merchantId !== merchantFilter) return false;
        if (statusFilter !== 'ALL' && r.refundStatus !== statusFilter) return false;
        if (typeFilter !== 'ALL' && r.refundType !== typeFilter) return false;
        const d = r.requestedAt.slice(0, 10);
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
        if (pq && !r.originalPaymentId.toLowerCase().includes(pq)) return false;
        if (q) {
          const cust = getCustomerById(r.customerId)?.name ?? '';
          const hay =
            `${r.id} ${r.originalPaymentId} ${r.relatedEntityId} ${cust}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  }, [
    refunds,
    searchQuery,
    paymentFilter,
    verticalFilter,
    merchantFilter,
    statusFilter,
    typeFilter,
    dateFrom,
    dateTo,
  ]);

  const pageSize = 8;
  const paged = useMemo(
    () => filtered.slice((page - 1) * pageSize, page * pageSize),
    [filtered, page]
  );

  const selected = refunds.find((r) => r.id === selectedRefundId) ?? null;

  useEffect(() => {
    if (selected) {
      setReviewNote('');
      setErrorMsg('');
    }
  }, [selected?.id]);

  const openCreateModal = () => {
    const firstPay = eligiblePayments[0];
    setNewPaymentId(firstPay?.id ?? '');
    const rem = firstPay ? getRemainingRefundableAmount(firstPay.id) : 0;
    setNewRefundType('Partial Refund');
    setNewRefundAmount(rem ? String(Math.min(10, rem)) : '');
    setNewRefundReason('');
    setModalError('');
    setCreateModalOpen(true);
  };

  // Detail View
  if (selected) {
    const pay = payments.find((p) => p.id === selected.originalPaymentId);
    const customer = getCustomerById(selected.customerId);
    const merchantName = merchantMap.get(selected.merchantId) ?? selected.merchantId;
    const verticalName = verticalMap.get(selected.verticalId) ?? selected.verticalId;
    const currentPaid = pay?.amount ?? selected.originalPaidAmount;
    const currentRefunded = pay?.refundedAmount ?? selected.previousRefundAmount;
    const currentRemaining = Math.max(
      0,
      Math.round((currentPaid - currentRefunded) * 100) / 100
    );

    const handleTransition = (nextStatus: RefundStatus) => {
      const res = updateRefundWorkflow({
        refundId: selected.id,
        nextStatus,
        reviewNotes: reviewNote,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Refund validation failed.');
        return;
      }
      setErrorMsg('');
      setReviewNote('');
      setBannerMsg(
        nextStatus === 'Completed'
          ? `Refund ${selected.id} marked Completed. Original payment ${selected.originalPaymentId} balance updated.`
          : `Refund ${selected.id} moved to ${nextStatus}.`
      );
    };

    const st = selected.refundStatus;

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={`Refund ${selected.id}`}
          subtitle={`${selected.refundType} · Payment ${selected.originalPaymentId} · ${selected.relatedEntityType} ${selected.relatedEntityId} · ${verticalName}`}
          backLabel="Back to Refund List"
          onBack={() => setSelectedRefundId(null)}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <TxStatusBadge status={selected.refundStatus} />
              <button
                type="button"
                onClick={() =>
                  onNavigateDeepLink({
                    section: 'phase4_payments',
                    entityId: selected.originalPaymentId,
                  })
                }
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Open Payment ({selected.originalPaymentId})
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigateDeepLink({
                    section:
                      selected.relatedEntityType === 'Order'
                        ? 'phase4_orders'
                        : 'phase4_bookings',
                    entityId: selected.relatedEntityId,
                  })
                }
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Open {selected.relatedEntityType} ({selected.relatedEntityId})
              </button>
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

        {/* Refund Math & Balances */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-[11px] font-medium text-slate-500">Original Paid Amount</p>
            <p className="text-xl font-display font-bold text-slate-900 tabular-nums mt-1">
              {formatTxMoney(currentPaid, selected.currency)}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-[11px] font-medium text-slate-500">Previous Refunds Completed</p>
            <p className="text-xl font-display font-bold text-slate-700 tabular-nums mt-1">
              {formatTxMoney(currentRefunded, selected.currency)}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-[11px] font-medium text-slate-500">Remaining Refundable Balance</p>
            <p className="text-xl font-display font-bold text-emerald-700 tabular-nums mt-1">
              {formatTxMoney(currentRemaining, selected.currency)}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-[11px] font-medium text-slate-500">Requested Refund Amount</p>
            <p className="text-xl font-display font-bold text-orange-600 tabular-nums mt-1">
              {formatTxMoney(selected.requestedRefundAmount, selected.currency)}
            </p>
          </div>
        </div>

        {/* Details & Workflow */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              Refund Request Details
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Refund ID</dt>
              <dd className="font-mono font-semibold text-slate-900">{selected.id}</dd>
              <dt className="text-slate-500">Original Payment ID</dt>
              <dd className="font-mono font-semibold text-orange-600">
                {selected.originalPaymentId}
              </dd>
              <dt className="text-slate-500">Customer</dt>
              <dd className="font-semibold text-slate-900">
                {customer?.name ?? selected.customerId}
              </dd>
              <dt className="text-slate-500">Merchant</dt>
              <dd className="font-semibold text-slate-900">{merchantName}</dd>
              <dt className="text-slate-500">Refund Type</dt>
              <dd className="font-semibold text-slate-800">{selected.refundType}</dd>
              <dt className="text-slate-500">Requested At</dt>
              <dd className="font-mono text-slate-700">{selected.requestedAt}</dd>
            </dl>
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div>
                <p className="text-slate-500 mb-1">Refund Reason</p>
                <p className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  {selected.refundReason}
                </p>
              </div>
              <div>
                <p className="text-slate-500 mb-1">Review Notes</p>
                <p className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  {selected.reviewNotes}
                </p>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                Refund Workflow Actions (Simulated)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Completing a refund updates the simulated payment refundable balance without executing real bank transfers.
              </p>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Review / Audit Note
              </label>
              <input
                type="text"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Optional note recorded to refund history..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {st === 'Requested' && (
                <button
                  type="button"
                  onClick={() => handleTransition('Under Review')}
                  className="px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold cursor-pointer"
                >
                  Move to Under Review
                </button>
              )}
              {['Requested', 'Under Review'].includes(st) && (
                <>
                  <button
                    type="button"
                    onClick={() => handleTransition('Approved')}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                  >
                    Approve Refund
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTransition('Rejected')}
                    className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
                  >
                    Reject Refund
                  </button>
                </>
              )}
              {st === 'Approved' && (
                <button
                  type="button"
                  onClick={() => handleTransition('Processing')}
                  className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                >
                  Mark as Processing
                </button>
              )}
              {['Approved', 'Processing'].includes(st) && (
                <>
                  <button
                    type="button"
                    onClick={() => handleTransition('Completed')}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                  >
                    Mark as Completed
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTransition('Failed')}
                    className="px-3.5 py-2 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                  >
                    Mark as Failed
                  </button>
                </>
              )}
              {['Completed', 'Rejected', 'Failed'].includes(st) && (
                <span className="text-slate-500">
                  Workflow is in terminal status “{st}”.
                </span>
              )}
            </div>
          </section>
        </div>

        <TxTimelineList title="Refund History" events={selected.history} />
      </div>
    );
  }

  // List View
  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Refund Management"
        subtitle="Manage Full & Partial refund requests linked to eligible paid payments with remaining refundable balance validation."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <MockCsvExportButton
              label="Export Refunds CSV"
              onExport={() =>
                downloadMockCsv(
                  'topgo-refunds-export.csv',
                  ['Refund ID', 'Original Payment', 'Order/Booking', 'Customer', 'Merchant', 'Vertical', 'Original Paid', 'Refund Amount', 'Currency', 'Type', 'Status', 'Requested At'],
                  filtered.map((r) => [
                    r.id,
                    r.originalPaymentId,
                    r.relatedEntityId,
                    getCustomerById(r.customerId)?.name ?? r.customerId,
                    merchantMap.get(r.merchantId) ?? r.merchantId,
                    verticalMap.get(r.verticalId) ?? r.verticalId,
                    r.originalPaidAmount,
                    r.requestedRefundAmount,
                    r.currency,
                    r.refundType,
                    r.refundStatus,
                    r.requestedAt,
                  ])
                )
              }
            />
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Refund Request</span>
            </button>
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
              placeholder="Search Refund ID, Order/Booking, customer..."
              className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <input
            type="text"
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by Payment ID (e.g., PAY-7004)"
            className="px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            aria-label="Refund Status Filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Refund Statuses</option>
            {['Requested', 'Under Review', 'Approved', 'Rejected', 'Processing', 'Completed', 'Failed'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>
          <select
            aria-label="Refund Type Filter"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Refund Types</option>
            <option value="Full Refund">Full Refund</option>
            <option value="Partial Refund">Partial Refund</option>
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

      {/* Refund Table */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {paged.length === 0 ? (
          <div className="p-6">
            <PlatformEmptyState
              title="No refund requests found"
              description="Create a simulated refund request for an eligible Paid or Partially Refunded payment."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Refund ID</th>
                    <th className="py-3 px-4">Original Payment</th>
                    <th className="py-3 px-4">Order / Booking</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Merchant</th>
                    <th className="py-3 px-4">Vertical</th>
                    <th className="py-3 px-4 text-right">Paid Amount</th>
                    <th className="py-3 px-4 text-right">Refund Amount</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Requested At</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {paged.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {r.id}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {r.originalPaymentId}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-orange-600">
                        {r.relatedEntityId}
                      </td>
                      <td className="py-3 px-4 text-slate-800">
                        {getCustomerById(r.customerId)?.name ?? r.customerId}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {merchantMap.get(r.merchantId) ?? r.merchantId}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {verticalMap.get(r.verticalId) ?? r.verticalId}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatTxMoney(r.originalPaidAmount, r.currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatTxMoney(r.requestedRefundAmount, r.currency)}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {r.refundType}
                      </td>
                      <td className="py-3 px-4">
                        <TxStatusBadge status={r.refundStatus} />
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {r.requestedAt}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedRefundId(r.id)}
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
              total={filtered.length}
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      {/* Create Refund Modal */}
      {createModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create Refund Request"
        >
          <div className="bg-white rounded-xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Create Simulated Refund Request
              </h2>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              {modalError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800 font-medium">
                  {modalError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Eligible Paid / Partially Refunded Payment *
                </label>
                <select
                  value={newPaymentId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setNewPaymentId(id);
                    const rem = getRemainingRefundableAmount(id);
                    setNewRefundAmount(String(rem));
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {eligiblePayments.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} · {p.relatedEntityId} · Remaining:{' '}
                      {formatTxMoney(getRemainingRefundableAmount(p.id), p.currency)}
                    </option>
                  ))}
                </select>
              </div>

              {(() => {
                const chosen = payments.find((p) => p.id === newPaymentId);
                const rem = chosen ? getRemainingRefundableAmount(chosen.id) : 0;
                return chosen ? (
                  <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500 block">Original Paid</span>
                      <strong className="font-mono text-slate-900">
                        {formatTxMoney(chosen.amount, chosen.currency)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Already Refunded</span>
                      <strong className="font-mono text-slate-700">
                        {formatTxMoney(chosen.refundedAmount, chosen.currency)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Remaining Refundable</span>
                      <strong className="font-mono text-emerald-700">
                        {formatTxMoney(rem, chosen.currency)}
                      </strong>
                    </div>
                  </div>
                ) : null;
              })()}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Refund Type *</label>
                  <select
                    value={newRefundType}
                    onChange={(e) => {
                      const t = e.target.value as RefundType;
                      setNewRefundType(t);
                      if (t === 'Full Refund' && newPaymentId) {
                        setNewRefundAmount(String(getRemainingRefundableAmount(newPaymentId)));
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Partial Refund">Partial Refund</option>
                    <option value="Full Refund">Full Refund</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Refund Amount *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    disabled={newRefundType === 'Full Refund'}
                    value={newRefundAmount}
                    onChange={(e) => setNewRefundAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Refund Reason *
                </label>
                <textarea
                  rows={2}
                  value={newRefundReason}
                  onChange={(e) => setNewRefundReason(e.target.value)}
                  placeholder="Describe why this refund is being requested..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-3.5 py-2 border border-slate-300 bg-white rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = createRefundRequest({
                    paymentId: newPaymentId,
                    refundType: newRefundType,
                    requestedRefundAmount: Number(newRefundAmount),
                    refundReason: newRefundReason,
                  });
                  if (!res.ok) {
                    setModalError(res.error || 'Refund validation failed.');
                    return;
                  }
                  setCreateModalOpen(false);
                  if (res.data) {
                    setBannerMsg(`Created refund request ${res.data.id}.`);
                    setSelectedRefundId(res.data.id);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Submit Refund Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
