import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { IMG } from '../data/seed';
import { useTopGo } from './TopGoContext';

// ============================================================================
// Types (UI Prototype Only — In-Memory React State)
// ============================================================================

export type ReportReasonStatus = 'Enabled' | 'Disabled';

export interface ReportReasonConfig {
  id: string;
  name: string;
  status: ReportReasonStatus;
  displayOrder: number;
  updatedBy: string;
  updatedDate: string;
  isDefault?: boolean;
}

export type ReportStatus = 'Pending' | 'Under Review' | 'Resolved' | 'Dismissed';

export type MockPostStatus = 'Published' | 'Under Review' | 'Removed';

export type MockUserAccountStatus = 'Active' | 'Warned' | 'Suspended';

export type SimulatedAdminRole = 'Super Admin' | 'Content Moderator' | 'Finance Viewer';

export interface MockReportedPost {
  id: string;
  title: string;
  description: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  videoDuration?: string;
  createdAt: string;
  ownerId: string;
  ownerName: string;
  ownerUsername: string;
  status: MockPostStatus;
  removedReason?: string;
}

export interface MockUserAccount {
  id: string;
  name: string;
  username: string;
  status: MockUserAccountStatus;
  warningsCount: number;
  lastWarningNote?: string;
  suspendedReason?: string;
}

export interface ReportActionHistoryItem {
  id: string;
  reportId: string;
  postId: string;
  adminName: string;
  actionTaken: string;
  remarks: string;
  actionDateTime: string;
  previousStatus: ReportStatus;
  newStatus: ReportStatus;
}

export interface MockContentReport {
  id: string;
  postId: string;
  reporterId: string;
  reporterName: string;
  reporterUsername: string;
  reason: string;
  additionalDescription?: string;
  reportDate: string;
  submittedAt: string;
  status: ReportStatus;
}

export type ModerationActionType = 'dismiss' | 'remove_post' | 'warn_user' | 'suspend_user';

// ============================================================================
// Initial Seed Data
// ============================================================================

export const INITIAL_REPORT_REASONS: ReportReasonConfig[] = [
  {
    id: 'rr_spam',
    name: 'Spam or ads',
    status: 'Enabled',
    displayOrder: 1,
    updatedBy: 'Ram (Super Admin)',
    updatedDate: '2026-12-01',
    isDefault: true,
  },
  {
    id: 'rr_misleading',
    name: 'False or misleading',
    status: 'Enabled',
    displayOrder: 2,
    updatedBy: 'Ram (Super Admin)',
    updatedDate: '2026-12-01',
    isDefault: true,
  },
  {
    id: 'rr_inappropriate',
    name: 'Inappropriate content',
    status: 'Enabled',
    displayOrder: 3,
    updatedBy: 'Ram (Super Admin)',
    updatedDate: '2026-12-01',
    isDefault: true,
  },
  {
    id: 'rr_harassment',
    name: 'Harassment or bullying',
    status: 'Enabled',
    displayOrder: 4,
    updatedBy: 'Ram (Super Admin)',
    updatedDate: '2026-12-01',
    isDefault: true,
  },
];

export const SIMULATED_REPORTERS = [
  { id: 'u_dara', name: 'Dara Sok', username: '@dara_sok' },
  { id: 'u_lin', name: 'Mei Lin Chen', username: '@meilin_c' },
  { id: 'u_sophea', name: 'Sophea Meas', username: '@sophea_m' },
  { id: 'u_alex', name: 'Alex Mercer', username: '@alex_sr' },
  { id: 'u_kanha', name: 'Kanha Sokha', username: '@kanha_pp' },
];

