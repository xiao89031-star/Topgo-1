import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, Search, XCircle } from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase4Transactions } from '../../../context/PlatformTransactionPhase4Context';
import { OrderStatus } from '../../../types/platformTransactionPhase4';
import { SafeImage } from '../../shared/TopGoBrand';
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

export const OrderManagementPage: React.FC<{
  initialSelectedId?: string;
  onConsumeInitialId?: () => void;
  onNavigateDeepLink: (target: Phase4DeepLink) => void;
}> = ({ initialSelectedId, onConsumeInitialId, onNavigateDeepLink }) => {
  const { verticals, merchants, shops, branches } = usePhase1Config();
  const {
    orders,
    customers,
    getCustomerById,
    getOrderWorkflow,
    getPaymentsForEntity,
    getRefundsForEntity,
    updateOrderStatus,
    cancelOrderByAdmin,
  } = usePhase4Transactions();

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    initialSelectedId ?? null
  );

  // List Filters & Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [customerFilter, setCustomerFilter] = useState('ALL');
  const [merchantFilter, setMerchantFilter] = useState('ALL');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');
  const [fulfillmentFilter, setFulfillmentFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'amount_desc'>('date_desc');
  const [page, setPage] = useState(1);

  // Detail & Action State
  const [nextStatusChoice, setNextStatusChoice] = useState<OrderStatus | ''>('');
  const [statusNote, setStatusNote] = useState('');
  const [cancelDialogOrderId, setCancelDialogOrderId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedOrderId(initialSelectedId);
      onConsumeInitialId?.();
    }
  }, [initialSelectedId, onConsumeInitialId]);

  const verticalMap = useMemo(
    () => new Map(verticals.map((v) => [v.id, v.name.en])),
    [verticals]
  );
  const merchantMap = useMemo(
    () => new Map(merchants.map((m) => [m.id, m])),
    [merchants]
  );
  const shopMap = useMemo(() => new Map(shops.map((s) => [s.id, s])), [shops]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);

  const orderVerticals = useMemo(
    () =>
      verticals.filter((v) =>
        ['vert_food', 'vert_drinks', 'vert_mall', 'vert_sports'].includes(v.id)
      ),
    [verticals]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = orders.filter((o) => {
      const payStatus = getPaymentsForEntity('Order', o.id)[0]?.paymentStatus ?? 'Pending';
      if (customerFilter !== 'ALL' && o.customerId !== customerFilter) return false;
      if (merchantFilter !== 'ALL' && o.merchantId !== merchantFilter) return false;
      if (verticalFilter !== 'ALL' && o.verticalId !== verticalFilter) return false;
      if (orderStatusFilter !== 'ALL' && o.orderStatus !== orderStatusFilter) return false;
      if (paymentStatusFilter !== 'ALL' && payStatus !== paymentStatusFilter) return false;
      if (fulfillmentFilter !== 'ALL' && o.fulfillmentMethod !== fulfillmentFilter) return false;
      if (dateFrom && o.orderDate < dateFrom) return false;
      if (dateTo && o.orderDate > dateTo) return false;
      if (q) {
        const cust = getCustomerById(o.customerId)?.name ?? '';
        const merch = merchantMap.get(o.merchantId)?.merchantName ?? '';
        const hay = `${o.id} ${cust} ${merch} ${o.fulfillmentMethod}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'amount_desc') {
      return [...list].sort((a, b) => b.finalTotal - a.finalTotal);
    }
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [
    orders,
    searchQuery,
    customerFilter,
    merchantFilter,
    verticalFilter,
    orderStatusFilter,
    paymentStatusFilter,
    fulfillmentFilter,
    dateFrom,
    dateTo,
    sortBy,
    merchantMap,
  ]);

  const pageSize = 8;
  const pagedOrders = useMemo(
    () => filteredOrders.slice((page - 1) * pageSize, page * pageSize),
    [filteredOrders, page]
  );

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;

  useEffect(() => {
    if (selectedOrder) {
      const wf = getOrderWorkflow(selectedOrder.verticalId);
      const next = wf.find((s) => s !== selectedOrder.orderStatus) ?? wf[0];
      setNextStatusChoice(next);
      setStatusNote('');
      setErrorMsg('');
    }
  }, [selectedOrder?.id, selectedOrder?.orderStatus]);

  // Order Detail View
  if (selectedOrder) {
    const customer = getCustomerById(selectedOrder.customerId);
    const merchant = merchantMap.get(selectedOrder.merchantId);
    const shop = shopMap.get(selectedOrder.shopId);
    const branch = selectedOrder.branchId ? branchMap.get(selectedOrder.branchId) : undefined;
    const orderPayments = getPaymentsForEntity('Order', selectedOrder.id);
    const orderRefunds = getRefundsForEntity('Order', selectedOrder.id);
    const workflow = getOrderWorkflow(selectedOrder.verticalId);
    const verticalName = verticalMap.get(selectedOrder.verticalId) ?? selectedOrder.verticalId;

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={`Order ${selectedOrder.id}`}
          subtitle={`${verticalName} · ${selectedOrder.orderType} · ${selectedOrder.fulfillmentMethod} · Placed ${selectedOrder.createdAt}`}
          backLabel="Back to Order List"
          onBack={() => setSelectedOrderId(null)}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <TxStatusBadge status={selectedOrder.orderStatus} />
              {orderPayments[0] && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateDeepLink({
                      section: 'phase4_payments',
                      entityId: orderPayments[0].id,
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  View Payment ({orderPayments[0].id})
                </button>
              )}
              {orderRefunds[0] && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateDeepLink({
                      section: 'phase4_refunds',
                      entityId: orderRefunds[0].id,
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  View Refund ({orderRefunds[0].id})
                </button>
              )}
              {selectedOrder.orderStatus !== 'Cancelled' && (
                <button
                  type="button"
                  onClick={() => setCancelDialogOrderId(selectedOrder.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel Order</span>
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

        {/* Order Status Workflow Control (Vertical-Specific) */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Order Status Workflow ({verticalName})
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Transitions strictly follow {verticalName} configured workflow steps from Phase 3.
              </p>
            </div>
            <TxStatusBadge status={selectedOrder.orderStatus} />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {workflow.map((step, i) => {
              const active = selectedOrder.orderStatus === step;
              return (
                <React.Fragment key={step}>
                  <span
                    className={`px-2.5 py-1 rounded-md border font-semibold ${
                      active
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {i + 1}. {step}
                  </span>
                </React.Fragment>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end text-xs">
            <div className="sm:col-span-4">
              <label className="block font-semibold text-slate-700 mb-1">
                Select Next Status
              </label>
              <select
                value={nextStatusChoice}
                onChange={(e) => setNextStatusChoice(e.target.value as OrderStatus)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {workflow.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-5">
              <label className="block font-semibold text-slate-700 mb-1">
                Update Note (Audit Trail)
              </label>
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Optional kitchen, packing, or courier note..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!nextStatusChoice) return;
                const res = updateOrderStatus(selectedOrder.id, nextStatusChoice, statusNote);
                if (!res.ok) setErrorMsg(res.error || 'Could not update status.');
                else {
                  setErrorMsg('');
                  setBannerMsg(`Updated ${selectedOrder.id} status to ${nextStatusChoice}.`);
                  setStatusNote('');
                }
              }}
              className="sm:col-span-3 py-2 px-4 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
            >
              Update Status
            </button>
          </div>
        </section>

        {/* Sections A, B, C, G */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {/* A. Order Information */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              A. Order Information
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Order ID</dt>
              <dd className="font-mono font-semibold text-slate-900">{selectedOrder.id}</dd>
              <dt className="text-slate-500">Order Type</dt>
              <dd className="font-medium text-slate-800">{selectedOrder.orderType}</dd>
              <dt className="text-slate-500">Order Date</dt>
              <dd className="font-mono text-slate-800">{selectedOrder.createdAt}</dd>
              <dt className="text-slate-500">Vertical</dt>
              <dd className="font-semibold text-slate-900">{verticalName}</dd>
              <dt className="text-slate-500">Source Channel</dt>
              <dd className="text-slate-800">{selectedOrder.sourceChannel}</dd>
              <dt className="text-slate-500">Order Status</dt>
              <dd>
                <TxStatusBadge status={selectedOrder.orderStatus} />
              </dd>
            </dl>
            <div className="pt-2 border-t border-slate-100">
              <p className="text-slate-500 mb-1">Customer Notes</p>
              <p className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                {selectedOrder.customerNotes || 'None provided'}
              </p>
            </div>
          </section>

          {/* B. Customer Information & G. Fulfillment */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="space-y-2.5">
              <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
                B. Customer Information
              </h3>
              <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
                <dt className="text-slate-500">Customer Name</dt>
                <dd className="font-semibold text-slate-900">{customer?.name ?? 'Guest'}</dd>
                <dt className="text-slate-500">Customer ID</dt>
                <dd className="font-mono text-slate-800">{selectedOrder.customerId}</dd>
                <dt className="text-slate-500">Phone Number</dt>
                <dd className="font-mono text-slate-800">{customer?.phone ?? '—'}</dd>
                <dt className="text-slate-500">Email</dt>
                <dd className="text-slate-800">{customer?.email ?? '—'}</dd>
                {selectedOrder.deliveryAddress && (
                  <>
                    <dt className="text-slate-500">Delivery Address</dt>
                    <dd className="text-slate-800">{selectedOrder.deliveryAddress}</dd>
                  </>
                )}
              </dl>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                G. Fulfillment Information
              </h3>
              <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50">
                <div>
                  <p className="font-semibold text-slate-900">
                    {selectedOrder.fulfillmentMethod}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Configured under {verticalName} operational rules
                  </p>
                </div>
                <TxStatusBadge status={selectedOrder.orderStatus} />
              </div>
            </div>
          </section>

          {/* C. Merchant Information */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              C. Merchant & Shop Information
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Merchant Name</dt>
              <dd className="font-semibold text-slate-900">
                {merchant?.merchantName ?? selectedOrder.merchantId}
              </dd>
              <dt className="text-slate-500">Shop</dt>
              <dd className="text-slate-800">{shop?.name.en ?? selectedOrder.shopId}</dd>
              <dt className="text-slate-500">Branch</dt>
              <dd className="text-slate-800">{branch?.branchName ?? 'Main Location'}</dd>
              <dt className="text-slate-500">Contact</dt>
              <dd className="font-mono text-slate-800">
                {branch?.phone ?? shop?.phone ?? merchant?.phone ?? '—'}
              </dd>
            </dl>
          </section>

          {/* F. Payment Information */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              F. Payment Information ({orderPayments.length})
            </h3>
            {orderPayments.map((pay) => (
              <div
                key={pay.id}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-slate-900">
                    {pay.id} · {pay.paymentMethod}
                  </span>
                  <TxStatusBadge status={pay.paymentStatus} />
                </div>
                <dl className="grid grid-cols-2 gap-1 text-[11px]">
                  <dt className="text-slate-500">Reference</dt>
                  <dd className="font-mono text-slate-800">{pay.paymentReference}</dd>
                  <dt className="text-slate-500">Paid Amount</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {formatTxMoney(pay.amount, pay.currency)}
                  </dd>
                  <dt className="text-slate-500">Payment Date</dt>
                  <dd className="font-mono text-slate-700">{pay.paidAt ?? 'Pending'}</dd>
                </dl>
              </div>
            ))}
          </section>
        </div>

        {/* D. Order Items & E. Order Amount Breakdown */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="font-display font-bold text-slate-900 text-sm">
              D. Order Items & E. Amount Breakdown ({selectedOrder.currency})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">Product</th>
                  <th className="py-2.5 px-4">Variant</th>
                  <th className="py-2.5 px-4">Selected Options</th>
                  <th className="py-2.5 px-4 text-right">Qty</th>
                  <th className="py-2.5 px-4 text-right">Unit Price</th>
                  <th className="py-2.5 px-4 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {selectedOrder.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-lg border border-slate-200 overflow-hidden shrink-0 bg-slate-100">
                          <SafeImage
                            src={item.productImage}
                            alt={item.productName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{item.productName}</p>
                          {item.sku && (
                            <p className="text-[11px] font-mono text-slate-500">SKU: {item.sku}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{item.variantLabel || 'Standard'}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {item.selectedOptions.length > 0 ? item.selectedOptions.join(', ') : 'None'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatTxMoney(item.unitPrice, selectedOrder.currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatTxMoney(item.subtotal, selectedOrder.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-5 bg-slate-50 border-t border-slate-200 flex justify-end">
            <dl className="w-full max-w-xs space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-600">Item Subtotal</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {formatTxMoney(selectedOrder.itemSubtotal, selectedOrder.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Options / Add-ons</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {formatTxMoney(selectedOrder.optionsAddonsTotal, selectedOrder.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Discount</dt>
                <dd className="font-mono tabular-nums text-rose-700">
                  -{formatTxMoney(selectedOrder.discountAmount, selectedOrder.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Delivery Fee</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {formatTxMoney(selectedOrder.deliveryFee, selectedOrder.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Tax (Mock Config)</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {formatTxMoney(selectedOrder.taxAmount, selectedOrder.currency)}
                </dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-sm">
                <dt className="text-slate-900">Final Total ({selectedOrder.currency})</dt>
                <dd className="font-mono tabular-nums text-orange-600">
                  {formatTxMoney(selectedOrder.finalTotal, selectedOrder.currency)}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* H. Order Timeline */}
        <TxTimelineList title="H. Order Status Timeline" events={selectedOrder.timeline} />

        <PlatformConfirmDialog
          open={Boolean(cancelDialogOrderId)}
          title={`Cancel Order ${selectedOrder.id}`}
          description="Confirming marks this order Cancelled in the prototype state. Any eligible refund must be processed separately under Refund Management."
          confirmLabel="Cancel Order"
          tone="danger"
          requireReason
          reasonLabel="Cancellation Reason"
          onCancel={() => setCancelDialogOrderId(null)}
          onConfirm={(reason) => {
            if (cancelDialogOrderId) {
              cancelOrderByAdmin(cancelDialogOrderId, reason);
              setBannerMsg(`Order ${cancelDialogOrderId} marked as Cancelled.`);
            }
            setCancelDialogOrderId(null);
          }}
        />
      </div>
    );
  }

  // Order List View
  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Order Management"
        subtitle="Manage customer product & food orders across Food, Drinks, Mall, and Sports retail with vertical-specific workflows."
        actions={
          <MockCsvExportButton
            label="Export Orders CSV"
            onExport={() =>
              downloadMockCsv(
                'topgo-orders-export.csv',
                ['Order ID', 'Date', 'Customer', 'Merchant', 'Shop', 'Vertical', 'Items', 'Amount', 'Currency', 'Payment Status', 'Fulfillment', 'Order Status'],
                filteredOrders.map((o) => {
                  const payStatus = getPaymentsForEntity('Order', o.id)[0]?.paymentStatus ?? 'Pending';
                  return [
                    o.id,
                    o.createdAt,
                    getCustomerById(o.customerId)?.name ?? o.customerId,
                    merchantMap.get(o.merchantId)?.merchantName ?? o.merchantId,
                    shopMap.get(o.shopId)?.name.en ?? o.shopId,
                    verticalMap.get(o.verticalId) ?? o.verticalId,
                    o.items.reduce((acc, i) => acc + i.quantity, 0),
                    o.finalTotal,
                    o.currency,
                    payStatus,
                    o.fulfillmentMethod,
                    o.orderStatus,
                  ];
                })
              )
            }
          />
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
              placeholder="Search Order ID, customer, merchant..."
              className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <select
            aria-label="Filter by Vertical"
            value={verticalFilter}
            onChange={(e) => {
              setVerticalFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Order Verticals</option>
            {orderVerticals.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name.en}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by Merchant"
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
            aria-label="Filter by Customer"
            value={customerFilter}
            onChange={(e) => {
              setCustomerFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Customers</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <select
            aria-label="Filter by Order Status"
            value={orderStatusFilter}
            onChange={(e) => {
              setOrderStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Order Statuses</option>
            {[
              'Pending',
              'Accepted',
              'Confirmed',
              'Preparing',
              'Packed',
              'Ready',
              'Shipped / Ready for Pickup',
              'Delivered / Collected',
              'Completed',
              'Cancelled',
              'Returned',
            ].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Payment Status"
            value={paymentStatusFilter}
            onChange={(e) => {
              setPaymentStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Partially Refunded">Partially Refunded</option>
            <option value="Refunded">Refunded</option>
          </select>

          <select
            aria-label="Filter by Fulfillment"
            value={fulfillmentFilter}
            onChange={(e) => {
              setFulfillmentFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Fulfillment Methods</option>
            <option value="Delivery">Delivery</option>
            <option value="Pickup">Pickup</option>
            <option value="Dine-in">Dine-in</option>
            <option value="Store Collection">Store Collection</option>
          </select>

          <input
            type="date"
            aria-label="Date from"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          />
          <input
            type="date"
            aria-label="Date to"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          />
          <select
            aria-label="Sort orders"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date_desc' | 'amount_desc')}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="date_desc">Sort: Newest First</option>
            <option value="amount_desc">Sort: Highest Amount</option>
          </select>
        </div>
      </section>

      {/* Order Table */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {pagedOrders.length === 0 ? (
          <div className="p-6">
            <PlatformEmptyState
              title="No matching orders found"
              description="Try clearing your search or vertical/status filters."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Order Date</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Merchant / Shop</th>
                    <th className="py-3 px-4">Vertical</th>
                    <th className="py-3 px-4 text-right">Items</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Fulfillment</th>
                    <th className="py-3 px-4">Order Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {pagedOrders.map((o) => {
                    const cust = getCustomerById(o.customerId);
                    const merch = merchantMap.get(o.merchantId);
                    const shop = shopMap.get(o.shopId);
                    const branch = o.branchId ? branchMap.get(o.branchId) : undefined;
                    const orderPays = getPaymentsForEntity('Order', o.id);
                    const orderRefunds = getRefundsForEntity('Order', o.id);
                    const payStatus = orderPays[0]?.paymentStatus ?? 'Pending';
                    const itemCount = o.items.reduce((acc, i) => acc + i.quantity, 0);

                    return (
                      <tr key={o.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                          {o.id}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {o.createdAt}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          {cust?.name ?? o.customerId}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">
                            {merch?.merchantName ?? o.merchantId}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {shop?.name.en ?? o.shopId}
                            {branch ? ` · ${branch.district}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {verticalMap.get(o.verticalId) ?? o.verticalId}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {itemCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatTxMoney(o.finalTotal, o.currency)}
                        </td>
                        <td className="py-3 px-4">
                          <TxStatusBadge status={payStatus} />
                        </td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                          {o.fulfillmentMethod}
                        </td>
                        <td className="py-3 px-4">
                          <TxStatusBadge status={o.orderStatus} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedOrderId(o.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-orange-600 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Details</span>
                            </button>
                            {orderPays[0] && (
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigateDeepLink({
                                    section: 'phase4_payments',
                                    entityId: orderPays[0].id,
                                  })
                                }
                                className="px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                Payment
                              </button>
                            )}
                            {orderRefunds[0] && (
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigateDeepLink({
                                    section: 'phase4_refunds',
                                    entityId: orderRefunds[0].id,
                                  })
                                }
                                className="px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                Refund
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <PlatformPagination
              page={page}
              pageSize={pageSize}
              total={filteredOrders.length}
              onPageChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
};
