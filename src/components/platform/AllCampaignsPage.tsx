import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Clock,
  FileText,
  PauseCircle,
  Radio,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import {
  LoyaltyReward,
  useLoyaltyPrototype,
} from '../../context/LoyaltyPrototypeContext';
import { Campaign } from '../../types/campaignRewards';
import { SafeImage } from '../shared/TopGoBrand';

type CampaignTypeFilter = 'all' | 'Rank' | 'Points Redemption';
type TabKey = 'all' | 'pending' | 'published' | 'completed';
type UnifiedStatus =
  | 'Live'
  | 'Pending Review'
  | 'Completed'
  | 'Draft'
  | 'Rejected'
  | 'Paused';

interface UnifiedCampaignRow {
  id: string;
  sourceId: string;
  type: 'Rank' | 'Points Redemption';
  title: string;
  subtitle: string;
  image: string;
  merchantName: string;
  category: string;
  startDate: string;
  endDate: string;
  rewardsLabel: string;
  participants: number;
  status: UnifiedStatus;
  rawCampaign?: Campaign;
  rawReward?: LoyaltyReward;
}

function mapRankStatus(status: Campaign['status']): UnifiedStatus {
  switch (status) {
    case 'active':
      return 'Live';
    case 'pending_review':
      return 'Pending Review';
    case 'ended':
      return 'Completed';
    case 'paused':
      return 'Paused';
    case 'rejected':
      return 'Rejected';
    default:
      return 'Draft';
  }
}

function mapRewardStatus(status: LoyaltyReward['status']): UnifiedStatus {
  switch (status) {
    case 'Approved':
      return 'Live';
    case 'Pending Approval':
      return 'Pending Review';
    case 'Rejected':
      return 'Rejected';
    case 'Inactive':
      return 'Completed';
    default:
      return 'Draft';
  }
}

function StatusCell({ status }: { status: UnifiedStatus }) {
  switch (status) {
    case 'Live':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 whitespace-nowrap">
          <Radio className="w-3.5 h-3.5 shrink-0" />
          <span>Live</span>
        </span>
      );
    case 'Pending Review':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-600 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Pending Review</span>
        </span>
      );
    case 'Completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
          <Archive className="w-3.5 h-3.5 shrink-0" />
          <span>Completed</span>
        </span>
      );
    case 'Paused':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 whitespace-nowrap">
          <PauseCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Paused</span>
        </span>
      );
    case 'Rejected':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Rejected</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>Draft</span>
        </span>
      );
  }
}