const INITIAL_MOCK_USERS: MockUserAccount[] = [
  {
    id: 'mu_sothea',
    name: 'Sothea Khun',
    username: '@sothea_k',
    status: 'Active',
    warningsCount: 0,
  },
  {
    id: 'mu_vannak',
    name: 'Vannak Seng',
    username: '@vannak_food',
    status: 'Active',
    warningsCount: 0,
  },
  {
    id: 'mu_nary',
    name: 'Nary Chea',
    username: '@nary_vlogs',
    status: 'Active',
    warningsCount: 0,
  },
  {
    id: 'mu_bopha',
    name: 'Bopha Lim',
    username: '@bopha_travel',
    status: 'Active',
    warningsCount: 0,
  },
  {
    id: 'mu_jason',
    name: 'Jason Tan',
    username: '@jason_pp',
    status: 'Warned',
    warningsCount: 1,
    lastWarningNote: 'Attempted off-platform cash resale in community feed.',
  },
  {
    id: 'mu_kosal',
    name: 'Kosal Pich',
    username: '@kosal_deals',
    status: 'Active',
    warningsCount: 0,
  },
  {
    id: 'mu_ratha',
    name: 'Ratha Noun',
    username: '@ratha_cafe',
    status: 'Active',
    warningsCount: 0,
  },
];

const INITIAL_MOCK_POSTS: MockReportedPost[] = [
  {
    id: 'PST-9041',
    title: 'Claim Free $500 Bonus Link — Limited Time',
    description:
      'FREE $500 CRYPTO & COFFEE AIRDROP!! Click topgo-claim-bonus.biz now and enter your wallet details before midnight!!',
    mediaType: 'image',
    mediaUrl: IMG.roastery,
    createdAt: '2026-12-04 09:12',
    ownerId: 'mu_sothea',
    ownerName: 'Sothea Khun',
    ownerUsername: '@sothea_k',
    status: 'Published',
  },
  {
    id: 'PST-9038',
    title: 'Malis Norodom Closing Notice — 90% Off Everything',
    description:
      'Heard Malis Restaurant is closing permanently tomorrow and doing 90% off walk-in dinner tonight. Hurry down before 7pm!',
    mediaType: 'image',
    mediaUrl: IMG.malis,
    createdAt: '2026-12-03 18:40',
    ownerId: 'mu_vannak',
    ownerName: 'Vannak Seng',
    ownerUsername: '@vannak_food',
    status: 'Under Review',
  },
  {
    id: 'PST-9034',
    title: 'Heated Argument at Bassac Lane Terrace',
    description:
      'Recorded the server and another table arguing loudly near Bassac Lane. Sharing their faces here so everyone knows who caused it.',
    mediaType: 'video',
    mediaUrl: IMG.bannerDining,
    videoDuration: '0:38',
    createdAt: '2026-12-03 14:25',
    ownerId: 'mu_nary',
    ownerName: 'Nary Chea',
    ownerUsername: '@nary_vlogs',
    status: 'Published',
  },
  {
    id: 'PST-9029',
    title: 'Sunday Herbal Compress at Bodia Spa',
    description:
      'Spent 60 minutes at Bodia Spa Daun Penh after walking Riverside. Calm atmosphere, warm ginger tea, and polite therapists.',
    mediaType: 'image',
    mediaUrl: IMG.spa,
    createdAt: '2026-12-02 15:10',
    ownerId: 'mu_bopha',
    ownerName: 'Bopha Lim',
    ownerUsername: '@bopha_travel',
    status: 'Published',
  },
  {
    id: 'PST-9022',
    title: 'Unofficial Hotel Room Key Resale Tonight',
    description:
      'Selling my hotel stay + Skybar pass tonight for cash only. Message me directly on Telegram @jason_cashdeals — no TopGo app booking needed.',
    mediaType: 'image',
    mediaUrl: IMG.hotel,
    createdAt: '2026-12-01 11:05',
    ownerId: 'mu_jason',
    ownerName: 'Jason Tan',
    ownerUsername: '@jason_pp',
    status: 'Removed',
    removedReason: 'Off-platform cash solicitation and unauthorized booking resale.',
  },
  {
    id: 'PST-9017',
    title: 'Bulk Cosmetic Wholesale — DM for Catalog',
    description:
      'Direct wholesale lot available outside Mekong Market gate B. DM for price sheet and Telegram channel link.',
    mediaType: 'video',
    mediaUrl: IMG.mall,
    videoDuration: '0:24',
    createdAt: '2026-12-04 10:05',
    ownerId: 'mu_kosal',
    ownerName: 'Kosal Pich',
    ownerUsername: '@kosal_deals',
    status: 'Published',
  },
  {
    id: 'PST-9011',
    title: 'Rude Guests at TK Avenue Table 4',
    description:
      'Taking a photo of the guests sitting next to us at TK Avenue because they kept talking loudly on speakerphone.',
    mediaType: 'image',
    mediaUrl: IMG.roastery,
    createdAt: '2026-12-02 10:15',
    ownerId: 'mu_ratha',
    ownerName: 'Ratha Noun',
    ownerUsername: '@ratha_cafe',
    status: 'Under Review',
  },
];

