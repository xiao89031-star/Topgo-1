import React, { useMemo, useState } from 'react';
import { CheckCircle2, QrCode, Search } from 'lucide-react';
import { useLoyaltyPrototype } from '../../context/LoyaltyPrototypeContext';
import { usePhase4Transactions } from '../../context/PlatformTransactionPhase4Context';
import { useTopGo } from '../../context/TopGoContext';

type CheckinRow = {
  id: string;
  entityId: string;
  code: string;
  source: 'Deal Voucher' | 'Loyalty Reward' | 'Reservation';
  title: string;
  merchantId: string;
  merchantName: string;
  applicableBranch?: string;
  customerName: string;
  validOrDate: string;
  status: string;
};

export const PlatformCheckinManagement: React.FC = () => {
  const { state, redeemVoucher, updateBookingStatus, showToast } = useTopGo();
  const { vouchers: loyaltyVouchers, confirmVoucherRedemption } = useLoyaltyPrototype();
  const { bookings: p4Bookings, getCustomerById, updateBookingStatus: updateP4BookingStatus } =
    usePhase4Transactions();

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const merchantMap = useMemo(
    () => new Map(state.merchants.map((m) => [m.id, m.name])),
    [state.merchants]
  );

  const rows = useMemo<CheckinRow[]>(() => {
    const dealRows: CheckinRow[] = state.vouchers.map((v) => ({
      id: `deal_${v.id}`,
      entityId: v.id,
      code: v.code,
      source: 'Deal Voucher',
      title: v.title,
      merchantId: v.merchantId,
      merchantName: merchantMap.get(v.merchantId) ?? v.merchantId,
      customerName: v.customerName,
      validOrDate: v.validUntil,
      status: v.status === 'redeemed' ? 'Verified / Used' : v.status === 'active' ? 'Pending Check-in' : v.status,
    }));

    const loyaltyRows: CheckinRow[] = loyaltyVouchers.map((v) => ({
      id: `loy_${v.id}`,
      entityId: v.id,
      code: v.voucherCode,
      source: 'Loyalty Reward',
      title: v.rewardName,
      merchantId: v.merchantId,
      merchantName: v.merchantName,
      applicableBranch: v.applicableBranch,
      customerName: v.userName,
      validOrDate: v.expirationDate,
      status:
        v.status === 'Redeemed'
          ? 'Verified / Used'
          : v.status === 'Available'
          ? 'Pending Check-in'
          : v.status,
    }));

    const bookingRows: CheckinRow[] = [
      ...state.bookings.map((b) => ({
        id: `bk_${b.id}`,
        entityId: b.id,
        code: b.id.toUpperCase(),
        source: 'Reservation' as const,
        title: `Booking (${b.guests} guests)`,
        merchantId: b.merchantId,
        merchantName: merchantMap.get(b.merchantId) ?? b.merchantId,
        customerName: b.customerName,
        validOrDate: `${b.date} ${b.time}`,
        status: b.status === 'completed' ? 'Verified / Used' : b.status === 'confirmed' ? 'Pending Check-in' : b.status,
      })),
      ...p4Bookings.map((b) => ({
        id: `p4_${b.id}`,
        entityId: b.id,
        code: b.id.toUpperCase(),
        source: 'Reservation' as const,
        title: `${b.verticalId} Booking`,
        merchantId: b.merchantId,
        merchantName: merchantMap.get(b.merchantId) ?? b.merchantId,
        customerName: getCustomerById(b.customerId)?.name ?? 'Guest',
        validOrDate: `${b.reservationDate} ${b.reservationTime}`,
        status:
          b.bookingStatus === 'Checked In' || b.bookingStatus === 'Completed'
            ? 'Verified / Used'
            : b.bookingStatus,
      })),
    ];

    return [...dealRows, ...loyaltyRows, ...bookingRows];
  }, [state.vouchers, state.bookings, loyaltyVouchers, p4Bookings, merchantMap, getCustomerById]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (sourceFilter !== 'all' && r.source !== sourceFilter) return false;
      if (statusFilter === 'pending' && r.status !== 'Pending Check-in' && r.status !== 'pending' && r.status !== 'Confirmed') {
        return false;
      }
      if (statusFilter === 'verified' && r.status !== 'Verified / Used') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.code.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.merchantName.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rows, sourceFilter, statusFilter, search]);

  const verifyRow = (row: CheckinRow) => {
    if (row.source === 'Deal Voucher') {
      redeemVoucher(row.entityId);
    } else if (row.source === 'Loyalty Reward') {
      confirmVoucherRedemption(
        row.entityId,
        row.merchantId,
        row.applicableBranch || 'Platform CMS Verification'
      );
    } else {
      if (row.id.startsWith('bk_')) {
        updateBookingStatus(row.entityId, 'completed', 'Platform CMS');
      } else {
        updateP4BookingStatus(row.entityId, 'Checked In', 'Verified by Platform Admin');
      }
    }
    showToast(`Check-in code ${row.code} marked Verified / Used.`);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Check-in Code Management
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Audit and verify customer check-in codes across Group Deal Vouchers, Loyalty Rewards, and Merchant Reservations.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Total Codes</p>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {rows.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Deal Vouchers</p>
          <p className="font-display font-bold text-2xl text-orange-600 mt-1 tabular-nums">
            {rows.filter((r) => r.source === 'Deal Voucher').length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Loyalty Reward Codes</p>
          <p className="font-display font-bold text-2xl text-emerald-600 mt-1 tabular-nums">
            {rows.filter((r) => r.source === 'Loyalty Reward').length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Verified / Used</p>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {rows.filter((r) => r.status === 'Verified / Used').length}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search check-in code, customer, merchant..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          aria-label="Filter source"
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
        >
          <option value="all">All Sources</option>
          <option value="Deal Voucher">Deal Vouchers</option>
          <option value="Loyalty Reward">Loyalty Rewards</option>
          <option value="Reservation">Reservations</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter status"
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending Check-in</option>
          <option value="verified">Verified / Used</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Item / Reservation</th>
                <th className="px-4 py-3 font-semibold">Date / Expiry</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">
                    <span className="inline-flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-orange-500" />
                      {row.code}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.source}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{row.merchantName}</td>
                  <td className="px-4 py-3 text-slate-700">{row.customerName}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{row.title}</td>
                  <td className="px-4 py-3 text-slate-500 tabular-nums">{row.validOrDate}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap ${
                        row.status === 'Verified / Used'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {row.status !== 'Verified / Used' &&
                    row.status !== 'Expired' &&
                    row.status !== 'Cancelled' ? (
                      <button
                        type="button"
                        onClick={() => verifyRow(row)}
                        className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verify Check-in</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Done</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
