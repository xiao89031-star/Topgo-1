import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Ban,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  Film,
  Flag,
  History,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Play,
  Plus,
  Power,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  MockContentReport,
  MockPostStatus,
  MockUserAccount,
  ModerationActionType,
  ReportReasonConfig,
  ReportReasonStatus,
  ReportStatus,
  SIMULATED_REPORTERS,
  SimulatedAdminRole,
  useReportPrototype,
} from '../../context/ReportPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { SafeImage } from '../shared/TopGoBrand';
import { PlatformEmptyState, PlatformPagination } from './PlatformUi';

// ============================================================================
// Helper UI Components
// ============================================================================

function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const styles: Record<ReportStatus, string> = {
    Pending: 'bg-amber-50 text-amber-800 border-amber-200',
    'Under Review': 'bg-sky-50 text-sky-700 border-sky-200',
    Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Dismissed: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function PostStatusBadge({ status }: { status: MockPostStatus }) {
  const styles: Record<MockPostStatus, string> = {
    Published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
    Removed: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function ReasonStatusBadge({ status }: { status: ReportReasonStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${
        status === 'Enabled'
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-slate-100 text-slate-600 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}

function AccountStatusText({ user }: { user?: MockUserAccount }) {
  if (!user) return <span className="text-slate-500">Active</span>;
  if (user.status === 'Suspended') {
    return <span className="font-semibold text-rose-600">Suspended</span>;
  }
  if (user.status === 'Warned') {
    return (
      <span className="font-semibold text-amber-700 tabular-nums">
        Warned ({user.warningsCount})
      </span>
    );
  }
  return <span className="font-medium text-emerald-700">Active</span>;
}

type ManagementTab = 'All' | ReportStatus | 'reasons';

// ============================================================================
// Main Module
// ============================================================================

export const PlatformReportManagement: React.FC = () => {
  const { state } = useTopGo();
  const {
    reportReasons,
    enabledReportReasons,
    reports,
    posts,
    mockUsers,
    actionHistory,
    createReportReason,
    updateReportReason,
    toggleReportReasonStatus,
    reorderReportReason,
    updateReportStatus,
    executeModerationAction,
    submitPrototypeReport,
  } = useReportPrototype();

  const superAdmin =
    state.adminAccounts.find((a) => a.id === 'adm_1') ??
    state.adminAccounts.find((a) => a.roleId === 'role_super');
  const activeAdminDisplay = `${superAdmin?.name?.trim() || 'Ram'} (Super Admin)`;

  // Simulated RBAC Visibility Toggle
  const [simulatedRole, setSimulatedRole] = useState<SimulatedAdminRole>('Super Admin');
  const isModerationAuthorized =
    simulatedRole === 'Super Admin' || simulatedRole === 'Content Moderator';

  // Active Tab ('All' | 'Pending' | 'Under Review' | 'Resolved' | 'Dismissed' | 'reasons')
  const [activeTab, setActiveTab] = useState<ManagementTab>('All');
  const statusFilter: 'All' | ReportStatus = activeTab === 'reasons' ? 'All' : activeTab;

  // Report Filters & Pagination
  const [idSearch, setIdSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [reasonFilter, setReasonFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  // Detail Drawer & Moderation Action Confirmation Modal
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    type: ModerationActionType;
    report: MockContentReport;
  } | null>(null);
  const [actionRemarks, setActionRemarks] = useState('');
  const [actionError, setActionError] = useState('');

  // Simulated New User Report Modal
  const [simReportOpen, setSimReportOpen] = useState(false);
  const [simPostId, setSimPostId] = useState(posts[0]?.id ?? 'PST-9041');
  const [simReporterId, setSimReporterId] = useState(SIMULATED_REPORTERS[4].id);
  const [simReason, setSimReason] = useState<string>(enabledReportReasons[0]?.name ?? '');
  const [simDescription, setSimDescription] = useState('');
  const [simError, setSimError] = useState('');

  // Create / Edit Report Reason Modal
  const [reasonModalOpen, setReasonModalOpen] = useState(false);
  const [editingReason, setEditingReason] = useState<ReportReasonConfig | null>(null);
  const [reasonNameInput, setReasonNameInput] = useState('');
  const [reasonStatusInput, setReasonStatusInput] = useState<ReportReasonStatus>('Enabled');
  const [reasonOrderInput, setReasonOrderInput] = useState<number>(1);
  const [reasonFormError, setReasonFormError] = useState('');

  // Quick lookup maps
  const postById = useMemo(() => new Map(posts.map((p) => [p.id, p])), [posts]);
  const userById = useMemo(() => new Map(mockUsers.map((u) => [u.id, u])), [mockUsers]);

  // Dynamic total reports per post
  const reportCountByPostId = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reports) {
      map.set(r.postId, (map.get(r.postId) ?? 0) + 1);
    }
    return map;
  }, [reports]);

  // Sorted Report Reasons by Display Order
  const sortedReportReasons = useMemo(
    () => [...reportReasons].sort((a, b) => a.displayOrder - b.displayOrder),
    [reportReasons]
  );

  // All reason labels seen in configuration + historical reports (preserves historical filtering)
  const filterReasonOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of sortedReportReasons) set.add(r.name);
    for (const rep of reports) set.add(rep.reason);
    return Array.from(set);
  }, [sortedReportReasons, reports]);

  // Dashboard Summary Stats
  const summaryStats = useMemo(() => {
    return {
      total: reports.length,
      pending: reports.filter((r) => r.status === 'Pending').length,
      underReview: reports.filter((r) => r.status === 'Under Review').length,
      resolved: reports.filter((r) => r.status === 'Resolved').length,
      dismissed: reports.filter((r) => r.status === 'Dismissed').length,
    };
  }, [reports]);

  // Filtered Reports
  const filteredReports = useMemo(() => {
    const qId = idSearch.trim().toLowerCase();
    const qUser = userSearch.trim().toLowerCase();

    return reports.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (reasonFilter !== 'All' && r.reason !== reasonFilter) return false;
      if (dateFilter && r.reportDate !== dateFilter) return false;

      const post = postById.get(r.postId);
      if (qId) {
        const hayId = `${r.id} ${r.postId}`.toLowerCase();
        if (!hayId.includes(qId)) return false;
      }
      if (qUser) {
        const hayUser = `${post?.ownerName ?? ''} ${post?.ownerUsername ?? ''} ${r.reporterName} ${r.reporterUsername}`.toLowerCase();
        if (!hayUser.includes(qUser)) return false;
      }
      return true;
    });
  }, [reports, statusFilter, reasonFilter, dateFilter, idSearch, userSearch, postById]);

  const hasActiveFilters =
    statusFilter !== 'All' ||
    reasonFilter !== 'All' ||
    Boolean(idSearch.trim()) ||
    Boolean(userSearch.trim()) ||
    Boolean(dateFilter);

  const clearFilters = () => {
    setActiveTab('All');
    setIdSearch('');
    setUserSearch('');
    setReasonFilter('All');
    setDateFilter('');
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedReports = filteredReports.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const selectedReport = useMemo(
    () => (selectedReportId ? reports.find((r) => r.id === selectedReportId) ?? null : null),
    [reports, selectedReportId]
  );

  const selectedPost = selectedReport ? postById.get(selectedReport.postId) ?? null : null;
  const selectedPostOwner = selectedPost ? userById.get(selectedPost.ownerId) ?? null : null;

  const relatedReportsForPost = useMemo(() => {
    if (!selectedReport) return [];
    return reports.filter((r) => r.postId === selectedReport.postId);
  }, [reports, selectedReport]);

  const relatedActionHistory = useMemo(() => {
    if (!selectedReport) return [];
    return actionHistory.filter(
      (h) => h.reportId === selectedReport.id || h.postId === selectedReport.postId
    );
  }, [actionHistory, selectedReport]);

  // --------------------------------------------------------------------------
  // Action Handlers
  // --------------------------------------------------------------------------

  const handleStatusChange = (report: MockContentReport, nextStatus: ReportStatus) => {
    if (!isModerationAuthorized || report.status === nextStatus) return;
    updateReportStatus(report.id, nextStatus, activeAdminDisplay);
  };

  const openActionModal = (type: ModerationActionType, report: MockContentReport) => {
    if (!isModerationAuthorized) return;
    setPendingAction({ type, report });
    setActionRemarks('');
    setActionError('');
  };

  const handleConfirmAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAction) return;
    const res = executeModerationAction({
      reportId: pendingAction.report.id,
      type: pendingAction.type,
      remarks: actionRemarks,
      adminName: activeAdminDisplay,
    });
    if (!res.ok) {
      setActionError(res.error ?? 'Could not complete moderation action.');
      return;
    }
    setPendingAction(null);
    setActionRemarks('');
    setActionError('');
  };

  const openSimulateReportModal = () => {
    setSimError('');
    setSimPostId(posts[0]?.id ?? 'PST-9041');
    setSimReason(enabledReportReasons[0]?.name ?? '');
    setSimDescription('');
    setSimReportOpen(true);
  };

  const handleSimulateUserReport = (e: React.FormEvent) => {
    e.preventDefault();
    setSimError('');
    const reporter = SIMULATED_REPORTERS.find((r) => r.id === simReporterId);
    const targetPost = postById.get(simPostId);
    if (!reporter || !targetPost) return;

    const res = submitPrototypeReport({
      postId: targetPost.id,
      reporterId: reporter.id,
      reporterName: reporter.name,
      reporterUsername: reporter.username,
      reason: simReason,
      additionalDescription: simDescription,
    });

    if (!res.ok) {
      setSimError(res.error ?? 'Could not submit report.');
      return;
    }

    setSimReportOpen(false);
    setSimDescription('');
    setActiveTab('All');
    setPage(1);
    if (res.report) {
      setSelectedReportId(res.report.id);
    }
  };

  // Report Reason Modal Handlers
  const openCreateReasonModal = () => {
    if (!isModerationAuthorized) return;
    setEditingReason(null);
    setReasonNameInput('');
    setReasonStatusInput('Enabled');
    setReasonOrderInput(sortedReportReasons.length + 1);
    setReasonFormError('');
    setReasonModalOpen(true);
  };

  const openEditReasonModal = (reason: ReportReasonConfig) => {
    if (!isModerationAuthorized) return;
    setEditingReason(reason);
    setReasonNameInput(reason.name);
    setReasonStatusInput(reason.status);
    setReasonOrderInput(reason.displayOrder);
    setReasonFormError('');
    setReasonModalOpen(true);
  };

  const handleSaveReason = (e: React.FormEvent) => {
    e.preventDefault();
    setReasonFormError('');
    const result = editingReason
      ? updateReportReason({
          id: editingReason.id,
          name: reasonNameInput,
          status: reasonStatusInput,
          displayOrder: reasonOrderInput,
          adminName: activeAdminDisplay,
        })
      : createReportReason({
          name: reasonNameInput,
          status: reasonStatusInput,
          displayOrder: reasonOrderInput,
          adminName: activeAdminDisplay,
        });

    if (!result.ok) {
      setReasonFormError(result.error ?? 'Unable to save report reason.');
      return;
    }

    setReasonModalOpen(false);
    setEditingReason(null);
  };

  const tabs: { id: ManagementTab; label: string; count: number }[] = [
    { id: 'All', label: 'All Reports', count: summaryStats.total },
    { id: 'Pending', label: 'Pending', count: summaryStats.pending },
    { id: 'Under Review', label: 'Under Review', count: summaryStats.underReview },
    { id: 'Resolved', label: 'Resolved', count: summaryStats.resolved },
    { id: 'Dismissed', label: 'Dismissed', count: summaryStats.dismissed },
    { id: 'reasons', label: 'Report Reasons', count: sortedReportReasons.length },
  ];

  // ==========================================================================
  // Render
  // ==========================================================================

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Report Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review user-submitted community reports, configure User App report reasons, and record moderation decisions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Simulated Role Selector */}
          <label className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-orange-600 shrink-0" />
            <span className="text-slate-500 font-medium">Role Preview:</span>
            <select
              aria-label="Simulated Admin Role"
              value={simulatedRole}
              onChange={(e) => setSimulatedRole(e.target.value as SimulatedAdminRole)}
              className="font-semibold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="Super Admin">Super Admin (Authorized)</option>
              <option value="Content Moderator">Content Moderator (Authorized)</option>
              <option value="Finance Viewer">Finance Viewer (Read-Only)</option>
            </select>
          </label>

          {activeTab === 'reasons' ? (
            isModerationAuthorized && (
              <button
                type="button"
                onClick={openCreateReasonModal}
                className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Report Reason</span>
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={openSimulateReportModal}
              className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Simulate User Report</span>
            </button>
          )}
        </div>
      </div>

      {/* Simulated Role Warning when Read-Only */}
      {!isModerationAuthorized && (
        <div
          role="status"
          className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-amber-900"
        >
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Viewing as <strong>{simulatedRole}</strong> (simulated read-only permission). Moderation and reason management actions are hidden until an authorized role is selected.
          </span>
        </div>
      )}

      {/* Report Dashboard Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {(
          [
            {
              label: 'Total Reports',
              value: summaryStats.total,
              sub: 'All submitted records',
              accent: 'text-slate-900',
              filterTarget: 'All' as const,
            },
            {
              label: 'Pending Reports',
              value: summaryStats.pending,
              sub: 'Awaiting initial review',
              accent: 'text-amber-700',
              filterTarget: 'Pending' as const,
            },
            {
              label: 'Under Review',
              value: summaryStats.underReview,
              sub: 'Active investigations',
              accent: 'text-sky-700',
              filterTarget: 'Under Review' as const,
            },
            {
              label: 'Resolved',
              value: summaryStats.resolved,
              sub: 'Action completed',
              accent: 'text-emerald-700',
              filterTarget: 'Resolved' as const,
            },
            {
              label: 'Dismissed',
              value: summaryStats.dismissed,
              sub: 'Preserved in history',
              accent: 'text-slate-600',
              filterTarget: 'Dismissed' as const,
            },
          ] as const
        ).map((card) => {
          const isSelected = activeTab === card.filterTarget;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => {
                setActiveTab(card.filterTarget);
                setPage(1);
              }}
              className={`bg-white rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-orange-500 ring-1 ring-orange-500/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p
                className={`font-display font-bold text-2xl mt-1 tabular-nums ${card.accent}`}
              >
                {card.value}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Status + Report Reasons Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Report management tabs"
          className="inline-flex flex-wrap gap-1 p-1 bg-slate-200/80 rounded-lg"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors tabular-nums cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.id === 'reasons' && (
                  <ListChecks className="w-3.5 h-3.5 text-orange-600" />
                )}
                <span>
                  {tab.label} ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-500">
          {activeTab === 'reasons'
            ? 'Only Enabled reasons appear in the User App in Display Order.'
            : 'Reported posts remain published until an admin completes review.'}
        </p>
      </div>

      {/* =====================================================================
          SECTION 14: REPORT REASONS TAB
         ===================================================================== */}
      {activeTab === 'reasons' ? (
        <div className="space-y-5">
          {/* Info Banner */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                User App Report Reason Configuration
              </h2>
              <p className="text-xs text-slate-500">
                Manage selectable report reasons displayed in the User App report modal. Editing or disabling a reason never alters or deletes historical reports.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs shrink-0">
              <span className="text-slate-600 tabular-nums">
                Enabled: <strong className="text-emerald-700">{enabledReportReasons.length}</strong> /{' '}
                <strong>{sortedReportReasons.length}</strong>
              </span>
              {isModerationAuthorized && (
                <button
                  type="button"
                  onClick={openCreateReasonModal}
                  className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Reason</span>
                </button>
              )}
            </div>
          </div>

          {/* Report Reason Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Report Reason</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Display Order</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Updated By</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Updated Date</th>
                    <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedReportReasons.map((reason, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === sortedReportReasons.length - 1;
                    return (
                      <tr key={reason.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-slate-900">{reason.name}</span>
                            {reason.isDefault && (
                              <span className="text-[11px] font-medium text-slate-400">
                                Default
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <ReasonStatusBadge status={reason.status} />
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-900 w-5 tabular-nums">
                              {reason.displayOrder}
                            </span>
                            {isModerationAuthorized && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={isFirst}
                                  onClick={() =>
                                    reorderReportReason(reason.id, 'up', activeAdminDisplay)
                                  }
                                  aria-label={`Move ${reason.name} up`}
                                  title="Move up"
                                  className="p-1 rounded-md border border-slate-200 bg-white hover:border-orange-500 hover:text-orange-600 text-slate-600 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isLast}
                                  onClick={() =>
                                    reorderReportReason(reason.id, 'down', activeAdminDisplay)
                                  }
                                  aria-label={`Move ${reason.name} down`}
                                  title="Move down"
                                  className="p-1 rounded-md border border-slate-200 bg-white hover:border-orange-500 hover:text-orange-600 text-slate-600 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap text-slate-700 font-medium">
                          {reason.updatedBy}
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 tabular-nums">
                          {reason.updatedDate}
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {isModerationAuthorized ? (
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditReasonModal(reason)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-orange-500 hover:text-orange-700 bg-white text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleReportReasonStatus(reason.id, activeAdminDisplay)
                                }
                                className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                  reason.status === 'Enabled'
                                    ? 'border-slate-200 hover:border-rose-300 hover:text-rose-700 bg-white text-slate-700'
                                    : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                <Power className="w-3.5 h-3.5" />
                                <span>
                                  {reason.status === 'Enabled' ? 'Disable' : 'Enable'}
                                </span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-400">View Only</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Live User App Display Preview */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-xs">
                  User App Report Form Preview (Live Order)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Reflects the exact Enabled reasons and Display Order shown when a user reports a post in the User App.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                {enabledReportReasons.length} active option{enabledReportReasons.length === 1 ? '' : 's'}
              </span>
            </div>

            {enabledReportReasons.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                All report reasons are currently disabled. Enable at least one reason so User App members can submit new reports.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {enabledReportReasons.map((r, i) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 flex items-center gap-2.5 text-xs"
                  >
                    <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                      {i + 1}
                    </span>
                    <span className="font-semibold text-slate-800 truncate">{r.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Filters Panel */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {/* Search by Report ID or Post ID */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={idSearch}
                  onChange={(e) => {
                    setIdSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search Report ID or Post ID..."
                  aria-label="Search by Report ID or Post ID"
                  className="w-full h-9 pl-8 pr-3 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Search by Username */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search reported or reporter user..."
                  aria-label="Search by username"
                  className="w-full h-9 pl-8 pr-3 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Filter by Report Status */}
              <select
                aria-label="Filter by Report Status"
                value={statusFilter}
                onChange={(e) => {
                  setActiveTab(e.target.value as 'All' | ReportStatus);
                  setPage(1);
                }}
                className="h-9 px-3 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Under Review">Under Review</option>
                <option value="Resolved">Resolved</option>
                <option value="Dismissed">Dismissed</option>
              </select>

              {/* Filter by Report Reason (includes configured + historical reasons) */}
              <select
                aria-label="Filter by Report Reason"
                value={reasonFilter}
                onChange={(e) => {
                  setReasonFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 px-3 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="All">All Report Reasons</option>
                {filterReasonOptions.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>

              {/* Filter by Report Date + Clear */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    aria-label="Filter by Report Date"
                    value={dateFilter}
                    onChange={(e) => {
                      setDateFilter(e.target.value);
                      setPage(1);
                    }}
                    className="w-full h-9 pl-8 pr-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-9 px-3 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear Filters</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Report List Table */}
          {filteredReports.length === 0 ? (
            <PlatformEmptyState
              title="No reports match the selected filters"
              description="Try clearing your search query, status filter, reason filter, or date filter to view all submitted reports."
              action={
                hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Clear Filters
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-semibold whitespace-nowrap">Report ID</th>
                      <th className="px-4 py-3 font-semibold">Post</th>
                      <th className="px-4 py-3 font-semibold whitespace-nowrap">Reported User</th>
                      <th className="px-4 py-3 font-semibold whitespace-nowrap">Reporter</th>
                      <th className="px-4 py-3 font-semibold whitespace-nowrap">Report Reason</th>
                      <th className="px-4 py-3 font-semibold whitespace-nowrap">Report Date</th>
                      <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                        Reports Count
                      </th>
                      <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                      <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedReports.map((report) => {
                      const post = postById.get(report.postId);
                      const owner = post ? userById.get(post.ownerId) : undefined;
                      const totalForPost = reportCountByPostId.get(report.postId) ?? 1;
                      const isRowSelected = selectedReportId === report.id;

                      return (
                        <tr
                          key={report.id}
                          onClick={() => setSelectedReportId(report.id)}
                          className={`transition-colors cursor-pointer ${
                            isRowSelected ? 'bg-orange-50/50' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="px-4 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                            {report.id}
                          </td>

                          <td className="px-4 py-3 min-w-[230px] max-w-xs">
                            <div className="flex items-center gap-2.5">
                              <div className="w-11 h-9 rounded-md overflow-hidden bg-slate-100 border border-slate-200 relative shrink-0">
                                {post && (
                                  <SafeImage
                                    src={post.mediaUrl}
                                    alt={post.title}
                                    className="w-full h-full object-cover"
                                  />
                                )}
                                {post?.mediaType === 'video' && (
                                  <span className="absolute inset-0 bg-slate-900/35 flex items-center justify-center">
                                    <Play className="w-3 h-3 text-white fill-white" />
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate">
                                  {post?.title ?? report.postId}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate tabular-nums">
                                  {report.postId} · {post?.mediaType === 'video' ? 'Video' : 'Image'} ·{' '}
                                  <span
                                    className={
                                      post?.status === 'Removed'
                                        ? 'text-rose-600 font-semibold'
                                        : ''
                                    }
                                  >
                                    {post?.status ?? 'Published'}
                                  </span>
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="font-semibold text-slate-900">
                              {post?.ownerName ?? 'Unknown'}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {post?.ownerUsername} · <AccountStatusText user={owner} />
                            </p>
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="font-medium text-slate-800">{report.reporterName}</p>
                            <p className="text-[11px] text-slate-500">{report.reporterUsername}</p>
                          </td>

                          <td className="px-4 py-3 max-w-[200px]">
                            <p className="font-medium text-slate-800">{report.reason}</p>
                            {report.additionalDescription && (
                              <p className="text-[11px] text-slate-500 truncate">
                                {report.additionalDescription}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 tabular-nums">
                            {report.reportDate}
                          </td>

                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <span className="font-mono font-bold text-slate-900 tabular-nums">
                              {totalForPost}
                            </span>
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <ReportStatusBadge status={report.status} />
                          </td>

                          <td
                            className="px-4 py-3 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedReportId(report.id)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-orange-500 hover:text-orange-700 bg-white text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Detail</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <PlatformPagination
                page={safePage}
                pageSize={pageSize}
                total={filteredReports.length}
                onPageChange={setPage}
              />
            </div>
          )}
        </>
      )}

      {/* =====================================================================
          REPORT DETAIL RIGHT-SIDE DRAWER
         ===================================================================== */}
      {selectedReport && selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Report Detail ${selectedReport.id}`}
        >
          <div className="flex-1" onClick={() => setSelectedReportId(null)} />
          <div className="bg-white w-full max-w-2xl h-full flex flex-col shadow-2xl border-l border-slate-200">
            {/* Drawer Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="font-display font-bold text-slate-900 text-base font-mono tabular-nums">
                    {selectedReport.id}
                  </h2>
                  <ReportStatusBadge status={selectedReport.status} />
                </div>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  Post {selectedPost.id} · Submitted {selectedReport.submittedAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReportId(null)}
                aria-label="Close report detail drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              {/* Section A: Post Information */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    A. Post Information
                  </h3>
                  <PostStatusBadge status={selectedPost.status} />
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                  {/* Media Preview (Image or Video) */}
                  <div className="aspect-[16/9] bg-slate-900 relative overflow-hidden">
                    <SafeImage
                      src={selectedPost.mediaUrl}
                      alt={selectedPost.title}
                      className={`w-full h-full object-cover ${
                        selectedPost.status === 'Removed' ? 'opacity-45 grayscale' : ''
                      }`}
                    />
                    {selectedPost.mediaType === 'video' && (
                      <div className="absolute inset-0 bg-slate-900/35 flex flex-col items-center justify-center gap-2 text-white">
                        <div className="w-12 h-12 rounded-full bg-white/25 backdrop-blur-xs border border-white/40 flex items-center justify-center">
                          <Play className="w-5 h-5 fill-white text-white ml-0.5" />
                        </div>
                        <span className="text-[11px] font-semibold bg-slate-950/75 px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 tabular-nums">
                          <Film className="w-3.5 h-3.5" />
                          Video Post · {selectedPost.videoDuration ?? '0:30'}
                        </span>
                      </div>
                    )}
                    {selectedPost.mediaType === 'image' && (
                      <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-950/70 text-white text-[11px] font-medium inline-flex items-center gap-1">
                        <ImageIcon className="w-3 h-3" />
                        Post Image
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      <p className="font-display font-bold text-sm text-slate-900">
                        {selectedPost.title}
                      </p>
                      <p className="text-slate-700 leading-relaxed mt-1">
                        {selectedPost.description}
                      </p>
                    </div>

                    {selectedPost.status === 'Removed' && selectedPost.removedReason && (
                      <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                        <strong>Post Removal Reason:</strong> {selectedPost.removedReason}
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium">Post ID</p>
                        <p className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                          {selectedPost.id}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium">Creation Date</p>
                        <p className="font-medium text-slate-800 mt-0.5 tabular-nums">
                          {selectedPost.createdAt}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium">
                          Post Owner / Username
                        </p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                          {selectedPost.ownerName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {selectedPost.ownerUsername}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium">
                          Owner Account Status
                        </p>
                        <p className="mt-0.5">
                          <AccountStatusText user={selectedPostOwner ?? undefined} />
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section B: Report Information & Related Reports */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    B. Report Information
                  </h3>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
                    Total Reports for Post: {relatedReportsForPost.length}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <p className="text-[11px] text-slate-500">Report ID</p>
                      <p className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                        {selectedReport.id}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Reporter Name</p>
                      <p className="font-semibold text-slate-900 mt-0.5">
                        {selectedReport.reporterName}{' '}
                        <span className="font-normal text-slate-500">
                          ({selectedReport.reporterUsername})
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Report Reason</p>
                      <p className="font-semibold text-slate-900 mt-0.5">
                        {selectedReport.reason}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Report Submission Date</p>
                      <p className="font-mono font-medium text-slate-800 mt-0.5 tabular-nums">
                        {selectedReport.submittedAt}
                      </p>
                    </div>
                  </div>

                  {selectedReport.additionalDescription && (
                    <div className="pt-2 border-t border-slate-200">
                      <p className="text-[11px] text-slate-500 mb-1">
                        Additional Description
                      </p>
                      <p className="p-3 rounded-lg bg-white border border-slate-200 text-slate-800 leading-relaxed">
                        {selectedReport.additionalDescription}
                      </p>
                    </div>
                  )}
                </div>

                {/* Multiple Reports on Same Post */}
                {relatedReportsForPost.length > 1 && (
                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-orange-600" />
                        Related Reports for {selectedPost.id} ({relatedReportsForPost.length})
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Click a record to inspect
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {relatedReportsForPost.map((rel) => {
                        const isCurrent = rel.id === selectedReport.id;
                        return (
                          <button
                            key={rel.id}
                            type="button"
                            onClick={() => setSelectedReportId(rel.id)}
                            className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isCurrent ? 'bg-orange-50/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 truncate">
                                <span className="font-mono font-semibold">{rel.id}</span> ·{' '}
                                {rel.reporterName} · {rel.reason}
                              </p>
                              {rel.additionalDescription && (
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                  "{rel.additionalDescription}"
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] text-slate-400 tabular-nums">
                                {rel.reportDate}
                              </span>
                              <ReportStatusBadge status={rel.status} />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* Section C: Status & Admin Moderation Actions */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    C. Status & Admin Moderation Actions
                  </h3>
                  {isModerationAuthorized && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500">Change Status:</span>
                      <select
                        aria-label="Change Report Status"
                        value={selectedReport.status}
                        onChange={(e) =>
                          handleStatusChange(selectedReport, e.target.value as ReportStatus)
                        }
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Under Review">Under Review</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Dismissed">Dismissed</option>
                      </select>
                    </div>
                  )}
                </div>

                {!isModerationAuthorized ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 flex items-start gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Moderation Actions Restricted</p>
                      <p className="mt-0.5">
                        Switch Role Preview to <strong>Super Admin</strong> or{' '}
                        <strong>Content Moderator</strong> to dismiss reports, remove posts, or warn/suspend accounts.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={selectedReport.status === 'Dismissed'}
                      onClick={() => openActionModal('dismiss', selectedReport)}
                      className="p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed text-left flex items-start gap-2.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-slate-900">1. Dismiss Report</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Invalid report or no rule violation
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={selectedPost.status === 'Removed'}
                      onClick={() => openActionModal('remove_post', selectedReport)}
                      className="p-3 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-50 disabled:opacity-45 disabled:cursor-not-allowed text-left flex items-start gap-2.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-rose-800">
                          {selectedPost.status === 'Removed'
                            ? '2. Post Already Removed'
                            : '2. Remove Post'}
                        </p>
                        <p className="text-[11px] text-rose-700/80 mt-0.5">
                          Set post Removed & resolve report
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => openActionModal('warn_user', selectedReport)}
                      className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-50 text-left flex items-start gap-2.5 cursor-pointer"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-amber-900">3. Warn User</p>
                        <p className="text-[11px] text-amber-800/80 mt-0.5">
                          Issue formal warning to {selectedPost.ownerUsername}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={selectedPostOwner?.status === 'Suspended'}
                      onClick={() => openActionModal('suspend_user', selectedReport)}
                      className="p-3 rounded-xl border border-slate-300 bg-slate-900 hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed text-left flex items-start gap-2.5 text-white cursor-pointer"
                    >
                      <Ban className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">
                          {selectedPostOwner?.status === 'Suspended'
                            ? '4. User Already Suspended'
                            : '4. Suspend User'}
                        </p>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          Simulate account suspension
                        </p>
                      </div>
                    </button>
                  </div>
                )}
              </section>

              {/* Action History */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
                    <History className="w-4 h-4 text-orange-600" />
                    <span>Action History ({relatedActionHistory.length})</span>
                  </h3>
                </div>

                {relatedActionHistory.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-slate-500">
                    No moderation actions recorded for this report yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {relatedActionHistory.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {item.actionTaken}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {item.actionDateTime}
                          </span>
                        </div>
                        <p className="text-slate-700 leading-relaxed">{item.remarks}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                            <span>Admin: {item.adminName}</span>
                          </span>
                          <span>
                            Status: <strong>{item.previousStatus}</strong> →{' '}
                            <strong className="text-slate-900">{item.newStatus}</strong>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          CREATE / EDIT REPORT REASON MODAL
         ===================================================================== */}
      {reasonModalOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingReason ? 'Edit Report Reason' : 'Add Report Reason'}
        >
          <form
            onSubmit={handleSaveReason}
            className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-orange-600" />
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  {editingReason ? 'Edit Report Reason' : 'Create Report Reason'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReasonModalOpen(false)}
                aria-label="Close report reason modal"
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <label className="block font-semibold text-slate-700">
                Report Reason *
                <input
                  type="text"
                  required
                  value={reasonNameInput}
                  onChange={(e) => {
                    setReasonNameInput(e.target.value);
                    setReasonFormError('');
                  }}
                  placeholder="e.g. Copyright or IP infringement"
                  className="mt-1.5 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block font-semibold text-slate-700">
                  Status
                  <select
                    value={reasonStatusInput}
                    onChange={(e) =>
                      setReasonStatusInput(e.target.value as ReportReasonStatus)
                    }
                    className="mt-1.5 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="Enabled">Enabled</option>
                    <option value="Disabled">Disabled</option>
                  </select>
                </label>

                <label className="block font-semibold text-slate-700">
                  Display Order
                  <input
                    type="number"
                    min={1}
                    max={Math.max(sortedReportReasons.length + 1, 99)}
                    value={reasonOrderInput}
                    onChange={(e) =>
                      setReasonOrderInput(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="mt-1.5 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </label>
              </div>

              {editingReason && (
                <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-2.5 leading-relaxed">
                  Existing historical reports submitted as{' '}
                  <strong>"{editingReason.name}"</strong> will retain their original submitted reason.
                </p>
              )}

              {reasonFormError && (
                <p className="text-xs font-medium text-rose-600">{reasonFormError}</p>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReasonModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                {editingReason ? 'Save Changes' : 'Create Reason'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =====================================================================
          CONFIRMATION MODAL FOR ADMIN ACTIONS
         ===================================================================== */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Moderation Action"
        >
          <form
            onSubmit={handleConfirmAction}
            className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                {pendingAction.type === 'dismiss' && 'Confirm Dismiss Report'}
                {pendingAction.type === 'remove_post' && 'Confirm Remove Post'}
                {pendingAction.type === 'warn_user' && 'Confirm Warn User'}
                {pendingAction.type === 'suspend_user' && 'Confirm Suspend User Account'}
              </h3>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                aria-label="Close confirmation modal"
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                {pendingAction.type === 'dismiss' &&
                  `Mark report ${pendingAction.report.id} as Dismissed? The post remains published and this dismissed report stays visible in report history.`}
                {pendingAction.type === 'remove_post' &&
                  `Set post ${pendingAction.report.postId} status to Removed and resolve related reports? Existing report records will remain intact for audit history.`}
                {pendingAction.type === 'warn_user' &&
                  `Issue a formal moderation warning to ${
                    postById.get(pendingAction.report.postId)?.ownerName ?? 'this user'
                  } (${
                    postById.get(pendingAction.report.postId)?.ownerUsername ?? ''
                  }) and mark ${pendingAction.report.id} as Resolved?`}
                {pendingAction.type === 'suspend_user' &&
                  `Simulate suspending ${
                    postById.get(pendingAction.report.postId)?.ownerName ?? 'this user'
                  }'s account (${
                    postById.get(pendingAction.report.postId)?.ownerUsername ?? ''
                  }) and resolve ${pendingAction.report.id}?`}
              </p>

              <label className="block font-semibold text-slate-700">
                {pendingAction.type === 'dismiss'
                  ? 'Admin Remarks (Optional)'
                  : pendingAction.type === 'remove_post'
                  ? 'Removal Reason *'
                  : pendingAction.type === 'warn_user'
                  ? 'Warning Remarks *'
                  : 'Suspension Reason *'}
                <textarea
                  rows={3}
                  value={actionRemarks}
                  onChange={(e) => {
                    setActionRemarks(e.target.value);
                    setActionError('');
                  }}
                  placeholder={
                    pendingAction.type === 'dismiss'
                      ? 'Optional note explaining why no violation was found...'
                      : 'Enter clear moderation reason for Action History...'
                  }
                  className="mt-1.5 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-normal focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </label>

              {actionError && (
                <p className="text-xs font-medium text-rose-600">{actionError}</p>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer ${
                  pendingAction.type === 'remove_post' || pendingAction.type === 'suspend_user'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-orange-500 hover:bg-orange-600'
                }`}
              >
                {pendingAction.type === 'dismiss' && 'Confirm Dismiss'}
                {pendingAction.type === 'remove_post' && 'Remove Post'}
                {pendingAction.type === 'warn_user' && 'Send Warning'}
                {pendingAction.type === 'suspend_user' && 'Suspend User'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =====================================================================
          SIMULATE USER REPORT MODAL
         ===================================================================== */}
      {simReportOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Simulate User Report Submission"
        >
          <form
            onSubmit={handleSimulateUserReport}
            className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-orange-600" />
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  Simulate User Report Submission
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSimReportOpen(false)}
                aria-label="Close simulate report modal"
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Test User App reporting rules: only Enabled report reasons in CMS Display Order are selectable, duplicate reports by the same user are blocked, and posts are never auto-deleted.
              </p>

              <label className="block font-semibold text-slate-700">
                Target Community Post
                <select
                  value={simPostId}
                  onChange={(e) => {
                    setSimPostId(e.target.value);
                    setSimError('');
                  }}
                  className="mt-1 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal bg-white"
                >
                  {posts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} — {p.title} ({p.ownerUsername})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block font-semibold text-slate-700">
                Reporting User
                <select
                  value={simReporterId}
                  onChange={(e) => {
                    setSimReporterId(e.target.value);
                    setSimError('');
                  }}
                  className="mt-1 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal bg-white"
                >
                  {SIMULATED_REPORTERS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.username})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block font-semibold text-slate-700">
                Report Reason (Enabled User App Reasons)
                {enabledReportReasons.length === 0 ? (
                  <div className="mt-1 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-normal">
                    No enabled report reasons available. Enable a reason in the Report Reasons tab first.
                  </div>
                ) : (
                  <select
                    value={simReason}
                    onChange={(e) => {
                      setSimReason(e.target.value);
                      setSimError('');
                    }}
                    className="mt-1 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal bg-white"
                  >
                    {enabledReportReasons.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.displayOrder}. {r.name}
                      </option>
                    ))}
                  </select>
                )}
              </label>

              <label className="block font-semibold text-slate-700">
                Additional Description (Optional)
                <textarea
                  rows={3}
                  value={simDescription}
                  onChange={(e) => setSimDescription(e.target.value)}
                  placeholder="Optional additional context explaining the issue..."
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-normal focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </label>

              {simError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium flex items-start gap-2">
                  <UserX className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{simError}</span>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSimReportOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={enabledReportReasons.length === 0 || !simReason}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
              >
                Submit Mock Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