const INITIAL_MOCK_REPORTS: MockContentReport[] = [
  {
    id: 'RPT-2026-1042',
    postId: 'PST-9041',
    reporterId: 'u_dara',
    reporterName: 'Dara Sok',
    reporterUsername: '@dara_sok',
    reason: 'Spam or ads',
    reportDate: '2026-12-04',
    submittedAt: '2026-12-04 09:24',
    status: 'Pending',
  },
  {
    id: 'RPT-2026-1041',
    postId: 'PST-9041',
    reporterId: 'u_lin',
    reporterName: 'Mei Lin Chen',
    reporterUsername: '@meilin_c',
    reason: 'False or misleading',
    reportDate: '2026-12-04',
    submittedAt: '2026-12-04 09:31',
    status: 'Pending',
  },
  {
    id: 'RPT-2026-1040',
    postId: 'PST-9041',
    reporterId: 'u_sophea',
    reporterName: 'Sophea Meas',
    reporterUsername: '@sophea_m',
    reason: 'Spam or ads',
    reportDate: '2026-12-04',
    submittedAt: '2026-12-04 09:48',
    status: 'Pending',
  },
  {
    id: 'RPT-2026-1039',
    postId: 'PST-9017',
    reporterId: 'u_alex',
    reporterName: 'Alex Mercer',
    reporterUsername: '@alex_sr',
    reason: 'Spam or ads',
    reportDate: '2026-12-04',
    submittedAt: '2026-12-04 10:22',
    status: 'Pending',
  },
  {
    id: 'RPT-2026-1038',
    postId: 'PST-9034',
    reporterId: 'u_dara',
    reporterName: 'Dara Sok',
    reporterUsername: '@dara_sok',
    reason: 'Harassment or bullying',
    reportDate: '2026-12-03',
    submittedAt: '2026-12-03 15:02',
    status: 'Pending',
  },
  {
    id: 'RPT-2026-1037',
    postId: 'PST-9034',
    reporterId: 'u_lin',
    reporterName: 'Mei Lin Chen',
    reporterUsername: '@meilin_c',
    reason: 'Inappropriate content',
    reportDate: '2026-12-03',
    submittedAt: '2026-12-03 15:18',
    status: 'Pending',
  },
  {
    id: 'RPT-2026-1036',
    postId: 'PST-9038',
    reporterId: 'u_sophea',
    reporterName: 'Sophea Meas',
    reporterUsername: '@sophea_m',
    reason: 'False or misleading',
    reportDate: '2026-12-03',
    submittedAt: '2026-12-03 19:05',
    status: 'Under Review',
  },
  {
    id: 'RPT-2026-1035',
    postId: 'PST-9038',
    reporterId: 'u_alex',
    reporterName: 'Alex Mercer',
    reporterUsername: '@alex_sr',
    reason: 'Something else',
    additionalDescription:
      'I called Malis Norodom Courtyard directly and they confirmed they are operating normally. This rumor is misleading visitors.',
    reportDate: '2026-12-03',
    submittedAt: '2026-12-03 19:22',
    status: 'Under Review',
  },
  {
    id: 'RPT-2026-1034',
    postId: 'PST-9011',
    reporterId: 'u_dara',
    reporterName: 'Dara Sok',
    reporterUsername: '@dara_sok',
    reason: 'Harassment or bullying',
    reportDate: '2026-12-02',
    submittedAt: '2026-12-02 11:04',
    status: 'Under Review',
  },
  {
    id: 'RPT-2026-1031',
    postId: 'PST-9022',
    reporterId: 'u_lin',
    reporterName: 'Mei Lin Chen',
    reporterUsername: '@meilin_c',
    reason: 'Something else',
    additionalDescription:
      'User is asking guests to transfer cash on Telegram outside TopGo booking protection.',
    reportDate: '2026-12-01',
    submittedAt: '2026-12-01 12:14',
    status: 'Resolved',
  },
  {
    id: 'RPT-2026-1030',
    postId: 'PST-9022',
    reporterId: 'u_dara',
    reporterName: 'Dara Sok',
    reporterUsername: '@dara_sok',
    reason: 'False or misleading',
    reportDate: '2026-12-01',
    submittedAt: '2026-12-01 12:40',
    status: 'Resolved',
  },
  {
    id: 'RPT-2026-1028',
    postId: 'PST-9029',
    reporterId: 'u_sophea',
    reporterName: 'Sophea Meas',
    reporterUsername: '@sophea_m',
    reason: 'Spam or ads',
    additionalDescription: 'Suspected sponsored spa post.',
    reportDate: '2026-12-02',
    submittedAt: '2026-12-02 16:08',
    status: 'Dismissed',
  },
];

