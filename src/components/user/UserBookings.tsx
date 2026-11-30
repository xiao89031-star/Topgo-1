import React, { useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Plus, Users, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { t } from '../../logic/i18n';
import { Booking } from '../../types/topgo';
import { StatusLabel } from '../shared/TopGoBrand';

export const UserBookings: React.FC<{
  onOpenMerchant: (merchantId: string) => void;
  onExplore: () => void;
}> = ({ onOpenMerchant, onExplore }) => {
  const {
    state,
    language,
    userSession,
    userMeData,
    createBookingAsync,
    cancelUserBooking,
    showToast,
  } = useTopGo();

  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [newOpen, setNewOpen] = useState(false);

  const currentUser =
    userSession?.user ??
    state.users.find((u) => u.id === state.currentUserId) ??
    state.users[0];

  const activeMerchants = useMemo(
    () => state.merchants.filter((m) => m.status === 'active'),
    [state.merchants]
  );

  const [merchantId, setMerchantId] = useState(activeMerchants[0]?.id ?? 'm_malis');
  const [date, setDate] = useState('2026-12-08');
  const [time, setTime] = useState('19:30');
  const [guests, setGuests] = useState(2);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const myBookings = useMemo(() => {
    const base =
      userMeData?.bookings ??
      state.bookings.filter((b) => b.userId === currentUser?.id);
    if (filter === 'upcoming') {
      return base.filter((b) => b.status === 'pending' || b.status === 'confirmed');
    }
    if (filter === 'past') {
      return base.filter(
        (b) => b.status === 'completed' || b.status === 'cancelled' || b.status === 'rejected'
      );
    }
    return base;
  }, [userMeData, state.bookings, currentUser, filter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setErrorMsg(null);
    setSubmitting(true);
    const res = await createBookingAsync({
      merchantId,
      userId: currentUser.id,
      customerName: currentUser.name,
      customerPhone: currentUser.phone,
      customerEmail: currentUser.email,
      date,
      time,
      guests,
      notes,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Failed to submit booking.');
      return;
    }
    setNotes('');
    setNewOpen(false);
    showToast('Booking request created!');
  };

  const handleCancel = async (bookingId: string) => {
    const res = await cancelUserBooking(bookingId);
    if (!res.ok) {
      showToast(res.error ?? 'Failed to cancel booking.');
      return;
    }
    setSelectedBooking(null);
    showToast('Booking cancelled.');
  };

  return (
    <div className="px-3.5 pt-3 space-y-3.5">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-base text-slate-900">
          {t(language, 'myBookings')}
        </h1>
        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="h-9 px-3 rounded-xl bg-green-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Booking</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="grid grid-cols-3 gap-1.5 bg-slate-200/80 p-1 rounded-xl">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'past', label: 'Past & Cancelled' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              filter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      {myBookings.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
          <p className="text-xs text-slate-500">No reservations found in this view.</p>
          <button
            type="button"
            onClick={onExplore}
            className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
          >
            Discover Shops
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {myBookings.map((bk) => {
            const merchant = state.merchants.find((m) => m.id === bk.merchantId);
            return (
              <div
                key={bk.id}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => merchant && onOpenMerchant(merchant.id)}
                      className="font-display font-bold text-sm text-slate-900 hover:text-green-700 text-left cursor-pointer"
                    >
                      {merchant?.name ?? bk.merchantId}
                    </button>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3" />
                      <span>{merchant?.district}</span>
                    </p>
                  </div>
                  <StatusLabel status={bk.status} />
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-slate-700 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-green-600" />
                    {bk.date}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-green-600" />
                    {bk.time}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-green-600" />
                    {bk.guests} guests
                  </span>
                </div>

                {bk.notes && (
                  <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-2.5">{bk.notes}</p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedBooking(bk)}
                    className="text-xs font-semibold text-green-700 cursor-pointer"
                  >
                    Details
                  </button>
                  {(bk.status === 'pending' || bk.status === 'confirmed') && (
                    <button
                      type="button"
                      onClick={() => void handleCancel(bk.id)}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                    >
                      {t(language, 'cancelBooking')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Booking Details"
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3 border border-slate-200">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                Reservation #{selectedBooking.id}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <StatusLabel status={selectedBooking.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date & Time</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {selectedBooking.date} · {selectedBooking.time}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Party Size</span>
                <span className="font-bold text-slate-900">{selectedBooking.guests} guests</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Contact</span>
                <span className="font-bold text-slate-900">{selectedBooking.customerPhone}</span>
              </div>
            </div>
            {(selectedBooking.status === 'pending' || selectedBooking.status === 'confirmed') && (
              <button
                type="button"
                onClick={() => void handleCancel(selectedBooking.id)}
                className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                {t(language, 'cancelBooking')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* New Booking Modal */}
      {newOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="New Booking"
        >
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3 border border-slate-200"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">New Booking</h2>
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {errorMsg}
              </div>
            )}
            <label className="block text-xs font-semibold text-slate-700 space-y-1">
              <span>Shop</span>
              <select
                value={merchantId}
                onChange={(e) => setMerchantId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs bg-white"
              >
                {activeMerchants.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.district})
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold text-slate-700 space-y-1">
                <span>Date</span>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700 space-y-1">
                <span>Time</span>
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
                />
              </label>
            </div>
            <label className="block text-xs font-semibold text-slate-700 space-y-1">
              <span>Guests</span>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700 space-y-1">
              <span>Notes</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 text-xs"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Booking'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
