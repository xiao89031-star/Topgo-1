import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CalendarCheck, Eye, Search, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type { Booking, BookingStatus } from '../../types/topgo';
import { StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformConfirmDialog,
  PlatformEmptyState,
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPagination,
  PlatformPermissionDenied,
} from './PlatformUi';

export const PlatformBookings: React.FC = () => {
  const { state, hasAdminPermission, refreshFromBackend, showToast } = useTopGo();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selected, setSelected] = useState<Booking | null>(null);
  const [overrideTarget, setOverrideTarget] = useState<{
    booking: Booking;
    nextStatus: BookingStatus;
  } | null>(null);
  const [disputeNotes, setDisputeNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const canManage = hasAdminPermission('bookings.manage');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<{ bookings: Booking[] }>('/api/platform/bookings');
    if (res.ok && res.data) {
      setBookings(res.data.bookings);
    } else {
      setError(res.error || 'Failed to load bookings.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (hasAdminPermission('bookings.read')) {
      void loadBookings();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadBookings]);

  const executeStatusOverride = async (reason: string) => {
    if (!overrideTarget) return;
    setBusy(true);
    const res = await apiRequest<{ booking: Booking }>(`/api/platform/bookings/${overrideTarget.booking.id}`, {
      method: 'PATCH',
      body: {
        status: overrideTarget.nextStatus,
        cancellationReason: overrideTarget.nextStatus === 'cancelled' ? reason : undefined,
      },
    });
    setBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Failed to update booking.');
      return;
    }
    showToast(`Booking #${overrideTarget.booking.id} marked as ${overrideTarget.nextStatus}.`);
    if (selected?.id === overrideTarget.booking.id && res.data?.booking) {
      setSelected(res.data.booking);
    }
    setOverrideTarget(null);
    await loadBookings();
    await refreshFromBackend();
  };

  const updateDispute = async (booking: Booking, disputeStatus: 'open' | 'resolved') => {
    setBusy(true);
    const res = await apiRequest<{ booking: Booking }>(`/api/platform/bookings/${booking.id}`, {
      method: 'PATCH',
      body: {
        disputeStatus,
        disputeNotes: disputeNotes.trim() || booking.disputeNotes || 'Updated by Platform Admin',
      },
    });
    setBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Failed to update dispute status.');
      return;
    }
    showToast(`Dispute status updated to "${disputeStatus}".`);
    if (res.data?.booking) setSelected(res.data.booking);
    await loadBookings();
    await refreshFromBackend();
  };

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const shop = state.merchants.find((m) => m.id === b.merchantId)?.name ?? '';
        return (
          b.id.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          shop.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bookings, statusFilter, search, state.merchants]);

  if (!hasAdminPermission('bookings.read')) {
    return <PlatformPermissionDenied moduleName="Booking Management" requiredPermission="bookings.read" />;
  }

  if (loading) return <PlatformLoadingState label="Loading platform bookings..." />;
  if (error) return <PlatformErrorState message={error} onRetry={loadBookings} />;

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Booking Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor platform-wide reservations, intervene in disputes, and audit status overrides
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 inline-flex items-center gap-1.5">
            <CalendarCheck className="w-3.5 h-3.5 text-orange-500" />
            Total: {bookings.length}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search booking ID, customer, or shop..."
            aria-label="Search bookings"
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
          />
        </div>
        <select
          aria-label="Filter bookings by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'all' | BookingStatus);
            setPage(1);
          }}
          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <PlatformEmptyState title="No matching bookings" description="Clear filters to view all platform bookings." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Booking & Customer</th>
                  <th className="px-4 py-3 font-semibold">Merchant Shop</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold">Status & Dispute</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((b) => {
                  const shop = state.merchants.find((m) => m.id === b.merchantId);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{b.customerName}</p>
                        <p className="text-[11px] text-slate-500 font-mono">#{b.id} · {b.customerPhone}</p>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{shop?.name ?? b.merchantId}</td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        {b.date} · {b.time} ({b.guests} guests)
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <StatusLabel status={b.status} />
                          {b.disputeStatus === 'open' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-semibold">
                              <AlertTriangle className="w-3 h-3" />
                              Dispute Open
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelected(b);
                              setDisputeNotes(b.disputeNotes ?? '');
                            }}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                          {canManage && b.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => setOverrideTarget({ booking: b, nextStatus: 'confirmed' })}
                              className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                            >
                              Confirm
                            </button>
                          )}
                          {canManage && (b.status === 'pending' || b.status === 'confirmed') && (
                            <button
                              type="button"
                              onClick={() => setOverrideTarget({ booking: b, nextStatus: 'cancelled' })}
                              className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                            >
                              Cancel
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
          <PlatformPagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
        </div>
      )}

      {/* Detail & Dispute Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Booking Details"
        >
          <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">Booking #{selected.id}</h2>
                <p className="text-xs text-slate-500">
                  {state.merchants.find((m) => m.id === selected.merchantId)?.name ?? selected.merchantId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close booking drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Booking Status</span>
                  <StatusLabel status={selected.status} size="md" />
                </div>
                <p><span className="text-slate-500">Customer:</span> <strong>{selected.customerName}</strong> ({selected.customerPhone})</p>
                <p><span className="text-slate-500">Email:</span> {selected.customerEmail}</p>
                <p><span className="text-slate-500">Date & Time:</span> <strong>{selected.date} · {selected.time}</strong> ({selected.guests} guests)</p>
                {selected.notes && <p><span className="text-slate-500">Customer Notes:</span> {selected.notes}</p>}
                {selected.cancellationReason && (
                  <p className="text-rose-700"><strong>Cancellation Reason:</strong> {selected.cancellationReason}</p>
                )}
              </div>

              {canManage && (
                <div className="space-y-3 p-4 rounded-xl border border-slate-200">
                  <h3 className="font-semibold text-slate-900">Dispute & Escalation Handling</h3>
                  <p className="text-slate-500">
                    Current Dispute Status: <strong className="uppercase">{selected.disputeStatus ?? 'none'}</strong>
                  </p>
                  <textarea
                    rows={3}
                    value={disputeNotes}
                    onChange={(e) => setDisputeNotes(e.target.value)}
                    placeholder="Record investigation notes or resolution details..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void updateDispute(selected, 'open')}
                      className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-800 hover:bg-amber-50 font-semibold cursor-pointer"
                    >
                      Flag Dispute Open
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void updateDispute(selected, 'resolved')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                    >
                      Mark Dispute Resolved
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <PlatformConfirmDialog
        open={Boolean(overrideTarget)}
        title={overrideTarget?.nextStatus === 'cancelled' ? 'Platform Cancel Booking' : 'Confirm Booking'}
        description={
          overrideTarget?.nextStatus === 'cancelled'
            ? `Cancel booking #${overrideTarget.booking.id} for ${overrideTarget.booking.customerName}?`
            : `Mark booking #${overrideTarget?.booking.id} as confirmed?`
        }
        confirmLabel={overrideTarget?.nextStatus === 'cancelled' ? 'Cancel Booking' : 'Confirm Booking'}
        tone={overrideTarget?.nextStatus === 'cancelled' ? 'danger' : 'orange'}
        requireReason={overrideTarget?.nextStatus === 'cancelled'}
        reasonLabel="Cancellation Reason"
        busy={busy}
        onCancel={() => setOverrideTarget(null)}
        onConfirm={(reason) => void executeStatusOverride(reason)}
      />
    </div>
  );
};