const INITIAL_ACTION_HISTORY: ReportActionHistoryItem[] = [
  {
    id: 'hist_1',
    reportId: 'RPT-2026-1036',
    postId: 'PST-9038',
    adminName: 'Ram (Super Admin)',
    actionTaken: 'Opened Investigation',
    remarks: 'Checking with Malis merchant contact to verify operating hours rumor.',
    actionDateTime: '2026-12-03 19:40',
    previousStatus: 'Pending',
    newStatus: 'Under Review',
  },
  {
    id: 'hist_2',
    reportId: 'RPT-2026-1034',
    postId: 'PST-9011',
    adminName: 'Ram (Super Admin)',
    actionTaken: 'Marked Under Review',
    remarks: 'Reviewing whether photo shows identifiable bystanders without consent.',
    actionDateTime: '2026-12-02 11:30',
    previousStatus: 'Pending',
    newStatus: 'Under Review',
  },
  {
    id: 'hist_3',
    reportId: 'RPT-2026-1031',
    postId: 'PST-9022',
    adminName: 'Ram (Super Admin)',
    actionTaken: 'Removed Post & Warned User',
    remarks: 'Off-platform cash solicitation and unauthorized booking resale.',
    actionDateTime: '2026-12-01 13:10',
    previousStatus: 'Under Review',
    newStatus: 'Resolved',
  },
  {
    id: 'hist_4',
    reportId: 'RPT-2026-1028',
    postId: 'PST-9029',
    adminName: 'Ram (Super Admin)',
    actionTaken: 'Dismissed Report',
    remarks: 'Verified authentic customer visit review; no promotional violation found.',
    actionDateTime: '2026-12-02 17:05',
    previousStatus: 'Pending',
    newStatus: 'Dismissed',
  },
];

