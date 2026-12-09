import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Ban,
  Calendar,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  Film,
  Flag,
  History,
  Image as ImageIcon,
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
  FIXED_OTHER_REPORT_REASON,
  MockContentReport,
  MockPostStatus,
  MockReportedPost,
  MockUserAccount,
  ModerationActionType,
  ReportReasonConfig,
  ReportReasonStatus,
  ReportStatus,
  SIMULATED_REPORTERS,
  SimulatedAdminRole,
  derivePostReportStatus,
  useReportPrototype,
} from '../../context/ReportPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { SafeImage } from '../shared/TopGoBrand';
import { PlatformEmptyState, PlatformPagination } from './PlatformUi';

export type FeedModerationSection =
  | 'moderation_dashboard'
  | 'moderation_reports'
  | 'moderation_settings';

interface GroupedReportedPost {
  postId: string;
  post: MockReportedPost;
  owner?: MockUserAccount;
  reports: MockContentReport[];
  reportsCount: number;
  reasonBreakdown: { reason: string; count: number }[];
  latestSubmittedAt: string;
  latestReportDate: string;
  status: ReportStatus;
}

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

// ============================================================================
// Main Module
// ============================================================================

export const PlatformReportManagement: React.FC<{
  subSection: FeedModerationSection;
  onNavigate: (section: string) => void;
}> = ({ subSection, onNavigate }) => {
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
    markPostReportsUnderReview,
    executeModerationAction,
    submitPrototypeReport,
  } = useReportPrototype();

  const superAdmin =
    state.adminAccounts.find((a) => a.id === 'adm_1') ??
    state.adminAccounts.find((a) => a.roleId === 'role_super');
  const activeAdminDisplay = `${superAdmin?.name?.trim() || 'Ram'} (Super Admin)`;

  // Simulated RBAC Visibility Toggle (Business Rule 11)
  const [simulatedRole, setSimulatedRole] = useState<SimulatedAdminRole>('Super Admin');
  const isModerationAuthorized =
    simulatedRole === 'Super Admin' || simulatedRole === 'Content Moderator';

  // Report Management Filters & Pagination
  const [statusFilter, setStatusFilter] = useState<'All' | ReportStatus>('All');
  const [postIdSearch, setPostIdSearch] = useState('');
  const [usernameSearch, setUsernameSearch] = useState('');
  const [reportIdSearch, setReportIdSearch] = useState('');
  const [reasonFilter, setReasonFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  // Report Detail Drawer + Focused Individual Report + View Post Modal
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [focusedReportId, setFocusedReportId] = useState<string | null>(null);
  const [viewPostModalPost, setViewPostModalPost] = useState<MockReportedPost | null>(null);

  // Moderation Action Confirmation Modal
  const [pendingAction, setPendingAction] = useState<{
    type: ModerationActionType;
    report: MockContentReport;
    post: MockReportedPost;
  } | null>(null);
  const [dismissAllOpenForPost, setDismissAllOpenForPost] = useState(true);
  const [actionRemarks, setActionRemarks] = useState('');
  const [actionError, setActionError] = useState('');

  // Simulated User Report Modal
  const [simReportOpen, setSimReportOpen] = useState(false);
  const [simPostId, setSimPostId] = useState(posts[0]?.id ?? 'PST-9041');
  const [simReporterId, setSimReporterId] = useState(SIMULATED_REPORTERS[4].id);
  const [simReason, setSimReason] = useState<string>(
    enabledReportReasons[0]?.nameEn ?? FIXED_OTHER_REPORT_REASON.value
  );
  const [simDescription, setSimDescription] = useState('');
  const [simError, setSimError] = useState('');

  // Create / Edit Report Reason Modal (Report Settings)
  const [reasonModalOpen, setReasonModalOpen] = useState(false);
  const [editingReason, setEditingReason] = useState<ReportReasonConfig | null>(null);
  const [reasonEnInput, setReasonEnInput] = useState('');
  const [reasonKmInput, setReasonKmInput] = useState('');
  const [reasonZhInput, setReasonZhInput] = useState('');
  const [reasonStatusInput, setReasonStatusInput] = useState<ReportReasonStatus>('Enabled');
  const [reasonOrderInput, setReasonOrderInput] = useState<number>(1);
  const [reasonFormError, setReasonFormError] = useState('');

  // Quick lookup maps
  const postById = useMemo(() => new Map(posts.map((p) => [p.id, p])), [posts]);
  const userById = useMemo(() => new Map(mockUsers.map((u) => [u.id, u])), [mockUsers]);

  // Sorted Report Reasons by Display Order
  const sortedReportReasons = useMemo(
    () => [...reportReasons].sort((a, b) => a.displayOrder - b.displayOrder),
    [reportReasons]
  );

  // Reason filter options include configured + fixed "Something else" + historical reasons
  const filterReasonOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of sortedReportReasons) set.add(r.nameEn);
    set.add(FIXED_OTHER_REPORT_REASON.value);
    for (const rep of reports) set.add(rep.reason);
    return Array.from(set);
  }, [sortedReportReasons, reports]);

  // Dashboard Summary Stats (tracks individual report records across statuses)
  const summaryStats = useMemo(() => {
    return {
      total: reports.length,
      pending: reports.filter((r) => r.status === 'Pending').length,
      underReview: reports.filter((r) => r.status === 'Under Review').length,
      resolved: reports.filter((r) => r.status === 'Resolved').length,
      dismissed: reports.filter((r) => r.status === 'Dismissed').length,
    };
  }, [reports]);

  // Group reports by Post ID (Section 5 Grouping Logic & Business Rule 3)
  const groupedPosts = useMemo<GroupedReportedPost[]>(() => {
    const byPost = new Map<string, MockContentReport[]>();
    for (const r of reports) {
      const existing = byPost.get(r.postId);
      if (existing) {
        existing.push(r);
      } else {
        byPost.set(r.postId, [r]);
      }
    }

    const list: GroupedReportedPost[] = [];
    for (const [postId, postReports] of byPost.entries()) {
      const post = postById.get(postId);
      if (!post) continue;

      const sortedReports = [...postReports].sort((a, b) =>
        b.submittedAt.localeCompare(a.submittedAt)
      );
      const reasonCounts = new Map<string, number>();
      for (const rep of sortedReports) {
        reasonCounts.set(rep.reason, (reasonCounts.get(rep.reason) ?? 0) + 1);
      }
      const reasonBreakdown = Array.from(reasonCounts.entries())
        .map(([reason, count]) => ({ reason, count }))
        .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));

      list.push({
        postId,
        post,
        owner: userById.get(post.ownerId),
        reports: sortedReports,
        reportsCount: sortedReports.length,
        reasonBreakdown,
        latestSubmittedAt: sortedReports[0]?.submittedAt ?? post.createdAt,
        latestReportDate: sortedReports[0]?.reportDate ?? '',
        status: derivePostReportStatus(sortedReports),
      });
    }

    return list.sort((a, b) => b.latestSubmittedAt.localeCompare(a.latestSubmittedAt));
  }, [reports, postById, userById]);

  // Filtered Grouped Posts (Report Management)
  const filteredGroupedPosts = useMemo(() => {
    const qPostId = postIdSearch.trim().toLowerCase();
    const qUser = usernameSearch.trim().toLowerCase();
    const qReportId = reportIdSearch.trim().toLowerCase();

    return groupedPosts.filter((group) => {
      if (statusFilter !== 'All' && group.status !== statusFilter) return false;
      if (
        reasonFilter !== 'All' &&
        !group.reports.some((r) => r.reason === reasonFilter)
      ) {
        return false;
      }
      if (dateFilter && !group.reports.some((r) => r.reportDate === dateFilter)) {
        return false;
      }
      if (qPostId && !group.postId.toLowerCase().includes(qPostId)) {
        return false;
      }
      if (
        qReportId &&
        !group.reports.some((r) => r.id.toLowerCase().includes(qReportId))
      ) {
        return false;
      }
      if (qUser) {
        const hayOwner = `${group.post.ownerName} ${group.post.ownerUsername}`.toLowerCase();
        const hayReporters = group.reports
          .map((r) => `${r.reporterName} ${r.reporterUsername}`)
          .join(' ')
          .toLowerCase();
        if (!hayOwner.includes(qUser) && !hayReporters.includes(qUser)) return false;
      }
      return true;
    });
  }, [
    groupedPosts,
    statusFilter,
    reasonFilter,
    dateFilter,
    postIdSearch,
    usernameSearch,
    reportIdSearch,
  ]);

  const hasActiveFilters =
    statusFilter !== 'All' ||
    reasonFilter !== 'All' ||
    Boolean(postIdSearch.trim()) ||
    Boolean(usernameSearch.trim()) ||
    Boolean(reportIdSearch.trim()) ||
    Boolean(dateFilter);

  const clearFilters = () => {
    setStatusFilter('All');
    setPostIdSearch('');
    setUsernameSearch('');
    setReportIdSearch('');
    setReasonFilter('All');
    setDateFilter('');
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(filteredGroupedPosts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedGroupedPosts = filteredGroupedPosts.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  // Selected Grouped Post for Detail Drawer
  const selectedGroup = useMemo(
    () =>
      selectedPostId
        ? groupedPosts.find((g) => g.postId === selectedPostId) ?? null
        : null,
    [groupedPosts, selectedPostId]
  );

  const activeFocusedReport = useMemo(() => {
    if (!selectedGroup) return null;
    if (focusedReportId) {
      const found = selectedGroup.reports.find((r) => r.id === focusedReportId);
      if (found) return found;
    }
    return (
      selectedGroup.reports.find(
        (r) => r.status === 'Pending' || r.status === 'Under Review'
      ) ??
      selectedGroup.reports[0] ??
      null
    );
  }, [selectedGroup, focusedReportId]);

  const relatedActionHistory = useMemo(() => {
    if (!selectedGroup) return [];
    return actionHistory.filter((h) => h.postId === selectedGroup.postId);
  }, [actionHistory, selectedGroup]);

  const openPostDetailDrawer = (postId: string, initialReportId?: string) => {
    setSelectedPostId(postId);
    setFocusedReportId(initialReportId ?? null);
  };

  // --------------------------------------------------------------------------
  // Action Handlers
  // --------------------------------------------------------------------------

  const openActionModal = (
    type: ModerationActionType,
    report: MockContentReport,
    post: MockReportedPost
  ) => {
    if (!isModerationAuthorized) return;
    setPendingAction({ type, report, post });
    setDismissAllOpenForPost(true);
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
      applyToAllOpenForPost:
        pendingAction.type === 'dismiss' ? dismissAllOpenForPost : true,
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
    setSimReason(enabledReportReasons[0]?.nameEn ?? FIXED_OTHER_REPORT_REASON.value);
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
    setStatusFilter('All');
    setPage(1);
    openPostDetailDrawer(targetPost.id, res.report?.id);
  };

  // Report Settings Modal Handlers
  const openCreateReasonModal = () => {
    if (!isModerationAuthorized) return;
    setEditingReason(null);
    setReasonEnInput('');
    setReasonKmInput('');
    setReasonZhInput('');
    setReasonStatusInput('Enabled');
    setReasonOrderInput(sortedReportReasons.length + 1);
    setReasonFormError('');
    setReasonModalOpen(true);
  };

  const openEditReasonModal = (reason: ReportReasonConfig) => {
    if (!isModerationAuthorized) return;
    setEditingReason(reason);
    setReasonEnInput(reason.nameEn);
    setReasonKmInput(reason.nameKm);
    setReasonZhInput(reason.nameZh);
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
          nameEn: reasonEnInput,
          nameKm: reasonKmInput,
          nameZh: reasonZhInput,
          status: reasonStatusInput,
          displayOrder: reasonOrderInput,
          adminName: activeAdminDisplay,
        })
      : createReportReason({
          nameEn: reasonEnInput,
          nameKm: reasonKmInput,
          nameZh: reasonZhInput,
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

  const pageMeta: Record<
    FeedModerationSection,
    { title: string; subtitle: string }
  > = {
    moderation_dashboard: {
      title: 'Moderation Dashboard',
      subtitle:
        'Overview of community feed reports, active investigations, and recent reported posts',
    },
    moderation_reports: {
      title: 'Report Management',
      subtitle:
        'Grouped reported posts with multi-user report breakdowns, investigation details, and moderation actions',
    },
    moderation_settings: {
      title: 'Report Settings',
      subtitle:
        'Configure localized User App report reasons, active statuses, and display ordering',
    },
  };

  const statusTabs: { id: 'All' | ReportStatus; label: string; count: number }[] = [
    { id: 'All', label: 'All Posts', count: groupedPosts.length },
    {
      id: 'Pending',
      label: 'Pending',
      count: groupedPosts.filter((g) => g.status === 'Pending').length,
    },
    {
      id: 'Under Review',
      label: 'Under Review',
      count: groupedPosts.filter((g) => g.status === 'Under Review').length,
    },
    {
      id: 'Resolved',
      label: 'Resolved',
      count: groupedPosts.filter((g) => g.status === 'Resolved').length,
    },
    {
      id: 'Dismissed',
      label: 'Dismissed',
      count: groupedPosts.filter((g) => g.status === 'Dismissed').length,
    },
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
            {pageMeta[subSection].title}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {pageMeta[subSection].subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Simulated Role Selector (Business Rule 11) */}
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

          {subSection === 'moderation_settings' ? (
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
            Viewing as <strong>{simulatedRole}</strong> (simulated read-only permission).
            Moderation and report settings actions are hidden until an authorized role is selected.
          </span>
        </div>
      )}

      {/* =====================================================================
          PAGE 1: MODERATION DASHBOARD (Section 4)
         ===================================================================== */}
      {subSection === 'moderation_dashboard' && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {(
              [
                {
                  label: 'Total Reports',
                  value: summaryStats.total,
                  sub: 'Individual report submissions',
                  accent: 'text-slate-900',
                  filterTarget: 'All' as const,
                },
                {
                  label: 'Pending',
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
                  sub: 'No violation found',
                  accent: 'text-slate-600',
                  filterTarget: 'Dismissed' as const,
                },
              ] as const
            ).map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={() => {
                  setStatusFilter(card.filterTarget);
                  setPage(1);
                  onNavigate('moderation_reports');
                }}
                className="bg-white rounded-xl border border-slate-200 hover:border-orange-400 p-4 text-left transition-colors cursor-pointer"
              >
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p
                  className={`font-display font-bold text-2xl mt-1 tabular-nums ${card.accent}`}
                >
                  {card.value}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">{card.sub}</p>
              </button>
            ))}
          </div>

          {/* Recent Reports Table (Section 4) */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  Recent Reports
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Latest reported community posts grouped by Post ID. Reported posts remain live until reviewed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('All');
                  onNavigate('moderation_reports');
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-orange-500 hover:text-orange-700 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Open Full Report Queue
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Post Preview</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Post Owner</th>
                    <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                      Report Count
                    </th>
                    <th className="px-4 py-3 font-semibold">Report Reason</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">
                      Latest Report Time
                    </th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {groupedPosts.slice(0, 6).map((group) => (
                    <tr
                      key={group.postId}
                      onClick={() => openPostDetailDrawer(group.postId)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 min-w-[230px] max-w-xs">
                        <div className="flex items-center gap-2.5">
                          <div className="w-11 h-9 rounded-md overflow-hidden bg-slate-100 border border-slate-200 relative shrink-0">
                            <SafeImage
                              src={group.post.mediaUrl}
                              alt={group.post.title}
                              className="w-full h-full object-cover"
                            />
                            {group.post.mediaType === 'video' && (
                              <span className="absolute inset-0 bg-slate-900/35 flex items-center justify-center">
                                <Play className="w-3 h-3 text-white fill-white" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {group.post.title}
                            </p>
                            <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                              {group.postId}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-semibold text-slate-900">
                          {group.post.ownerName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {group.post.ownerUsername} · <AccountStatusText user={group.owner} />
                        </p>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {group.reportsCount}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="space-y-0.5">
                          {group.reasonBreakdown.map((item) => (
                            <p key={item.reason} className="text-slate-700 whitespace-nowrap">
                              <span className="font-medium">{item.reason}:</span>{' '}
                              <span className="font-mono font-semibold tabular-nums">
                                {item.count}
                              </span>
                            </p>
                          ))}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 tabular-nums">
                        {group.latestSubmittedAt}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <ReportStatusBadge status={group.status} />
                      </td>

                      <td
                        className="px-4 py-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openPostDetailDrawer(group.postId)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-orange-500 hover:text-orange-700 bg-white text-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Detail</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          PAGE 2: REPORT MANAGEMENT (Section 5 — Grouped by Post ID)
         ===================================================================== */}
      {subSection === 'moderation_reports' && (
        <div className="space-y-5">
          {/* Status Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Grouped post moderation status tabs"
              className="inline-flex flex-wrap gap-1 p-1 bg-slate-200/80 rounded-lg"
            >
              {statusTabs.map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setStatusFilter(tab.id);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-500 tabular-nums">
              Showing {groupedPosts.length} reported posts ({reports.length} individual reports)
            </p>
          </div>

          {/* Filters Panel (Section 5: Post ID, Username, Report ID, Status, Reason, Date, Clear) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Search by Post ID */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={postIdSearch}
                  onChange={(e) => {
                    setPostIdSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by Post ID..."
                  aria-label="Search by Post ID"
                  className="w-full h-9 pl-8 pr-3 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Search by Username */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={usernameSearch}
                  onChange={(e) => {
                    setUsernameSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by Username..."
                  aria-label="Search by Username"
                  className="w-full h-9 pl-8 pr-3 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Search by Report ID */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={reportIdSearch}
                  onChange={(e) => {
                    setReportIdSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by Report ID..."
                  aria-label="Search by Report ID"
                  className="w-full h-9 pl-8 pr-3 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Filter by Status */}
              <select
                aria-label="Filter by Status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'All' | ReportStatus);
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

              {/* Filter by Report Reason */}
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

              {/* Filter by Date */}
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  aria-label="Filter by Date"
                  value={dateFilter}
                  onChange={(e) => {
                    setDateFilter(e.target.value);
                    setPage(1);
                  }}
                  className="w-full h-9 pl-8 pr-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Clear Filters */}
              <div className="flex items-center">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-9 px-3.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear Filters</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Grouped Posts Table (Exact 8 Columns from Section 5) */}
          {filteredGroupedPosts.length === 0 ? (
            <PlatformEmptyState
              title="No reported posts match the selected filters"
              description="Try clearing your search inputs, status filter, report reason filter, or date filter."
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
                      <th className="px-4 py-3 font-semibold">Post Preview</th>
                      <th className="px-4 py-3 font-semibold whitespace-nowrap">Post ID</th>
                      <th className="px-4 py-3 font-semibold whitespace-nowrap">Post Owner</th>
                      <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                        Reports Count
                      </th>
                      <th className="px-4 py-3 font-semibold">Report Reasons</th>
                      <th className="px-4 py-3 font-semibold whitespace-nowrap">
                        Latest Report Time
                      </th>
                      <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                      <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedGroupedPosts.map((group) => {
                      const isRowSelected = selectedPostId === group.postId;
                      return (
                        <tr
                          key={group.postId}
                          onClick={() => openPostDetailDrawer(group.postId)}
                          className={`transition-colors cursor-pointer ${
                            isRowSelected ? 'bg-orange-50/50' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="px-4 py-3 min-w-[230px] max-w-xs">
                            <div className="flex items-center gap-2.5">
                              <div className="w-12 h-9 rounded-md overflow-hidden bg-slate-100 border border-slate-200 relative shrink-0">
                                <SafeImage
                                  src={group.post.mediaUrl}
                                  alt={group.post.title}
                                  className={`w-full h-full object-cover ${
                                    group.post.status === 'Removed'
                                      ? 'opacity-45 grayscale'
                                      : ''
                                  }`}
                                />
                                {group.post.mediaType === 'video' && (
                                  <span className="absolute inset-0 bg-slate-900/35 flex items-center justify-center">
                                    <Play className="w-3 h-3 text-white fill-white" />
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate">
                                  {group.post.title}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {group.post.mediaType === 'video' ? 'Video' : 'Photo'} ·{' '}
                                  <span
                                    className={
                                      group.post.status === 'Removed'
                                        ? 'text-rose-600 font-semibold'
                                        : ''
                                    }
                                  >
                                    {group.post.status}
                                  </span>
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                            {group.postId}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="font-semibold text-slate-900">
                              {group.post.ownerName}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {group.post.ownerUsername} ·{' '}
                              <AccountStatusText user={group.owner} />
                            </p>
                          </td>

                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <span className="font-mono font-bold text-slate-900 tabular-nums">
                              {group.reportsCount}
                            </span>
                          </td>

                          <td className="px-4 py-3 min-w-[190px]">
                            <div className="space-y-0.5">
                              {group.reasonBreakdown.map((item) => (
                                <p
                                  key={item.reason}
                                  className="text-slate-700 whitespace-nowrap"
                                >
                                  <span>{item.reason}:</span>{' '}
                                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                    {item.count}
                                  </span>
                                </p>
                              ))}
                            </div>
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 tabular-nums">
                            {group.latestSubmittedAt}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <ReportStatusBadge status={group.status} />
                          </td>

                          <td
                            className="px-4 py-3 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => openPostDetailDrawer(group.postId)}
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
                total={filteredGroupedPosts.length}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          PAGE 3: REPORT SETTINGS (Section 8)
         ===================================================================== */}
      {subSection === 'moderation_settings' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                User App Report Reasons
              </h2>
              <p className="text-xs text-slate-500">
                Only Enabled reasons appear in the User App in Display Order.{' '}
                <strong>"{FIXED_OTHER_REPORT_REASON.value}"</strong> remains available as a fixed User App option, and historical reports keep their original submitted reason.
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

          {/* Report Reasons Table (Section 8 exact columns) */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Report Reason</th>
                    <th className="px-4 py-3 font-semibold">English Name</th>
                    <th className="px-4 py-3 font-semibold">Khmer Name</th>
                    <th className="px-4 py-3 font-semibold">Chinese Name</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Display Order</th>
                    <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                      Action
                    </th>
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
                            <span className="font-semibold text-slate-900">
                              {reason.nameEn}
                            </span>
                            {reason.isDefault && (
                              <span className="text-[11px] font-medium text-slate-400">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                            Updated {reason.updatedDate} · {reason.updatedBy}
                          </p>
                        </td>

                        <td className="px-4 py-3 text-slate-800 font-medium">
                          {reason.nameEn}
                        </td>

                        <td className="px-4 py-3 text-slate-700">{reason.nameKm}</td>

                        <td className="px-4 py-3 text-slate-700">{reason.nameZh}</td>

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
                                    reorderReportReason(
                                      reason.id,
                                      'up',
                                      activeAdminDisplay
                                    )
                                  }
                                  aria-label={`Move ${reason.nameEn} up`}
                                  title="Move up"
                                  className="p-1 rounded-md border border-slate-200 bg-white hover:border-orange-500 hover:text-orange-600 text-slate-600 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isLast}
                                  onClick={() =>
                                    reorderReportReason(
                                      reason.id,
                                      'down',
                                      activeAdminDisplay
                                    )
                                  }
                                  aria-label={`Move ${reason.nameEn} down`}
                                  title="Move down"
                                  className="p-1 rounded-md border border-slate-200 bg-white hover:border-orange-500 hover:text-orange-600 text-slate-600 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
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

          {/* Live User App Preview */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-xs">
                  User App Report Form Preview (Live Sequence)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Displays Enabled CMS reasons in Display Order plus the fixed "{FIXED_OTHER_REPORT_REASON.value}" User App option.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                {enabledReportReasons.length + 1} visible options
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {enabledReportReasons.map((r, i) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 flex items-center gap-2.5 text-xs"
                >
                  <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{r.nameEn}</p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {r.nameZh} · {r.nameKm}
                    </p>
                  </div>
                </div>
              ))}
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/40 px-3 py-2 flex items-center gap-2.5 text-xs">
                <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                  {enabledReportReasons.length + 1}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-700 truncate">
                    {FIXED_OTHER_REPORT_REASON.value}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">Fixed User App option</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          REPORT DETAIL RIGHT-SIDE DRAWER (Section 6 — A, B, C, D)
         ===================================================================== */}
      {selectedGroup && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Report Detail ${selectedGroup.postId}`}
        >
          <div className="flex-1" onClick={() => setSelectedPostId(null)} />
          <div className="bg-white w-full max-w-2xl h-full flex flex-col shadow-2xl border-l border-slate-200">
            {/* Drawer Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="font-display font-bold text-slate-900 text-base font-mono tabular-nums">
                    {selectedGroup.postId}
                  </h2>
                  <ReportStatusBadge status={selectedGroup.status} />
                  <PostStatusBadge status={selectedGroup.post.status} />
                </div>
                <p className="text-xs text-slate-500 mt-0.5 truncate tabular-nums">
                  {selectedGroup.reportsCount} report
                  {selectedGroup.reportsCount === 1 ? '' : 's'} · Latest submitted{' '}
                  {selectedGroup.latestSubmittedAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPostId(null)}
                aria-label="Close report detail drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              {/* Section A: Reported Post Information */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    A. Reported Post Information
                  </h3>
                  <button
                    type="button"
                    onClick={() => setViewPostModalPost(selectedGroup.post)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-orange-500 hover:text-orange-700 bg-white text-slate-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Post</span>
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                  <div className="aspect-[16/9] bg-slate-900 relative overflow-hidden">
                    <SafeImage
                      src={selectedGroup.post.mediaUrl}
                      alt={selectedGroup.post.title}
                      className={`w-full h-full object-cover ${
                        selectedGroup.post.status === 'Removed'
                          ? 'opacity-45 grayscale'
                          : ''
                      }`}
                    />
                    {selectedGroup.post.mediaType === 'video' && (
                      <div className="absolute inset-0 bg-slate-900/35 flex flex-col items-center justify-center gap-2 text-white">
                        <div className="w-12 h-12 rounded-full bg-white/25 backdrop-blur-xs border border-white/40 flex items-center justify-center">
                          <Play className="w-5 h-5 fill-white text-white ml-0.5" />
                        </div>
                        <span className="text-[11px] font-semibold bg-slate-950/75 px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 tabular-nums">
                          <Film className="w-3.5 h-3.5" />
                          Video Post · {selectedGroup.post.videoDuration ?? '0:30'}
                        </span>
                      </div>
                    )}
                    {selectedGroup.post.mediaType === 'image' && (
                      <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-950/70 text-white text-[11px] font-medium inline-flex items-center gap-1">
                        <ImageIcon className="w-3 h-3" />
                        Post Image
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      <p className="font-display font-bold text-sm text-slate-900">
                        {selectedGroup.post.title}
                      </p>
                      <p className="text-slate-700 leading-relaxed mt-1">
                        {selectedGroup.post.description}
                      </p>
                    </div>

                    {selectedGroup.post.status === 'Removed' &&
                      selectedGroup.post.removedReason && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                          <strong>Post Removal Reason:</strong>{' '}
                          {selectedGroup.post.removedReason}
                        </div>
                      )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium">Post ID</p>
                        <p className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                          {selectedGroup.post.id}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium">
                          Published Date
                        </p>
                        <p className="font-medium text-slate-800 mt-0.5 tabular-nums">
                          {selectedGroup.post.createdAt}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium">
                          Post Owner / Username
                        </p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                          {selectedGroup.post.ownerName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {selectedGroup.post.ownerUsername}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium">
                          Post Status / Account
                        </p>
                        <div className="mt-1 flex flex-col gap-1 items-start">
                          <PostStatusBadge status={selectedGroup.post.status} />
                          <AccountStatusText user={selectedGroup.owner} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section B: Report Information (All Individual Reports for Post) */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    B. Report Information
                  </h3>
                  <span className="text-xs font-semibold text-slate-700 tabular-nums">
                    Total Reports for Post: {selectedGroup.reportsCount}
                  </span>
                </div>

                {/* Reason Breakdown Summary */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 flex flex-wrap items-center gap-3">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Reason Breakdown:
                  </span>
                  {selectedGroup.reasonBreakdown.map((item) => (
                    <span
                      key={item.reason}
                      className="text-xs font-medium text-slate-800 bg-white border border-slate-200 px-2.5 py-1 rounded-md tabular-nums"
                    >
                      {item.reason}: <strong>{item.count}</strong>
                    </span>
                  ))}
                </div>

                {/* Individual Report Records (Business Rule 4 & 8) */}
                <div className="space-y-2.5">
                  {selectedGroup.reports.map((rep) => {
                    const isFocused = activeFocusedReport?.id === rep.id;
                    return (
                      <div
                        key={rep.id}
                        onClick={() => setFocusedReportId(rep.id)}
                        className={`rounded-xl border p-4 space-y-2.5 transition-colors cursor-pointer ${
                          isFocused
                            ? 'border-orange-400 bg-orange-50/35'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-slate-900 tabular-nums">
                              {rep.id}
                            </span>
                            <ReportStatusBadge status={rep.status} />
                          </div>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {rep.submittedAt}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <p className="text-[11px] text-slate-500">Reporter Name</p>
                            <p className="font-semibold text-slate-900">
                              {rep.reporterName}{' '}
                              <span className="font-normal text-slate-500">
                                ({rep.reporterUsername})
                              </span>
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Report Reason</p>
                            <p className="font-semibold text-slate-900">{rep.reason}</p>
                          </div>
                        </div>

                        {rep.additionalDescription && (
                          <div className="pt-2 border-t border-slate-100">
                            <p className="text-[11px] text-slate-500 mb-1">
                              Additional Description
                            </p>
                            <p className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 leading-relaxed">
                              {rep.additionalDescription}
                            </p>
                          </div>
                        )}

                        {isModerationAuthorized && (
                          <div
                            className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-[11px] text-slate-400">
                              Report Status Control
                            </span>
                            <select
                              aria-label={`Change status for ${rep.id}`}
                              value={rep.status}
                              onChange={(e) =>
                                updateReportStatus(
                                  rep.id,
                                  e.target.value as ReportStatus,
                                  activeAdminDisplay
                                )
                              }
                              className="h-7 px-2 rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Under Review">Under Review</option>
                              <option value="Resolved">Resolved</option>
                              <option value="Dismissed">Dismissed</option>
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Section C: Admin Actions */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    C. Admin Actions
                  </h3>
                  {isModerationAuthorized &&
                    selectedGroup.reports.some((r) => r.status === 'Pending') && (
                      <button
                        type="button"
                        onClick={() =>
                          markPostReportsUnderReview(
                            selectedGroup.postId,
                            activeAdminDisplay
                          )
                        }
                        className="px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-semibold cursor-pointer"
                      >
                        Move Pending Reports to Under Review
                      </button>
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
                  activeFocusedReport && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={
                          selectedGroup.reports.every((r) => r.status === 'Dismissed')
                        }
                        onClick={() =>
                          openActionModal(
                            'dismiss',
                            activeFocusedReport,
                            selectedGroup.post
                          )
                        }
                        className="p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed text-left flex items-start gap-2.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-slate-900">1. Dismiss Report</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            No violation found · requires remarks
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={selectedGroup.post.status === 'Removed'}
                        onClick={() =>
                          openActionModal(
                            'remove_post',
                            activeFocusedReport,
                            selectedGroup.post
                          )
                        }
                        className="p-3 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-50 disabled:opacity-45 disabled:cursor-not-allowed text-left flex items-start gap-2.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-rose-800">
                            {selectedGroup.post.status === 'Removed'
                              ? '2. Post Already Removed'
                              : '2. Remove Post'}
                          </p>
                          <p className="text-[11px] text-rose-700/80 mt-0.5">
                            Set post Removed & resolve reports
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openActionModal(
                            'warn_user',
                            activeFocusedReport,
                            selectedGroup.post
                          )
                        }
                        className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-50 text-left flex items-start gap-2.5 cursor-pointer"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-amber-900">3. Warn User</p>
                          <p className="text-[11px] text-amber-800/80 mt-0.5">
                            Issue warning to {selectedGroup.post.ownerUsername}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={selectedGroup.owner?.status === 'Suspended'}
                        onClick={() =>
                          openActionModal(
                            'suspend_user',
                            activeFocusedReport,
                            selectedGroup.post
                          )
                        }
                        className="p-3 rounded-xl border border-slate-300 bg-slate-900 hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed text-left flex items-start gap-2.5 text-white cursor-pointer"
                      >
                        <Ban className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold">
                            {selectedGroup.owner?.status === 'Suspended'
                              ? '4. User Already Suspended'
                              : '4. Suspend User'}
                          </p>
                          <p className="text-[11px] text-slate-300 mt-0.5">
                            Simulate account suspension
                          </p>
                        </div>
                      </button>
                    </div>
                  )
                )}
              </section>

              {/* Section D: Action History */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
                    <History className="w-4 h-4 text-orange-600" />
                    <span>D. Action History ({relatedActionHistory.length})</span>
                  </h3>
                </div>

                {relatedActionHistory.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-slate-500">
                    No moderation actions recorded for this post yet.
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
          VIEW POST MODAL (Business Rule 10: No Reporter Identity Exposed)
         ===================================================================== */}
      {viewPostModalPost && (
        <div
          className="fixed inset-0 z-[65] bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`View Post ${viewPostModalPost.id}`}
        >
          <div className="bg-white rounded-xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs text-slate-900">
                  {viewPostModalPost.id}
                </span>
                <PostStatusBadge status={viewPostModalPost.status} />
              </div>
              <button
                type="button"
                onClick={() => setViewPostModalPost(null)}
                aria-label="Close post preview"
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-[16/10] bg-slate-900 relative overflow-hidden">
              <SafeImage
                src={viewPostModalPost.mediaUrl}
                alt={viewPostModalPost.title}
                className={`w-full h-full object-cover ${
                  viewPostModalPost.status === 'Removed' ? 'opacity-45 grayscale' : ''
                }`}
              />
              {viewPostModalPost.mediaType === 'video' && (
                <div className="absolute inset-0 bg-slate-900/35 flex flex-col items-center justify-center gap-2 text-white">
                  <div className="w-12 h-12 rounded-full bg-white/25 border border-white/40 flex items-center justify-center">
                    <Play className="w-5 h-5 fill-white text-white ml-0.5" />
                  </div>
                  <span className="text-xs font-semibold bg-slate-950/75 px-2.5 py-1 rounded-md">
                    Simulated Video Playback ({viewPostModalPost.videoDuration ?? '0:30'})
                  </span>
                </div>
              )}
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  Published by <strong className="text-slate-900">{viewPostModalPost.ownerName}</strong>{' '}
                  ({viewPostModalPost.ownerUsername})
                </span>
                <span className="font-mono tabular-nums">{viewPostModalPost.createdAt}</span>
              </div>
              <h4 className="font-display font-bold text-sm text-slate-900">
                {viewPostModalPost.title}
              </h4>
              <p className="text-slate-700 leading-relaxed">
                {viewPostModalPost.description}
              </p>
              {viewPostModalPost.status === 'Removed' && viewPostModalPost.removedReason && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                  <strong>Removed for policy violation:</strong>{' '}
                  {viewPostModalPost.removedReason}
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setViewPostModalPost(null)}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Close Post View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          CREATE / EDIT REPORT REASON MODAL (Multilingual Report Settings)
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

            <div className="p-5 space-y-3.5 text-xs">
              <label className="block font-semibold text-slate-700">
                English Name *
                <input
                  type="text"
                  required
                  value={reasonEnInput}
                  onChange={(e) => {
                    setReasonEnInput(e.target.value);
                    setReasonFormError('');
                  }}
                  placeholder="e.g. Copyright or IP infringement"
                  className="mt-1 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </label>

              <label className="block font-semibold text-slate-700">
                Khmer Name
                <input
                  type="text"
                  value={reasonKmInput}
                  onChange={(e) => setReasonKmInput(e.target.value)}
                  placeholder="Khmer translation displayed in User App"
                  className="mt-1 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </label>

              <label className="block font-semibold text-slate-700">
                Chinese Name
                <input
                  type="text"
                  value={reasonZhInput}
                  onChange={(e) => setReasonZhInput(e.target.value)}
                  placeholder="Chinese translation displayed in User App"
                  className="mt-1 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal focus:outline-none focus:ring-2 focus:ring-orange-500"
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
                    className="mt-1 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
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
                    className="mt-1 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </label>
              </div>

              {editingReason && (
                <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-2.5 leading-relaxed">
                  Existing historical reports submitted as{' '}
                  <strong>"{editingReason.nameEn}"</strong> will retain their original submitted reason.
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
                  `Mark report(s) for ${pendingAction.post.id} as Dismissed? The post remains published and all report records stay preserved in history.`}
                {pendingAction.type === 'remove_post' &&
                  `Set post ${pendingAction.post.id} status to Removed and resolve related reports? Existing report records remain intact for audit history.`}
                {pendingAction.type === 'warn_user' &&
                  `Issue a formal moderation warning to ${pendingAction.post.ownerName} (${pendingAction.post.ownerUsername}) and record this action in history?`}
                {pendingAction.type === 'suspend_user' &&
                  `Simulate suspending ${pendingAction.post.ownerName}'s account (${pendingAction.post.ownerUsername}) and resolve open reports for ${pendingAction.post.id}?`}
              </p>

              {pendingAction.type === 'dismiss' &&
                (selectedGroup?.reports.filter(
                  (r) => r.status === 'Pending' || r.status === 'Under Review'
                ).length ?? 0) > 1 && (
                  <label className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dismissAllOpenForPost}
                      onChange={(e) => setDismissAllOpenForPost(e.target.checked)}
                      className="accent-orange-500"
                    />
                    <span>
                      Dismiss all open reports on {pendingAction.post.id} (
                      {
                        selectedGroup?.reports.filter(
                          (r) => r.status === 'Pending' || r.status === 'Under Review'
                        ).length
                      }
                      )
                    </span>
                  </label>
                )}

              <label className="block font-semibold text-slate-700">
                {pendingAction.type === 'dismiss' && 'Admin Remarks *'}
                {pendingAction.type === 'remove_post' && 'Removal Reason *'}
                {pendingAction.type === 'warn_user' && 'Warning Remarks *'}
                {pendingAction.type === 'suspend_user' && 'Suspension Reason *'}
                <textarea
                  rows={3}
                  required
                  value={actionRemarks}
                  onChange={(e) => {
                    setActionRemarks(e.target.value);
                    setActionError('');
                  }}
                  placeholder={
                    pendingAction.type === 'dismiss'
                      ? 'Explain why no policy violation was found...'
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
                  pendingAction.type === 'remove_post' ||
                  pendingAction.type === 'suspend_user'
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
                Test User App reporting rules: multiple users can report the same post, duplicate reports by the same user are blocked, and posts are grouped by Post ID without auto-deletion.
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
                Report Reason (Enabled Reasons + Fixed Option)
                <select
                  value={simReason}
                  onChange={(e) => {
                    setSimReason(e.target.value);
                    setSimError('');
                  }}
                  className="mt-1 w-full h-9 px-3 border border-slate-300 rounded-lg text-xs font-normal bg-white"
                >
                  {enabledReportReasons.map((r) => (
                    <option key={r.id} value={r.nameEn}>
                      {r.displayOrder}. {r.nameEn}
                    </option>
                  ))}
                  <option value={FIXED_OTHER_REPORT_REASON.value}>
                    {enabledReportReasons.length + 1}. {FIXED_OTHER_REPORT_REASON.value} (Fixed)
                  </option>
                </select>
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
                disabled={!simReason}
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
