import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Coins,
  Crown,
  DollarSign,
  Edit3,
  Eye,
  Filter,
  Gem,
  Gift,
  History,
  MessageSquareWarning,
  PauseCircle,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  LoyaltyEarningMethod,
  LoyaltyMembershipLevel,
  LoyaltyPointsSettings,
  LoyaltyReward,
  LoyaltyRewardStatus,
  LoyaltySettlementStatus,
  LoyaltyTransactionType,
  useLoyaltyPrototype,
} from '../../context/LoyaltyPrototypeContext';
import { SafeImage } from '../shared/TopGoBrand';

export type PlatformLoyaltySection =
  | 'loyalty_dashboard'
  | 'loyalty_settings'
  | 'loyalty_earning'
  | 'loyalty_ledger'
  | 'loyalty_membership'
  | 'loyalty_rewards'
  | 'loyalty_redemptions'
  | 'loyalty_settlement'
  | 'loyalty_reports';

const TRANSACTION_TYPES: LoyaltyTransactionType[] = [
  'Check-in',
  'Consecutive Check-in',
  'Review',
  'Photo Upload',
  'Booking',
  'Referral',
  'Campaign',
  'Reward Redemption',
  'Admin Adjustment',
];

const MEMBERSHIP_ICON_MAP = {
  Award,
  Star,
  Crown,
  Gem,
} as const;

