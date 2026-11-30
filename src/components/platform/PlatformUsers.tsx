import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Eye, Lock, Search, ShieldOff, UserCheck, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type {
  Booking,
  CommunityPost,
  MembershipLevel,
  PointsTransaction,
  Review,
  UserAccount,
  Voucher,
} from '../../types/topgo';
import { StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformConfirmDialog,
  PlatformEmptyState,
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPagination,
  PlatformPermissionDenied,
} from './PlatformUi';

interface EnrichedUser extends UserAccount {
  membershipLevelName: string;
  pointsBalance: number;
  actualBookingsCount: number;
  actualReviewsCount: number;
  actualVouchersCount: number;
}

interface UserDetailPayload {
  user: UserAccount;
  membershipLevel: MembershipLevel | null;
  bookings: Booking[];
  reviews: Review[];
  vouchers: Voucher[];
  pointsHistory: PointsTransaction[];
  communityPosts: CommunityPost[];
}

export const PlatformUsers: React.FC = () => {
  const { hasAdminPermission, showToast, refreshFromBackend } = useTopGo();
  const [users, setUsers] = useState<EnrichedUser[]>([]);
  const [piiVisible, setPiiVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetailPayload | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<'activity' | 'bookings' | 'reviews' | 'deals'>('activity');

  const [confirmUser, setConfirmUser] = useState<EnrichedUser | null>(null);
  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<{ users: EnrichedUser[]; piiVisible: boolean }>('/api/platform/users');
    if (res.ok && res.data) {
      setUsers(res.data.users);
      setPiiVisible(res.data.piiVisible);
    } else {
      setError(res.error || 'Failed to load user records.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (hasAdminPermission('users.read')) {
      void loadUsers();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadUsers]);

  const openDetail = async (userId: string) => {
    setSelectedUserId(userId);
    setDetailTab('activity');
    setDetailLoading(true);
    const res = await apiRequest<UserDetailPayload>(`/api/platform/users/${userId}`);
    if (res.ok && res.data) {
      setDetail(res.data);
    } else {
      showToast(res.error || 'Failed to load user detail.');
    }
    setDetailLoading(false);
  };

  const handleToggleStatus = async (reason: string) => {
    if (!confirmUser) return;
    setBusy(true);
    const nextStatus = confirmUser.status === 'active' ? 'suspended' : 'active';
    const res = await apiRequest<{ user: UserAccount }>(`/api/platform/users/${confirmUser.id}/status`, {
      method: 'PATCH',
      body: { status: nextStatus, reason },
    });
    setBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Unable to update user account status.');
      return;
    }
    showToast(`User ${confirmUser.name} is now ${nextStatus}.`);
    setConfirmUser(null);
    await loadUsers();
    await refreshFromBackend();
    if (selectedUserId === confirmUser.id) {
      await openDetail(confirmUser.id);
    }
  };

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, search, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  if (!hasAdminPermission('users.read')) {
    return <PlatformPermissionDenied moduleName="User Management" requiredPermission="users.read" />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">User Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect user activity, membership level, points balance, bookings, reviews, deals, and account status
          </p>
        </div>
        {!piiVisible && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600 self-start">
            <Lock className="w-3.5 h-3.5 text-slate-500" />
            <span>Private PII Masked (requires users.pii.read)</span>
          </div>
        )}
      </div>

      {/* Filters */}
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
            placeholder="Search user name, city, or ID..."
            aria-label="Search users"
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
          />
        </div>
        <select
          aria-label="Filter users by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'all' | 'active' | 'suspended');
            setPage(1);
          }}
          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {loading ? (
        <PlatformLoadingState />
      ) : error ? (
        <PlatformErrorState message={error} onRetry={loadUsers} />
      ) : filtered.length === 0 ? (
        <PlatformEmptyState
          title="No matching users found"
          description="Try clearing your search keyword or status filter."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">City & Language</th>
                  <th className="px-4 py-3 font-semibold">Membership & Points</th>
                  <th className="px-4 py-3 font-semibold text-right">Activity</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-slate-500">{u.email} · {u.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {u.city} · <span className="uppercase">{u.language}</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800 inline-flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-orange-500" />
                        <span>{u.membershipLevelName}</span>
                      </p>
                      <p className="text-slate-500 tabular-nums">{u.pointsBalance.toLocaleString()} pts</p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {u.actualBookingsCount} bookings · {u.actualReviewsCount} reviews · {u.actualVouchersCount} vouchers
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={u.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openDetail(u.id)}
                          aria-label={`View details for ${u.name}`}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Details</span>
                        </button>
                        {hasAdminPermission('users.manage') && (
                          <button
                            type="button"
                            onClick={() => setConfirmUser(u)}
                            className={`px-2.5 py-1 rounded font-medium inline-flex items-center gap-1 cursor-pointer ${
                              u.status === 'active'
                                ? 'border border-rose-200 text-rose-700 hover:bg-rose-50'
                                : 'bg-orange-500 text-white hover:bg-orange-600'
                            }`}
                          >
                            {u.status === 'active' ? (
                              <>
                                <ShieldOff className="w-3.5 h-3.5" />
                                <span>Suspend</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Activate</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PlatformPagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
        </div>
      )}

      {/* User Detail Drawer */}
      {selectedUserId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="User Details"
        >
          <div className="bg-white w-full max-w-xl h-full flex flex-col shadow-2xl border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {detail?.user.name || 'User Details'}
                </h2>
                <p className="text-xs text-slate-500">Joined {detail?.user.joinedAt || '—'}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedUserId(null);
                  setDetail(null);
                }}
                aria-label="Close user detail drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading || !detail ? (
              <div className="p-6">
                <PlatformLoadingState label="Loading user activity & histories..." />
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* Summary Cards */}
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Status</p>
                    <div className="mt-1">
                      <StatusLabel status={detail.user.status} />
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Membership</p>
                    <p className="font-semibold text-slate-900 mt-1">
                      {detail.membershipLevel?.name.en ?? 'Standard Member'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Points Balance</p>
                    <p className="font-display font-bold text-slate-900 text-base mt-0.5 tabular-nums">
                      {(detail.user.pointsBalance ?? 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="text-xs bg-slate-50 rounded-lg p-3.5 border border-slate-200 space-y-1">
                  <p><span className="text-slate-500">Email:</span> <strong className="text-slate-800">{detail.user.email}</strong></p>
                  <p><span className="text-slate-500">Phone:</span> <strong className="text-slate-800">{detail.user.phone}</strong></p>
                  <p><span className="text-slate-500">City / Language:</span> <strong className="text-slate-800">{detail.user.city} · {detail.user.language.toUpperCase()}</strong></p>
                </div>

                {/* History Tabs */}
                <div className="flex gap-1.5 border-b border-slate-200 pb-2 text-xs">
                  {([
                    { id: 'activity', label: `Points & Posts (${detail.pointsHistory.length + detail.communityPosts.length})` },
                    { id: 'bookings', label: `Bookings (${detail.bookings.length})` },
                    { id: 'reviews', label: `Reviews (${detail.reviews.length})` },
                    { id: 'deals', label: `Deals / Vouchers (${detail.vouchers.length})` },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDetailTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                        detailTab === tab.id ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {detailTab === 'activity' && (
                  <div className="space-y-4 text-xs">
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">Points Ledger</h3>
                      {detail.pointsHistory.length === 0 ? (
                        <p className="text-slate-500">No points transactions recorded for this user yet.</p>
                      ) : (
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                          {detail.pointsHistory.map((pt) => (
                            <div key={pt.id} className="p-3 flex items-center justify-between gap-2">
                              <div>
                                <p className="font-semibold text-slate-900">{pt.reason}</p>
                                <p className="text-slate-500">{pt.actor} · {pt.createdAt}</p>
                              </div>
                              <span className={`font-mono font-bold tabular-nums ${pt.delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {pt.delta >= 0 ? `+${pt.delta}` : pt.delta} pts
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">Community Posts</h3>
                      {detail.communityPosts.length === 0 ? (
                        <p className="text-slate-500">No community posts submitted by this user.</p>
                      ) : (
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                          {detail.communityPosts.map((cp) => (
                            <div key={cp.id} className="p-3 flex items-center justify-between gap-2">
                              <div>
                                <p className="font-semibold text-slate-900">{cp.title}</p>
                                <p className="text-slate-500">{cp.createdAt}</p>
                              </div>
                              <StatusLabel status={cp.status} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {detailTab === 'bookings' && (
                  <div className="space-y-2 text-xs">
                    {detail.bookings.length === 0 ? (
                      <p className="text-slate-500">No booking history.</p>
                    ) : (
                      detail.bookings.map((b) => (
                        <div key={b.id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-slate-900">Booking #{b.id}</p>
                            <p className="text-slate-500">{b.date} · {b.time} · {b.guests} guests</p>
                          </div>
                          <StatusLabel status={b.status} />
                        </div>
                      ))
                    )}
                  </div>
                )}

                {detailTab === 'reviews' && (
                  <div className="space-y-2 text-xs">
                    {detail.reviews.length === 0 ? (
                      <p className="text-slate-500">No reviews submitted.</p>
                    ) : (
                      detail.reviews.map((r) => (
                        <div key={r.id} className="p-3 rounded-lg border border-slate-200 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-900">{r.rating}.0 ★ · {r.createdAt}</span>
                            <StatusLabel status={r.status} />
                          </div>
                          <p className="text-slate-700">{r.comment}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {detailTab === 'deals' && (
                  <div className="space-y-2 text-xs">
                    {detail.vouchers.length === 0 ? (
                      <p className="text-slate-500">No deals or vouchers claimed.</p>
                    ) : (
                      detail.vouchers.map((v) => (
                        <div key={v.id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-slate-900">{v.title}</p>
                            <p className="text-slate-500 font-mono">{v.code} · Valid until {v.validUntil}</p>
                          </div>
                          <StatusLabel status={v.status} />
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <PlatformConfirmDialog
        open={Boolean(confirmUser)}
        title={confirmUser?.status === 'active' ? 'Suspend User Account' : 'Activate User Account'}
        description={
          confirmUser?.status === 'active'
            ? `Suspend ${confirmUser.name}? This will record an audit log entry and restrict account access.`
            : `Re-activate ${confirmUser?.name}'s account?`
        }
        confirmLabel={confirmUser?.status === 'active' ? 'Suspend User' : 'Activate User'}
        tone={confirmUser?.status === 'active' ? 'danger' : 'orange'}
        requireReason={confirmUser?.status === 'active'}
        reasonLabel="Suspension Reason"
        busy={busy}
        onCancel={() => setConfirmUser(null)}
        onConfirm={(reason) => void handleToggleStatus(reason)}
      />
    </div>
  );
};