export const AllCampaignsPage: React.FC = () => {
  const {
    campaigns,
    participations,
    approveCampaign,
    rejectCampaign,
  } = useCampaignRewards();
  const { rewards, vouchers, moderateReward } = useLoyaltyPrototype();

  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<CampaignTypeFilter>('all');
  const [merchantFilter, setMerchantFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UnifiedStatus>('all');

  const [selectedRow, setSelectedRow] = useState<UnifiedCampaignRow | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const allRows = useMemo<UnifiedCampaignRow[]>(() => {
    const rankRows: UnifiedCampaignRow[] = campaigns.map((camp) => {
      const rankCount = camp.prizeTiers
        .filter((t) => !t.isRandomReward)
        .reduce((acc, t) => acc + t.prizeQuantity, 0);
      const drawCount = camp.prizeTiers
        .filter((t) => t.isRandomReward)
        .reduce((acc, t) => acc + (t.randomWinnersCount ?? t.prizeQuantity), 0);
      const rewardsLabel =
        drawCount > 0 ? `${rankCount} rank · ${drawCount} draw` : `${rankCount} rank`;
      const participants = participations.filter((p) => p.campaignId === camp.id).length;

      return {
        id: `rank_${camp.id}`,
        sourceId: camp.id,
        type: 'Rank',
        title: camp.title,
        subtitle: `${camp.entryScoreCost} score entry`,
        image: camp.coverImage,
        merchantName: camp.merchantName,
        category: camp.category,
        startDate: camp.startDate,
        endDate: camp.endDate,
        rewardsLabel,
        participants,
        status: mapRankStatus(camp.status),
        rawCampaign: camp,
      };
    });

    const redemptionRows: UnifiedCampaignRow[] = rewards.map((r) => {
      const claimedCount = vouchers.filter((v) => v.rewardId === r.id).length;
      return {
        id: `redeem_${r.id}`,
        sourceId: r.id,
        type: 'Points Redemption',
        title: r.name,
        subtitle: `${r.requiredPoints} pts · $${r.originalPrice}`,
        image: r.image,
        merchantName: r.merchantName,
        category: r.categoryTag,
        startDate: r.validFrom,
        endDate: r.validUntil,
        rewardsLabel: `${r.availableQuantity}/${r.totalQuantity} left`,
        participants: claimedCount,
        status: mapRewardStatus(r.status),
        rawReward: r,
      };
    });

    return [...rankRows, ...redemptionRows];
  }, [campaigns, participations, rewards, vouchers]);

  const merchantOptions = useMemo(
    () => Array.from(new Set(allRows.map((r) => r.merchantName))).sort(),
    [allRows]
  );

  const tabCounts = useMemo(
    () => ({
      all: allRows.length,
      pending: allRows.filter((r) => r.status === 'Pending Review').length,
      published: allRows.filter((r) => r.status === 'Live').length,
      completed: allRows.filter((r) => r.status === 'Completed').length,
    }),
    [allRows]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((row) => {
      if (activeTab === 'pending' && row.status !== 'Pending Review') return false;
      if (activeTab === 'published' && row.status !== 'Live') return false;
      if (activeTab === 'completed' && row.status !== 'Completed') return false;
      if (typeFilter !== 'all' && row.type !== typeFilter) return false;
      if (merchantFilter !== 'all' && row.merchantName !== merchantFilter) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (q) {
        const hay = `${row.title} ${row.merchantName} ${row.category} ${row.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allRows, activeTab, search, typeFilter, merchantFilter, statusFilter]);

  const handleCloseModal = () => {
    setSelectedRow(null);
    setRejecting(false);
    setRejectReason('');
  };

  const handleApprove = (row: UnifiedCampaignRow) => {
    if (row.type === 'Rank') {
      approveCampaign(row.sourceId);
    } else {
      moderateReward(row.sourceId, 'approve', 'Approved from Campaign Management');
    }
    handleCloseModal();
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRow) return;
    const reason = rejectReason.trim() || 'Needs revision before publishing.';
    if (selectedRow.type === 'Rank') {
      rejectCampaign(selectedRow.sourceId, reason);
    } else {
      moderateReward(selectedRow.sourceId, 'reject', reason);
    }
    handleCloseModal();
  };

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: 'all', label: 'All Campaigns', count: tabCounts.all },
    { key: 'pending', label: 'Pending Review', count: tabCounts.pending },
    { key: 'published', label: 'Published Campaigns', count: tabCounts.published },
    { key: 'completed', label: 'Completed Campaigns', count: tabCounts.completed },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-2xl tracking-tight">
          All Campaigns
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Every merchant campaign submitted across TopGo Cambodia.
        </p>
      </div>

      {/* Underline Tab Bar */}
      <div className="border-b border-slate-200 flex items-center gap-6 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 text-xs font-semibold whitespace-nowrap inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`tabular-nums ${isActive ? 'text-orange-500' : 'text-slate-400'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col lg:flex-row gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaign name, item, or merchant..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-500/15"
          />
        </div>

        <div className="flex flex-wrap sm:flex-nowrap gap-2.5 shrink-0">
          <select
            aria-label="Filter by campaign type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as CampaignTypeFilter)}
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-orange-400"
          >
            <option value="all">All Types</option>
            <option value="Rank">Rank</option>
            <option value="Points Redemption">Points Redemption</option>
          </select>

          <select
            aria-label="Filter by merchant"
            value={merchantFilter}
            onChange={(e) => setMerchantFilter(e.target.value)}
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-orange-400"
          >
            <option value="all">All Merchants</option>
            {merchantOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | UnifiedStatus)}
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-orange-400"
          >
            <option value="all">All Statuses</option>
            <option value="Live">Live</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Completed">Completed</option>
            <option value="Draft">Draft</option>
            <option value="Paused">Paused</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Unified Campaigns Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <th className="py-3.5 pl-5 pr-4">Campaign</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Merchant</th>
                <th className="py-3.5 px-4">Period</th>
                <th className="py-3.5 px-4">Rewards</th>
                <th className="py-3.5 px-4 text-right">Participants</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 pl-4 pr-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-14 text-center text-xs text-slate-500"
                  >
                    No campaigns match your current filters.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-4 pl-5 pr-4 min-w-[240px]">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200/70">
                          <SafeImage
                            src={row.image}
                            alt={row.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate max-w-[240px]">
                            {row.title}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {row.subtitle}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          row.type === 'Rank'
                            ? 'bg-orange-50 text-orange-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {row.type}
                      </span>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <p className="text-xs font-medium text-slate-900">
                        {row.merchantName}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {row.category}
                      </p>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap tabular-nums text-[11px]">
                      <p className="text-slate-800">{row.startDate}</p>
                      <p className="text-slate-400 mt-0.5">{row.endDate}</p>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap text-xs text-slate-600 tabular-nums">
                      {row.rewardsLabel}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap text-right text-xs font-bold text-slate-900 tabular-nums">
                      {row.participants.toLocaleString()}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <StatusCell status={row.status} />
                    </td>

                    <td className="py-4 pl-4 pr-5 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRow(row);
                          setRejecting(false);
                          setRejectReason('');
                        }}
                        className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                      >
                        {row.status === 'Pending Review' ? 'Review' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Campaign / Reward Detail & Review Modal */}
      {selectedRow && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedRow.title}
          onClick={handleCloseModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                  <SafeImage
                    src={selectedRow.image}
                    alt={selectedRow.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        selectedRow.type === 'Rank'
                          ? 'bg-orange-50 text-orange-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {selectedRow.type}
                    </span>
                    <StatusCell status={selectedRow.status} />
                  </div>
                  <h2 className="font-display font-bold text-slate-900 text-base leading-snug">
                    {selectedRow.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 rounded-xl border border-slate-200 p-3.5">
              <div>
                <p className="text-slate-400">Merchant</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {selectedRow.merchantName}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Category</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {selectedRow.category}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Period</p>
                <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {selectedRow.startDate} → {selectedRow.endDate}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Participants</p>
                <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {selectedRow.participants.toLocaleString()}
                </p>
              </div>
            </div>

            {selectedRow.rawCampaign && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 leading-relaxed">
                  {selectedRow.rawCampaign.description}
                </p>
                <div>
                  <h3 className="font-semibold text-slate-800 mb-2">Prize Tiers</h3>
                  <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                    {selectedRow.rawCampaign.prizeTiers.map((tier) => (
                      <div
                        key={tier.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {tier.prizeName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {tier.isRandomReward
                              ? `Random Draw · ${tier.randomWinnersCount ?? tier.prizeQuantity} winners`
                              : `Rank ${tier.rankFrom}–${tier.rankTo} · ${tier.prizeQuantity} winners`}
                          </p>
                        </div>
                        <span className="text-[11px] font-medium text-slate-600 shrink-0">
                          {tier.rewardType}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                {selectedRow.rawCampaign.rejectionReason && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                    Rejection reason: {selectedRow.rawCampaign.rejectionReason}
                  </div>
                )}
              </div>
            )}

            {selectedRow.rawReward && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 leading-relaxed">
                  {selectedRow.rawReward.description}
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-lg border border-slate-200 bg-white">
                    <p className="text-slate-400 text-[11px]">Points</p>
                    <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                      {selectedRow.rawReward.requiredPoints} pts
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 bg-white">
                    <p className="text-slate-400 text-[11px]">Value</p>
                    <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                      ${selectedRow.rawReward.originalPrice}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 bg-white">
                    <p className="text-slate-400 text-[11px]">Stock</p>
                    <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                      {selectedRow.rawReward.availableQuantity} /{' '}
                      {selectedRow.rawReward.totalQuantity}
                    </p>
                  </div>
                </div>
                {selectedRow.rawReward.reviewNote && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                    Review note: {selectedRow.rawReward.reviewNote}
                  </div>
                )}
              </div>
            )}

            {/* Review actions when Pending Review */}
            {selectedRow.status === 'Pending Review' && !rejecting && (
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRejecting(true)}
                  className="px-4 py-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => handleApprove(selectedRow)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve &amp; Publish</span>
                </button>
              </div>
            )}

            {selectedRow.status === 'Pending Review' && rejecting && (
              <form
                onSubmit={handleConfirmReject}
                className="space-y-3 pt-3 border-t border-slate-100"
              >
                <label className="block">
                  <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                    Rejection Reason
                  </span>
                  <textarea
                    rows={3}
                    required
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Explain what the merchant needs to update..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-orange-400"
                  />
                </label>
                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRejecting(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirm Reject
                  </button>
                </div>
              </form>
            )}

            {selectedRow.status !== 'Pending Review' && (
              <div className="flex items-center justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