function RewardStatusPill({ status }: { status: LoyaltyRewardStatus }) {
  const styles: Record<LoyaltyRewardStatus, string> = {
    Draft: 'bg-slate-100 text-slate-700',
    'Pending Approval': 'bg-amber-50 text-amber-800 border border-amber-200',
    Approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    Rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
    Inactive: 'bg-slate-100 text-slate-500 border border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold whitespace-nowrap ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function MiniTrendChart({
  title,
  subtitle,
  data,
  color,
  unit = 'pts',
}: {
  title: string;
  subtitle: string;
  data: { label: string; value: number }[];
  color: string;
  unit?: string;
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const latest = data[data.length - 1]?.value ?? 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-slate-900 text-sm">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <span className="font-mono font-bold text-sm text-slate-900 tabular-nums">
          {latest.toLocaleString()} {unit}
        </span>
      </div>

      <div className="h-32 flex items-end gap-2 pt-2">
        {data.map((pt) => {
          const heightPct = Math.max(8, Math.round((pt.value / maxVal) * 100));
          return (
            <div key={pt.label} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
              <span className="text-[10px] font-mono text-slate-500 tabular-nums truncate">
                {pt.value}
              </span>
              <div className="w-full h-20 bg-slate-100 rounded-md flex items-end overflow-hidden">
                <div
                  className="w-full rounded-t-md transition-all duration-300"
                  style={{ height: `${heightPct}%`, backgroundColor: color }}
                />
              </div>
              <span className="text-[10px] text-slate-500 truncate w-full text-center">
                {pt.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const PlatformLoyaltyPrototype: React.FC<{
  section: PlatformLoyaltySection;
  onNavigate?: (sec: string) => void;
}> = ({ section, onNavigate }) => {
  const {
    pointsSettings,
    earningMethods,
    membershipLevels,
    loyaltyUsers,
    transactions,
    rewards,
    vouchers,
    settlements,
    trendSeries,
    getUserMembershipStatus,
    updatePointsSettings,
    updateEarningMethod,
    adjustUserPoints,
    saveMembershipLevel,
    toggleMembershipLevelStatus,
    moderateReward,
    confirmVoucherRedemption,
    markSettlementCompleted,
  } = useLoyaltyPrototype();

  // ---- Points Settings Draft ----
  const [settingsDraft, setSettingsDraft] =
    useState<LoyaltyPointsSettings>(pointsSettings);

  // ---- Earn Points Modal Draft ----
  const [editingMethod, setEditingMethod] =
    useState<LoyaltyEarningMethod | null>(null);

  // ---- Points Ledger Filters & Detail & Adjust ----
  const [ledgerUserFilter, setLedgerUserFilter] = useState<string>('all');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<string>('all');
  const [ledgerDirectionFilter, setLedgerDirectionFilter] = useState<
    'all' | 'Earned' | 'Redeemed'
  >('all');
  const [ledgerDateFrom, setLedgerDateFrom] = useState<string>('');
  const [ledgerDateTo, setLedgerDateTo] = useState<string>('');
  const [selectedLedgerUserId, setSelectedLedgerUserId] = useState<string | null>(
    null
  );

  // Adjust Points Modal
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustUserId, setAdjustUserId] = useState<string>(
    loyaltyUsers[0]?.userId ?? 'u_dara'
  );
  const [adjustMode, setAdjustMode] = useState<'add' | 'deduct'>('add');
  const [adjustAmount, setAdjustAmount] = useState<string>('50');
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [adjustError, setAdjustError] = useState<string>('');

  // ---- Membership Edit Modal ----
  const [editingLevel, setEditingLevel] =
    useState<LoyaltyMembershipLevel | null>(null);
  const [levelBenefitsText, setLevelBenefitsText] = useState('');
  const [levelError, setLevelError] = useState('');

  // ---- Rewards Management Filters & Modals ----
  const [rewardSearch, setRewardSearch] = useState('');
  const [rewardStatusFilter, setRewardStatusFilter] = useState<
    'all' | LoyaltyRewardStatus
  >('all');
  const [viewingReward, setViewingReward] = useState<LoyaltyReward | null>(null);
  const [moderationModal, setModerationModal] = useState<{
    reward: LoyaltyReward;
    action: 'reject' | 'request_changes';
  } | null>(null);
  const [moderationNote, setModerationNote] = useState('');

  // ---- Merchant Settlement Filters ----
  const [settlementMerchantFilter, setSettlementMerchantFilter] =
    useState<string>('all');
  const [settlementStatusFilter, setSettlementStatusFilter] = useState<
    'all' | LoyaltySettlementStatus
  >('all');

  // ---- Redemption Management Filters & Feedback ----
  const [redemptionSearch, setRedemptionSearch] = useState('');
  const [redemptionStatusFilter, setRedemptionStatusFilter] = useState<
    'all' | 'Available' | 'Redeemed' | 'Expired'
  >('all');
  const [redemptionNotice, setRedemptionNotice] = useState('');

  // Aggregates
  const dashboardStats = useMemo(() => {
    const usersWithPoints = loyaltyUsers.filter((u) => u.availablePoints > 0).length;
    const totalIssued = loyaltyUsers.reduce((s, u) => s + u.totalEarned, 0);
    const totalRedeemed = loyaltyUsers.reduce((s, u) => s + u.totalRedeemed, 0);
    const outstandingPoints = loyaltyUsers.reduce(
      (s, u) => s + u.availablePoints,
      0
    );
    const totalRewards = rewards.length;
    const totalRedemptions = vouchers.length;
    return {
      usersWithPoints,
      totalIssued,
      totalRedeemed,
      outstandingPoints,
      totalRewards,
      totalRedemptions,
    };
  }, [loyaltyUsers, rewards, vouchers]);

  // ============================================================================
  // 4.1 LOYALTY DASHBOARD
  // ============================================================================
  if (section === 'loyalty_dashboard') {
    const kpiCards = [
      {
        label: 'Total Users with Points',
        value: dashboardStats.usersWithPoints.toLocaleString(),
        icon: <Users className="w-4 h-4 text-orange-600" />,
        nav: 'loyalty_ledger',
      },
      {
        label: 'Total Points Issued',
        value: dashboardStats.totalIssued.toLocaleString(),
        icon: <TrendingUp className="w-4 h-4 text-emerald-600" />,
        nav: 'loyalty_reports',
      },
      {
        label: 'Total Points Redeemed',
        value: dashboardStats.totalRedeemed.toLocaleString(),
        icon: <Coins className="w-4 h-4 text-orange-600" />,
        nav: 'loyalty_reports',
      },
      {
        label: 'Outstanding Points',
        value: dashboardStats.outstandingPoints.toLocaleString(),
        icon: <Sparkles className="w-4 h-4 text-amber-600" />,
        nav: 'loyalty_ledger',
      },
      {
        label: 'Total Rewards',
        value: dashboardStats.totalRewards.toLocaleString(),
        icon: <Gift className="w-4 h-4 text-orange-600" />,
        nav: 'loyalty_rewards',
      },
      {
        label: 'Total Redemptions',
        value: dashboardStats.totalRedemptions.toLocaleString(),
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
        nav: 'loyalty_settlement',
      },
    ];

    const pendingRewardsCount = rewards.filter(
      (r) => r.status === 'Pending Approval'
    ).length;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-2xl">
              Loyalty &amp; Rewards Dashboard
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Live prototype telemetry shared across User App, Merchant CMS, and Platform CMS
            </p>
          </div>
          <div className="flex items-center gap-2">
            {pendingRewardsCount > 0 && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('loyalty_rewards')}
                className="px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold hover:bg-amber-100 cursor-pointer whitespace-nowrap"
              >
                {pendingRewardsCount} Pending Reward Approval
                {pendingRewardsCount === 1 ? '' : 's'}
              </button>
            )}
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('loyalty_earning')}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Configure Earning Rules
              </button>
            )}
          </div>
        </div>

        {/* 6 Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {kpiCards.map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate?.(card.nav)}
              className="text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-orange-400 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-500 leading-snug">
                  {card.label}
                </span>
                <div className="w-7 h-7 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
                  {card.icon}
                </div>
              </div>
              <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
                {card.value}
              </p>
            </button>
          ))}
        </div>

        {/* 3 Mock Trend Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <MiniTrendChart
            title="Points Earned Trend"
            subtitle="Daily points issued across check-ins, reviews & bookings"
            data={trendSeries.map((t) => ({ label: t.label, value: t.earned }))}
            color="#16A34A"
            unit="pts"
          />
          <MiniTrendChart
            title="Points Redeemed Trend"
            subtitle="Points spent on partner rewards"
            data={trendSeries.map((t) => ({ label: t.label, value: t.redeemed }))}
            color="#F97316"
            unit="pts"
          />
          <MiniTrendChart
            title="Reward Redemption Trend"
            subtitle="Vouchers claimed & verified by merchants"
            data={trendSeries.map((t) => ({ label: t.label, value: t.redemptions }))}
            color="#0F172A"
            unit="vouchers"
          />
        </div>

        {/* Recent Transactions & Recent Redemptions Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Recent Points Transactions
              </h2>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('loyalty_ledger')}
                  className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  Open Ledger
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">User</th>
                    <th className="px-4 py-2.5 font-semibold">Type</th>
                    <th className="px-4 py-2.5 font-semibold">Description</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.slice(0, 6).map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                        {tx.userName}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                        {tx.type}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 max-w-[200px] truncate">
                        {tx.description}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          tx.points >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.points >= 0 ? `+${tx.points}` : tx.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Recent Reward Redemptions
              </h2>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('loyalty_rewards')}
                  className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  Manage Rewards
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Voucher</th>
                    <th className="px-4 py-2.5 font-semibold">Customer</th>
                    <th className="px-4 py-2.5 font-semibold">Reward</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {vouchers.slice(0, 6).map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {v.voucherCode}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                        {v.userName}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 max-w-[180px] truncate">
                        {v.rewardName}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            v.status === 'Redeemed'
                              ? 'bg-blue-50 text-blue-700'
                              : v.status === 'Available'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {v.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 4.2 POINTS SETTINGS
  // ============================================================================
  if (section === 'loyalty_settings') {
    const handleSaveSettings = (e: React.FormEvent) => {
      e.preventDefault();
      updatePointsSettings({
        ...settingsDraft,
        pointsName: settingsDraft.pointsName.trim() || 'TopGo Points',
        pointsExpiration: 'No Expiration',
        automaticExpiration: 'Disabled',
      });
    };

    return (
      <div className="space-y-5 max-w-3xl">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Points Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Global loyalty program policy. Changes immediately update User App and Merchant CMS.
          </p>
        </div>

        <form
          onSubmit={handleSaveSettings}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-5 text-xs"
        >
          <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
            <div>
              <p className="font-display font-bold text-slate-900 text-sm">
                Loyalty System Status
              </p>
              <p className="text-slate-500 mt-0.5">
                Enable or pause check-ins, earning rules, and reward redemptions across TopGo.
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-200 p-1">
              <button
                type="button"
                onClick={() => {
                  const next = { ...settingsDraft, enabled: true };
                  setSettingsDraft(next);
                  updatePointsSettings(next);
                }}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  settingsDraft.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600'
                }`}
              >
                Enabled
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = { ...settingsDraft, enabled: false };
                  setSettingsDraft(next);
                  updatePointsSettings(next);
                }}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  !settingsDraft.enabled
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-600'
                }`}
              >
                Disabled
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block font-medium text-slate-700 sm:col-span-2">
              Points Name
              <input
                type="text"
                required
                value={settingsDraft.pointsName}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, pointsName: e.target.value })
                }
                className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </label>

            <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-1">
              <span className="text-[11px] font-semibold text-emerald-800">
                Points Expiration
              </span>
              <p className="font-display font-bold text-sm text-emerald-900">
                No Expiration
              </p>
              <p className="text-[11px] text-emerald-700">
                Earned points remain in members&apos; balances permanently.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">
                Automatic Expiration
              </span>
              <p className="font-display font-bold text-sm text-slate-900">
                Disabled
              </p>
              <p className="text-[11px] text-slate-500">
                Users&apos; earned points never expire automatically.
              </p>
            </div>

            <label className="block font-medium text-slate-700">
              Daily Earning Limit (Points / Day)
              <input
                type="number"
                min={10}
                required
                value={settingsDraft.dailyEarningLimit}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    dailyEarningLimit: Number(e.target.value),
                  })
                }
                className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </label>

            <label className="block font-medium text-slate-700">
              Maximum Points per User
              <input
                type="number"
                min={100}
                required
                value={settingsDraft.maxPointsPerUser}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    maxPointsPerUser: Number(e.target.value),
                  })
                }
                className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </label>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-slate-500">
              Active Policy: <strong>{pointsSettings.pointsName}</strong> ·{' '}
              {pointsSettings.pointsExpiration}
            </span>
            <button
              type="submit"
              className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer"
            >
              Save Points Settings
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // 4.3 EARN POINTS SETTINGS
  // ============================================================================
  if (section === 'loyalty_earning') {
    const handleSaveMethod = (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingMethod) return;
      updateEarningMethod(editingMethod);
      setEditingMethod(null);
    };

    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Earn Points Settings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure all seven TopGo earning methods. Updates apply immediately to User App Check-in &amp; Earn Points screens.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Earning Method</th>
                <th className="px-4 py-3 font-semibold">Reward Points</th>
                <th className="px-4 py-3 font-semibold">Trigger Conditions &amp; Limits</th>
                <th className="px-4 py-3 font-semibold">Validity Period</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {earningMethods.map((method) => (
                <tr key={method.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900">{method.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                      {method.description}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold text-orange-600 tabular-nums whitespace-nowrap">
                    {method.pointsDisplayLabel}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 max-w-xs">
                    <p className="line-clamp-1">{method.triggerConditions}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      Daily limit: {method.dailyLimit} · Monthly limit: {method.monthlyLimit}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                    {method.startDate} → {method.endDate}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        method.enabled
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {method.enabled ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setEditingMethod({ ...method })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-orange-600" />
                      <span>Edit</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Edit Earning Method Modal */}
        {editingMethod && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${editingMethod.label}`}
          >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-base">
                    Edit Earning Rule — {editingMethod.label}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Changes sync live to User App Earn Points &amp; Check-in flows
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingMethod(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleSaveMethod}
                className="p-6 space-y-4 overflow-y-auto text-xs"
              >
                <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="font-semibold text-slate-800">Rule Status</span>
                  <div className="inline-flex rounded-md bg-slate-200 p-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingMethod({ ...editingMethod, enabled: true })
                      }
                      className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                        editingMethod.enabled
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      Active
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingMethod({ ...editingMethod, enabled: false })
                      }
                      className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                        !editingMethod.enabled
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      Inactive
                    </button>
                  </div>
                </div>

                {/* Method-Specific Config Fields */}
                {editingMethod.methodKey === 'daily_checkin' && (
                  <div className="p-3.5 rounded-xl bg-orange-50/50 border border-orange-200 space-y-2.5">
                    <p className="font-bold text-slate-800">Daily Check-in Settings</p>
                    <label className="flex items-center justify-between text-slate-700 cursor-pointer">
                      <span>Enforce one check-in per day</span>
                      <input
                        type="checkbox"
                        checked={editingMethod.oneCheckinPerDay ?? true}
                        onChange={(e) =>
                          setEditingMethod({
                            ...editingMethod,
                            oneCheckinPerDay: e.target.checked,
                          })
                        }
                        className="accent-orange-500 w-4 h-4"
                      />
                    </label>
                  </div>
                )}

                {editingMethod.methodKey === 'consecutive_checkin' && (
                  <div className="p-3.5 rounded-xl bg-orange-50/50 border border-orange-200 space-y-2.5">
                    <p className="font-bold text-slate-800">
                      Consecutive Check-in Settings
                    </p>
                    <label className="block font-medium text-slate-700">
                      Consecutive Days Required
                      <input
                        type="number"
                        min={2}
                        value={editingMethod.consecutiveDaysRequired ?? 7}
                        onChange={(e) =>
                          setEditingMethod({
                            ...editingMethod,
                            consecutiveDaysRequired: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                      />
                    </label>
                    <label className="block font-medium text-slate-700">
                      Reset Rule
                      <input
                        type="text"
                        value={editingMethod.resetRule ?? ''}
                        onChange={(e) =>
                          setEditingMethod({
                            ...editingMethod,
                            resetRule: e.target.value,
                          })
                        }
                        className="mt-1 w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                      />
                    </label>
                  </div>
                )}

                {(editingMethod.methodKey === 'write_review' ||
                  editingMethod.methodKey === 'upload_photos') && (
                  <div className="p-3.5 rounded-xl bg-orange-50/50 border border-orange-200 space-y-2">
                    <p className="font-bold text-slate-800">Moderation Requirement</p>
                    <input
                      type="text"
                      value={editingMethod.approvalRequirement ?? ''}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          approvalRequirement: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                )}

                {editingMethod.methodKey === 'complete_booking' && (
                  <div className="p-3.5 rounded-xl bg-orange-50/50 border border-orange-200 space-y-2.5">
                    <p className="font-bold text-slate-800">
                      Booking Points Calculation
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block font-medium text-slate-700">
                        Calculation Mode
                        <select
                          value={editingMethod.bookingCalculationMode ?? 'fixed'}
                          onChange={(e) =>
                            setEditingMethod({
                              ...editingMethod,
                              bookingCalculationMode: e.target.value as
                                | 'fixed'
                                | 'percentage',
                            })
                          }
                          className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="fixed">Fixed Points</option>
                          <option value="percentage">Percentage of Spend</option>
                        </select>
                      </label>
                      <label className="block font-medium text-slate-700">
                        Qualifying Status
                        <select
                          value={editingMethod.qualifyingBookingStatus ?? 'Completed'}
                          onChange={(e) =>
                            setEditingMethod({
                              ...editingMethod,
                              qualifyingBookingStatus: e.target.value as
                                | 'Confirmed'
                                | 'Completed',
                            })
                          }
                          className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </label>
                    </div>
                    {editingMethod.bookingCalculationMode === 'percentage' && (
                      <label className="block font-medium text-slate-700">
                        Percentage Rate (%)
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={editingMethod.bookingPercentageRate ?? 5}
                          onChange={(e) =>
                            setEditingMethod({
                              ...editingMethod,
                              bookingPercentageRate: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                        />
                      </label>
                    )}
                  </div>
                )}

                {editingMethod.methodKey === 'referral' && (
                  <div className="p-3.5 rounded-xl bg-orange-50/50 border border-orange-200 space-y-2.5">
                    <p className="font-bold text-slate-800">Referral Rewards</p>
                    <div className="grid grid-cols-3 gap-2.5">
                      <label className="block font-medium text-slate-700">
                        Referrer Pts
                        <input
                          type="number"
                          min={0}
                          value={editingMethod.referrerReward ?? 50}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setEditingMethod({
                              ...editingMethod,
                              referrerReward: val,
                              pointsAmount: val,
                            });
                          }}
                          className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                        />
                      </label>
                      <label className="block font-medium text-slate-700">
                        New User Pts
                        <input
                          type="number"
                          min={0}
                          value={editingMethod.newUserReward ?? 30}
                          onChange={(e) =>
                            setEditingMethod({
                              ...editingMethod,
                              newUserReward: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                        />
                      </label>
                      <label className="block font-medium text-slate-700">
                        Activity Bonus
                        <input
                          type="number"
                          min={0}
                          value={editingMethod.qualifyingActivityBonus ?? 25}
                          onChange={(e) =>
                            setEditingMethod({
                              ...editingMethod,
                              qualifyingActivityBonus: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {editingMethod.methodKey === 'campaign' && (
                  <div className="p-3.5 rounded-xl bg-orange-50/50 border border-orange-200 space-y-2.5">
                    <p className="font-bold text-slate-800">Campaign Details</p>
                    <label className="block font-medium text-slate-700">
                      Campaign Name
                      <input
                        type="text"
                        value={editingMethod.campaignName ?? ''}
                        onChange={(e) =>
                          setEditingMethod({
                            ...editingMethod,
                            campaignName: e.target.value,
                          })
                        }
                        className="mt-1 w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                      />
                    </label>
                    <label className="block font-medium text-slate-700">
                      Eligibility Conditions
                      <input
                        type="text"
                        value={editingMethod.eligibilityConditions ?? ''}
                        onChange={(e) =>
                          setEditingMethod({
                            ...editingMethod,
                            eligibilityConditions: e.target.value,
                          })
                        }
                        className="mt-1 w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                      />
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3">
                  <label className="block font-medium text-slate-700">
                    Points Amount
                    <input
                      type="number"
                      min={0}
                      required
                      value={editingMethod.pointsAmount}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          pointsAmount: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
                    />
                  </label>
                  <label className="block font-medium text-slate-700">
                    Daily Limit
                    <input
                      type="number"
                      min={1}
                      required
                      value={editingMethod.dailyLimit}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          dailyLimit: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
                    />
                  </label>
                  <label className="block font-medium text-slate-700">
                    Monthly Limit
                    <input
                      type="number"
                      min={1}
                      required
                      value={editingMethod.monthlyLimit}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          monthlyLimit: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
                    />
                  </label>
                </div>

                <label className="block font-medium text-slate-700">
                  Trigger Conditions
                  <input
                    type="text"
                    required
                    value={editingMethod.triggerConditions}
                    onChange={(e) =>
                      setEditingMethod({
                        ...editingMethod,
                        triggerConditions: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </label>

                <label className="block font-medium text-slate-700">
                  Description
                  <textarea
                    rows={2}
                    value={editingMethod.description}
                    onChange={(e) =>
                      setEditingMethod({
                        ...editingMethod,
                        description: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block font-medium text-slate-700">
                    Start Date
                    <input
                      type="date"
                      value={editingMethod.startDate}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          startDate: e.target.value,
                        })
                      }
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </label>
                  <label className="block font-medium text-slate-700">
                    End Date
                    <input
                      type="date"
                      value={editingMethod.endDate}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          endDate: e.target.value,
                        })
                      }
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingMethod(null)}
                    className="flex-1 py-2.5 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-semibold cursor-pointer"
                  >
                    Save Rule
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 4.4 POINTS LEDGER
  // ============================================================================
  if (section === 'loyalty_ledger') {
    const filteredTransactions = transactions.filter((tx) => {
      if (ledgerUserFilter !== 'all' && tx.userId !== ledgerUserFilter) return false;
      if (ledgerTypeFilter !== 'all' && tx.type !== ledgerTypeFilter) return false;
      if (ledgerDirectionFilter !== 'all' && tx.direction !== ledgerDirectionFilter)
        return false;
      const dateOnly = tx.date.slice(0, 10);
      if (ledgerDateFrom && dateOnly < ledgerDateFrom) return false;
      if (ledgerDateTo && dateOnly > ledgerDateTo) return false;
      return true;
    });

    const selectedDetailUser = selectedLedgerUserId
      ? loyaltyUsers.find((u) => u.userId === selectedLedgerUserId) ?? null
      : null;

    const handleConfirmAdjust = (e: React.FormEvent) => {
      e.preventDefault();
      setAdjustError('');
      const res = adjustUserPoints({
        userId: adjustUserId,
        mode: adjustMode,
        amount: Number(adjustAmount),
        reason: adjustReason,
      });
      if (!res.ok) {
        setAdjustError(res.error ?? 'Failed to adjust points.');
        return;
      }
      setAdjustReason('');
      setAdjustOpen(false);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Points Ledger
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect user balances, filter full transaction logs, and perform manual point adjustments.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAdjustError('');
              setAdjustOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adjust Points</span>
          </button>
        </div>

        {/* User Balances Summary Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Member Balances ({loyaltyUsers.length})
            </h2>
          </div>
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">User Name</th>
                <th className="px-4 py-3 font-semibold">User ID</th>
                <th className="px-4 py-3 font-semibold text-right">Available Points</th>
                <th className="px-4 py-3 font-semibold text-right">Total Earned</th>
                <th className="px-4 py-3 font-semibold text-right">Total Redeemed</th>
                <th className="px-4 py-3 font-semibold">Last Transaction</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loyaltyUsers.map((u) => (
                <tr key={u.userId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {u.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500">{u.userId}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                    {u.availablePoints.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                    {u.totalEarned.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                    {u.totalRedeemed.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                    {u.lastTransaction}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedLedgerUserId(u.userId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer"
                      >
                        <History className="w-3 h-3" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustUserId(u.userId);
                          setAdjustError('');
                          setAdjustOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-orange-200 bg-orange-50 hover:bg-orange-100 font-semibold text-orange-700 cursor-pointer"
                      >
                        <span>Adjust</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Filterable Full Transaction Ledger */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                <Filter className="w-4 h-4 text-orange-600" />
                <span>Transaction History ({filteredTransactions.length})</span>
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <select
                aria-label="Filter by User"
                value={ledgerUserFilter}
                onChange={(e) => setLedgerUserFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Users</option>
                {loyaltyUsers.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Transaction Type"
                value={ledgerTypeFilter}
                onChange={(e) => setLedgerTypeFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Transaction Types</option>
                {TRANSACTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Earned or Redeemed"
                value={ledgerDirectionFilter}
                onChange={(e) =>
                  setLedgerDirectionFilter(
                    e.target.value as 'all' | 'Earned' | 'Redeemed'
                  )
                }
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">Earned &amp; Redeemed</option>
                <option value="Earned">Earned Only (+)</option>
                <option value="Redeemed">Redeemed Only (-)</option>
              </select>

              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="date"
                  aria-label="Date from"
                  value={ledgerDateFrom}
                  onChange={(e) => setLedgerDateFrom(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
                <span className="text-slate-400">–</span>
                <input
                  type="date"
                  aria-label="Date to"
                  value={ledgerDateTo}
                  onChange={(e) => setLedgerDateTo(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Transaction Type</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold text-right">Points</th>
                  <th className="px-4 py-3 font-semibold text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-500">
                      No transactions match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                        {tx.date}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                        {tx.userName}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                        {tx.type}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{tx.description}</td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          tx.points >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.points >= 0 ? `+${tx.points}` : tx.points}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {tx.balanceAfter.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* User Detail Drawer */}
        {selectedDetailUser && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedDetailUser.name} Points History`}
          >
            <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-base">
                    {selectedDetailUser.name} ({selectedDetailUser.userId})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Available: {selectedDetailUser.availablePoints.toLocaleString()} pts ·
                    Tier: {getUserMembershipStatus(selectedDetailUser.availablePoints).currentLevel.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLedgerUserId(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto flex-1 space-y-2.5">
                {transactions
                  .filter((t) => t.userId === selectedDetailUser.userId)
                  .map((tx) => (
                    <div
                      key={tx.id}
                      className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">{tx.description}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {tx.type} · {tx.date} · Balance: {tx.balanceAfter}
                        </p>
                      </div>
                      <span
                        className={`font-mono font-bold tabular-nums shrink-0 ${
                          tx.points >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.points >= 0 ? `+${tx.points}` : tx.points}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* Adjust Points Modal */}
        {adjustOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Adjust User Points"
          >
            <form
              onSubmit={handleConfirmAdjust}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Adjust User Points
                </h2>
                <button
                  type="button"
                  onClick={() => setAdjustOpen(false)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <label className="block font-medium text-slate-700">
                Select User
                <select
                  value={adjustUserId}
                  onChange={(e) => setAdjustUserId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                >
                  {loyaltyUsers.map((u) => (
                    <option key={u.userId} value={u.userId}>
                      {u.name} ({u.availablePoints} pts available)
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustMode('add')}
                  className={`py-2 rounded-lg font-semibold border cursor-pointer ${
                    adjustMode === 'add'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  Add Points (+)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustMode('deduct')}
                  className={`py-2 rounded-lg font-semibold border cursor-pointer ${
                    adjustMode === 'deduct'
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  Deduct Points (-)
                </button>
              </div>

              <label className="block font-medium text-slate-700">
                Points Amount
                <input
                  type="number"
                  min={1}
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </label>

              <label className="block font-medium text-slate-700">
                Reason *
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Goodwill credit for delayed reservation"
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>

              {adjustError && (
                <p className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {adjustError}
                </p>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustOpen(false)}
                  className="flex-1 py-2.5 border border-slate-200 rounded-lg font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-semibold cursor-pointer"
                >
                  Confirm Adjustment
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 4.5 MEMBERSHIP MANAGEMENT
  // ============================================================================
  if (section === 'loyalty_membership') {
    const sortedLevels = [...membershipLevels].sort(
      (a, b) => a.displayOrder - b.displayOrder
    );

    const openEditLevel = (lvl: LoyaltyMembershipLevel) => {
      setEditingLevel({ ...lvl });
      setLevelBenefitsText(lvl.benefits.join('\n'));
      setLevelError('');
    };

    const handleSaveLevel = (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingLevel) return;
      const benefits = levelBenefitsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const res = saveMembershipLevel({
        ...editingLevel,
        benefits: benefits.length > 0 ? benefits : ['Standard member perks'],
      });
      if (!res.ok) {
        setLevelError(res.error ?? 'Failed to save membership level.');
        return;
      }
      setEditingLevel(null);
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Membership Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Edit membership tier names, icons, point thresholds, benefits, and progression order.
          </p>
        </div>

        {/* Progression Preview */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Membership Progression Path
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {sortedLevels.map((lvl, idx) => {
              const IconComp = MEMBERSHIP_ICON_MAP[lvl.icon] ?? Award;
              const membersInTier = loyaltyUsers.filter(
                (u) =>
                  getUserMembershipStatus(u.availablePoints).currentLevel.id ===
                  lvl.id
              ).length;

              return (
                <div
                  key={lvl.id}
                  className={`rounded-xl border p-4 space-y-3 ${
                    lvl.status === 'Active'
                      ? 'border-slate-200 bg-white'
                      : 'border-slate-200 bg-slate-50 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-semibold">
                          Tier {idx + 1} · Order #{lvl.displayOrder}
                        </p>
                        <h3 className="font-display font-bold text-slate-900 text-sm">
                          {lvl.name}
                        </h3>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        lvl.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {lvl.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs border-y border-slate-100 py-2">
                    <span className="text-slate-500">Threshold</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {lvl.pointsThreshold.toLocaleString()} pts
                    </span>
                  </div>

                  <ul className="space-y-1 text-xs text-slate-600 min-h-[56px]">
                    {lvl.benefits.slice(0, 3).map((b) => (
                      <li key={b} className="truncate">
                        • {b}
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="text-slate-500 tabular-nums">
                      {membersInTier} member{membersInTier === 1 ? '' : 's'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleMembershipLevelStatus(lvl.id)}
                        className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 font-medium text-slate-600 cursor-pointer"
                      >
                        {lvl.status === 'Active' ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditLevel(lvl)}
                        className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Edit Membership Modal */}
        {editingLevel && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${editingLevel.name}`}
          >
            <form
              onSubmit={handleSaveLevel}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Edit Membership Tier
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingLevel(null)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <label className="block font-medium text-slate-700">
                Membership Name *
                <input
                  type="text"
                  required
                  value={editingLevel.name}
                  onChange={(e) =>
                    setEditingLevel({ ...editingLevel, name: e.target.value })
                  }
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>

              <div className="grid grid-cols-3 gap-3">
                <label className="block font-medium text-slate-700">
                  Icon
                  <select
                    value={editingLevel.icon}
                    onChange={(e) =>
                      setEditingLevel({
                        ...editingLevel,
                        icon: e.target.value as LoyaltyMembershipLevel['icon'],
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Award">Award</option>
                    <option value="Star">Star</option>
                    <option value="Crown">Crown</option>
                    <option value="Gem">Gem</option>
                  </select>
                </label>

                <label className="block font-medium text-slate-700">
                  Threshold (Pts)
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingLevel.pointsThreshold}
                    onChange={(e) =>
                      setEditingLevel({
                        ...editingLevel,
                        pointsThreshold: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg tabular-nums"
                  />
                </label>

                <label className="block font-medium text-slate-700">
                  Display Order
                  <input
                    type="number"
                    min={1}
                    required
                    value={editingLevel.displayOrder}
                    onChange={(e) =>
                      setEditingLevel({
                        ...editingLevel,
                        displayOrder: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg tabular-nums"
                  />
                </label>
              </div>

              <label className="block font-medium text-slate-700">
                Benefits (one per line)
                <textarea
                  rows={4}
                  value={levelBenefitsText}
                  onChange={(e) => setLevelBenefitsText(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </label>

              <label className="block font-medium text-slate-700">
                Status
                <select
                  value={editingLevel.status}
                  onChange={(e) =>
                    setEditingLevel({
                      ...editingLevel,
                      status: e.target.value as 'Active' | 'Inactive',
                    })
                  }
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>

              {levelError && (
                <p className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {levelError}
                </p>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingLevel(null)}
                  className="flex-1 py-2.5 border border-slate-200 rounded-lg font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-semibold cursor-pointer"
                >
                  Save Membership
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 4.6 REWARDS MANAGEMENT
  // ============================================================================
  if (section === 'loyalty_rewards') {
    const filteredRewards = rewards.filter((r) => {
      if (rewardStatusFilter !== 'all' && r.status !== rewardStatusFilter)
        return false;
      if (rewardSearch.trim()) {
        const q = rewardSearch.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.merchantName.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const handleSubmitModeration = (e: React.FormEvent) => {
      e.preventDefault();
      if (!moderationModal) return;
      moderateReward(
        moderationModal.reward.id,
        moderationModal.action,
        moderationNote
      );
      setModerationModal(null);
      setModerationNote('');
    };

    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Rewards Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review merchant-submitted rewards. Only Approved rewards appear in User App Rewards Marketplace.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={rewardSearch}
                onChange={(e) => setRewardSearch(e.target.value)}
                placeholder="Search reward or merchant..."
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <select
              aria-label="Filter rewards by status"
              value={rewardStatusFilter}
              onChange={(e) =>
                setRewardStatusFilter(
                  e.target.value as 'all' | LoyaltyRewardStatus
                )
              }
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="Pending Approval">Pending Approval</option>
              <option value="Approved">Approved (Active)</option>
              <option value="Draft">Draft</option>
              <option value="Rejected">Rejected</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            Showing <strong className="text-slate-900">{filteredRewards.length}</strong>{' '}
            of <strong className="text-slate-900">{rewards.length}</strong> rewards
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[920px]">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Reward Name</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold text-right">Original Price</th>
                <th className="px-4 py-3 font-semibold text-right">Required Points</th>
                <th className="px-4 py-3 font-semibold text-right">Available Qty</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRewards.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <SafeImage src={r.image} alt={r.name} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate max-w-[220px]">
                          {r.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {r.categoryTag} · Valid until {r.validUntil}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
                    {r.merchantName}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                    ${r.originalPrice.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-orange-600 tabular-nums">
                    {r.requiredPoints.toLocaleString()} pts
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                    {r.availableQuantity} / {r.totalQuantity}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <RewardStatusPill status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewingReward(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium text-slate-700 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View</span>
                      </button>

                      {(r.status === 'Pending Approval' ||
                        r.status === 'Draft' ||
                        r.status === 'Rejected') && (
                        <button
                          type="button"
                          onClick={() => moderateReward(r.id, 'approve')}
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                        >
                          Approve
                        </button>
                      )}

                      {r.status === 'Pending Approval' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setModerationModal({
                                reward: r,
                                action: 'request_changes',
                              });
                              setModerationNote('');
                            }}
                            className="px-2.5 py-1 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold cursor-pointer"
                          >
                            Request Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModerationModal({ reward: r, action: 'reject' });
                              setModerationNote('');
                            }}
                            className="px-2.5 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {r.status === 'Approved' && (
                        <button
                          type="button"
                          onClick={() => moderateReward(r.id, 'deactivate')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                        >
                          <PauseCircle className="w-3 h-3 text-amber-600" />
                          <span>Deactivate</span>
                        </button>
                      )}

                      {r.status === 'Inactive' && (
                        <button
                          type="button"
                          onClick={() => moderateReward(r.id, 'activate')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Activate</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* View Reward Detail Modal */}
        {viewingReward && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="View Reward Details"
          >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
              <div className="relative h-48 bg-slate-100">
                <SafeImage src={viewingReward.image} alt={viewingReward.name} />
                <button
                  type="button"
                  onClick={() => setViewingReward(null)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-slate-500 font-semibold">
                      {viewingReward.merchantName} · {viewingReward.categoryTag}
                    </p>
                    <h3 className="font-display font-bold text-slate-900 text-base mt-0.5">
                      {viewingReward.name}
                    </h3>
                  </div>
                  <RewardStatusPill status={viewingReward.status} />
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {viewingReward.description}
                </p>
                <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 text-center tabular-nums">
                  <div>
                    <p className="text-[11px] text-slate-500">Original Price</p>
                    <p className="font-bold text-slate-900">
                      ${viewingReward.originalPrice.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Required Points</p>
                    <p className="font-bold text-orange-600">
                      {viewingReward.requiredPoints} pts
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Remaining Qty</p>
                    <p className="font-bold text-slate-900">
                      {viewingReward.availableQuantity}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="font-semibold text-slate-700">Applicable Branches</p>
                  <p className="text-slate-600 mt-0.5">
                    {viewingReward.applicableBranches.join(' · ')}
                  </p>
                </div>
                {viewingReward.reviewNote && (
                  <p className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                    Review Note: {viewingReward.reviewNote}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Reject / Request Changes Modal */}
        {moderationModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Reward Review Decision"
          >
            <form
              onSubmit={handleSubmitModeration}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 text-xs"
            >
              <h2 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
                <MessageSquareWarning className="w-4 h-4 text-amber-600" />
                <span>
                  {moderationModal.action === 'reject'
                    ? `Reject "${moderationModal.reward.name}"`
                    : `Request Changes for "${moderationModal.reward.name}"`}
                </span>
              </h2>
              <label className="block font-medium text-slate-700">
                Feedback / Reason for Merchant *
                <textarea
                  rows={3}
                  required
                  value={moderationNote}
                  onChange={(e) => setModerationNote(e.target.value)}
                  placeholder="Provide clear instructions on pricing, branches, or photo quality..."
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModerationModal(null)}
                  className="flex-1 py-2.5 border border-slate-200 rounded-lg font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2.5 rounded-lg font-semibold text-white cursor-pointer ${
                    moderationModal.action === 'reject'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-orange-500 hover:bg-orange-600'
                  }`}
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 4.7 MERCHANT SETTLEMENT
  // ============================================================================
  if (section === 'loyalty_settlement') {
    const merchantOptions = Array.from(
      new Map(settlements.map((s) => [s.merchantId, s.merchantName])).entries()
    );
    const filteredSettlements = settlements.filter((s) => {
      if (
        settlementMerchantFilter !== 'all' &&
        s.merchantId !== settlementMerchantFilter
      )
        return false;
      if (
        settlementStatusFilter !== 'all' &&
        s.settlementStatus !== settlementStatusFilter
      )
        return false;
      return true;
    });

    const totalPending = filteredSettlements
      .filter((s) => s.settlementStatus === 'Pending')
      .reduce((acc, s) => acc + s.settlementAmount, 0);
    const totalCompleted = filteredSettlements
      .filter((s) => s.settlementStatus === 'Completed')
      .reduce((acc, s) => acc + s.settlementAmount, 0);

    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Merchant Settlement
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Simulated partner reward subsidy &amp; contribution reconciliation. Figures are mock examples with no fixed point-to-cash conversion rate.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <span className="text-xs text-slate-500">Total Redemption Units</span>
            <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
              {filteredSettlements.reduce((s, r) => s + r.redemptionQuantity, 0)}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <span className="text-xs text-slate-500">Pending Settlement</span>
            <p className="font-display font-bold text-2xl text-amber-600 mt-1 tabular-nums">
              ${totalPending.toFixed(2)}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <span className="text-xs text-slate-500">Completed Settlement</span>
            <p className="font-display font-bold text-2xl text-emerald-600 mt-1 tabular-nums">
              ${totalCompleted.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 text-xs">
          <select
            aria-label="Filter by Merchant"
            value={settlementMerchantFilter}
            onChange={(e) => setSettlementMerchantFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Merchants</option>
            {merchantOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Settlement Status"
            value={settlementStatusFilter}
            onChange={(e) =>
              setSettlementStatusFilter(
                e.target.value as 'all' | LoyaltySettlementStatus
              )
            }
            className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Settlement Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[920px]">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold">Reward</th>
                <th className="px-4 py-3 font-semibold text-right">Redemption Qty</th>
                <th className="px-4 py-3 font-semibold text-right">Original Price</th>
                <th className="px-4 py-3 font-semibold text-right">Merchant Contribution</th>
                <th className="px-4 py-3 font-semibold text-right">Platform Subsidy</th>
                <th className="px-4 py-3 font-semibold text-right">Settlement Amount</th>
                <th className="px-4 py-3 font-semibold">Settlement Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSettlements.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                    {s.merchantName}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{s.rewardName}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {s.redemptionQuantity}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    ${s.originalPrice.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    ${s.merchantContribution.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-orange-600">
                    ${s.platformSubsidy.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-slate-900">
                    ${s.settlementAmount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        s.settlementStatus === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {s.settlementStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {s.settlementStatus === 'Pending' ? (
                      <button
                        type="button"
                        onClick={() => markSettlementCompleted(s.id)}
                        className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 4.7B REDEMPTION MANAGEMENT
  // ============================================================================
  if (section === 'loyalty_redemptions') {
    const filteredVouchers = vouchers.filter((v) => {
      if (redemptionStatusFilter !== 'all' && v.status !== redemptionStatusFilter) {
        return false;
      }
      if (redemptionSearch.trim()) {
        const q = redemptionSearch.toLowerCase();
        return (
          v.voucherCode.toLowerCase().includes(q) ||
          v.rewardName.toLowerCase().includes(q) ||
          v.merchantName.toLowerCase().includes(q) ||
          v.userName.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const availableCount = vouchers.filter((v) => v.status === 'Available').length;
    const redeemedCount = vouchers.filter((v) => v.status === 'Redeemed').length;
    const totalBurnedPts = vouchers.reduce((sum, v) => sum + v.pointsUsed, 0);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Redemption Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Monitor user reward redemptions, voucher codes, merchant branch verification, and points burn volume.
            </p>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('loyalty_rewards')}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 self-start cursor-pointer"
            >
              Manage Rewards Catalog
            </button>
          )}
        </div>

        {redemptionNotice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-3">
            <span>{redemptionNotice}</span>
            <button
              type="button"
              onClick={() => setRedemptionNotice('')}
              className="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <span className="text-xs text-slate-500">Total Vouchers Issued</span>
            <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
              {vouchers.length}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <span className="text-xs text-slate-500">Available to Claim</span>
            <p className="font-display font-bold text-2xl text-orange-600 mt-1 tabular-nums">
              {availableCount}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <span className="text-xs text-slate-500">Redeemed at Merchants</span>
            <p className="font-display font-bold text-2xl text-emerald-600 mt-1 tabular-nums">
              {redeemedCount}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <span className="text-xs text-slate-500">Total Points Burned</span>
            <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
              {totalBurnedPts.toLocaleString()} pts
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={redemptionSearch}
              onChange={(e) => setRedemptionSearch(e.target.value)}
              placeholder="Search voucher code, reward, merchant, or user..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <select
            value={redemptionStatusFilter}
            onChange={(e) =>
              setRedemptionStatusFilter(
                e.target.value as 'all' | 'Available' | 'Redeemed' | 'Expired'
              )
            }
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Redeemed">Redeemed</option>
            <option value="Expired">Expired</option>
          </select>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Voucher Code</th>
                  <th className="px-4 py-3 font-semibold">Reward</th>
                  <th className="px-4 py-3 font-semibold">Merchant / Branch</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold text-right">Points</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVouchers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      No redemption vouchers match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredVouchers.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">
                        {v.voucherCode}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{v.rewardName}</p>
                        <p className="text-[11px] text-slate-500">Expires {v.expirationDate}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{v.merchantName}</p>
                        <p className="text-[11px] text-slate-500">{v.applicableBranch}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{v.userName}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-orange-600 tabular-nums">
                        {v.pointsUsed} pts
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${
                            v.status === 'Redeemed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : v.status === 'Available'
                              ? 'bg-orange-50 text-orange-700 border border-orange-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {v.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {v.status === 'Available' ? (
                          <button
                            type="button"
                            onClick={() => {
                              const res = confirmVoucherRedemption(
                                v.id,
                                v.merchantId,
                                v.applicableBranch
                              );
                              setRedemptionNotice(
                                res.ok
                                  ? `Voucher ${v.voucherCode} marked as Redeemed.`
                                  : res.error || 'Could not verify voucher.'
                              );
                            }}
                            className="px-2.5 py-1 rounded-md bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                          >
                            Confirm Redeem
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {v.redeemedAt ? `Verified ${v.redeemedAt.slice(0, 10)}` : 'Closed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 4.8 POINTS REPORTS
  // ============================================================================
  const popularRewards = [...rewards]
    .map((r) => {
      const redeemedUnits =
        Math.max(0, r.totalQuantity - r.availableQuantity) +
        vouchers.filter((v) => v.rewardId === r.id).length;
      return { reward: r, redeemedUnits };
    })
    .sort((a, b) => b.redeemedUnits - a.redeemedUnits);

  const merchantPerformance = Array.from(
    settlements.reduce((acc, s) => {
      const prev = acc.get(s.merchantId) ?? {
        merchantName: s.merchantName,
        redemptions: 0,
        settlementTotal: 0,
        activeRewards: 0,
      };
      acc.set(s.merchantId, {
        ...prev,
        redemptions: prev.redemptions + s.redemptionQuantity,
        settlementTotal: prev.settlementTotal + s.settlementAmount,
        activeRewards: rewards.filter(
          (r) => r.merchantId === s.merchantId && r.status === 'Approved'
        ).length,
      });
      return acc;
    }, new Map<string, { merchantName: string; redemptions: number; settlementTotal: number; activeRewards: number }>())
  ).map(([, val]) => val);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Points Reports &amp; Analytics
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Loyalty issuance, daily earn vs. burn velocity, popular rewards, and merchant performance.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Total Points Issued</span>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {dashboardStats.totalIssued.toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Total Points Redeemed</span>
          <p className="font-display font-bold text-2xl text-orange-600 mt-1 tabular-nums">
            {dashboardStats.totalRedeemed.toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Outstanding Points</span>
          <p className="font-display font-bold text-2xl text-emerald-600 mt-1 tabular-nums">
            {dashboardStats.outstandingPoints.toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Active Users</span>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {loyaltyUsers.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MiniTrendChart
          title="Daily Points Earned"
          subtitle="7-day issuance velocity"
          data={trendSeries.map((t) => ({ label: t.label, value: t.earned }))}
          color="#16A34A"
          unit="pts"
        />
        <MiniTrendChart
          title="Daily Points Redeemed"
          subtitle="7-day burn velocity"
          data={trendSeries.map((t) => ({ label: t.label, value: t.redeemed }))}
          color="#F97316"
          unit="pts"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-orange-600" />
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Popular Rewards
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Reward</th>
                <th className="px-4 py-2.5 font-semibold">Merchant</th>
                <th className="px-4 py-2.5 font-semibold text-right">Points</th>
                <th className="px-4 py-2.5 font-semibold text-right">Redemptions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {popularRewards.slice(0, 5).map(({ reward, redeemedUnits }) => (
                <tr key={reward.id}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {reward.name}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{reward.merchantName}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-orange-600">
                    {reward.requiredPoints}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-slate-900">
                    {redeemedUnits}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
            <Store className="w-4 h-4 text-orange-600" />
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Merchant Redemption Performance
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Merchant</th>
                <th className="px-4 py-2.5 font-semibold text-right">Active Rewards</th>
                <th className="px-4 py-2.5 font-semibold text-right">Redemptions</th>
                <th className="px-4 py-2.5 font-semibold text-right">Settlement Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {merchantPerformance.map((mp) => (
                <tr key={mp.merchantName}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {mp.merchantName}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {mp.activeRewards}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-emerald-700">
                    {mp.redemptions}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900">
                    ${mp.settlementTotal.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
};
