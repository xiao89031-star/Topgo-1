import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, MessageSquarePlus, Search } from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase4Transactions } from '../../../context/PlatformTransactionPhase4Context';
import { CancellationStatus } from '../../../types/platformTransactionPhase4';
import { Phase1PageHeader } from '../phase1/Phase1SharedUi';
import { PlatformConfirmDialog, PlatformEmptyState, PlatformPagination } from '../PlatformUi';
import {
  downloadMockCsv,
  formatTxMoney,
  MockCsvExportButton,
  Phase4DeepLink,
  TxStatusBadge,
  TxTimelineList,
} from './Phase4SharedUi';

export const CancellationManagementPage: React.FC<{
  initialSelectedId?: string;
  onConsumeInitialId?: () => void;
  onNavigateDeepLink: (target: Phase4DeepLink) => void;
}> = ({ initialSelectedId, onConsumeInitialId, onNavigateDeepLink }) => {
  const { verticals, merchants } = usePhase1Config();
  const {
    cancellations,
    orders,
    bookings,
    getCustomerById,
    getPaymentsForEntity,
    evaluateCancellationPolicy,
    updateCancellationWorkflow,
    addCancellationInternalNote,
  } = usePhase4Transactions();

  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [merchantFilter, setMerchantFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [reasonFilter, setReasonFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);

  // Detail state
  const [noteInput, setNoteInput] = useState('');
  const [infoReqInput, setInfoReqInput] = useState('');
  const [confirmDecision, setConfirmDecision] = useState<{
    cancellationId: string;
    nextStatus: CancellationStatus;
    title: string;
    description: string;
  } | null>(null);
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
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
    return cancellations
      .filter((c) => {
        if (verticalFilter !== 'ALL' && c.verticalId !== verticalFilter) return false;
        if (merchantFilter !== 'ALL' && c.merchantId !== merchantFilter) return false;
        if (typeFilter !== 'ALL' && c.relatedEntityType !== typeFilter) return false;
        if (statusFilter !== 'ALL' && c.cancellationStatus !== statusFilter) return false;
        if (reasonFilter !== 'ALL' && c.reasonCategory !== reasonFilter) return false;
        if (dateFilter && c.requestedAt.slice(0, 10) !== dateFilter) return false;
        if (q) {
          const cust = getCustomerById(c.customerId)?.name ?? '';
          const hay = `${c.id} ${c.relatedEntityId} ${cust} ${c.reasonCategory}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  }, [
    cancellations,
    searchQuery,
    verticalFilter,
    merchantFilter,
    typeFilter,
    statusFilter,
    reasonFilter,
    dateFilter,
  ]);

  const pageSize = 8;
  const paged = useMemo(
    () => filtered.slice((page - 1) * pageSize, page * pageSize),
    [filtered, page]
  );

  const selected = cancellations.find((c) => c.id === selectedId) ?? null;

  useEffect(() => {
    if (selected) {
      setNoteInput('');
      setInfoReqInput('');
      setErrorMsg('');
    }
  }, [selected?.id]);

  // Detail View
  if (selected) {
    const customer = getCustomerById(selected.customerId);
    const merchantName = merchantMap.get(selected.merchantId) ?? selected.merchantId;
    const verticalName = verticalMap.get(selected.verticalId) ?? selected.verticalId;
    const ord =
      selected.relatedEntityType === 'Order'
        ? orders.find((o) => o.id === selected.relatedEntityId)
        : undefined;
    const bkg =
      selected.relatedEntityType === 'Booking'
        ? bookings.find((b) => b.id === selected.relatedEntityId)
        : undefined;
    const txAmount = ord ? ord.finalTotal : bkg ? bkg.totalAmount : 0;
    const txCurrency = ord ? ord.currency : bkg ? bkg.currency : 'USD';
    const txStatus = ord ? ord.orderStatus : bkg ? bkg.bookingStatus : 'Unknown';
    const pay = getPaymentsForEntity(selected.relatedEntityType, selected.relatedEntityId)[0];
    const policy = evaluateCancellationPolicy(selected);

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={`Cancellation Request ${selected.id}`}
          subtitle={`${selected.relatedEntityType} ${selected.relatedEntityId} · ${verticalName} · Requested ${selected.requestedAt}`}
          backLabel="Back to Cancellation List"
          onBack={() => setSelectedId(null)}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <TxStatusBadge status={selected.cancellationStatus} />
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
                View {selected.relatedEntityType} ({selected.relatedEntityId})
              </button>
              {pay && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateDeepLink({
                      section: 'phase4_refunds',
                      entityId: pay.id,
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-orange-600 cursor-pointer"
                >
                  Open Refund Desk →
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

        {/* Phase 3 Policy Check & Warning */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Phase 3 Vertical Policy Verification ({verticalName})
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Cancellation approval and refund approval are separate decisions. Approving cancellation does not auto-refund.
              </p>
            </div>
            <TxStatusBadge status={selected.refundEligibilityLabel} />
          </div>

          {policy.warningMessage && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p>{policy.warningMessage}</p>
            </div>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div>
              <dt className="text-slate-500">Cancellation Allowed</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {policy.allowed ? 'Allowed' : 'Not Allowed'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Configured Deadline</dt>
              <dd className="font-mono font-semibold text-slate-900 mt-0.5">
                {policy.deadlineHours} hours prior
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Admin Approval Required</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {policy.adminApprovalRequired ? 'Yes (Platform Review)' : 'Auto / Merchant'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Refund Eligibility</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {selected.refundEligibilityLabel}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Policy Applied</p>
              <p className="text-slate-800 mt-1">{policy.policyText}</p>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">
                Refund Eligibility Guideline
              </p>
              <p className="text-slate-800 mt-1">{policy.refundRuleText}</p>
            </div>
          </div>
        </section>

        {/* Details Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              Request & Transaction Overview
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Cancellation ID</dt>
              <dd className="font-mono font-semibold text-slate-900">{selected.id}</dd>
              <dt className="text-slate-500">Related {selected.relatedEntityType}</dt>
              <dd className="font-mono font-semibold text-orange-600">
                {selected.relatedEntityId}
              </dd>
              <dt className="text-slate-500">Transaction Amount</dt>
              <dd className="font-mono font-bold text-slate-900">
                {formatTxMoney(txAmount, txCurrency)}
              </dd>
              <dt className="text-slate-500">Current {selected.relatedEntityType} Status</dt>
              <dd>
                <TxStatusBadge status={txStatus} />
              </dd>
              <dt className="text-slate-500">Payment Status</dt>
              <dd>
                <TxStatusBadge status={pay?.paymentStatus ?? 'Pending'} />
              </dd>
              <dt className="text-slate-500">Requested By</dt>
              <dd className="text-slate-800">{selected.requestedBy}</dd>
              <dt className="text-slate-500">Request Date</dt>
              <dd className="font-mono text-slate-800">{selected.requestedAt}</dd>
            </dl>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              Customer, Merchant & Reason
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Customer</dt>
              <dd className="font-semibold text-slate-900">
                {customer?.name ?? selected.customerId} ({customer?.phone})
              </dd>
              <dt className="text-slate-500">Merchant</dt>
              <dd className="font-semibold text-slate-900">{merchantName}</dd>
              <dt className="text-slate-500">Reason Category</dt>
              <dd className="font-semibold text-rose-700">{selected.reasonCategory}</dd>
            </dl>
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div>
                <p className="text-slate-500 mb-1">Customer Description</p>
                <p className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  {selected.customerDescription}
                </p>
              </div>
              <div>
                <p className="text-slate-500 mb-1">Current Review Notes</p>
                <p className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  {selected.reviewNotes}
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Review Actions & Internal Notes */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
          <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-display font-bold text-slate-900 text-sm">
              Cancellation Review Actions
            </h3>
            <div className="flex flex-wrap gap-2">
              {selected.cancellationStatus === 'Requested' && (
                <button
                  type="button"
                  onClick={() => {
                    updateCancellationWorkflow({
                      cancellationId: selected.id,
                      nextStatus: 'Under Review',
                      reviewNotes: 'Moved to Under Review by Platform Admin',
                    });
                    setBannerMsg(`${selected.id} moved to Under Review.`);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold cursor-pointer"
                >
                  Mark Under Review
                </button>
              )}
              {['Requested', 'Under Review'].includes(selected.cancellationStatus) && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDecision({
                        cancellationId: selected.id,
                        nextStatus: 'Approved',
                        title: `Approve Cancellation ${selected.id}`,
                        description: `This cancels ${selected.relatedEntityType} ${selected.relatedEntityId}. Refunds are NOT automatically issued and must be handled separately in Refund Management.`,
                      })
                    }
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                  >
                    Approve Cancellation
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDecision({
                        cancellationId: selected.id,
                        nextStatus: 'Rejected',
                        title: `Reject Cancellation ${selected.id}`,
                        description: `Reject cancellation request; ${selected.relatedEntityType} ${selected.relatedEntityId} remains active.`,
                      })
                    }
                    className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
                  >
                    Reject Cancellation
                  </button>
                </>
              )}
              {selected.cancellationStatus === 'Approved' && (
                <button
                  type="button"
                  onClick={() => {
                    updateCancellationWorkflow({
                      cancellationId: selected.id,
                      nextStatus: 'Cancelled / Completed',
                      reviewNotes: 'Cancellation workflow finalized.',
                    });
                    setBannerMsg(`${selected.id} marked Cancelled / Completed.`);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                >
                  Finalize Cancelled / Completed
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block font-semibold text-slate-700">
                Request More Information (Simulated)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={infoReqInput}
                  onChange={(e) => setInfoReqInput(e.target.value)}
                  placeholder="e.g., Please upload flight delay notice or damaged item photo"
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!infoReqInput.trim()) return;
                    updateCancellationWorkflow({
                      cancellationId: selected.id,
                      nextStatus: 'Under Review',
                      reviewNotes: `Requested customer info: ${infoReqInput.trim()}`,
                      moreInfoNote: infoReqInput.trim(),
                    });
                    setInfoReqInput('');
                    setBannerMsg('Simulated information request logged to cancellation history.');
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                >
                  Request Info
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block font-semibold text-slate-700">Add Internal Review Note</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Internal operations or merchant coordination note..."
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = addCancellationInternalNote(selected.id, noteInput);
                    if (!res.ok) setErrorMsg(res.error || 'Note cannot be empty.');
                    else {
                      setErrorMsg('');
                      setNoteInput('');
                      setBannerMsg('Added internal review note.');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Add Note</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <TxTimelineList title="Cancellation Review History" events={selected.history} />

        <PlatformConfirmDialog
          open={Boolean(confirmDecision)}
          title={confirmDecision?.title || 'Confirm'}
          description={confirmDecision?.description || ''}
          confirmLabel="Confirm Decision"
          tone={confirmDecision?.nextStatus === 'Rejected' ? 'danger' : 'orange'}
          requireReason
          reasonLabel="Review Decision Note"
          onCancel={() => setConfirmDecision(null)}
          onConfirm={(reason) => {
            if (confirmDecision) {
              updateCancellationWorkflow({
                cancellationId: confirmDecision.cancellationId,
                nextStatus: confirmDecision.nextStatus,
                reviewNotes: reason,
              });
              setBannerMsg(
                `Cancellation ${confirmDecision.cancellationId} updated to ${confirmDecision.nextStatus}.`
              );
            }
            setConfirmDecision(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Cancellation Management"
        subtitle="Review order and booking cancellation requests against Phase 3 vertical deadlines and policies."
        actions={
          <MockCsvExportButton
            label="Export Cancellations CSV"
            onExport={() =>
              downloadMockCsv(
                'topgo-cancellations-export.csv',
                ['Cancellation ID', 'Related Type', 'Related ID', 'Customer', 'Merchant', 'Vertical', 'Reason', 'Requested By', 'Requested At', 'Refund Eligibility', 'Status'],
                filtered.map((c) => [
                  c.id,
                  c.relatedEntityType,
                  c.relatedEntityId,
                  getCustomerById(c.customerId)?.name ?? c.customerId,
                  merchantMap.get(c.merchantId) ?? c.merchantId,
                  verticalMap.get(c.verticalId) ?? c.verticalId,
                  c.reasonCategory,
                  c.requestedBy,
                  c.requestedAt,
                  c.refundEligibilityLabel,
                  c.cancellationStatus,
                ])
              )
            }
          />
        }
      />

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
              placeholder="Search CAN ID, Order/Booking ID, customer..."
              className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>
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
          <select
            aria-label="Transaction Type Filter"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Transaction Types</option>
            <option value="Order">Order</option>
            <option value="Booking">Booking</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            aria-label="Cancellation Status Filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Cancellation Statuses</option>
            {['Requested', 'Under Review', 'Approved', 'Rejected', 'Cancelled / Completed'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>
          <select
            aria-label="Cancellation Reason Filter"
            value={reasonFilter}
            onChange={(e) => {
              setReasonFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Cancellation Reasons</option>
            {[
              'Schedule Conflict',
              'Ordered Wrong Item',
              'Merchant Delay / SLA',
              'Weather / Travel Change',
              'Customer Changed Mind',
              'Defective / Wrong SKU',
            ].map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Requested Date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          />
        </div>
      </section>

      {/* Table */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {paged.length === 0 ? (
          <div className="p-6">
            <PlatformEmptyState
              title="No matching cancellation requests"
              description="Clear or adjust your filters."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Cancellation ID</th>
                    <th className="py-3 px-4">Order / Booking</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Merchant</th>
                    <th className="py-3 px-4">Vertical</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Requested By</th>
                    <th className="py-3 px-4">Requested At</th>
                    <th className="py-3 px-4">Refund Eligibility</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {paged.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {c.id}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigateDeepLink({
                              section:
                                c.relatedEntityType === 'Order'
                                  ? 'phase4_orders'
                                  : 'phase4_bookings',
                              entityId: c.relatedEntityId,
                            })
                          }
                          className="font-mono font-semibold text-orange-600 hover:underline cursor-pointer"
                        >
                          {c.relatedEntityId}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-slate-800">
                        {getCustomerById(c.customerId)?.name ?? c.customerId}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {merchantMap.get(c.merchantId) ?? c.merchantId}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {verticalMap.get(c.verticalId) ?? c.verticalId}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">{c.reasonCategory}</td>
                      <td className="py-3 px-4 text-slate-600">{c.requestedBy}</td>
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {c.requestedAt}
                      </td>
                      <td className="py-3 px-4">
                        <TxStatusBadge status={c.refundEligibilityLabel} />
                      </td>
                      <td className="py-3 px-4">
                        <TxStatusBadge status={c.cancellationStatus} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedId(c.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-orange-600 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Review</span>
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
    </div>
  );
};
