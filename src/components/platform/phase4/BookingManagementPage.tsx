import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Edit3, Eye, List, Search, X } from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase4Transactions } from '../../../context/PlatformTransactionPhase4Context';
import { BookingStatus } from '../../../types/platformTransactionPhase4';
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

function getMonthCells(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const days = new Date(year, monthIndex + 1, 0).getDate();
  const res: (string | null)[] = [];
  for (let i = 0; i < firstDay; i += 1) res.push(null);
  const pad = (n: number) => String(n).padStart(2, '0');
  for (let d = 1; d <= days; d += 1) res.push(`${year}-${pad(monthIndex + 1)}-${pad(d)}`);
  return res;
}

export const BookingManagementPage: React.FC<{
  initialSelectedId?: string;
  onConsumeInitialId?: () => void;
  onNavigateDeepLink: (target: Phase4DeepLink) => void;
}> = ({ initialSelectedId, onConsumeInitialId, onNavigateDeepLink }) => {
  const { verticals, merchants, shops, branches } = usePhase1Config();
  const {
    bookings,
    customers,
    getCustomerById,
    getBookingWorkflow,
    getPaymentsForEntity,
    updateBookingStatus,
    modifyBookingDetails,
  } = usePhase4Transactions();

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [calendarScale, setCalendarScale] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [selectedCalendarDate, setSelectedCalendarDate] = useState('2026-12-15');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    initialSelectedId ?? null
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [merchantFilter, setMerchantFilter] = useState('ALL');
  const [shopFilter, setShopFilter] = useState('ALL');
  const [customerFilter, setCustomerFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [reservationDateFilter, setReservationDateFilter] = useState('');
  const [bookingDateFilter, setBookingDateFilter] = useState('');
  const [page, setPage] = useState(1);

  // Action Modals / Banners
  const [modifyModalOpen, setModifyModalOpen] = useState(false);
  const [modDate, setModDate] = useState('');
  const [modTime, setModTime] = useState('');
  const [modNotes, setModNotes] = useState('');
  const [modCount, setModCount] = useState('2');
  const [modStaff, setModStaff] = useState('');
  const [confirmTransition, setConfirmTransition] = useState<{
    bookingId: string;
    nextStatus: BookingStatus;
    title: string;
    description: string;
    requireReason?: boolean;
  } | null>(null);
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedBookingId(initialSelectedId);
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

  const bookingVerticals = useMemo(
    () =>
      verticals.filter((v) =>
        ['vert_hotel', 'vert_tours', 'vert_spa', 'vert_sports'].includes(v.id)
      ),
    [verticals]
  );

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings
      .filter((b) => {
        const payStatus = getPaymentsForEntity('Booking', b.id)[0]?.paymentStatus ?? 'Pending';
        if (verticalFilter !== 'ALL' && b.verticalId !== verticalFilter) return false;
        if (merchantFilter !== 'ALL' && b.merchantId !== merchantFilter) return false;
        if (shopFilter !== 'ALL' && b.shopId !== shopFilter) return false;
        if (customerFilter !== 'ALL' && b.customerId !== customerFilter) return false;
        if (statusFilter !== 'ALL' && b.bookingStatus !== statusFilter) return false;
        if (paymentFilter !== 'ALL' && payStatus !== paymentFilter) return false;
        if (reservationDateFilter && b.reservationDate !== reservationDateFilter) return false;
        if (bookingDateFilter && b.bookingDate !== bookingDateFilter) return false;
        if (q) {
          const cust = getCustomerById(b.customerId)?.name ?? '';
          const merch = merchantMap.get(b.merchantId)?.merchantName ?? '';
          const hay = `${b.id} ${b.serviceName} ${cust} ${merch}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [
    bookings,
    searchQuery,
    verticalFilter,
    merchantFilter,
    shopFilter,
    customerFilter,
    statusFilter,
    paymentFilter,
    reservationDateFilter,
    bookingDateFilter,
    merchantMap,
  ]);

  const pageSize = 8;
  const pagedBookings = useMemo(
    () => filteredBookings.slice((page - 1) * pageSize, page * pageSize),
    [filteredBookings, page]
  );

  const selectedBooking = bookings.find((b) => b.id === selectedBookingId) ?? null;

  const openModifyModal = (b: typeof selectedBooking) => {
    if (!b) return;
    setModDate(b.reservationDate);
    setModTime(b.reservationTime);
    setModNotes(b.customerNotes);
    if (b.reservationDetails.kind === 'hotel') setModCount(String(b.reservationDetails.guests));
    else if (b.reservationDetails.kind === 'tours')
      setModCount(String(b.reservationDetails.participants));
    else if (b.reservationDetails.kind === 'sports')
      setModCount(String(b.reservationDetails.participants));
    if (b.reservationDetails.kind === 'spa') setModStaff(b.reservationDetails.assignedStaff);
    else setModStaff('');
    setModifyModalOpen(true);
  };

  // Booking Detail Page
  if (selectedBooking) {
    const customer = getCustomerById(selectedBooking.customerId);
    const merchant = merchantMap.get(selectedBooking.merchantId);
    const shop = shopMap.get(selectedBooking.shopId);
    const branch = selectedBooking.branchId
      ? branchMap.get(selectedBooking.branchId)
      : undefined;
    const bookingPayments = getPaymentsForEntity('Booking', selectedBooking.id);
    const verticalName =
      verticalMap.get(selectedBooking.verticalId) ?? selectedBooking.verticalId;
    const workflow = getBookingWorkflow(selectedBooking.verticalId);
    const det = selectedBooking.reservationDetails;

    const st = selectedBooking.bookingStatus;
    const canConfirm = st === 'Pending';
    const canReject = st === 'Pending';
    const canCheckInOrStart =
      st === 'Confirmed' && (workflow.includes('Checked In') || workflow.includes('In Progress'));
    const canComplete = ['Confirmed', 'Checked In', 'In Progress'].includes(st);
    const canNoShow = ['Confirmed', 'Checked In', 'In Progress'].includes(st);
    const canCancel = ['Pending', 'Confirmed'].includes(st);
    const canModify = ['Pending', 'Confirmed'].includes(st);

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={`Booking ${selectedBooking.id}`}
          subtitle={`${verticalName} · ${selectedBooking.serviceName} · Created ${selectedBooking.createdAt}`}
          backLabel="Back to Booking Management"
          onBack={() => setSelectedBookingId(null)}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <TxStatusBadge status={selectedBooking.bookingStatus} />
              {bookingPayments[0] && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateDeepLink({
                      section: 'phase4_payments',
                      entityId: bookingPayments[0].id,
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  View Payment ({bookingPayments[0].id})
                </button>
              )}
              {canModify && (
                <button
                  type="button"
                  onClick={() => openModifyModal(selectedBooking)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Modify Booking</span>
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

        {/* Valid Workflow Actions */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Booking Workflow Actions ({verticalName})
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Actions are dynamically restricted to valid transitions for status “{st}”. No actual room/slot deductions occur.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {workflow.map((w) => (
                <span
                  key={w}
                  className={`px-2 py-0.5 rounded border font-semibold ${
                    w === st
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  {w}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {canConfirm && (
              <button
                type="button"
                onClick={() =>
                  setConfirmTransition({
                    bookingId: selectedBooking.id,
                    nextStatus: 'Confirmed',
                    title: `Confirm Booking ${selectedBooking.id}`,
                    description: 'Confirm this simulated booking and notify customer timeline.',
                  })
                }
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
              >
                Confirm Booking
              </button>
            )}
            {canReject && (
              <button
                type="button"
                onClick={() =>
                  setConfirmTransition({
                    bookingId: selectedBooking.id,
                    nextStatus: 'Cancelled',
                    title: `Reject Booking ${selectedBooking.id}`,
                    description: 'Reject this pending booking request.',
                    requireReason: true,
                  })
                }
                className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
              >
                Reject Booking
              </button>
            )}
            {canCheckInOrStart && (
              <button
                type="button"
                onClick={() =>
                  setConfirmTransition({
                    bookingId: selectedBooking.id,
                    nextStatus:
                      selectedBooking.verticalId === 'vert_hotel' ? 'Checked In' : 'In Progress',
                    title:
                      selectedBooking.verticalId === 'vert_hotel'
                        ? `Check In ${selectedBooking.id}`
                        : `Start Session ${selectedBooking.id}`,
                    description: 'Update booking milestone to active stay / in-progress status.',
                  })
                }
                className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
              >
                {selectedBooking.verticalId === 'vert_hotel'
                  ? 'Mark Checked In'
                  : 'Mark In Progress'}
              </button>
            )}
            {canComplete && (
              <button
                type="button"
                onClick={() =>
                  setConfirmTransition({
                    bookingId: selectedBooking.id,
                    nextStatus: 'Completed',
                    title: `Complete Booking ${selectedBooking.id}`,
                    description: 'Mark this reservation as Completed in frontend state.',
                  })
                }
                className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
              >
                Mark as Completed
              </button>
            )}
            {canNoShow && (
              <button
                type="button"
                onClick={() =>
                  setConfirmTransition({
                    bookingId: selectedBooking.id,
                    nextStatus: 'No-show',
                    title: `Mark ${selectedBooking.id} as No-show`,
                    description: 'Record customer no-show without modifying payment records.',
                    requireReason: true,
                  })
                }
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
              >
                Mark as No-show
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                onClick={() =>
                  setConfirmTransition({
                    bookingId: selectedBooking.id,
                    nextStatus: 'Cancelled',
                    title: `Cancel Booking ${selectedBooking.id}`,
                    description: 'Mark booking Cancelled. Refunds remain managed separately in Refund Management.',
                    requireReason: true,
                  })
                }
                className="px-3.5 py-2 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
              >
                Cancel Booking
              </button>
            )}
          </div>
        </section>

        {/* Sections A, B, C, D, E, F */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {/* A. Booking Info */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              A. Booking Information
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Booking ID</dt>
              <dd className="font-mono font-semibold text-slate-900">{selectedBooking.id}</dd>
              <dt className="text-slate-500">Booking Type</dt>
              <dd className="font-medium text-slate-800">{selectedBooking.bookingType}</dd>
              <dt className="text-slate-500">Created At</dt>
              <dd className="font-mono text-slate-800">{selectedBooking.createdAt}</dd>
              <dt className="text-slate-500">Vertical</dt>
              <dd className="font-semibold text-slate-900">{verticalName}</dd>
              <dt className="text-slate-500">Confirmation Method</dt>
              <dd className="text-slate-800">{selectedBooking.confirmationMethod}</dd>
              <dt className="text-slate-500">Booking Status</dt>
              <dd>
                <TxStatusBadge status={selectedBooking.bookingStatus} />
              </dd>
            </dl>
          </section>

          {/* B. Customer Info */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              B. Customer Information
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Customer Name</dt>
              <dd className="font-semibold text-slate-900">{customer?.name ?? 'Guest'}</dd>
              <dt className="text-slate-500">Customer ID</dt>
              <dd className="font-mono text-slate-800">{selectedBooking.customerId}</dd>
              <dt className="text-slate-500">Phone</dt>
              <dd className="font-mono text-slate-800">{customer?.phone ?? '—'}</dd>
              <dt className="text-slate-500">Email</dt>
              <dd className="text-slate-800">{customer?.email ?? '—'}</dd>
            </dl>
            <div className="pt-2 border-t border-slate-100">
              <p className="text-slate-500 mb-1">Customer Notes</p>
              <p className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                {selectedBooking.customerNotes || 'None'}
              </p>
            </div>
          </section>

          {/* C. Merchant Info */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              C. Merchant & Shop Information
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
              <dt className="text-slate-500">Merchant</dt>
              <dd className="font-semibold text-slate-900">
                {merchant?.merchantName ?? selectedBooking.merchantId}
              </dd>
              <dt className="text-slate-500">Shop</dt>
              <dd className="text-slate-800">{shop?.name.en ?? selectedBooking.shopId}</dd>
              <dt className="text-slate-500">Branch</dt>
              <dd className="text-slate-800">{branch?.branchName ?? 'Primary Venue'}</dd>
              <dt className="text-slate-500">Contact Info</dt>
              <dd className="font-mono text-slate-800">
                {branch?.phone ?? shop?.phone ?? merchant?.phone ?? '—'}
              </dd>
            </dl>
          </section>

          {/* D. Vertical-Specific Reservation Details */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              D. Reservation Details ({verticalName})
            </h3>
            {det.kind === 'hotel' && (
              <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
                <dt className="text-slate-500">Room Type</dt>
                <dd className="font-semibold text-slate-900">{det.roomType}</dd>
                <dt className="text-slate-500">Check-in Date</dt>
                <dd className="font-mono text-slate-800">{det.checkInDate}</dd>
                <dt className="text-slate-500">Check-out Date</dt>
                <dd className="font-mono text-slate-800">{det.checkOutDate}</dd>
                <dt className="text-slate-500">Number of Nights</dt>
                <dd className="font-mono tabular-nums text-slate-800">{det.nights}</dd>
                <dt className="text-slate-500">Number of Guests</dt>
                <dd className="font-mono tabular-nums text-slate-800">{det.guests}</dd>
                <dt className="text-slate-500">Room Quantity</dt>
                <dd className="font-mono tabular-nums text-slate-800">{det.roomQuantity}</dd>
              </dl>
            )}
            {det.kind === 'tours' && (
              <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
                <dt className="text-slate-500">Tour Package</dt>
                <dd className="font-semibold text-slate-900">{det.tourPackage}</dd>
                <dt className="text-slate-500">Departure Date</dt>
                <dd className="font-mono text-slate-800">{det.departureDate}</dd>
                <dt className="text-slate-500">Departure Time</dt>
                <dd className="font-mono text-slate-800">{det.departureTime}</dd>
                <dt className="text-slate-500">Participants</dt>
                <dd className="font-mono tabular-nums text-slate-800">{det.participants}</dd>
                <dt className="text-slate-500">Meeting Point</dt>
                <dd className="text-slate-800">{det.meetingPoint}</dd>
              </dl>
            )}
            {det.kind === 'spa' && (
              <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
                <dt className="text-slate-500">Treatment</dt>
                <dd className="font-semibold text-slate-900">{det.treatment}</dd>
                <dt className="text-slate-500">Service Duration</dt>
                <dd className="font-mono text-slate-800">{det.durationMinutes} mins</dd>
                <dt className="text-slate-500">Appointment Date</dt>
                <dd className="font-mono text-slate-800">{det.appointmentDate}</dd>
                <dt className="text-slate-500">Start Time</dt>
                <dd className="font-mono text-slate-800">{det.startTime}</dd>
                <dt className="text-slate-500">Assigned Staff</dt>
                <dd className="font-semibold text-slate-900">{det.assignedStaff}</dd>
              </dl>
            )}
            {det.kind === 'sports' && (
              <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
                <dt className="text-slate-500">Booking Category</dt>
                <dd className="font-semibold text-orange-700">{det.sportsCategory}</dd>
                <dt className="text-slate-500">Facility / Court</dt>
                <dd className="font-semibold text-slate-900">{det.facilityOrCourt}</dd>
                <dt className="text-slate-500">Activity / Class</dt>
                <dd className="text-slate-800">{det.activityOrClass}</dd>
                <dt className="text-slate-500">Reservation Date</dt>
                <dd className="font-mono text-slate-800">{det.reservationDate}</dd>
                <dt className="text-slate-500">Time Window</dt>
                <dd className="font-mono text-slate-800">
                  {det.startTime} – {det.endTime}
                </dd>
                <dt className="text-slate-500">Participants</dt>
                <dd className="font-mono tabular-nums text-slate-800">{det.participants}</dd>
              </dl>
            )}
          </section>

          {/* E. Booking Price Breakdown */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              E. Booking Price Breakdown ({selectedBooking.currency})
            </h3>
            <dl className="space-y-1.5">
              <div className="flex justify-between">
                <dt className="text-slate-600">Base Rate</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {formatTxMoney(selectedBooking.basePrice, selectedBooking.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Variant / Package Subtotal</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {formatTxMoney(selectedBooking.variantOrPackagePrice, selectedBooking.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Additional Services</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {formatTxMoney(selectedBooking.additionalServicesTotal, selectedBooking.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Discount</dt>
                <dd className="font-mono tabular-nums text-rose-700">
                  -{formatTxMoney(selectedBooking.discountAmount, selectedBooking.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Tax (Mock Config)</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  {formatTxMoney(selectedBooking.taxAmount, selectedBooking.currency)}
                </dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-sm">
                <dt className="text-slate-900">Total Amount ({selectedBooking.currency})</dt>
                <dd className="font-mono tabular-nums text-orange-600">
                  {formatTxMoney(selectedBooking.totalAmount, selectedBooking.currency)}
                </dd>
              </div>
            </dl>
          </section>

          {/* F. Payment Information */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
              F. Associated Payment Records ({bookingPayments.length})
            </h3>
            {bookingPayments.map((pay) => (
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
                <p className="text-[11px] font-mono text-slate-600">
                  Ref: {pay.paymentReference} · Amount: {formatTxMoney(pay.amount, pay.currency)}
                </p>
              </div>
            ))}
          </section>
        </div>

        {/* G. Booking Timeline */}
        <TxTimelineList title="G. Booking Timeline" events={selectedBooking.timeline} />

        {/* Modify Booking Modal */}
        {modifyModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Modify Booking"
          >
            <div className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  Modify Booking {selectedBooking.id}
                </h3>
                <button
                  type="button"
                  onClick={() => setModifyModalOpen(false)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Reservation Date *
                    </label>
                    <input
                      type="date"
                      value={modDate}
                      onChange={(e) => setModDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Reservation Time *
                    </label>
                    <input
                      type="text"
                      value={modTime}
                      onChange={(e) => setModTime(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                    />
                  </div>
                </div>

                {det.kind === 'spa' ? (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Assigned Therapist / Suite
                    </label>
                    <input
                      type="text"
                      value={modStaff}
                      onChange={(e) => setModStaff(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Guests / Participants
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={modCount}
                      onChange={(e) => setModCount(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reservation Notes
                  </label>
                  <textarea
                    rows={2}
                    value={modNotes}
                    onChange={(e) => setModNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModifyModalOpen(false)}
                  className="px-3.5 py-2 border border-slate-300 bg-white rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = modifyBookingDetails(selectedBooking.id, {
                      reservationDate: modDate,
                      reservationTime: modTime,
                      customerNotes: modNotes,
                      participantsOrGuests: Number(modCount) || undefined,
                      assignedStaff: modStaff,
                    });
                    if (!res.ok) {
                      setErrorMsg(res.error || 'Could not modify booking.');
                    } else {
                      setErrorMsg('');
                      setBannerMsg(`Modified ${selectedBooking.id} reservation details.`);
                      setModifyModalOpen(false);
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}

        <PlatformConfirmDialog
          open={Boolean(confirmTransition)}
          title={confirmTransition?.title || 'Confirm Action'}
          description={confirmTransition?.description || ''}
          confirmLabel="Confirm"
          tone={
            confirmTransition?.nextStatus === 'Cancelled' ||
            confirmTransition?.nextStatus === 'No-show'
              ? 'danger'
              : 'orange'
          }
          requireReason={confirmTransition?.requireReason}
          onCancel={() => setConfirmTransition(null)}
          onConfirm={(reason) => {
            if (confirmTransition) {
              const res = updateBookingStatus(
                confirmTransition.bookingId,
                confirmTransition.nextStatus,
                reason
              );
              if (!res.ok) setErrorMsg(res.error || 'Update failed.');
              else {
                setErrorMsg('');
                setBannerMsg(
                  `Updated ${confirmTransition.bookingId} status to ${confirmTransition.nextStatus}.`
                );
              }
            }
            setConfirmTransition(null);
          }}
        />
      </div>
    );
  }

  // Calendar Cells for December 2026
  const monthCells = useMemo(() => getMonthCells(2026, 11), []);
  const weeklyDates = [
    '2026-12-14',
    '2026-12-15',
    '2026-12-16',
    '2026-12-17',
    '2026-12-18',
    '2026-12-19',
    '2026-12-20',
  ];

  // List & Calendar Workspace View
  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Booking Management"
        subtitle="Manage Hotel, Tours, SPA, and Sports reservations with dynamic vertical details and interactive Daily/Weekly/Monthly calendars."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Booking List</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  viewMode === 'calendar'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Booking Calendar</span>
              </button>
            </div>

            <MockCsvExportButton
              label="Export Bookings CSV"
              onExport={() =>
                downloadMockCsv(
                  'topgo-bookings-export.csv',
                  ['Booking ID', 'Booked Date', 'Customer', 'Merchant', 'Vertical', 'Service', 'Reservation Date', 'Time', 'Amount', 'Currency', 'Payment Status', 'Booking Status'],
                  filteredBookings.map((b) => [
                    b.id,
                    b.bookingDate,
                    getCustomerById(b.customerId)?.name ?? b.customerId,
                    merchantMap.get(b.merchantId)?.merchantName ?? b.merchantId,
                    verticalMap.get(b.verticalId) ?? b.verticalId,
                    b.serviceName,
                    b.reservationDate,
                    b.reservationTime,
                    b.totalAmount,
                    b.currency,
                    getPaymentsForEntity('Booking', b.id)[0]?.paymentStatus ?? 'Pending',
                    b.bookingStatus,
                  ])
                )
              }
            />
          </div>
        }
      />

      {/* Shared Filters */}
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
              placeholder="Search Booking ID, service, customer..."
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
            <option value="ALL">All Booking Verticals</option>
            {bookingVerticals.map((v) => (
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
            aria-label="Shop Filter"
            value={shopFilter}
            onChange={(e) => {
              setShopFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Shops</option>
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name.en}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <select
            aria-label="Customer Filter"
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
          <select
            aria-label="Booking Status Filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Booking Statuses</option>
            {['Pending', 'Confirmed', 'Checked In', 'In Progress', 'Completed', 'Cancelled', 'No-show'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>
          <select
            aria-label="Payment Status Filter"
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Processing">Processing</option>
            <option value="Pending">Pending</option>
            <option value="Refunded">Refunded</option>
          </select>
          <input
            type="date"
            aria-label="Reservation Date"
            title="Filter by Reservation Date"
            value={reservationDateFilter}
            onChange={(e) => {
              setReservationDateFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          />
          <input
            type="date"
            aria-label="Booking Created Date"
            title="Filter by Booking Date"
            value={bookingDateFilter}
            onChange={(e) => {
              setBookingDateFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          />
        </div>
      </section>

      {viewMode === 'calendar' ? (
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Booking Calendar — December 2026
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Click any booking pill on the calendar to open its full Booking Details page.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
              {(['daily', 'weekly', 'monthly'] as const).map((scale) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => setCalendarScale(scale)}
                  className={`px-3 py-1 rounded-md font-semibold capitalize cursor-pointer ${
                    calendarScale === scale
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {scale} View
                </button>
              ))}
            </div>
          </div>

          {calendarScale === 'daily' && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <label className="font-semibold text-slate-700">Selected Date:</label>
                <input
                  type="date"
                  value={selectedCalendarDate}
                  onChange={(e) => setSelectedCalendarDate(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="space-y-2">
                {filteredBookings
                  .filter((b) => b.reservationDate === selectedCalendarDate)
                  .map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBookingId(b.id)}
                      className="w-full text-left p-3.5 rounded-lg border border-slate-200 hover:border-orange-400 bg-slate-50/70 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {b.reservationTime} · {b.id} · {b.serviceName}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {verticalMap.get(b.verticalId)} · {getCustomerById(b.customerId)?.name} ·{' '}
                          {merchantMap.get(b.merchantId)?.merchantName}
                        </p>
                      </div>
                      <TxStatusBadge status={b.bookingStatus} />
                    </button>
                  ))}
                {filteredBookings.filter((b) => b.reservationDate === selectedCalendarDate)
                  .length === 0 && (
                  <PlatformEmptyState
                    title={`No reservations on ${selectedCalendarDate}`}
                    description="Try selecting Dec 11, Dec 12, Dec 14, Dec 15, Dec 16, Dec 19, or Dec 20."
                  />
                )}
              </div>
            </div>
          )}

          {calendarScale === 'weekly' && (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-2 text-xs">
              {weeklyDates.map((dateStr) => {
                const dayBookings = filteredBookings.filter((b) => b.reservationDate === dateStr);
                return (
                  <div
                    key={dateStr}
                    className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 min-h-[150px] space-y-2"
                  >
                    <p className="font-mono font-semibold text-slate-800 border-b border-slate-200 pb-1">
                      {dateStr}
                    </p>
                    <div className="space-y-1.5">
                      {dayBookings.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBookingId(b.id)}
                          className="w-full text-left p-2 rounded border border-orange-200 bg-white hover:bg-orange-50 cursor-pointer space-y-0.5"
                        >
                          <p className="font-mono font-semibold text-orange-700 text-[11px]">
                            {b.reservationTime} · {b.id}
                          </p>
                          <p className="font-medium text-slate-900 truncate">{b.serviceName}</p>
                          <TxStatusBadge status={b.bookingStatus} />
                        </button>
                      ))}
                      {dayBookings.length === 0 && (
                        <p className="text-[11px] text-slate-400">No bookings</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {calendarScale === 'monthly' && (
            <div className="space-y-2">
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase text-slate-500">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-xs">
                {monthCells.map((dateStr, idx) => {
                  if (!dateStr) {
                    return (
                      <div
                        key={`blank-${idx}`}
                        className="min-h-[84px] rounded-lg bg-slate-50/50"
                      />
                    );
                  }
                  const dayItems = filteredBookings.filter((b) => b.reservationDate === dateStr);
                  return (
                    <div
                      key={dateStr}
                      className="min-h-[84px] rounded-lg border border-slate-200 bg-white p-1.5 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold text-slate-700">
                          {Number(dateStr.slice(-2))}
                        </span>
                        {dayItems.length > 0 && (
                          <span className="text-[10px] font-mono text-orange-600 font-semibold">
                            {dayItems.length}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1">
                        {dayItems.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelectedBookingId(b.id)}
                            className="w-full text-left px-1.5 py-1 rounded bg-orange-50 hover:bg-orange-100 border border-orange-200 text-[10px] font-medium text-slate-900 truncate cursor-pointer"
                            title={`${b.id}: ${b.serviceName} (${b.bookingStatus})`}
                          >
                            {b.reservationTime} {b.id}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {pagedBookings.length === 0 ? (
            <div className="p-6">
              <PlatformEmptyState
                title="No matching bookings found"
                description="Adjust your vertical, merchant, date, or status filters."
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Booking ID</th>
                      <th className="py-3 px-4">Booked Date</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Merchant</th>
                      <th className="py-3 px-4">Vertical</th>
                      <th className="py-3 px-4">Service / Product</th>
                      <th className="py-3 px-4">Reservation Date / Time</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">Booking Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {pagedBookings.map((b) => {
                      const payStatus =
                        getPaymentsForEntity('Booking', b.id)[0]?.paymentStatus ?? 'Pending';
                      return (
                        <tr key={b.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                            {b.id}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                            {b.bookingDate}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-800">
                            {getCustomerById(b.customerId)?.name ?? b.customerId}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {merchantMap.get(b.merchantId)?.merchantName ?? b.merchantId}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {verticalMap.get(b.verticalId) ?? b.verticalId}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900 max-w-[200px] truncate">
                            {b.serviceName}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {b.reservationDate} · {b.reservationTime}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                            {formatTxMoney(b.totalAmount, b.currency)}
                          </td>
                          <td className="py-3 px-4">
                            <TxStatusBadge status={payStatus} />
                          </td>
                          <td className="py-3 px-4">
                            <TxStatusBadge status={b.bookingStatus} />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedBookingId(b.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-orange-600 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Details</span>
                            </button>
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
                total={filteredBookings.length}
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
};
