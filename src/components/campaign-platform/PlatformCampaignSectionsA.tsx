import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Coins,
  Eye,
  Flame,
  PauseCircle,
  PlayCircle,
  Search,
  Store,
  Tag,
  TrendingUp,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { Campaign, CampaignMerchant, CampaignUser } from '../../types/campaignRewards';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

export type PlatformCmsSection =
  | 'dashboard'
  | 'campaigns'
  | 'merchants'
  | 'score_rules'
  | 'comment_settings'
  | 'cooldown_settings'
  | 'ranking_draw'
  | 'coupon_settings'
  | 'users'
  | 'reports'
  | 'system_settings'
  | 'audit_logs';

export const PlatformDashboardSection: React.FC<{
  onNavigate: (sec: PlatformCmsSection) => void;
}> = ({ onNavigate }) => {
  const {
    users,
    merchants,
    campaigns,
    coupons,
    approveCampaign,
    approveMerchant,
    rejectMerchant,
  } = useCampaignRewards();

  const totalScoreIssued = users.reduce((s, u) => s + u.lifetimeScoreEarned, 0);
  const totalScoreUsed = users.reduce((s, u) => s + u.lifetimeScoreUsed, 0);
  const activeCampaigns = campaigns.filter((c) => c.status === 'active').length;
  const totalRewardsPool = campaigns.reduce(
    (sum, c) =>
      sum +
      c.prizeTiers.reduce(
        (ts, t) => ts + (t.isRandomReward ? t.randomWinnersCount ?? t.prizeQuantity : t.prizeQuantity),
        0
      ),
    0
  );
  const redeemedCoupons = coupons.filter((c) => c.status === 'redeemed').length;

  const kpis = [
    { label: 'Total Users', value: users.length.toLocaleString(), icon: Users, nav: 'users' as const },
    { label: 'Total Merchants', value: merchants.length.toLocaleString(), icon: Store, nav: 'merchants' as const },
    { label: 'Total Campaigns', value: campaigns.length.toLocaleString(), icon: Flame, nav: 'campaigns' as const },
    { label: 'Active Campaigns', value: activeCampaigns.toLocaleString(), icon: CheckCircle2, nav: 'campaigns' as const },
    { label: 'Total Score Issued', value: totalScoreIssued.toLocaleString(), icon: Coins, nav: 'score_rules' as const },
    { label: 'Total Score Used', value: totalScoreUsed.toLocaleString(), icon: TrendingUp, nav: 'reports' as const },
    { label: 'Total Rewards', value: totalRewardsPool.toLocaleString(), icon: Award, nav: 'ranking_draw' as const },
    {
      label: 'Coupon Redemption',
      value: `${redeemedCoupons} / ${coupons.length}`,
      icon: Tag,
      nav: 'coupon_settings' as const,
    },
  ];

  const pendingCampaigns = campaigns.filter((c) => c.status === 'pending_review');
  const pendingMerchants = merchants.filter((m) => m.status === 'pending');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-2xl">
          Platform Campaign &amp; Rewards Dashboard
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Global oversight across user Score activity, merchant campaigns, prize tiers, and coupon redemptions.
        </p>
      </div>

      {/* 8 Requested KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.nav)}
              className="bg-white rounded-xl border border-slate-200 p-4 text-left hover:border-orange-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{kpi.label}</span>
                <Icon className="w-4 h-4 text-orange-500 shrink-0" />
              </div>
              <p className="font-display font-bold text-2xl text-slate-900 mt-2 tabular-nums">
                {kpi.value}
              </p>
            </button>
          );
        })}
      </div>

      {/* Approval Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Pending Campaign Approvals ({pendingCampaigns.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('campaigns')}
              className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          {pendingCampaigns.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 text-center">
              All submitted merchant campaigns have been reviewed.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingCampaigns.map((camp) => (
                <div key={camp.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{camp.title}</p>
                    <p className="text-slate-500 mt-0.5">
                      {camp.merchantName} · {camp.prizeTiers.length} prize tier(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => approveCampaign(camp.id)}
                    className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold shrink-0 cursor-pointer"
                  >
                    Approve
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Merchant Applications ({pendingMerchants.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('merchants')}
              className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
            >
              Manage Merchants
            </button>
          </div>
          {pendingMerchants.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 text-center">
              No pending merchant applications.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingMerchants.map((m) => (
                <div key={m.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{m.name}</p>
                    <p className="text-slate-500 mt-0.5">
                      {m.category} · Applied {m.appliedAt}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => approveMerchant(m.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectMerchant(m.id)}
                      className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export const PlatformCampaignManagementSection: React.FC = () => {
  const {
    campaigns,
    merchants,
    participations,
    approveCampaign,
    rejectCampaign,
    toggleCampaignPause,
  } = useCampaignRewards();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [merchantFilter, setMerchantFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [inspecting, setInspecting] = useState<Campaign | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Campaign | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (merchantFilter !== 'all' && c.merchantId !== merchantFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.merchantName.toLowerCase().includes(q) ||
          c.storeLocation.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [campaigns, statusFilter, merchantFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Campaign Management
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Review merchant campaigns, inspect dynamic prize configurations, and approve or pause live campaigns.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search campaign title, merchant, or branch..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="pending_review">Pending Review</option>
          <option value="paused">Paused</option>
          <option value="draft">Draft</option>
          <option value="ended">Ended</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          value={merchantFilter}
          onChange={(e) => {
            setMerchantFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Merchants</option>
          {merchants.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold">Schedule</th>
                <th className="px-4 py-3 font-semibold text-right">Prize Tiers</th>
                <th className="px-4 py-3 font-semibold text-right">Participants</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No campaigns match the current filters.
                  </td>
                </tr>
              ) : (
                paginated.map((camp) => {
                  const joined = participations.filter((p) => p.campaignId === camp.id).length;
                  return (
                    <tr key={camp.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{camp.title}</p>
                        <p className="text-[11px] text-slate-500">{camp.category}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium">{camp.merchantName}</td>
                      <td className="px-4 py-3 text-slate-500 tabular-nums">
                        {camp.startDate} – {camp.endDate}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                        {camp.prizeTiers.length} tier(s)
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                        {joined}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel
                          status={
                            camp.status === 'pending_review'
                              ? 'pending'
                              : camp.status === 'paused'
                              ? 'inactive'
                              : camp.status
                          }
                        />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspecting(camp)}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                          {camp.status === 'pending_review' && (
                            <>
                              <button
                                type="button"
                                onClick={() => approveCampaign(camp.id)}
                                className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectTarget(camp);
                                  setRejectReason('');
                                }}
                                className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {(camp.status === 'active' || camp.status === 'paused') && (
                            <button
                              type="button"
                              onClick={() => toggleCampaignPause(camp.id)}
                              className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              {camp.status === 'active' ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Pause</span>
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Resume</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span className="tabular-nums">
            Showing {paginated.length} of {filtered.length} campaigns
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span className="px-2 font-mono tabular-nums">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Campaign Detail Inspection Modal */}
      {inspecting && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Campaign Detail"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {inspecting.title}
                </h2>
                <p className="text-xs text-slate-500">
                  {inspecting.merchantName} · {inspecting.storeLocation}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="h-40 rounded-xl overflow-hidden bg-slate-100">
                <SafeImage src={inspecting.coverImage} alt={inspecting.title} />
              </div>
              <p className="text-slate-700 leading-relaxed">{inspecting.description}</p>
              <div className="grid grid-cols-3 gap-3 bg-slate-50 rounded-xl p-3">
                <div>
                  <span className="text-slate-500 block">Start Date</span>
                  <span className="font-mono font-semibold tabular-nums">{inspecting.startDate}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">End Date</span>
                  <span className="font-mono font-semibold tabular-nums">{inspecting.endDate}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Entry Cost</span>
                  <span className="font-mono font-semibold tabular-nums">{inspecting.entryScoreCost} Score</span>
                </div>
              </div>

              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm mb-2">
                  Merchant Dynamic Prize Configuration ({inspecting.prizeTiers.length} Tiers)
                </h3>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {inspecting.prizeTiers.map((tier) => (
                    <div key={tier.id} className="p-3 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                        <SafeImage src={tier.prizeImage} alt={tier.prizeName} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900">{tier.prizeName}</p>
                        <p className="text-slate-500 mt-0.5 tabular-nums">
                          {tier.rewardType} ·{' '}
                          {tier.isRandomReward
                            ? `Random Draw (${tier.randomWinnersCount ?? tier.prizeQuantity} winners, Rank ${tier.rankFrom}+)`
                            : `Rank ${tier.rankFrom}–${tier.rankTo} (${tier.prizeQuantity} prizes)`}
                          {tier.discountPercentage ? ` · ${tier.discountPercentage}% OFF` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl">
            <h3 className="font-display font-bold text-slate-900 text-base">
              Reject Campaign: {rejectTarget.title}
            </h3>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Provide reason for rejection..."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  rejectCampaign(rejectTarget.id, rejectReason);
                  setRejectTarget(null);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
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

export const PlatformMerchantManagementSection: React.FC = () => {
  const {
    merchants,
    campaigns,
    approveMerchant,
    rejectMerchant,
    toggleMerchantStatus,
  } = useCampaignRewards();
  const [tab, setTab] = useState<'all' | 'pending'>('all');
  const [search, setSearch] = useState('');
  const [selectedMerchant, setSelectedMerchant] = useState<CampaignMerchant | null>(null);

  const filtered = merchants.filter((m) => {
    if (tab === 'pending' && m.status !== 'pending') return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Merchant Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review new merchant applications, inspect profiles, and audit merchant campaign history.
          </p>
        </div>
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg text-xs self-start">
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'all' ? 'bg-white text-slate-900' : 'text-slate-600'
            }`}
          >
            All Merchants ({merchants.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('pending')}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'pending' ? 'bg-white text-slate-900' : 'text-slate-600'
            }`}
          >
            Applications ({merchants.filter((m) => m.status === 'pending').length})
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search merchant name or category..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Location</th>
                <th className="px-4 py-3 font-semibold text-right">Campaigns</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((m) => {
                const count = campaigns.filter((c) => c.merchantId === m.id).length;
                return (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{m.name}</p>
                      <p className="text-[11px] text-slate-500">{m.contactEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{m.category}</td>
                    <td className="px-4 py-3 text-slate-600">{m.location}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{count}</td>
                    <td className="px-4 py-3">
                      <StatusLabel status={m.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedMerchant(m)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          Profile &amp; History
                        </button>
                        {m.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => approveMerchant(m.id)}
                              className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => rejectMerchant(m.id)}
                              className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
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

      {selectedMerchant && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {selectedMerchant.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedMerchant.category} · {selectedMerchant.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMerchant(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {selectedMerchant.description}
            </p>
            <div>
              <h3 className="font-bold text-xs text-slate-900 mb-2">
                Campaign History
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-56 overflow-y-auto">
                {campaigns.filter((c) => c.merchantId === selectedMerchant.id).length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">
                    No campaigns created yet.
                  </p>
                ) : (
                  campaigns
                    .filter((c) => c.merchantId === selectedMerchant.id)
                    .map((c) => (
                      <div key={c.id} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-slate-900">{c.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {c.startDate} – {c.endDate} · {c.prizeTiers.length} tiers
                          </p>
                        </div>
                        <StatusLabel status={c.status} />
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const PlatformUserManagementSection: React.FC = () => {
  const { users, participations, adjustUserScore, toggleUserStatus } = useCampaignRewards();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 6;
  const [adjustTarget, setAdjustTarget] = useState<CampaignUser | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('50');
  const [adjustReason, setAdjustReason] = useState('');

  const filtered = users.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.city.toLowerCase().includes(q)
    );
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">User Management</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          View TopGo participant accounts, Score balances, referral counts, and apply manual Score adjustments.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search user name, email, or city..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">City</th>
                <th className="px-4 py-3 font-semibold text-right">Available Score</th>
                <th className="px-4 py-3 font-semibold text-right">Campaigns Joined</th>
                <th className="px-4 py-3 font-semibold text-right">Invites</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{u.name}</p>
                    <p className="text-[11px] text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.city}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-orange-600 tabular-nums">
                    {u.availableScore}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {participations.filter((p) => p.userId === u.id).length}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {u.invitedCount}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={u.status} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustTarget(u);
                          setAdjustAmount('50');
                          setAdjustReason('');
                        }}
                        className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                      >
                        Adjust Score
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleUserStatus(u.id)}
                        className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                      >
                        {u.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span className="tabular-nums">
            {filtered.length} total users
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span className="px-2 font-mono tabular-nums">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {adjustTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl">
            <h3 className="font-display font-bold text-slate-900 text-base">
              Adjust Score for {adjustTarget.name}
            </h3>
            <div className="space-y-2 text-xs">
              <label className="font-semibold text-slate-700 block">
                Score Delta (use negative to deduct)
              </label>
              <input
                type="number"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono"
              />
              <label className="font-semibold text-slate-700 block">Reason</label>
              <input
                type="text"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="e.g. Support compensation bonus"
                className="w-full h-10 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  adjustUserScore(adjustTarget.id, Number(adjustAmount) || 0, adjustReason);
                  setAdjustTarget(null);
                }}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Apply Adjustment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const PlatformReportsSection: React.FC = () => {
  const { campaigns, participations, coupons, users, comments } = useCampaignRewards();

  const totalIssued = users.reduce((s, u) => s + u.lifetimeScoreEarned, 0);
  const totalUsed = users.reduce((s, u) => s + u.lifetimeScoreUsed, 0);
  const utilizationPct = totalIssued > 0 ? Math.round((totalUsed / totalIssued) * 100) : 0;
  const redeemedCount = coupons.filter((c) => c.status === 'redeemed').length;
  const redemptionRate =
    coupons.length > 0 ? Math.round((redeemedCount / coupons.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Reports &amp; Analytics
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Score economy velocity, campaign participation performance, and coupon redemption analytics.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Score Utilization Rate</span>
          <p className="font-display font-bold text-2xl text-orange-600 mt-1 tabular-nums">
            {utilizationPct}%
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Coupon Redemption Rate</span>
          <p className="font-display font-bold text-2xl text-emerald-600 mt-1 tabular-nums">
            {redemptionRate}%
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Total Campaign Entries</span>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {participations.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Community Comments</span>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {comments.length}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-orange-500" />
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Campaign Engagement Breakdown
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold text-right">Participants</th>
                <th className="px-4 py-3 font-semibold text-right">Total Score Invested</th>
                <th className="px-4 py-3 font-semibold text-right">Coupons Issued</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.map((camp) => {
                const parts = participations.filter((p) => p.campaignId === camp.id);
                const totalScore = parts.reduce((s, p) => s + p.scoreInvested, 0);
                const campCoupons = coupons.filter((cp) => cp.campaignId === camp.id).length;
                return (
                  <tr key={camp.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{camp.title}</td>
                    <td className="px-4 py-3 text-slate-600">{camp.merchantName}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{parts.length}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-orange-600 tabular-nums">
                      {totalScore.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{campCoupons}</td>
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
