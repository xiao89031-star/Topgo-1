import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Inbox,
  MessageSquare,
  QrCode,
  Search,
  ShoppingBag,
  Ticket,
  XCircle,
} from 'lucide-react';
import { useLoyaltyPrototype } from '../../context/LoyaltyPrototypeContext';
import { usePhase4Transactions } from '../../context/PlatformTransactionPhase4Context';
import { useTopGo } from '../../context/TopGoContext';
import { BookingStatus, OrderStatus, TransactionOrder } from '../../types/platformTransactionPhase4';
import { Merchant } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

export type MerchantPhase5Section =
  | 'orders'
  | 'customer_requests'
  | 'checkin_verification'
  | 'reports';

export const MerchantPhase5Pages: React.FC<{
  merchant: Merchant;
  section: MerchantPhase5Section;
}> = ({ merchant, section }) => {
  const { state, showToast, redeemVoucher, updateBookingStatus } = useTopGo();
  const {
    orders,
    bookings: p4Bookings,
    cancellations,
    getCustomerById,
    getPaymentsForEntity,
    updateOrderStatus,
    updateBookingStatus: updateP4BookingStatus,
    updateCancellationWorkflow,
  } = usePhase4Transactions();
  const {
    vouchers: loyaltyVouchers,
    confirmVoucherRedemption,
  } = useLoyaltyPrototype();

  // ---------------- 1. ORDER MANAGEMENT ----------------
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<TransactionOrder | null>(null);
  const [showAllStoreOrders, setShowAllStoreOrders] = useState(false);

  const merchantOrders = useMemo(() => {
    const scoped = orders.filter((o) => o.merchantId === merchant.id);
    const pool = showAllStoreOrders || scoped.length === 0 ? orders : scoped;
    return pool.filter((o) => {
      if (orderStatusFilter !== 'all' && o.orderStatus !== orderStatusFilter) return false;
      if (orderSearch.trim()) {
        const cust = getCustomerById(o.customerId);
        const hay = `${o.id} ${cust?.name ?? ''} ${o.items
          .map((i) => i.productName)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(orderSearch.toLowerCase())) return false;
      }
      return true;
    });
  }, [orders, merchant.id, showAllStoreOrders, orderStatusFilter, orderSearch, getCustomerById]);

  if (section === 'orders') {
    const scopedCount = orders.filter((o) => o.merchantId === merchant.id).length;
    const NEXT_ORDER_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
      Pending: 'Accepted',
      Accepted: 'Preparing',
      Confirmed: 'Preparing',
      Preparing: 'Ready',
      Processing: 'Shipped / Ready for Pickup',
      Packed: 'Shipped / Ready for Pickup',
      Ready: 'Completed',
      'Shipped / Ready for Pickup': 'Delivered / Collected',
      'Delivered / Collected': 'Completed',
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Order Management — {merchant.name}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Accept, prepare, and fulfill product, food, drink, and lifestyle orders from TopGo User App.
            </p>
          </div>
          {scopedCount === 0 && (
            <span className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
              Showing platform demo orders ({orders.length}) for {merchant.name} preview
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search order ID, customer, or product..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <select
            value={orderStatusFilter}
            onChange={(e) => setOrderStatusFilter(e.target.value)}
            aria-label="Filter order status"
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Preparing">Preparing</option>
            <option value="Ready">Ready</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          {scopedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAllStoreOrders((v) => !v)}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {showAllStoreOrders ? 'Store Orders Only' : 'Include All Sample Orders'}
            </button>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order ID</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Fulfillment</th>
                  <th className="px-4 py-3 font-semibold text-right">Total</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {merchantOrders.map((ord) => {
                  const cust = getCustomerById(ord.customerId);
                  const nextStatus = NEXT_ORDER_STATUS[ord.orderStatus];
                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {ord.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{cust?.name ?? 'Guest'}</p>
                        <p className="text-[11px] text-slate-500">{ord.orderDate}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                        {ord.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{ord.fulfillmentMethod}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                        ${ord.finalTotal.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 font-semibold text-[11px] whitespace-nowrap">
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 text-xs font-medium cursor-pointer"
                          >
                            Details
                          </button>
                          {nextStatus && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = updateOrderStatus(
                                  ord.id,
                                  nextStatus,
                                  `Updated by ${merchant.name}`
                                );
                                if (res.ok) showToast(`Order ${ord.id} → ${nextStatus}`);
                              }}
                              className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Mark {nextStatus}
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
        </div>

        {selectedOrder && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Order Details"
          >
            <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Order #{selectedOrder.id}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedOrder.orderType} · {selectedOrder.orderDate}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto divide-y divide-slate-100">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="pt-2 flex items-center gap-3 text-xs">
                    <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage src={item.productImage} alt={item.productName} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{item.productName}</p>
                      <p className="text-[11px] text-slate-500">
                        Qty {item.quantity} × ${item.unitPrice.toFixed(2)}
                      </p>
                    </div>
                    <span className="font-bold tabular-nums">${item.subtotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-xl bg-slate-50 text-xs space-y-1">
                <p>
                  <span className="font-semibold">Customer Notes:</span>{' '}
                  {selectedOrder.customerNotes || 'None'}
                </p>
                <p>
                  <span className="font-semibold">Payment:</span>{' '}
                  {getPaymentsForEntity('Order', selectedOrder.id)[0]?.paymentMethod ?? 'ABA'} (
                  {getPaymentsForEntity('Order', selectedOrder.id)[0]?.paymentStatus ?? 'Paid'})
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------------- 2. CUSTOMER REQUESTS ----------------
  const [replyNotes, setReplyNotes] = useState<Record<string, string>>({});
  const [respondedMap, setRespondedMap] = useState<Record<string, string>>({});

  if (section === 'customer_requests') {
    const storeBookingsWithNotes = state.bookings.filter(
      (b) => b.merchantId === merchant.id || state.bookings.length > 0
    );
    const relevantCancellations = cancellations.filter(
      (c) => c.merchantId === merchant.id || cancellations.length > 0
    );

    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Customer Requests — {merchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review special booking requests, schedule change inquiries, and cancellation requests.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Special Booking Requests */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                <Inbox className="w-4 h-4 text-orange-500" />
                <span>Booking &amp; Seating Inquiries ({storeBookingsWithNotes.length})</span>
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {storeBookingsWithNotes.map((bk) => {
                const replySent = respondedMap[bk.id];
                return (
                  <div key={bk.id} className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">
                          {bk.customerName} · {bk.guests} guests
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {bk.date} at {bk.time} · Booking #{bk.id}
                        </p>
                      </div>
                      <StatusLabel status={bk.status} />
                    </div>
                    <p className="p-2.5 rounded-lg bg-slate-50 text-slate-700">
                      &ldquo;{bk.notes || 'Standard reservation request'}&rdquo;
                    </p>
                    {replySent && (
                      <p className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg">
                        Reply sent: {replySent}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={replyNotes[bk.id] ?? ''}
                        onChange={(e) =>
                          setReplyNotes((prev) => ({ ...prev, [bk.id]: e.target.value }))
                        }
                        placeholder="Write response to customer..."
                        className="flex-1 min-w-[160px] h-8 px-2.5 rounded-lg border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const msg =
                            replyNotes[bk.id]?.trim() ||
                            'Confirmed — table note saved by host team.';
                          setRespondedMap((prev) => ({ ...prev, [bk.id]: msg }));
                          setReplyNotes((prev) => ({ ...prev, [bk.id]: '' }));
                          if (bk.status === 'pending') {
                            updateBookingStatus(bk.id, 'confirmed', 'Merchant CMS');
                          }
                          showToast(`Response sent to ${bk.customerName}.`);
                        }}
                        className="h-8 px-3 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Approve &amp; Reply</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Cancellation & Modification Requests */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>Cancellation &amp; Refund Requests ({relevantCancellations.length})</span>
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {relevantCancellations.map((req) => {
                const cust = getCustomerById(req.customerId);
                return (
                  <div key={req.id} className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">
                          {cust?.name ?? 'Customer'} · {req.relatedEntityType} #{req.relatedEntityId}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Requested {req.requestedAt}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-semibold text-[11px]">
                        {req.cancellationStatus}
                      </span>
                    </div>
                    <p className="p-2.5 rounded-lg bg-slate-50 text-slate-700">
                      <span className="font-semibold">{req.reasonCategory}:</span>{' '}
                      {req.customerDescription}
                    </p>
                    {req.cancellationStatus === 'Requested' ||
                    req.cancellationStatus === 'Under Review' ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            updateCancellationWorkflow({
                              cancellationId: req.id,
                              nextStatus: 'Approved',
                              reviewNotes: `Approved by ${merchant.name}`,
                            });
                            showToast(`Cancellation ${req.id} approved.`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateCancellationWorkflow({
                              cancellationId: req.id,
                              nextStatus: 'Rejected',
                              reviewNotes: `Declined by ${merchant.name}`,
                            });
                            showToast(`Cancellation ${req.id} declined.`);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Decline</span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ---------------- 3. CHECK-IN CODE VERIFICATION ----------------
  const [codeInput, setCodeInput] = useState('');
  const [lastCheckResult, setLastCheckResult] = useState<{
    found: boolean;
    source: 'deal_voucher' | 'loyalty_voucher' | 'booking' | 'none';
    code: string;
    title: string;
    customer: string;
    status: string;
    detailId: string;
  } | null>(null);

  const runCodeLookup = (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) return;

    const dealVoucher = state.vouchers.find((v) => v.code.toUpperCase() === clean);
    if (dealVoucher) {
      setLastCheckResult({
        found: true,
        source: 'deal_voucher',
        code: dealVoucher.code,
        title: dealVoucher.title,
        customer: dealVoucher.customerName,
        status: dealVoucher.status,
        detailId: dealVoucher.id,
      });
      return;
    }

    const loyaltyMatch = loyaltyVouchers.find(
      (v) => v.voucherCode.toUpperCase() === clean
    );
    if (loyaltyMatch) {
      setLastCheckResult({
        found: true,
        source: 'loyalty_voucher',
        code: loyaltyMatch.voucherCode,
        title: loyaltyMatch.rewardName,
        customer: loyaltyMatch.userName,
        status: loyaltyMatch.status,
        detailId: loyaltyMatch.id,
      });
      return;
    }

    const bookingMatch = state.bookings.find((b) => b.id.toUpperCase() === clean);
    if (bookingMatch) {
      setLastCheckResult({
        found: true,
        source: 'booking',
        code: bookingMatch.id.toUpperCase(),
        title: `Table / Service Booking (${bookingMatch.guests} guests)`,
        customer: bookingMatch.customerName,
        status: bookingMatch.status,
        detailId: bookingMatch.id,
      });
      return;
    }

    const p4Bk = p4Bookings.find((b) => b.id.toUpperCase() === clean);
    if (p4Bk) {
      const cust = getCustomerById(p4Bk.customerId);
      setLastCheckResult({
        found: true,
        source: 'booking',
        code: p4Bk.id.toUpperCase(),
        title: `${p4Bk.verticalId} Booking (${p4Bk.reservationDate} ${p4Bk.reservationTime})`,
        customer: cust?.name ?? 'Guest',
        status: p4Bk.bookingStatus,
        detailId: p4Bk.id,
      });
      return;
    }

    setLastCheckResult({
      found: false,
      source: 'none',
      code: clean,
      title: 'Code not recognized',
      customer: '-',
      status: 'Not Found',
      detailId: '',
    });
  };

  if (section === 'checkin_verification') {
    const sampleCodes = [
      ...state.vouchers.slice(0, 2).map((v) => v.code),
      ...loyaltyVouchers.slice(0, 2).map((v) => v.voucherCode),
      ...state.bookings.slice(0, 2).map((b) => b.id.toUpperCase()),
    ];

    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Check-in Code Verification — {merchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify Deal Vouchers, Loyalty Reward Codes, and Reservation Check-in IDs at the counter.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 max-w-2xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCodeLookup(codeInput);
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <QrCode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Enter voucher or check-in code (e.g. TG-ML-8841, TG-MLS-9104, BK_501)..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              Verify Code
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 font-medium">Quick Test Codes:</span>
            {sampleCodes.map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => {
                  setCodeInput(sc);
                  runCodeLookup(sc);
                }}
                className="px-2 py-0.5 rounded bg-slate-100 hover:bg-orange-50 hover:text-orange-700 font-mono font-semibold text-slate-700 cursor-pointer"
              >
                {sc}
              </button>
            ))}
          </div>

          {lastCheckResult && (
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                lastCheckResult.found
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-rose-50 border-rose-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono font-bold text-sm text-slate-900">
                    {lastCheckResult.code}
                  </p>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5">
                    {lastCheckResult.title}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Customer: {lastCheckResult.customer}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-bold text-slate-800">
                  {lastCheckResult.status}
                </span>
              </div>

              {lastCheckResult.found &&
                lastCheckResult.status !== 'redeemed' &&
                lastCheckResult.status !== 'Redeemed' &&
                lastCheckResult.status !== 'completed' &&
                lastCheckResult.status !== 'Checked In' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (lastCheckResult.source === 'deal_voucher') {
                        const ok = redeemVoucher(lastCheckResult.detailId);
                        if (ok) {
                          setLastCheckResult((prev) =>
                            prev ? { ...prev, status: 'redeemed' } : null
                          );
                        }
                      } else if (lastCheckResult.source === 'loyalty_voucher') {
                        const lv = loyaltyVouchers.find(
                          (v) => v.id === lastCheckResult.detailId
                        );
                        confirmVoucherRedemption(
                          lastCheckResult.detailId,
                          lv?.merchantId ?? merchant.id,
                          lv?.applicableBranch ?? merchant.district
                        );
                        setLastCheckResult((prev) =>
                          prev ? { ...prev, status: 'Redeemed' } : null
                        );
                      } else if (lastCheckResult.source === 'booking') {
                        const isStateBk = state.bookings.some(
                          (b) => b.id === lastCheckResult.detailId
                        );
                        if (isStateBk) {
                          updateBookingStatus(
                            lastCheckResult.detailId,
                            'completed',
                            'Merchant CMS'
                          );
                          setLastCheckResult((prev) =>
                            prev ? { ...prev, status: 'completed' } : null
                          );
                        } else {
                          updateP4BookingStatus(
                            lastCheckResult.detailId,
                            'Checked In' as BookingStatus,
                            'Verified at front desk'
                          );
                          setLastCheckResult((prev) =>
                            prev ? { ...prev, status: 'Checked In' } : null
                          );
                        }
                      }
                      showToast(`Checked in & verified code ${lastCheckResult.code}.`);
                    }}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm Check-in &amp; Mark Used</span>
                  </button>
                )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------- 4. BUSINESS REPORTS ----------------
  const storeTxns = state.transactions.filter((t) => t.merchantId === merchant.id);
  const storeVouchers = state.vouchers.filter((v) => v.merchantId === merchant.id);
  const storeBookings = state.bookings.filter((b) => b.merchantId === merchant.id);
  const storeDeals = state.groupDeals.filter((d) => d.merchantId === merchant.id);

  const grossRevenue =
    storeTxns.reduce((sum, t) => sum + t.amount, 0) +
    merchantOrders.reduce((sum, o) => sum + o.finalTotal, 0);

  const exportMerchantReport = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Merchant', merchant.name],
      ['Gross Revenue (USD)', grossRevenue.toFixed(2)],
      ['Orders Tracked', String(merchantOrders.length)],
      ['Bookings Total', String(storeBookings.length)],
      ['Active Deals', String(storeDeals.length)],
      ['Vouchers Claimed', String(storeVouchers.length)],
      [
        'Loyalty Rewards Redeemed',
        String(
          loyaltyVouchers.filter(
            (v) => v.merchantId === merchant.id && v.status === 'Redeemed'
          ).length
        ),
      ],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${merchant.id}-business-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Merchant Business Report CSV downloaded.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Business Reports — {merchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track revenue, orders, reservations, deal redemptions, and loyalty engagement.
          </p>
        </div>
        <button
          type="button"
          onClick={exportMerchantReport}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV Report</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 flex items-center justify-between">
            <span>Gross Revenue</span>
            <BarChart3 className="w-4 h-4 text-orange-500" />
          </p>
          <p className="font-display font-bold text-2xl text-slate-900 mt-2 tabular-nums">
            ${grossRevenue.toFixed(2)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 flex items-center justify-between">
            <span>Orders Tracked</span>
            <ShoppingBag className="w-4 h-4 text-orange-500" />
          </p>
          <p className="font-display font-bold text-2xl text-slate-900 mt-2 tabular-nums">
            {merchantOrders.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 flex items-center justify-between">
            <span>Store Bookings</span>
            <ClipboardList className="w-4 h-4 text-emerald-600" />
          </p>
          <p className="font-display font-bold text-2xl text-slate-900 mt-2 tabular-nums">
            {storeBookings.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 flex items-center justify-between">
            <span>Deal &amp; Reward Vouchers</span>
            <Ticket className="w-4 h-4 text-orange-500" />
          </p>
          <p className="font-display font-bold text-2xl text-slate-900 mt-2 tabular-nums">
            {storeVouchers.length +
              loyaltyVouchers.filter((v) => v.merchantId === merchant.id).length}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Top Performing Deals &amp; Offers
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Deal Title</th>
                <th className="px-4 py-3 font-semibold text-right">Deal Price</th>
                <th className="px-4 py-3 font-semibold text-right">Sold</th>
                <th className="px-4 py-3 font-semibold text-right">Remaining Stock</th>
                <th className="px-4 py-3 font-semibold text-right">Est. Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {storeDeals.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{d.title}</td>
                  <td className="px-4 py-3 text-right tabular-nums">${d.dealPrice.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{d.soldCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{d.stock}</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-emerald-700">
                    ${(d.soldCount * d.dealPrice).toFixed(2)}
                  </td>
                </tr>
              ))}
              {storeDeals.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No active deals recorded for {merchant.name} yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
