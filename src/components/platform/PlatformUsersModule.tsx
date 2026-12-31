import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Coins,
  Edit3,
  Eye,
  FileText,
  Info,
  Mail,
  MapPin,
  Minus,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  ShieldOff,
  Store,
  Ticket,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Vote,
  XCircle,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { INITIAL_USERS_PROTOTYPE, getPointsBalance } from '../../data/usersPrototypeData';
import type {
  BookingOrderStatus,
  EnhancedUserRecord,
  PointsAccountType,
  PointsLedgerRecord,
  PointsTxCategory,
  PointsTxStatus,
  UserBookingRecord,
  UserCity,
  UserCouponStatus,
  UserLanguage,
  UserSavedShopRecord,
  UserStatus,
} from '../../types/usersPrototype';
import { PlatformConfirmDialog, PlatformEmptyState, PlatformPagination } from './PlatformUi';
import {
  BookingDetailModal,
  EditProfileModal,
  PointsAdjustmentDraft,
  PointsAdjustmentModal,
  ShopPreviewModal,
} from './UserModals';

type DetailTabKey =
  | 'overview'
  | 'profile'
  | 'bookings'
  | 'saved_shops'
  | 'points'
  | 'coupons'
  | 'campaigns'
  | 'activity'
  | 'notes'
  | 'security';

const LANGUAGE_LABELS: Record<UserLanguage, string> = {
  en: 'English',
  zh: '中文',
  km: 'ខ្មែរ',
};

const NOW_STAMP = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const UserStatusBadge: React.FC<{ status: UserStatus }> = ({ status }) =>
  status === 'active' ? (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
      Suspended
    </span>
  );

const BookingStatusBadge: React.FC<{ status: BookingOrderStatus }> = ({ status }) => {
  const styles: Record<BookingOrderStatus, string> = {
    Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${styles[status]}`}>
      {status}
    </span>
  );
};

const CouponStatusBadge: React.FC<{ status: UserCouponStatus | '—' }> = ({ status }) => {
  if (status === '—') return <span className="text-slate-400">—</span>;
  const styles: Record<UserCouponStatus, string> = {
    Available: 'bg-orange-50 text-orange-700 border-orange-200',
    Redeemed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Expired: 'bg-rose-50 text-rose-700 border-rose-200',
    Revoked: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${styles[status]}`}>
      {status}
    </span>
  );
};