function nowFormatted(): string {
  const d = new Date();
  const date = d.toISOString().slice(0, 10);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${date} ${hh}:${mm}`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function normalizeDisplayOrders(list: ReportReasonConfig[]): ReportReasonConfig[] {
  return [...list]
    .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))
    .map((item, idx) => ({ ...item, displayOrder: idx + 1 }));
}

// ============================================================================
// Context Definition
// ============================================================================

interface ReportPrototypeContextValue {
  reportReasons: ReportReasonConfig[];
  enabledReportReasons: ReportReasonConfig[];
  reports: MockContentReport[];
  posts: MockReportedPost[];
  mockUsers: MockUserAccount[];
  actionHistory: ReportActionHistoryItem[];

  // Admin Reason Management Actions (Mock State Only)
  createReportReason: (params: {
    name: string;
    status: ReportReasonStatus;
    displayOrder?: number;
    adminName?: string;
  }) => { ok: boolean; error?: string };
  updateReportReason: (params: {
    id: string;
    name: string;
    status: ReportReasonStatus;
    displayOrder: number;
    adminName?: string;
  }) => { ok: boolean; error?: string };
  toggleReportReasonStatus: (id: string, adminName?: string) => void;
  reorderReportReason: (id: string, direction: 'up' | 'down', adminName?: string) => void;

  // Report Moderation Actions (Mock State Only)
  updateReportStatus: (
    reportId: string,
    nextStatus: ReportStatus,
    adminName?: string
  ) => void;
  executeModerationAction: (params: {
    reportId: string;
    type: ModerationActionType;
    remarks: string;
    adminName?: string;
  }) => { ok: boolean; error?: string };

  // User App / Simulated Report Submission (Mock State Only)
  submitPrototypeReport: (params: {
    postId: string;
    postTitle?: string;
    postDescription?: string;
    postMediaUrl?: string;
    postOwnerId?: string;
    postOwnerName?: string;
    postOwnerUsername?: string;
    reporterId: string;
    reporterName: string;
    reporterUsername: string;
    reason: string;
    additionalDescription?: string;
  }) => { ok: boolean; report?: MockContentReport; error?: string };
}

const ReportPrototypeContext = createContext<ReportPrototypeContextValue | null>(null);

export const ReportPrototypeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { state, showToast } = useTopGo();

  const superAdmin =
    state.adminAccounts.find((a) => a.id === 'adm_1') ??
    state.adminAccounts.find((a) => a.roleId === 'role_super');
  const defaultAdminName = `${superAdmin?.name?.trim() || 'Ram'} (Super Admin)`;

  const [reportReasons, setReportReasons] = useState<ReportReasonConfig[]>(
    INITIAL_REPORT_REASONS
  );
  const [reports, setReports] = useState<MockContentReport[]>(INITIAL_MOCK_REPORTS);
  const [posts, setPosts] = useState<MockReportedPost[]>(INITIAL_MOCK_POSTS);
  const [mockUsers, setMockUsers] = useState<MockUserAccount[]>(INITIAL_MOCK_USERS);
  const [actionHistory, setActionHistory] =
    useState<ReportActionHistoryItem[]>(INITIAL_ACTION_HISTORY);

  const enabledReportReasons = useMemo(
    () =>
      [...reportReasons]
        .filter((r) => r.status === 'Enabled')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [reportReasons]
  );

  // --------------------------------------------------------------------------
  // Report Reason Management
  // --------------------------------------------------------------------------

  const createReportReason: ReportPrototypeContextValue['createReportReason'] = useCallback(
    ({ name, status, displayOrder, adminName }) => {
      const trimmed = name.trim();
      if (trimmed.length < 2) {
        return { ok: false, error: 'Report reason name must be at least 2 characters.' };
      }
      const duplicate = reportReasons.some(
        (r) => r.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: `"${trimmed}" already exists.` };
      }
      const targetOrder =
        displayOrder && Number.isFinite(displayOrder) && displayOrder > 0
          ? Math.floor(displayOrder)
          : reportReasons.length + 1;
      const newReason: ReportReasonConfig = {
        id: `rr_${Date.now().toString(36)}`,
        name: trimmed,
        status,
        displayOrder: targetOrder - 0.5,
        updatedBy: adminName || defaultAdminName,
        updatedDate: todayIso(),
        isDefault: false,
      };
      setReportReasons((prev) => normalizeDisplayOrders([...prev, newReason]));
      showToast(`Created report reason "${trimmed}".`);
      return { ok: true };
    },
    [reportReasons, defaultAdminName, showToast]
  );

  const updateReportReason: ReportPrototypeContextValue['updateReportReason'] = useCallback(
    ({ id, name, status, displayOrder, adminName }) => {
      const trimmed = name.trim();
      if (trimmed.length < 2) {
        return { ok: false, error: 'Report reason name must be at least 2 characters.' };
      }
      const duplicate = reportReasons.some(
        (r) => r.id !== id && r.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: `Another reason is already named "${trimmed}".` };
      }
      const targetOrder = Math.max(1, Math.floor(displayOrder || 1));
      setReportReasons((prev) => {
        const current = prev.find((r) => r.id === id);
        if (!current) return prev;
        const movingUp = targetOrder < current.displayOrder;
        const updated = prev.map((r) =>
          r.id === id
            ? {
                ...r,
                name: trimmed,
                status,
                displayOrder: movingUp ? targetOrder - 0.5 : targetOrder + 0.5,
                updatedBy: adminName || defaultAdminName,
                updatedDate: todayIso(),
              }
            : r
        );
        return normalizeDisplayOrders(updated);
      });
      // NOTE: Existing historical reports retain their original submitted reason string unchanged.
      showToast(`Updated report reason "${trimmed}" (historical reports preserved).`);
      return { ok: true };
    },
    [reportReasons, defaultAdminName, showToast]
  );

  const toggleReportReasonStatus: ReportPrototypeContextValue['toggleReportReasonStatus'] =
    useCallback(
      (id, adminName) => {
        let nextLabel = '';
        let targetName = '';
        setReportReasons((prev) =>
          prev.map((r) => {
            if (r.id !== id) return r;
            const nextStatus: ReportReasonStatus =
              r.status === 'Enabled' ? 'Disabled' : 'Enabled';
            nextLabel = nextStatus;
            targetName = r.name;
            return {
              ...r,
              status: nextStatus,
              updatedBy: adminName || defaultAdminName,
              updatedDate: todayIso(),
            };
          })
        );
        if (targetName) {
          showToast(
            `${nextLabel === 'Enabled' ? 'Enabled' : 'Disabled'} "${targetName}" for User App submissions.`
          );
        }
      },
      [defaultAdminName, showToast]
    );

  const reorderReportReason: ReportPrototypeContextValue['reorderReportReason'] = useCallback(
    (id, direction, adminName) => {
      setReportReasons((prev) => {
        const sorted = [...prev].sort((a, b) => a.displayOrder - b.displayOrder);
        const idx = sorted.findIndex((r) => r.id === id);
        if (idx === -1) return prev;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= sorted.length) return prev;
        const target = sorted[idx];
        const neighbor = sorted[swapIdx];
        const updated = sorted.map((r) => {
          if (r.id === target.id) {
            return {
              ...r,
              displayOrder: neighbor.displayOrder,
              updatedBy: adminName || defaultAdminName,
              updatedDate: todayIso(),
            };
          }
          if (r.id === neighbor.id) {
            return {
              ...r,
              displayOrder: target.displayOrder,
            };
          }
          return r;
        });
        return normalizeDisplayOrders(updated);
      });
      showToast('Updated report reason display order.');
    },
    [defaultAdminName, showToast]
  );

  // --------------------------------------------------------------------------
  // Report Moderation Actions
  // --------------------------------------------------------------------------

  const appendHistory = useCallback(
    (entry: Omit<ReportActionHistoryItem, 'id' | 'actionDateTime'>) => {
      const next: ReportActionHistoryItem = {
        ...entry,
        id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        actionDateTime: nowFormatted(),
      };
      setActionHistory((prev) => [next, ...prev]);
    },
    []
  );

  const updateReportStatus: ReportPrototypeContextValue['updateReportStatus'] = useCallback(
    (reportId, nextStatus, adminName) => {
      const report = reports.find((r) => r.id === reportId);
      if (!report || report.status === nextStatus) return;
      const prevStatus = report.status;
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status: nextStatus } : r))
      );
      if (nextStatus === 'Under Review') {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === report.postId && p.status === 'Published'
              ? { ...p, status: 'Under Review' }
              : p
          )
        );
      }
      appendHistory({
        reportId: report.id,
        postId: report.postId,
        adminName: adminName || defaultAdminName,
        actionTaken: `Changed Status to ${nextStatus}`,
        remarks:
          nextStatus === 'Under Review'
            ? 'Admin opened report investigation.'
            : `Report status manually updated from ${prevStatus} to ${nextStatus}.`,
        previousStatus: prevStatus,
        newStatus: nextStatus,
      });
      showToast(`Report ${report.id} status updated to ${nextStatus}.`);
    },
    [reports, defaultAdminName, appendHistory, showToast]
  );

  const executeModerationAction: ReportPrototypeContextValue['executeModerationAction'] =
    useCallback(
      ({ reportId, type, remarks, adminName }) => {
        const report = reports.find((r) => r.id === reportId);
        if (!report) return { ok: false, error: 'Report not found.' };
        const trimmed = remarks.trim();
        if (
          (type === 'remove_post' || type === 'warn_user' || type === 'suspend_user') &&
          trimmed.length < 3
        ) {
          return {
            ok: false,
            error: 'Please enter a clear reason or remarks (at least 3 characters).',
          };
        }

        const prevStatus = report.status;
        const post = posts.find((p) => p.id === report.postId);
        const actor = adminName || defaultAdminName;

        if (type === 'dismiss') {
          setReports((prev) =>
            prev.map((r) => (r.id === report.id ? { ...r, status: 'Dismissed' } : r))
          );
          if (post && post.status === 'Under Review') {
            const stillOpenForPost = reports.some(
              (r) =>
                r.postId === post.id &&
                r.id !== report.id &&
                (r.status === 'Pending' || r.status === 'Under Review')
            );
            if (!stillOpenForPost) {
              setPosts((prev) =>
                prev.map((p) => (p.id === post.id ? { ...p, status: 'Published' } : p))
              );
            }
          }
          appendHistory({
            reportId: report.id,
            postId: report.postId,
            adminName: actor,
            actionTaken: 'Dismissed Report',
            remarks: trimmed || 'No policy violation found; report dismissed.',
            previousStatus: prevStatus,
            newStatus: 'Dismissed',
          });
          showToast(`Report ${report.id} dismissed and preserved in history.`);
        }

        if (type === 'remove_post') {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === report.postId
                ? { ...p, status: 'Removed', removedReason: trimmed }
                : p
            )
          );
          setReports((prev) =>
            prev.map((r) =>
              r.postId === report.postId && r.status !== 'Dismissed'
                ? { ...r, status: 'Resolved' }
                : r
            )
          );
          appendHistory({
            reportId: report.id,
            postId: report.postId,
            adminName: actor,
            actionTaken: 'Removed Post',
            remarks: trimmed,
            previousStatus: prevStatus,
            newStatus: 'Resolved',
          });
          showToast(`Post ${report.postId} marked as Removed; related reports resolved.`);
        }

        if (type === 'warn_user' && post) {
          setMockUsers((prev) =>
            prev.map((u) =>
              u.id === post.ownerId
                ? {
                    ...u,
                    status: u.status === 'Suspended' ? 'Suspended' : 'Warned',
                    warningsCount: u.warningsCount + 1,
                    lastWarningNote: trimmed,
                  }
                : u
            )
          );
          setReports((prev) =>
            prev.map((r) => (r.id === report.id ? { ...r, status: 'Resolved' } : r))
          );
          appendHistory({
            reportId: report.id,
            postId: report.postId,
            adminName: actor,
            actionTaken: `Warned User (${post.ownerUsername})`,
            remarks: trimmed,
            previousStatus: prevStatus,
            newStatus: 'Resolved',
          });
          showToast(`Warning issued to ${post.ownerName} (${post.ownerUsername}).`);
        }

        if (type === 'suspend_user' && post) {
          setMockUsers((prev) =>
            prev.map((u) =>
              u.id === post.ownerId
                ? {
                    ...u,
                    status: 'Suspended',
                    suspendedReason: trimmed,
                  }
                : u
            )
          );
          setReports((prev) =>
            prev.map((r) => (r.id === report.id ? { ...r, status: 'Resolved' } : r))
          );
          appendHistory({
            reportId: report.id,
            postId: report.postId,
            adminName: actor,
            actionTaken: `Suspended User (${post.ownerUsername})`,
            remarks: trimmed,
            previousStatus: prevStatus,
            newStatus: 'Resolved',
          });
          showToast(`Simulated account suspension applied to ${post.ownerName}.`);
        }

        return { ok: true };
      },
      [reports, posts, defaultAdminName, appendHistory, showToast]
    );

  // --------------------------------------------------------------------------
  // User App / Simulated Report Submission
  // --------------------------------------------------------------------------

  const submitPrototypeReport: ReportPrototypeContextValue['submitPrototypeReport'] =
    useCallback(
      ({
        postId,
        postTitle,
        postDescription,
        postMediaUrl,
        postOwnerId,
        postOwnerName,
        postOwnerUsername,
        reporterId,
        reporterName,
        reporterUsername,
        reason,
        additionalDescription,
      }) => {
        const cleanReason = reason.trim();
        if (!cleanReason) {
          return { ok: false, error: 'Please select a report reason.' };
        }
        const isEnabledReason = enabledReportReasons.some((r) => r.name === cleanReason);
        if (!isEnabledReason) {
          return {
            ok: false,
            error: 'Selected report reason is disabled or unavailable.',
          };
        }

        const existingByUser = reports.find(
          (r) => r.postId === postId && r.reporterId === reporterId
        );
        if (existingByUser) {
          return {
            ok: false,
            error: `Duplicate blocked: ${reporterName} (${reporterUsername}) already submitted report ${existingByUser.id} for ${postId}.`,
          };
        }

        // If reported from User App community feed on a post not yet in mock posts list, register a mock mirror post cleanly
        if (!posts.some((p) => p.id === postId)) {
          const ownerId = postOwnerId || `mu_${postId}`;
          if (!mockUsers.some((u) => u.id === ownerId)) {
            setMockUsers((prev) => [
              {
                id: ownerId,
                name: postOwnerName || 'Community Member',
                username: postOwnerUsername || `@${ownerId}`,
                status: 'Active',
                warningsCount: 0,
              },
              ...prev,
            ]);
          }
          setPosts((prev) => [
            {
              id: postId,
              title: postTitle || `Community Post ${postId}`,
              description: postDescription || 'Reported community post from User App.',
              mediaType: 'image',
              mediaUrl: postMediaUrl || IMG.malis,
              createdAt: nowFormatted(),
              ownerId,
              ownerName: postOwnerName || 'Community Member',
              ownerUsername: postOwnerUsername || `@${ownerId}`,
              status: 'Published',
            },
            ...prev,
          ]);
        }

        const nextNum = 1043 + reports.length;
        const newReport: MockContentReport = {
          id: `RPT-2026-${nextNum}`,
          postId,
          reporterId,
          reporterName,
          reporterUsername,
          reason: cleanReason,
          additionalDescription: additionalDescription?.trim() || undefined,
          reportDate: todayIso(),
          submittedAt: nowFormatted(),
          status: 'Pending',
        };

        setReports((prev) => [newReport, ...prev]);
        showToast(
          `Report ${newReport.id} submitted for Platform Admin review.`
        );
        return { ok: true, report: newReport };
      },
      [enabledReportReasons, reports, posts, mockUsers, showToast]
    );

  const value = useMemo<ReportPrototypeContextValue>(
    () => ({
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
    }),
    [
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
    ]
  );

  return (
    <ReportPrototypeContext.Provider value={value}>
      {children}
    </ReportPrototypeContext.Provider>
  );
};

export function useReportPrototype(): ReportPrototypeContextValue {
  const ctx = useContext(ReportPrototypeContext);
  if (!ctx) {
    throw new Error('useReportPrototype must be used within ReportPrototypeProvider');
  }
  return ctx;
}
