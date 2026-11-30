import React, { useMemo, useState } from 'react';
import { Calendar, Clock, Plus, Users, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { t } from '../../logic/i18n';
import { Booking } from '../../types/topgo';
import { StatusLabel } from '../shared/TopGoBrand';

interface UserBookingsProps {
  onSelectMerchant: (merchantId: string) => void;
}

export const UserBookings: React.FC<UserBookingsProps> = ({ onSelectMerchant }) => {
  const { state, language, createBooking, updateBookingStatus, showToast } = useTopGo();
  const [filterStatus, setFilterStatus] = useState<'all' | 'upcoming' | 'past'>('all');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  const activeMerchants = state.merchants.filter((m) => m.status === 'active');

  const [merchantId, setMerchantId] = useState(activeMerchants[0]?.id ?? 'm_malis');
  const [date, setDate] = useState('2026-12-10');
  const [time, setTime] = useState('19:00');
  const [guests, setGuests] = useState(2);
  const [notes, setNotes] = useState('');

  const myBookings = useMemo(() => {
    const mine = state.bookings.filter((b) => b.userId === state.currentUserId);
    if (filterStatus === 'upcoming') {
      return mine.filter((b) => b.status === 'pending' || b.status === 'confirmed');
    }
    if (filterStatus === 'past') {
      return mine.filter(
        (b) =>
          b.status === 'completed' ||
          b.status === 'cancelled' ||
          b.status === 'rejected'
      );
    }
    return mine;
  }, [state.bookings, state.currentUserId, filterStatus]);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createBooking({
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
    setCreateOpen(false);
    setNotes('');
    setSelectedBooking(created);
    showToast('Booking created and sent to merchant.');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-6 pb-24 md:pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-2xl">
            {t(language, 'bookings')}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track live confirmation status synced directly with Merchant CMS
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Booking</span>
        </button>
      </div>

      <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl">
        {(
          [
            { id: 'all', label: 'All Bookings' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'past', label: 'Past & Cancelled' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterStatus(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterStatus === tab.id
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {myBookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="font-display font-semibold text-slate-900">
            No bookings in this view
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2 bg-green-600 text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            Create Your First Booking
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {myBookings.map((bk) => {
            const shop = state.merchants.find((m) => m.id === bk.merchantId);
            return (
              <div
                key={bk.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <StatusLabel status={bk.status} />
                    <span className="text-xs font-mono text-slate-400">{bk.id}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => shop && onSelectMerchant(shop.id)}
                    className="font-display font-bold text-slate-900 text-base hover:text-green-700 text-left cursor-pointer"
                  >
                    {shop?.name ?? bk.merchantId}
                  </button>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {bk.date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {bk.time}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {bk.guests} guests
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedBooking(bk)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Details
                  </button>
                  {(bk.status === 'pending' || bk.status === 'confirmed') && (
                    <button
                      type="button"
                      onClick={() => {
                        updateBookingStatus(bk.id, 'cancelled', 'User App');
                        showToast(`Booking ${bk.id} cancelled.`);
                      }}
                      className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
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

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Booking Details"
        >
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-base">
                Booking Confirmation & Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                aria-label="Close booking details"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-slate-500">
                  {selectedBooking.id}
                </span>
                <StatusLabel status={selectedBooking.status} size="md" />
              </div>
              <div>
                <p className="font-display font-bold text-slate-900 text-lg">
                  {state.merchants.find((m) => m.id === selectedBooking.merchantId)?.name}
                </p>
                <p className="text-xs text-slate-500">
                  {state.merchants.find((m) => m.id === selectedBooking.merchantId)?.address}
                </p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-xs text-slate-600 tabular-nums">
                <div className="flex justify-between">
                  <span>Date & Time</span>
                  <span className="font-semibold text-slate-900">
                    {selectedBooking.date} at {selectedBooking.time}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Party Size</span>
                  <span className="font-semibold text-slate-900">
                    {selectedBooking.guests} guests
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Contact</span>
                  <span className="font-semibold text-slate-900">
                    {selectedBooking.customerName} · {selectedBooking.customerPhone}
                  </span>
                </div>
                {selectedBooking.notes && (
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-slate-400 block mb-0.5">Special Requests</span>
                    <span className="text-slate-800">{selectedBooking.notes}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Booking Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create New Booking"
        >
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-base">
                Create Booking
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close new booking dialog"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleQuickCreate} className="p-6 space-y-4">
              <label className="block text-xs font-medium text-slate-700">
                Select Shop
                <select
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                >
                  {activeMerchants.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.district})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-slate-700">
                  Date
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Time
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Guests
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  required
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm tabular-nums"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Notes
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional seating preference..."
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </label>
              <button
                type="submit"
                className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold cursor-pointer"
              >
                Submit Booking
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
