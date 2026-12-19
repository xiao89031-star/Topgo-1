import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Coins,
  Eye,
  Flame,
  Gift,
  Lock,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Store,
  Tag,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import {
  PlatformCommentSettings,
  PlatformCooldownSettings,
  PlatformCouponSettings,
  PlatformRankingDrawSettings,
  PlatformScoreRuleSettings,
} from '../../types/campaignRewards';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

export type PlatformCampaignSectionId =
  | 'campaign_dashboard'
  | 'campaign_merchants'
  | 'campaign_campaigns'
  | 'campaign_score_settings'
  | 'campaign_reward_settings'
  | 'campaign_reports';

function OrangeSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
        checked ? 'bg-orange-500' : 'bg-slate-300'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

// ============================================================================
// 1. PLATFORM CAMPAIGN DASHBOARD
// ============================================================================

const CampaignDashboardView: React.FC<{
  onNavigate: (id: string) => void;
}> = ({ onNavigate }) => {
  const {
    campaigns,
    merchants,
    users,
    coupons,
    scoreTransactions,
    commentSettings,
    couponSettings,
    approveCampaign,
    approveMerchant,
    resetPrototypeData,
  } = useCampaignRewards();

  const pendingCampaigns = campaigns.filter((c) => c.status === 'pending_review');
  const pendingMerchants = merchants.filter((m) => m.status === 'pending');
  const activeCampaigns = campaigns.filter((c) => c.status === 'active');
  const totalDistributed = scoreTransactions
    .filter((t) => t.amount > 0)
    .reduce((sum, t) => sum + t.amount, 0);
  const redeemedCoupons = coupons.filter((c) => c.status === 'redeemed').length;

  const kpis = [
    {
      label: 'Active Campaigns',
      value: activeCampaigns.length,
      note: `${pendingCampaigns.length} pending review`,
      icon: <Flame className="w-4 h-4 text-orange-600" />,
    },
    {
      label: 'Approved Merchants',
      value: merchants.filter((m) => m.status === 'active').length,
      note: `${pendingMerchants.length} awaiting approval`,
      icon: <Store className="w-4 h-4 text-orange-600" />,
    },
    {
      label: 'Daily Comment Limit',
      value: `${commentSettings.maxRewardedCommentsPerDay} / day`,
      note: 'First N eligible earn Score',
      icon: <MessageSquare className="w-4 h-4 text-orange-600" />,
    },
    {
      label: 'Global Coupon Validity',
      value: `${couponSettings.defaultValidityDays} days`,
      note: 'Non-overridable by merchants',
      icon: <Tag className="w-4 h-4 text-orange-600" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Campaign &amp; Rewards Command Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Platform Admin governance across User App, Merchant Console, and global campaign policies.
          </p>
        </div>
        <button
          type="button"
          onClick={resetPrototypeData}
          className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Mock State</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{k.label}</span>
              <span className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                {k.icon}
              </span>
            </div>
            <p className="font-display font-extrabold text-2xl text-slate-900 tabular-nums">
              {k.value}
            </p>
            <p className="text-[11px] text-slate-500">{k.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Campaign Review Queue */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Pending Campaign Reviews ({pendingCampaigns.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('campaign_campaigns')}
              className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
            >
              Open Review Queue
            </button>
          </div>

          {pendingCampaigns.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              All submitted merchant campaigns have been reviewed.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingCampaigns.map((camp) => (
                <div key={camp.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{camp.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {camp.merchantName} · {camp.prizeTiers.length} reward tiers
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => approveCampaign(camp.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Approve Live
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Merchant Approvals */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Pending Merchant Approvals ({pendingMerchants.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('campaign_merchants')}
              className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
            >
              Manage Merchants
            </button>
          </div>

          {pendingMerchants.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No pending merchant campaign applications.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingMerchants.map((m) => (
                <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{m.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {m.category} · {m.location}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => approveMerchant(m.id)}
                    className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Approve Merchant
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Connected Rule Summary */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="space-y-1">
          <p className="font-bold text-slate-900">1. Campaign Creation Gate</p>
          <p className="text-slate-500 leading-relaxed">
            Only Platform Admin-approved merchants can unlock Create Campaign. Every submitted campaign awaits Admin review before User App visibility.
          </p>
        </div>
        <div className="space-y-1">
          <p className="font-bold text-slate-900">2. Daily Comment Earning Cap</p>
          <p className="text-slate-500 leading-relaxed">
            Users may post multiple comments per campaign; only the first{' '}
            <strong>{commentSettings.maxRewardedCommentsPerDay}</strong> eligible comments per day earn Score.
          </p>
        </div>
        <div className="space-y-1">
          <p className="font-bold text-slate-900">3. Global Coupon Expiration</p>
          <p className="text-slate-500 leading-relaxed">
            All winner coupons inherit the global{' '}
            <strong>{couponSettings.defaultValidityDays}-day</strong> validity ({totalDistributed.toLocaleString()} Score distributed · {redeemedCoupons}/{coupons.length} redeemed across {users.length} active sample users).
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. MERCHANT MANAGEMENT & APPROVAL
// ============================================================================

const MerchantApprovalView: React.FC = () => {
  const { merchants, campaigns, approveMerchant, rejectMerchant, toggleMerchantStatus } =
    useCampaignRewards();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'rejected' | 'suspended'>('all');

  const filtered = merchants.filter((m) => {
    if (statusFilter !== 'all' && m.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return m.name.toLowerCase().includes(q) || m.location.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Merchant Management &amp; Approval
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Only Platform Admin-approved merchants (status: Active) can access Create Campaign in Merchant Console.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search merchant name or location..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Approved (Can Create)</option>
          <option value="pending">Pending Approval</option>
          <option value="suspended">Suspended</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold">Location</th>
                <th className="px-4 py-3 font-semibold text-right">Campaigns</th>
                <th className="px-4 py-3 font-semibold">Campaign Creation Access</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((m) => {
                const count = campaigns.filter((c) => c.merchantId === m.id).length;
                const canCreate = m.status === 'active';
                return (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          <SafeImage src={m.logoUrl} alt={m.name} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{m.name}</p>
                          <p className="text-[11px] text-slate-500">{m.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{m.location}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{count}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[11px] font-semibold ${
                          canCreate ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {canCreate ? 'Unlocked' : 'Locked until approved'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={m.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {m.status !== 'active' && (
                          <button
                            type="button"
                            onClick={() => approveMerchant(m.id)}
                            className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {m.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => rejectMerchant(m.id)}
                            className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        )}
                        {(m.status === 'active' || m.status === 'suspended') && (
                          <button
                            type="button"
                            onClick={() => toggleMerchantStatus(m.id)}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                          >
                            {m.status === 'active' ? 'Suspend' : 'Reactivate'}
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
      </div>
    </div>
  );
};

// ============================================================================
// 3. CAMPAIGN MANAGEMENT & REVIEW
// ============================================================================

const CampaignReviewView: React.FC = () => {
  const {
    campaigns,
    participations,
    approveCampaign,
    rejectCampaign,
    toggleCampaignPause,
    runSimulatedDraw,
  } = useCampaignRewards();

  const [statusFilter, setStatusFilter] = useState('all');
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const inspected = campaigns.find((c) => c.id === inspectId);
  const filtered = campaigns.filter((c) => statusFilter === 'all' || c.status === statusFilter);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Campaign Management &amp; Review
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Every merchant campaign submission enters Pending Review and requires Platform Admin approval before going live in TopGo User App.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'pending_review', 'active', 'paused', 'rejected', 'ended'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer border ${
              statusFilter === s
                ? 'bg-orange-500 text-white border-orange-500'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Campaign &amp; Shop</th>
                <th className="px-4 py-3 font-semibold">Dates</th>
                <th className="px-4 py-3 font-semibold text-right">Prize Tiers</th>
                <th className="px-4 py-3 font-semibold text-right">Participants</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((camp) => {
                const count = participations.filter((p) => p.campaignId === camp.id).length;
                return (
                  <tr key={camp.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{camp.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {camp.merchantName} · {camp.storeLocation}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums">
                      {camp.startDate} – {camp.endDate}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {camp.prizeTiers.length}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{count}</td>
                    <td className="px-4 py-3">
                      <StatusLabel status={camp.status === 'pending_review' ? 'pending' : camp.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectId(camp.id)}
                          className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
                          title="Inspect 4-Step Details"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-700" />
                        </button>
                        {camp.status === 'pending_review' && (
                          <>
                            <button
                              type="button"
                              onClick={() => approveCampaign(camp.id)}
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectId(camp.id)}
                              className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                        {(camp.status === 'active' || camp.status === 'paused') && (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleCampaignPause(camp.id)}
                              className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              {camp.status === 'active' ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5" />
                                  <span>Pause</span>
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  <span>Resume</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => runSimulatedDraw(camp.id)}
                              className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                            >
                              Run Draw
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Modal */}
      {inspected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-5 space-y-4 max-h-[85vh] overflow-y-auto text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-orange-600 font-semibold">Campaign 4-Step Audit</p>
                <h2 className="font-display font-bold text-base text-slate-900">
                  {inspected.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectId(null)}
                className="px-2.5 py-1 rounded border border-slate-200 text-slate-600 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <p className="text-slate-400">1. Shop Details</p>
                <p className="font-bold text-slate-900">{inspected.merchantName}</p>
                <p className="text-slate-600">{inspected.shopDetails?.location || inspected.storeLocation}</p>
              </div>
              <div>
                <p className="text-slate-400">2. Campaign Item</p>
                <p className="font-bold text-slate-900">{inspected.category}</p>
                <p className="text-slate-600">Entry Cost: {inspected.entryScoreCost} Score</p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-slate-900">
                3 &amp; 4. Rank Rewards + Random Draw ({inspected.prizeTiers.length})
              </p>
              {inspected.prizeTiers.map((t) => (
                <div
                  key={t.id}
                  className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-bold text-slate-900">{t.prizeName}</p>
                    <p className="text-[11px] text-slate-500">
                      {t.isRandomReward
                        ? `Random Draw · ${t.randomWinnersCount ?? t.prizeQuantity} winners`
                        : `Rank ${t.rankFrom}–${t.rankTo} · ${t.prizeQuantity} winners (${t.rewardType})`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-3 text-xs">
            <h2 className="font-display font-bold text-sm text-slate-900">
              Reject Campaign Submission
            </h2>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Provide policy or prize reason for rejection..."
              className="w-full p-2.5 rounded-lg border border-slate-200"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectId(null);
                  setRejectReason('');
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  rejectCampaign(rejectId, rejectReason);
                  setRejectId(null);
                  setRejectReason('');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. SCORE SETTINGS (Rules + Daily N Comment Limit + Hourly Cooldown)
// ============================================================================

const ScoreSettingsView: React.FC = () => {
  const {
    scoreRules,
    commentSettings,
    cooldownSettings,
    updateScoreRules,
    updateCommentSettings,
    updateCooldownSettings,
  } = useCampaignRewards();

  const [scoreDraft, setScoreDraft] = useState<PlatformScoreRuleSettings>(scoreRules);
  const [commentDraft, setCommentDraft] = useState<PlatformCommentSettings>(commentSettings);
  const [cooldownDraft, setCooldownDraft] = useState<PlatformCooldownSettings>(cooldownSettings);

  const handleSaveAll = () => {
    updateScoreRules(scoreDraft);
    updateCommentSettings(commentDraft);
    updateCooldownSettings({
      ...cooldownDraft,
      defaultScorePerClaim: scoreDraft.hourlyClaim.amount,
      enabled: scoreDraft.hourlyClaim.enabled,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Score Settings &amp; Comment Limits
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure Registration, Hourly Claim, Invite Friend, Comment Scores, Hourly Cooldown, and Daily Rewarded Comment Limit (N).
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveAll}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save All Score Settings</span>
        </button>
      </div>

      {/* Earning Amounts */}
      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {(
          [
            { key: 'registration', title: 'Registration Score', desc: 'One-time welcome Score for new registrations.' },
            { key: 'hourlyClaim', title: 'Hourly Claim Score', desc: 'Periodic drop claimed by users on Earn Scores / Campaigns.' },
            { key: 'invitation', title: 'Invite Friends Score', desc: 'Credited when a referred friend registers on TopGo.' },
            { key: 'textComment', title: 'Text Comment Score', desc: 'Earned per eligible text comment within daily N limit.' },
            { key: 'photoComment', title: 'Media Upload Comment Score', desc: 'Earned per eligible photo/media comment within daily N limit.' },
          ] as const
        ).map((item) => {
          const rule = scoreDraft[item.key];
          return (
            <div key={item.key} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-slate-900 text-sm">{item.title}</p>
                <p className="text-slate-500 mt-0.5">{item.desc}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <input
                  type="number"
                  min={0}
                  value={rule.amount}
                  onChange={(e) =>
                    setScoreDraft((prev) => ({
                      ...prev,
                      [item.key]: {
                        ...prev[item.key],
                        amount: Math.max(0, Number(e.target.value) || 0),
                      },
                    }))
                  }
                  className="w-24 h-9 px-2.5 rounded-lg border border-slate-200 font-mono font-bold text-right tabular-nums"
                />
                <OrangeSwitch
                  checked={rule.enabled}
                  onChange={(enabled) =>
                    setScoreDraft((prev) => ({
                      ...prev,
                      [item.key]: { ...prev[item.key], enabled },
                    }))
                  }
                  label={`Toggle ${item.title}`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Rule 2: Configurable Daily Comment Earning Limit N & Cooldown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-orange-500" />
            <span>Comment Earning Limits (Daily N Rule)</span>
          </h2>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-800">Allow Multiple Comments</p>
              <p className="text-[11px] text-slate-500">Users can submit multiple comments even after N</p>
            </div>
            <OrangeSwitch
              checked={commentDraft.allowMultipleComments}
              onChange={(allowMultipleComments) =>
                setCommentDraft((p) => ({ ...p, allowMultipleComments }))
              }
              label="Allow multiple comments"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-800">Enable Comment Score Rewards</p>
              <p className="text-[11px] text-slate-500">Master toggle for comment Score rewards</p>
            </div>
            <OrangeSwitch
              checked={commentDraft.commentRewardsEnabled}
              onChange={(commentRewardsEnabled) =>
                setCommentDraft((p) => ({ ...p, commentRewardsEnabled }))
              }
              label="Enable comment rewards"
            />
          </div>
          <div>
            <label className="font-bold text-slate-800 block mb-1">
              Rewarded Comments Per Day (N)
            </label>
            <input
              type="number"
              min={0}
              value={commentDraft.maxRewardedCommentsPerDay}
              onChange={(e) =>
                setCommentDraft((p) => ({
                  ...p,
                  maxRewardedCommentsPerDay: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono font-bold tabular-nums"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Only a user’s first {commentDraft.maxRewardedCommentsPerDay} eligible comments per day earn Score. Syncs immediately to User App!
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-orange-500" />
            <span>Hourly Drop Cooldown Timer</span>
          </h2>
          <div>
            <label className="font-bold text-slate-800 block mb-1">
              Cooldown Interval (Minutes)
            </label>
            <input
              type="number"
              min={1}
              value={cooldownDraft.defaultCooldownMinutes}
              onChange={(e) =>
                setCooldownDraft((p) => ({
                  ...p,
                  defaultCooldownMinutes: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono font-bold tabular-nums"
            />
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Controls how frequently TopGo User App users can claim the Hourly Score Bonus (+{scoreDraft.hourlyClaim.amount} Score).
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. REWARD SETTINGS (Global Coupon Validity + Draw Rules)
// ============================================================================

const RewardSettingsView: React.FC = () => {
  const {
    couponSettings,
    rankingDrawSettings,
    updateCouponSettings,
    updateRankingDrawSettings,
  } = useCampaignRewards();

  const [couponDraft, setCouponDraft] = useState<PlatformCouponSettings>(couponSettings);
  const [drawDraft, setDrawDraft] = useState<PlatformRankingDrawSettings>(rankingDrawSettings);

  const handleSave = () => {
    updateCouponSettings(couponDraft);
    updateRankingDrawSettings(drawDraft);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Reward Settings &amp; Global Coupon Policy
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Platform Admin globally controls coupon expiration and draw rules. Merchants cannot override coupon validity.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Reward Settings</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-orange-500" />
              <span>Global Coupon Validity</span>
            </h2>
            <span className="text-[11px] font-semibold text-orange-700">Platform Locked</span>
          </div>
          <div>
            <label className="font-bold text-slate-800 block mb-1">
              Coupon Expiration Period (Days)
            </label>
            <input
              type="number"
              min={1}
              value={couponDraft.defaultValidityDays}
              onChange={(e) =>
                setCouponDraft((p) => ({
                  ...p,
                  defaultValidityDays: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="font-bold text-slate-800 block mb-1">Coupon Code Prefix</label>
            <input
              type="text"
              value={couponDraft.codePrefix}
              onChange={(e) => setCouponDraft((p) => ({ ...p, codePrefix: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono font-bold uppercase"
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="font-semibold text-slate-800">Enforce One-Time Redemption</p>
              <p className="text-[11px] text-slate-500">Prevent duplicate use at merchant counters</p>
            </div>
            <OrangeSwitch
              checked={couponDraft.oneTimeRedemptionOnly}
              onChange={(oneTimeRedemptionOnly) =>
                setCouponDraft((p) => ({ ...p, oneTimeRedemptionOnly }))
              }
              label="Toggle one-time redemption"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-orange-500" />
            <span>Ranking &amp; Random Draw Policy</span>
          </h2>
          <div>
            <label className="font-bold text-slate-800 block mb-1">Leaderboard Tie-Breaker</label>
            <select
              value={drawDraft.tieBreakerRule}
              onChange={(e) =>
                setDrawDraft((p) => ({
                  ...p,
                  tieBreakerRule: e.target.value as PlatformRankingDrawSettings['tieBreakerRule'],
                }))
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white"
            >
              <option value="Earliest Score Reached">Earliest Score Reached</option>
              <option value="Highest Comment Activity">Highest Comment Activity</option>
              <option value="Earliest Join Time">Earliest Join Time</option>
            </select>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-800">Prevent Duplicate Winners</p>
              <p className="text-[11px] text-slate-500">One prize per user per campaign draw</p>
            </div>
            <OrangeSwitch
              checked={drawDraft.preventDuplicateWinners}
              onChange={(preventDuplicateWinners) =>
                setDrawDraft((p) => ({ ...p, preventDuplicateWinners }))
              }
              label="Prevent duplicate winners"
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-800">Auto-Issue Winner Coupons</p>
              <p className="text-[11px] text-slate-500">Generate coupon immediately on draw</p>
            </div>
            <OrangeSwitch
              checked={drawDraft.autoIssueWinnerCoupons}
              onChange={(autoIssueWinnerCoupons) =>
                setDrawDraft((p) => ({ ...p, autoIssueWinnerCoupons }))
              }
              label="Auto issue coupons"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. REPORTS & ANALYTICS
// ============================================================================

const ReportsAnalyticsView: React.FC = () => {
  const { campaigns, participations, comments, coupons, scoreTransactions, auditLogs } =
    useCampaignRewards();

  const minted = scoreTransactions
    .filter((t) => t.amount > 0)
    .reduce((acc, t) => acc + t.amount, 0);
  const spent = Math.abs(
    scoreTransactions.filter((t) => t.amount < 0).reduce((acc, t) => acc + t.amount, 0)
  );
  const redeemedCount = coupons.filter((c) => c.status === 'redeemed').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Campaign Reports &amp; Analytics
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time analytics aggregated across TopGo User App, Merchant Console, and Platform CMS.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-slate-500">Total Participations</p>
          <p className="font-display font-extrabold text-2xl text-slate-900 tabular-nums mt-1">
            {participations.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-slate-500">Score Earned / Spent</p>
          <p className="font-display font-extrabold text-2xl text-orange-600 tabular-nums mt-1">
            {minted} / {spent}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-slate-500">Campaign Comments</p>
          <p className="font-display font-extrabold text-2xl text-slate-900 tabular-nums mt-1">
            {comments.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-slate-500">Coupon Redemption</p>
          <p className="font-display font-extrabold text-2xl text-emerald-700 tabular-nums mt-1">
            {redeemedCount} / {coupons.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Campaign Performance Breakdown
          </h2>
          <div className="divide-y divide-slate-100 text-xs">
            {campaigns.map((c) => {
              const pCount = participations.filter((p) => p.campaignId === c.id).length;
              const cScore = participations
                .filter((p) => p.campaignId === c.id)
                .reduce((s, p) => s + p.scoreInvested, 0);
              return (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{c.title}</p>
                    <p className="text-[11px] text-slate-500">{c.merchantName}</p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="font-mono font-bold text-slate-900">{pCount} joined</p>
                    <p className="text-[11px] text-orange-600 font-semibold">{cScore} Score</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Live Cross-System Audit Log ({auditLogs.length})
          </h2>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto text-xs">
            {auditLogs.slice(0, 10).map((log) => (
              <div key={log.id} className="py-2.5 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">
                    {log.action} · {log.target}
                  </span>
                  <span className="text-[10px] text-slate-400 tabular-nums">{log.timestamp}</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  {log.platform} ({log.actor}): {log.details}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN EXPORT
// ============================================================================

export const PlatformCampaignModules: React.FC<{
  section: PlatformCampaignSectionId;
  onNavigate: (id: string) => void;
}> = ({ section, onNavigate }) => {
  switch (section) {
    case 'campaign_dashboard':
      return <CampaignDashboardView onNavigate={onNavigate} />;
    case 'campaign_merchants':
      return <MerchantApprovalView />;
    case 'campaign_campaigns':
      return <CampaignReviewView />;
    case 'campaign_score_settings':
      return <ScoreSettingsView />;
    case 'campaign_reward_settings':
      return <RewardSettingsView />;
    case 'campaign_reports':
      return <ReportsAnalyticsView />;
    default:
      return null;
  }
};