const TxStatusBadge: React.FC<{ status: PointsTxStatus }> = ({ status }) => {
  const styles: Record<PointsTxStatus, string> = {
    Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Reversed: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${styles[status]}`}>
      {status}
    </span>
  );
};

const UserAvatar: React.FC<{
  initials: string;
  bg: string;
  size?: 'sm' | 'lg';
}> = ({ initials, bg, size = 'sm' }) => {
  const dims =
    size === 'lg' ? 'w-16 h-16 text-xl rounded-2xl' : 'w-9 h-9 text-xs rounded-full';
  return (
    <div
      className={`${dims} bg-gradient-to-br ${bg} text-white font-display font-bold flex items-center justify-center shrink-0 select-none shadow-sm`}
    >
      {initials}
    </div>
  );
};

export const PlatformUsersModule: React.FC = () => {
  const { showToast } = useTopGo();
  const [users, setUsers] = useState<EnhancedUserRecord[]>(INITIAL_USERS_PROTOTYPE);

  // List filters
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState<'all' | UserCity>('all');
  const [langFilter, setLangFilter] = useState<'all' | UserLanguage>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UserStatus>('all');
  const [joinedFrom, setJoinedFrom] = useState('');
  const [joinedTo, setJoinedTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Detail view
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTabKey>('overview');

  // Points filters
  const [txAccountFilter, setTxAccountFilter] = useState<'all' | PointsAccountType>('all');
  const [txCategoryFilter, setTxCategoryFilter] = useState<'all' | PointsTxCategory>('all');
  const [txStatusFilter, setTxStatusFilter] = useState<'all' | PointsTxStatus>('all');
  const [txDateFrom, setTxDateFrom] = useState('');
  const [txDateTo, setTxDateTo] = useState('');

  // Coupons & Activity filters
  const [couponStatusFilter, setCouponStatusFilter] = useState<'all' | UserCouponStatus>('all');
  const [activityFilter, setActivityFilter] = useState<string>('all');

  // Modals
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [statusDialogMode, setStatusDialogMode] = useState<'suspend' | 'reactivate' | null>(null);
  const [adjustModal, setAdjustModal] = useState<{
    open: boolean;
    account: PointsAccountType;
    mode: 'add' | 'deduct';
  }>({ open: false, account: 'platform', mode: 'add' });
  const [viewingBooking, setViewingBooking] = useState<UserBookingRecord | null>(null);
  const [viewingShop, setViewingShop] = useState<UserSavedShopRecord | null>(null);

  // Admin note draft
  const [newNote, setNewNote] = useState('');

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) ?? null,
    [users, selectedUserId]
  );

  // Summary KPIs for Users List
  const summaryStats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === 'active').length;
    const suspended = users.filter((u) => u.status === 'suspended').length;
    const newThisMonth = users.filter((u) => u.joinedAt.startsWith('2026-12')).length;
    return { total, active, suspended, newThisMonth };
  }, [users]);

  const hasActiveFilters =
    search.trim() !== '' ||
    cityFilter !== 'all' ||
    langFilter !== 'all' ||
    statusFilter !== 'all' ||
    joinedFrom !== '' ||
    joinedTo !== '';

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (cityFilter !== 'all' && u.city !== cityFilter) return false;
      if (langFilter !== 'all' && u.language !== langFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (joinedFrom && u.joinedAt < joinedFrom) return false;
      if (joinedTo && u.joinedAt > joinedTo) return false;
      if (q) {
        const hay = `${u.name} ${u.nativeName ?? ''} ${u.email} ${u.phone} ${u.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, cityFilter, langFilter, statusFilter, joinedFrom, joinedTo]);

  const paginatedUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize);

  const resetFilters = () => {
    setSearch('');
    setCityFilter('all');
    setLangFilter('all');
    setStatusFilter('all');
    setJoinedFrom('');
    setJoinedTo('');
    setPage(1);
  };

  const openUserDetail = (userId: string) => {
    setSelectedUserId(userId);
    setDetailTab('overview');
    setTxAccountFilter('all');
    setTxCategoryFilter('all');
    setTxStatusFilter('all');
    setTxDateFrom('');
    setTxDateTo('');
    setCouponStatusFilter('all');
    setActivityFilter('all');
    setNewNote('');
  };

  const handleSaveProfile = (patch: Partial<EnhancedUserRecord>) => {
    if (!selectedUser) return;
    setUsers((prev) =>
      prev.map((u) => (u.id === selectedUser.id ? { ...u, ...patch } : u))
    );
    setEditProfileOpen(false);
    showToast(`Profile updated for ${patch.name ?? selectedUser.name}.`);
  };

  const handleConfirmStatusChange = (reason: string) => {
    if (!selectedUser || !statusDialogMode) return;
    const now = NOW_STAMP();
    const isSuspending = statusDialogMode === 'suspend';
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== selectedUser.id) return u;
        return {
          ...u,
          status: isSuspending ? 'suspended' : 'active',
          security: {
            ...u.security,
            suspensionReason: isSuspending ? reason : undefined,
            suspendedAt: isSuspending ? now : undefined,
          },
          activities: [
            {
              id: `ACT-${Date.now()}`,
              type: isSuspending ? 'Account Suspended' : 'Account Reactivated',
              description: isSuspending
                ? `Account suspended by Platform Super Admin. Reason: ${reason}`
                : 'Account reactivated by Platform Super Admin.',
              date: now,
            },
            ...u.activities,
          ],
        };
      })
    );
    setStatusDialogMode(null);
    showToast(
      isSuspending
        ? `${selectedUser.name} has been suspended.`
        : `${selectedUser.name} has been reactivated.`
    );
  };

  const handleApplyPointsAdjustment = (draft: PointsAdjustmentDraft) => {
    if (!selectedUser) return;
    const now = NOW_STAMP();
    const isPlatform = draft.account === 'platform';
    const currentLedger = isPlatform
      ? selectedUser.platformPointsHistory
      : selectedUser.votePointsHistory;
    const prevBalance = getPointsBalance(currentLedger);
    const delta = draft.mode === 'add' ? draft.amount : -draft.amount;
    const newBalance = prevBalance + delta;

    // Safeguard: never allow negative balance
    if (newBalance < 0) {
      showToast('Deduction failed: balance cannot become negative.');
      return;
    }

    const prefix = isPlatform ? 'PTX' : 'VTX';
    const refId = `ADJ-${Date.now().toString().slice(-6)}`;
    const newTx: PointsLedgerRecord = {
      id: `${prefix}-${Date.now().toString().slice(-6)}`,
      account: draft.account,
      category: 'adjusted',
      source: 'Admin Adjustment',
      description: `${draft.mode === 'add' ? 'Added' : 'Deducted'} via ${draft.reason}${
        draft.adminNotes ? ` — ${draft.adminNotes}` : ''
      }`,
      delta,
      previousBalance: prevBalance,
      balanceAfter: newBalance,
      referenceId: refId,
      adminName: 'Platform Super Admin',
      adjustmentReason: draft.reason,
      adminNotes: draft.adminNotes || undefined,
      date: now,
      status: 'Completed',
    };

    const acctName = isPlatform ? 'Platform Points' : 'Vote Points';

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== selectedUser.id) return u;
        return {
          ...u,
          lastActive: u.lastActive,
          platformPointsHistory: isPlatform
            ? [newTx, ...u.platformPointsHistory]
            : u.platformPointsHistory,
          votePointsHistory: !isPlatform
            ? [newTx, ...u.votePointsHistory]
            : u.votePointsHistory,
          activities: [
            {
              id: `ACT-${Date.now()}`,
              type: 'Points Adjusted',
              description: `${draft.mode === 'add' ? 'Added' : 'Deducted'} ${draft.amount.toLocaleString()} ${acctName} (${draft.reason}). Balance: ${prevBalance.toLocaleString()} → ${newBalance.toLocaleString()} pts`,
              date: now,
              meta: refId,
            },
            ...u.activities,
          ],
        };
      })
    );

    setAdjustModal({ open: false, account: draft.account, mode: draft.mode });
    showToast(
      `${draft.mode === 'add' ? '+' : '-'}${draft.amount.toLocaleString()} ${acctName} applied to ${
        selectedUser.name
      }. New balance: ${newBalance.toLocaleString()} pts.`
    );
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !newNote.trim()) return;
    const now = NOW_STAMP();
    setUsers((prev) =>
      prev.map((u) =>
        u.id === selectedUser.id
          ? {
              ...u,
              adminNotes: [
                {
                  id: `NT-${Date.now()}`,
                  content: newNote.trim(),
                  createdBy: 'Platform Super Admin',
                  createdDate: now,
                },
                ...u.adminNotes,
              ],
            }
          : u
      )
    );
    setNewNote('');
    showToast('Internal admin note added.');
  };

  const filterLedger = (rows: PointsLedgerRecord[]) =>
    rows.filter((tx) => {
      if (txCategoryFilter !== 'all' && tx.category !== txCategoryFilter) return false;
      if (txStatusFilter !== 'all' && tx.status !== txStatusFilter) return false;
      const day = tx.date.slice(0, 10);
      if (txDateFrom && day < txDateFrom) return false;
      if (txDateTo && day > txDateTo) return false;
      return true;
    });

  // =========================================================
  // RENDER: USER DETAIL PAGE
  // =========================================================
  if (selectedUser) {
    const platformBal = getPointsBalance(selectedUser.platformPointsHistory);
    const voteBal = getPointsBalance(selectedUser.votePointsHistory);
    const availableCoupons = selectedUser.coupons.filter((c) => c.status === 'Available').length;
    const redeemedCoupons = selectedUser.coupons.filter((c) => c.status === 'Redeemed').length;

    const filteredPlatformTx = filterLedger(selectedUser.platformPointsHistory);
    const filteredVoteTx = filterLedger(selectedUser.votePointsHistory);

    const filteredCoupons =
      couponStatusFilter === 'all'
        ? selectedUser.coupons
        : selectedUser.coupons.filter((c) => c.status === couponStatusFilter);

    const activityTypes = Array.from(new Set(selectedUser.activities.map((a) => a.type)));
    const filteredActivities =
      activityFilter === 'all'
        ? selectedUser.activities
        : selectedUser.activities.filter((a) => a.type === activityFilter);

    const tabs: { id: DetailTabKey; label: string; count?: number }[] = [
      { id: 'overview', label: 'Overview' },
      { id: 'profile', label: 'Profile Info' },
      { id: 'bookings', label: 'Bookings & Orders', count: selectedUser.bookings.length },
      { id: 'saved_shops', label: 'Saved Shops', count: selectedUser.savedShops.length },
      { id: 'points', label: 'Points & Transactions' },
      { id: 'coupons', label: 'Coupons & Rewards', count: selectedUser.coupons.length },
      { id: 'campaigns', label: 'Campaigns', count: selectedUser.campaigns.length },
      { id: 'activity', label: 'Activity History', count: selectedUser.activities.length },
      { id: 'notes', label: 'Admin Notes', count: selectedUser.adminNotes.length },
      { id: 'security', label: 'Account Security' },
    ];

    const renderLedgerTable = (
      title: string,
      account: PointsAccountType,
      rows: PointsLedgerRecord[]
    ) => {
      const isPlatform = account === 'platform';
      return (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                  isPlatform ? 'bg-orange-50 text-orange-600' : 'bg-violet-50 text-violet-600'
                }`}
              >
                {isPlatform ? <Coins className="w-4 h-4" /> : <Vote className="w-4 h-4" />}
              </span>
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm">{title}</h3>
                <p className="text-[11px] text-slate-500">
                  {isPlatform
                    ? 'Independent TopGo platform loyalty ledger · Does not expire'
                    : 'Independent TopGo Vote application ledger · Separate system rules'}
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {rows.length} {rows.length === 1 ? 'record' : 'records'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Transaction ID</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Points Source</th>
                  <th className="px-4 py-3 font-semibold min-w-[200px]">Description</th>
                  <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Change</th>
                  <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Balance After</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Reference ID</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Admin</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Date</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                      No transactions match the current filters.
                    </td>
                  </tr>
                ) : (
                  rows.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                        {tx.id}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-medium text-slate-800">{tx.source}</span>
                        {tx.adjustmentReason && (
                          <span className="block text-[11px] text-slate-500">
                            {tx.adjustmentReason}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{tx.description}</td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          tx.delta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.delta >= 0 ? `+${tx.delta.toLocaleString()}` : tx.delta.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {tx.balanceAfter.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                        {tx.referenceId}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {tx.adminName ?? <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                        {tx.date}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <TxStatusBadge status={tx.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      );
    };

    return (
      <div className="space-y-5">
        {/* Back button */}
        <button
          type="button"
          onClick={() => setSelectedUserId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-orange-600 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Users</span>
        </button>

        {/* 1. Profile Header */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
            <UserAvatar initials={selectedUser.avatarInitials} bg={selectedUser.avatarBg} size="lg" />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display font-bold text-slate-900 text-xl leading-tight">
                  {selectedUser.name}
                </h1>
                {selectedUser.nativeName && (
                  <span className="text-sm text-slate-500 font-medium">
                    ({selectedUser.nativeName})
                  </span>
                )}
                <UserStatusBadge status={selectedUser.status} />
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  {selectedUser.membershipTier}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="font-mono font-semibold text-slate-800">{selectedUser.id}</span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {selectedUser.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {selectedUser.phone}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {selectedUser.city} · {LANGUAGE_LABELS[selectedUser.language]} ({selectedUser.language.toUpperCase()})
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Joined <span className="font-mono text-slate-600">{selectedUser.joinedAt}</span>
                {' · '}
                Last Active <span className="font-mono text-slate-600">{selectedUser.lastActive}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEditProfileOpen(true)}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
            {selectedUser.status === 'active' ? (
              <button
                type="button"
                onClick={() => setStatusDialogMode('suspend')}
                className="px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldOff className="w-3.5 h-3.5" />
                <span>Suspend Account</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStatusDialogMode('reactivate')}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Reactivate Account</span>
              </button>
            )}
          </div>
        </div>

        {/* 2. Summary Cards (6 cards) */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {[
            {
              label: 'Total Bookings',
              value: selectedUser.bookings.length.toLocaleString(),
              icon: <Calendar className="w-4 h-4 text-slate-600" />,
              iconBg: 'bg-slate-100',
              valueClass: 'text-slate-900',
            },
            {
              label: 'Saved Shops',
              value: selectedUser.savedShops.length.toLocaleString(),
              icon: <Bookmark className="w-4 h-4 text-sky-600" />,
              iconBg: 'bg-sky-50',
              valueClass: 'text-slate-900',
            },
            {
              label: 'Platform Points',
              value: platformBal.toLocaleString(),
              icon: <Coins className="w-4 h-4 text-orange-600" />,
              iconBg: 'bg-orange-50',
              valueClass: 'text-orange-600',
            },
            {
              label: 'Vote Points',
              value: voteBal.toLocaleString(),
              icon: <Vote className="w-4 h-4 text-violet-600" />,
              iconBg: 'bg-violet-50',
              valueClass: 'text-violet-700',
            },
            {
              label: 'Available Coupons',
              value: availableCoupons.toLocaleString(),
              icon: <Ticket className="w-4 h-4 text-amber-600" />,
              iconBg: 'bg-amber-50',
              valueClass: 'text-slate-900',
            },
            {
              label: 'Redeemed Coupons',
              value: redeemedCoupons.toLocaleString(),
              icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
              iconBg: 'bg-emerald-50',
              valueClass: 'text-emerald-700',
            },
          ].map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-500 leading-snug">
                  {card.label}
                </span>
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  {card.icon}
                </span>
              </div>
              <p className={`font-display font-bold text-2xl tabular-nums leading-none ${card.valueClass}`}>
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* 3. Horizontal Tabs */}
        <div className="bg-white rounded-xl border border-slate-200 px-4 flex items-center gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const active = detailTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDetailTab(tab.id)}
                className={`px-3 py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-orange-500' : 'text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 4. Tab Content */}
        {/* A. OVERVIEW */}
        {detailTab === 'overview' && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="xl:col-span-2 space-y-4">
              {/* Two separate points cards summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-orange-200 p-5 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-orange-700">Platform Points Balance</p>
                      <p className="font-display font-bold text-3xl text-slate-900 tabular-nums mt-1">
                        {platformBal.toLocaleString()} <span className="text-sm font-medium text-slate-500">pts</span>
                      </p>
                    </div>
                    <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                      <Coins className="w-5 h-5" />
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-orange-100 text-[11px]">
                    <span className="text-slate-500">
                      {selectedUser.platformPointsHistory.length} transactions · Never expires
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailTab('points')}
                      className="font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      Manage →
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-violet-200 p-5 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-violet-700">Vote Points Balance</p>
                      <p className="font-display font-bold text-3xl text-slate-900 tabular-nums mt-1">
                        {voteBal.toLocaleString()} <span className="text-sm font-medium text-slate-500">pts</span>
                      </p>
                    </div>
                    <span className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                      <Vote className="w-5 h-5" />
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-violet-100 text-[11px]">
                    <span className="text-slate-500">
                      {selectedUser.votePointsHistory.length} transactions · Separate Vote app
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailTab('points')}
                      className="font-semibold text-violet-700 hover:underline cursor-pointer"
                    >
                      Manage →
                    </button>
                  </div>
                </div>
              </div>

              {/* Booking & Coupon summaries */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-slate-900 text-sm">Booking Summary</h3>
                    <button
                      type="button"
                      onClick={() => setDetailTab('bookings')}
                      className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                      <span className="block font-display font-bold text-lg text-slate-900 tabular-nums">
                        {selectedUser.bookings.filter((b) => b.status === 'Completed').length}
                      </span>
                      <span className="text-[11px] text-slate-500">Completed</span>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                      <span className="block font-display font-bold text-lg text-sky-600 tabular-nums">
                        {selectedUser.bookings.filter((b) => b.status === 'Confirmed' || b.status === 'Pending').length}
                      </span>
                      <span className="text-[11px] text-slate-500">Upcoming</span>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                      <span className="block font-display font-bold text-lg text-rose-600 tabular-nums">
                        {selectedUser.bookings.filter((b) => b.status === 'Cancelled').length}
                      </span>
                      <span className="text-[11px] text-slate-500">Cancelled</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-slate-900 text-sm">Coupon Summary</h3>
                    <button
                      type="button"
                      onClick={() => setDetailTab('coupons')}
                      className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-orange-50/70 border border-orange-100 p-2.5">
                      <span className="block font-display font-bold text-lg text-orange-600 tabular-nums">
                        {availableCoupons}
                      </span>
                      <span className="text-[11px] text-slate-500">Available</span>
                    </div>
                    <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 p-2.5">
                      <span className="block font-display font-bold text-lg text-emerald-700 tabular-nums">
                        {redeemedCoupons}
                      </span>
                      <span className="text-[11px] text-slate-500">Redeemed</span>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                      <span className="block font-display font-bold text-lg text-slate-600 tabular-nums">
                        {selectedUser.coupons.filter((c) => c.status === 'Expired' || c.status === 'Revoked').length}
                      </span>
                      <span className="text-[11px] text-slate-500">Expired/Rev.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activities */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display font-bold text-slate-900 text-sm">Recent Activities</h3>
                <button
                  type="button"
                  onClick={() => setDetailTab('activity')}
                  className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              <div className="space-y-3 text-xs">
                {selectedUser.activities.slice(0, 6).map((act) => (
                  <div key={act.id} className="flex items-start gap-2.5 pb-2.5 border-b border-slate-100 last:border-0 last:pb-0">
                    <span className="w-2 h-2 rounded-full bg-orange-400 mt-1.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">{act.type}</p>
                      <p className="text-slate-500 mt-0.5 leading-snug">{act.description}</p>
                      <p className="font-mono text-[10px] text-slate-400 mt-1">{act.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* B. PROFILE INFORMATION */}
        {detailTab === 'profile' && (
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-base">Profile Information</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Personal profile details, contact information, and regional preferences.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditProfileOpen(true)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Profile
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
              {[
                { label: 'Full Name', value: selectedUser.name },
                { label: 'Local / Native Name', value: selectedUser.nativeName || '—' },
                { label: 'User ID', value: selectedUser.id, mono: true },
                { label: 'Email Address', value: selectedUser.email },
                { label: 'Phone Number', value: selectedUser.phone, mono: true },
                { label: 'Account Status', value: selectedUser.status === 'active' ? 'Active' : 'Suspended' },
                { label: 'City', value: selectedUser.city },
                { label: 'District / Area', value: selectedUser.district || '—' },
                { label: 'Preferred Language', value: `${LANGUAGE_LABELS[selectedUser.language]} (${selectedUser.language.toUpperCase()})` },
                { label: 'Gender', value: selectedUser.gender || 'Not specified' },
                { label: 'Date of Birth', value: selectedUser.dateOfBirth || 'Not specified', mono: true },
                { label: 'Membership Tier', value: selectedUser.membershipTier },
                { label: 'Joined Date', value: selectedUser.joinedAt, mono: true },
                { label: 'Last Active', value: selectedUser.lastActive, mono: true },
              ].map((item) => (
                <div key={item.label} className="rounded-lg bg-slate-50/70 border border-slate-200 p-3.5">
                  <span className="text-[11px] font-medium text-slate-400 block">{item.label}</span>
                  <p className={`text-slate-900 font-semibold mt-1 ${item.mono ? 'font-mono' : ''}`}>
                    {item.value}
                  </p>
                </div>
              ))}
              <div className="md:col-span-2 lg:col-span-3 rounded-lg bg-slate-50/70 border border-slate-200 p-3.5">
                <span className="text-[11px] font-medium text-slate-400 block">Bio / Description</span>
                <p className="text-slate-800 mt-1">{selectedUser.bio || 'No bio added by user.'}</p>
              </div>
            </div>
          </div>
        )}

        {/* C. BOOKINGS & ORDERS */}
        {detailTab === 'bookings' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-slate-900 text-sm">Bookings & Orders</h3>
              <p className="text-xs text-slate-500 mt-0.5">All bookings and reservations made by {selectedUser.name}.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Booking ID</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Merchant Name</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Product / Service</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Business Vertical</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Booking Date</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Created Date</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedUser.bookings.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                        No bookings recorded for this user.
                      </td>
                    </tr>
                  ) : (
                    selectedUser.bookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap">{b.id}</td>
                        <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{b.merchantName}</td>
                        <td className="px-4 py-3 text-slate-700">{b.productService}</td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{b.vertical}</td>
                        <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">{b.bookingDate} {b.bookingTime}</td>
                        <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{b.createdDate}</td>
                        <td className="px-4 py-3 whitespace-nowrap"><BookingStatusBadge status={b.status} /></td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setViewingBooking(b)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Details</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* D. SAVED SHOPS */}
        {detailTab === 'saved_shops' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-slate-900 text-sm">Saved Shops</h3>
              <p className="text-xs text-slate-500 mt-0.5">Merchant locations bookmarked by {selectedUser.name}.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Shop</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Category</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Location</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Date Saved</th>
                    <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedUser.savedShops.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                        This user has not saved any shops yet.
                      </td>
                    </tr>
                  ) : (
                    selectedUser.savedShops.map((shop) => (
                      <tr key={shop.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-lg ${shop.logoBg} text-white font-display font-bold text-xs flex items-center justify-center shrink-0`}>
                              {shop.logoInitials}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">{shop.shopName}</p>
                              <p className="text-[11px] font-mono text-slate-400">{shop.merchantId}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{shop.category}</td>
                        <td className="px-4 py-3 text-slate-600">{shop.location}</td>
                        <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{shop.dateSaved}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setViewingShop(shop)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Store className="w-3.5 h-3.5" />
                            <span>View Shop</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* E. POINTS & TRANSACTIONS */}
        {detailTab === 'points' && (
          <div className="space-y-5">
            {/* Two Independent Balance Cards + 4 Required Admin Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Platform Points Card */}
              <div className="bg-white rounded-xl border border-orange-200 p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 text-orange-700 border border-orange-200 mb-2">
                      <Coins className="w-3.5 h-3.5" />
                      <span>Independent Account 1 · TopGo Platform</span>
                    </div>
                    <h3 className="text-xs font-semibold text-slate-600">Platform Points Balance</h3>
                    <p className="font-display font-bold text-3xl text-orange-600 tabular-nums mt-1">
                      {platformBal.toLocaleString()}{' '}
                      <span className="text-sm font-medium text-slate-500">pts</span>
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                      Never Expires
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed bg-orange-50/40 rounded-lg p-2.5 border border-orange-100">
                  <strong className="text-slate-700">Earned from:</strong> Daily Check-in, Consecutive Check-in, Write a Review, Upload Photos, Complete Booking, Referral, Campaign Activities, and Other Platform Reward Activities.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustModal({ open: true, account: 'platform', mode: 'add' })}
                    className="flex-1 min-w-[170px] px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Platform Points</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustModal({ open: true, account: 'platform', mode: 'deduct' })}
                    className="flex-1 min-w-[170px] px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                    <span>Deduct Platform Points</span>
                  </button>
                </div>
              </div>

              {/* Vote Points Card */}
              <div className="bg-white rounded-xl border border-violet-200 p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-violet-50 text-violet-700 border border-violet-200 mb-2">
                      <Vote className="w-3.5 h-3.5" />
                      <span>Independent Account 2 · TopGo Vote App</span>
                    </div>
                    <h3 className="text-xs font-semibold text-slate-600">Vote Points Balance</h3>
                    <p className="font-display font-bold text-3xl text-violet-700 tabular-nums mt-1">
                      {voteBal.toLocaleString()}{' '}
                      <span className="text-sm font-medium text-slate-500">pts</span>
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-violet-50 text-violet-700 font-semibold border border-violet-200">
                      Separate Rules
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed bg-violet-50/40 rounded-lg p-2.5 border border-violet-100">
                  <strong className="text-slate-700">Earned from:</strong> Vote Participation, Voting Campaign Rewards, Vote Campaign Completion, and Other Vote Activities. No automatic conversion with Platform Points.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustModal({ open: true, account: 'vote', mode: 'add' })}
                    className="flex-1 min-w-[170px] px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Vote Points</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustModal({ open: true, account: 'vote', mode: 'deduct' })}
                    className="flex-1 min-w-[170px] px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                    <span>Deduct Vote Points</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Transaction Filter Bar */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 text-xs">
              <div className="inline-flex items-center gap-1.5 text-slate-500 font-semibold mr-1">
                <Info className="w-3.5 h-3.5 text-slate-400" />
                <span>Filter Ledgers:</span>
              </div>
              <select
                value={txAccountFilter}
                onChange={(e) => setTxAccountFilter(e.target.value as 'all' | PointsAccountType)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-500"
              >
                <option value="all">All Points Accounts</option>
                <option value="platform">Platform Points Only</option>
                <option value="vote">Vote Points Only</option>
              </select>
              <select
                value={txCategoryFilter}
                onChange={(e) => setTxCategoryFilter(e.target.value as 'all' | PointsTxCategory)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-500"
              >
                <option value="all">All Types</option>
                <option value="earned">Earned</option>
                <option value="redeemed">Redeemed</option>
                <option value="adjusted">Adjusted</option>
              </select>
              <select
                value={txStatusFilter}
                onChange={(e) => setTxStatusFilter(e.target.value as 'all' | PointsTxStatus)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-500"
              >
                <option value="all">All Statuses</option>
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
                <option value="Reversed">Reversed</option>
              </select>
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={txDateFrom}
                  onChange={(e) => setTxDateFrom(e.target.value)}
                  aria-label="Transaction start date"
                  className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
                />
                <span className="text-slate-400">–</span>
                <input
                  type="date"
                  value={txDateTo}
                  onChange={(e) => setTxDateTo(e.target.value)}
                  aria-label="Transaction end date"
                  className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
                />
              </div>
              {(txAccountFilter !== 'all' ||
                txCategoryFilter !== 'all' ||
                txStatusFilter !== 'all' ||
                txDateFrom ||
                txDateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setTxAccountFilter('all');
                    setTxCategoryFilter('all');
                    setTxStatusFilter('all');
                    setTxDateFrom('');
                    setTxDateTo('');
                  }}
                  className="inline-flex items-center gap-1 text-orange-600 font-semibold hover:underline cursor-pointer ml-auto"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>

            {/* Separate Transaction Tables — Never combined */}
            {(txAccountFilter === 'all' || txAccountFilter === 'platform') &&
              renderLedgerTable('Platform Points Transaction History', 'platform', filteredPlatformTx)}

            {(txAccountFilter === 'all' || txAccountFilter === 'vote') &&
              renderLedgerTable('Vote Points Transaction History', 'vote', filteredVoteTx)}
          </div>
        )}

        {/* F. COUPONS & REWARDS */}
        {detailTab === 'coupons' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm">Coupons & Rewards</h3>
                <p className="text-xs text-slate-500 mt-0.5">All coupons claimed by {selectedUser.name}.</p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {(['all', 'Available', 'Redeemed', 'Expired', 'Revoked'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setCouponStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer border ${
                      couponStatusFilter === st
                        ? 'bg-orange-500 border-orange-500 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {st === 'all' ? 'All' : st}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Coupon ID</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Coupon Code</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Campaign Name</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Merchant</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Reward Type</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Claim Date</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Expiry Date</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Redemption Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCoupons.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                        No coupons found.
                      </td>
                    </tr>
                  ) : (
                    filteredCoupons.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{c.id}</td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">{c.code}</td>
                        <td className="px-4 py-3 font-medium text-slate-800">{c.campaignName}</td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{c.merchantName}</td>
                        <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{c.rewardType}</td>
                        <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{c.claimDate}</td>
                        <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{c.expiryDate}</td>
                        <td className="px-4 py-3 whitespace-nowrap"><CouponStatusBadge status={c.status} /></td>
                        <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{c.redemptionDate ?? '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* G. CAMPAIGN PARTICIPATION */}
        {detailTab === 'campaigns' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-orange-500" />
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm">Campaign Participation</h3>
                <p className="text-xs text-slate-500">Rankings, rank rewards, random draw outcomes, and issued coupons.</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Campaign Name</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Merchant</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Participation Date</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Final Ranking</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Rank Reward</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Random Draw Result</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Coupon Code</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Coupon Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedUser.campaigns.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                        No campaign participation history.
                      </td>
                    </tr>
                  ) : (
                    selectedUser.campaigns.map((cp) => (
                      <tr key={cp.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-900">{cp.campaignName}</td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{cp.merchantName}</td>
                        <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{cp.participationDate}</td>
                        <td className="px-4 py-3 font-mono font-bold text-orange-600 whitespace-nowrap">{cp.finalRanking}</td>
                        <td className="px-4 py-3 text-slate-700">{cp.rankReward}</td>
                        <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{cp.randomDrawResult}</td>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap">{cp.couponCode}</td>
                        <td className="px-4 py-3 whitespace-nowrap"><CouponStatusBadge status={cp.couponStatus} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* H. ACTIVITY HISTORY */}
        {detailTab === 'activity' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-orange-500" />
                <div>
                  <h3 className="font-display font-bold text-slate-900 text-sm">Activity History</h3>
                  <p className="text-xs text-slate-500">Chronological audit trail of user actions and account events.</p>
                </div>
              </div>
              <select
                value={activityFilter}
                onChange={(e) => setActivityFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="all">All Activity Types</option>
                {activityTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="divide-y divide-slate-100">
              {filteredActivities.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-400">No activity records found.</p>
              ) : (
                filteredActivities.map((act) => {
                  const isDanger = act.type === 'Account Suspended';
                  const isPositive =
                    act.type === 'Account Reactivated' ||
                    act.type === 'Booking Completed' ||
                    act.type === 'Platform Points Earned' ||
                    act.type === 'Vote Points Earned' ||
                    act.type === 'Coupon Redeemed';
                  return (
                    <div key={act.id} className="px-5 py-3.5 flex items-start justify-between gap-4 text-xs hover:bg-slate-50/70">
                      <div className="flex items-start gap-3">
                        <span
                          className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                            isDanger
                              ? 'bg-rose-500'
                              : isPositive
                              ? 'bg-emerald-500'
                              : 'bg-orange-400'
                          }`}
                        />
                        <div>
                          <p className="font-semibold text-slate-900">{act.type}</p>
                          <p className="text-slate-600 mt-0.5">{act.description}</p>
                          {act.meta && (
                            <span className="inline-block mt-1 font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              Ref: {act.meta}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {act.date}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* I. ADMIN NOTES */}
        {detailTab === 'notes' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <form
              onSubmit={handleAddNote}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-orange-500" />
                <h3 className="font-display font-bold text-slate-900 text-sm">Add Internal Note</h3>
              </div>
              <textarea
                rows={4}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Write internal operations, support, or compliance notes..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                disabled={!newNote.trim()}
                className="w-full px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
              >
                Save Internal Note
              </button>
            </form>

            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  Internal Admin Notes ({selectedUser.adminNotes.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Visible only to authorized TopGo Platform CMS administrators.</p>
              </div>
              {selectedUser.adminNotes.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-400">
                  No internal notes added for this user yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {selectedUser.adminNotes.map((note) => (
                    <div key={note.id} className="p-5 text-xs space-y-1.5">
                      <p className="text-slate-800 leading-relaxed">{note.content}</p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-400">
                        <span>
                          Created by <strong className="text-slate-600">{note.createdBy}</strong>
                        </span>
                        <span className="font-mono">{note.createdDate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* J. ACCOUNT SECURITY */}
        {detailTab === 'security' && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-orange-500" />
              <div>
                <h3 className="font-display font-bold text-slate-900 text-base">Account Security</h3>
                <p className="text-xs text-slate-500">
                  Verification standing and session metadata. Passwords and authentication credentials are never stored or displayed here.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl border border-slate-200 p-4 flex items-center justify-between">
                <div>
                  <span className="text-slate-500 block">Email Verification</span>
                  <p className="font-semibold text-slate-900 mt-1">
                    {selectedUser.security.emailVerified ? 'Verified' : 'Unverified'}
                  </p>
                </div>
                {selectedUser.security.emailVerified ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <XCircle className="w-5 h-5 text-amber-500" />
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4 flex items-center justify-between">
                <div>
                  <span className="text-slate-500 block">Phone Verification</span>
                  <p className="font-semibold text-slate-900 mt-1">
                    {selectedUser.security.phoneVerified ? 'Verified' : 'Unverified'}
                  </p>
                </div>
                {selectedUser.security.phoneVerified ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <XCircle className="w-5 h-5 text-amber-500" />
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <span className="text-slate-500 block">Account Status</span>
                <div className="mt-1.5">
                  <UserStatusBadge status={selectedUser.status} />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <span className="text-slate-500 block">Last Login</span>
                <p className="font-mono font-semibold text-slate-900 mt-1">
                  {selectedUser.security.lastLogin}
                </p>
              </div>

              <div className="md:col-span-2 rounded-xl border border-slate-200 p-4">
                <span className="text-slate-500 block">Last Login Device</span>
                <p className="font-semibold text-slate-900 mt-1">
                  {selectedUser.security.lastLoginDevice}
                </p>
              </div>
            </div>

            {selectedUser.status === 'suspended' ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-xs">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-rose-900">Suspension Reason</p>
                  <p className="text-rose-800 mt-1">
                    {selectedUser.security.suspensionReason || 'No reason recorded.'}
                  </p>
                  {selectedUser.security.suspendedAt && (
                    <p className="font-mono text-[11px] text-rose-600 mt-1">
                      Suspended at: {selectedUser.security.suspendedAt}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>No active suspensions or security holds on this account.</span>
              </div>
            )}
          </div>
        )}

        {/* Modals */}
        <PointsAdjustmentModal
          open={adjustModal.open}
          user={selectedUser}
          initialAccount={adjustModal.account}
          initialMode={adjustModal.mode}
          onClose={() => setAdjustModal((prev) => ({ ...prev, open: false }))}
          onConfirmApply={handleApplyPointsAdjustment}
        />

        <EditProfileModal
          open={editProfileOpen}
          user={selectedUser}
          onClose={() => setEditProfileOpen(false)}
          onSave={handleSaveProfile}
        />

        <PlatformConfirmDialog
          open={statusDialogMode !== null}
          title={statusDialogMode === 'suspend' ? 'Suspend User Account' : 'Reactivate User Account'}
          description={
            statusDialogMode === 'suspend'
              ? `Suspend ${selectedUser.name} (${selectedUser.id})? The account will be restricted and logged in Activity History.`
              : `Reactivate ${selectedUser.name} (${selectedUser.id}) and restore full platform access?`
          }
          confirmLabel={statusDialogMode === 'suspend' ? 'Suspend Account' : 'Reactivate Account'}
          tone={statusDialogMode === 'suspend' ? 'danger' : 'orange'}
          requireReason={statusDialogMode === 'suspend'}
          reasonLabel="Suspension Reason"
          reasonPlaceholder="Enter reason for suspending this account..."
          onCancel={() => setStatusDialogMode(null)}
          onConfirm={handleConfirmStatusChange}
        />

        <BookingDetailModal booking={viewingBooking} onClose={() => setViewingBooking(null)} />
        <ShopPreviewModal shop={viewingShop} onClose={() => setViewingShop(null)} />
      </div>
    );
  }

  // =========================================================
  // RENDER: USERS LIST PAGE
  // =========================================================
  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="font-display font-bold text-slate-900 text-2xl">Users</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Registered TopGo consumer accounts, independent Platform Points & Vote Points balances, bookings, and account standing.
        </p>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Total Users',
            value: summaryStats.total.toLocaleString(),
            icon: <Users className="w-4 h-4 text-orange-600" />,
            iconBg: 'bg-orange-50',
            sub: 'Across Phnom Penh, Siem Reap & Sihanoukville',
          },
          {
            label: 'Active Users',
            value: summaryStats.active.toLocaleString(),
            icon: <UserCheck className="w-4 h-4 text-emerald-600" />,
            iconBg: 'bg-emerald-50',
            sub: 'Accounts in good standing',
          },
          {
            label: 'Suspended Users',
            value: summaryStats.suspended.toLocaleString(),
            icon: <ShieldOff className="w-4 h-4 text-rose-600" />,
            iconBg: 'bg-rose-50',
            sub: 'Pending review or policy action',
          },
          {
            label: 'New Users This Month',
            value: summaryStats.newThisMonth.toLocaleString(),
            icon: <UserPlus className="w-4 h-4 text-violet-600" />,
            iconBg: 'bg-violet-50',
            sub: 'Joined in December 2026',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">{card.label}</span>
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}>
                {card.icon}
              </span>
            </div>
            <div>
              <p className="font-display font-bold text-2xl text-slate-900 tabular-nums leading-none">
                {card.value}
              </p>
              <p className="text-[11px] text-slate-400 mt-1.5">{card.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Card: Filters + Table + Pagination */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Search & Filters */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-2.5 text-xs">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, phone, or User ID..."
              aria-label="Search users"
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
            />
          </div>

          <select
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value as 'all' | UserCity);
              setPage(1);
            }}
            aria-label="Filter by city"
            className="px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-500"
          >
            <option value="all">All Cities</option>
            <option value="Phnom Penh">Phnom Penh</option>
            <option value="Siem Reap">Siem Reap</option>
            <option value="Sihanoukville">Sihanoukville</option>
          </select>

          <select
            value={langFilter}
            onChange={(e) => {
              setLangFilter(e.target.value as 'all' | UserLanguage);
              setPage(1);
            }}
            aria-label="Filter by language"
            className="px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-500"
          >
            <option value="all">All Languages</option>
            <option value="en">English (EN)</option>
            <option value="zh">Chinese (ZH)</option>
            <option value="km">Khmer (KM)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | UserStatus);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={joinedFrom}
              onChange={(e) => {
                setJoinedFrom(e.target.value);
                setPage(1);
              }}
              aria-label="Registration start date"
              className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-500"
            />
            <span className="text-slate-400">–</span>
            <input
              type="date"
              value={joinedTo}
              onChange={(e) => {
                setJoinedTo(e.target.value);
                setPage(1);
              }}
              aria-label="Registration end date"
              className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-500"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-orange-600 font-semibold hover:bg-orange-50 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>

        {/* Users Table */}
        {filteredUsers.length === 0 ? (
          <div className="p-6">
            <PlatformEmptyState
              title="No matching users found"
              description="Try clearing your search query or adjusting the city, language, status, or date filters."
              action={
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Clear All Filters
                </button>
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">User</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Email</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">City & Language</th>
                    <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-orange-600">
                        <Coins className="w-3.5 h-3.5" />
                        Platform Pts
                      </span>
                    </th>
                    <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-violet-700">
                        <Vote className="w-3.5 h-3.5" />
                        Vote Pts
                      </span>
                    </th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Last Active</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedUsers.map((u) => {
                    const pBal = getPointsBalance(u.platformPointsHistory);
                    const vBal = getPointsBalance(u.votePointsHistory);
                    return (
                      <tr
                        key={u.id}
                        onClick={() => openUserDetail(u.id)}
                        className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <UserAvatar initials={u.avatarInitials} bg={u.avatarBg} />
                            <div>
                              <p className="font-semibold text-slate-900 leading-snug">
                                {u.name}
                                {u.nativeName && (
                                  <span className="text-slate-400 font-normal ml-1">
                                    ({u.nativeName})
                                  </span>
                                )}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                                {u.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <p className="text-slate-800">{u.email}</p>
                          <p className="text-[11px] text-slate-400 font-mono mt-0.5">{u.phone}</p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <p className="text-slate-800 font-medium">{u.city}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {LANGUAGE_LABELS[u.language]} ({u.language.toUpperCase()})
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-orange-600 tabular-nums whitespace-nowrap">
                          {pBal.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-violet-700 tabular-nums whitespace-nowrap">
                          {vBal.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                          {u.lastActive}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <UserStatusBadge status={u.status} />
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openUserDetail(u.id);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-orange-50 hover:border-orange-300 hover:text-orange-700 text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Details</span>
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
              total={filteredUsers.length}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
};
