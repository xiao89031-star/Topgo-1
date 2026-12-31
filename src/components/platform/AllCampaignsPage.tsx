import React, { useMemo, useState } from 'react';
import {
  Archive,
  Clock,
  FileText,
  PauseCircle,
  Radio,
  Search,
  XCircle,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import {
  LoyaltyReward,
  useLoyaltyPrototype,
} from '../../context/LoyaltyPrototypeContext';
import { Campaign } from '../../types/campaignRewards';
import { SafeImage } from '../shared/TopGoBrand';
import {
  ActivityTypeBadge,
  CampaignDetailRow,
  CampaignDetailView,
  UnifiedCampaignStatus,
} from './CampaignDetailView';

type CampaignTypeFilter = 'all' | 'Rank' | 'Points Redemption';
type TabKey = 'all' | 'pending' | 'published' | 'completed';
type UnifiedStatus = UnifiedCampaignStatus;
type UnifiedCampaignRow = CampaignDetailRow;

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

  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);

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

      const topTier = camp.prizeTiers[0];
      const rankOriginalPrices: Record<string, number> = {
        camp_coffee_week: 16,
        camp_mekong_sunset: 48,
        camp_bodia_ritual: 38,
        camp_brown_newyear: 24,
        camp_malis_autumn: 44,
      };
      const rankOriginalPrice = rankOriginalPrices[camp.id] ?? 16;
      const rankPriceLabel = topTier
        ? topTier.rewardType === 'Percentage Discount' && topTier.discountPercentage
          ? `${topTier.discountPercentage}% OFF · $${rankOriginalPrice.toFixed(2)}`
          : topTier.rewardType === 'Free Reward'
          ? `Free Reward · $${rankOriginalPrice.toFixed(2)}`
          : `${topTier.rewardType} · $${rankOriginalPrice.toFixed(2)}`
        : '';

      return {
        id: `rank_${camp.id}`,
        sourceId: camp.id,
        merchantId: camp.merchantId,
        type: 'Rank',
        title: camp.title,
        priceLabel: rankPriceLabel,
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
        merchantId: r.merchantId,
        type: 'Points Redemption',
        title: r.name,
        priceLabel: `Free · $${r.originalPrice.toFixed(2)} · ${r.requiredPoints} pts`,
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

  const selectedRow = useMemo(
    () => (selectedRowId ? allRows.find((r) => r.id === selectedRowId) ?? null : null),
    [allRows, selectedRowId]
  );

  const handleCloseDetail = () => {
    setSelectedRowId(null);
  };

  const handleApprove = (row: UnifiedCampaignRow) => {
    if (row.type === 'Rank') {
      approveCampaign(row.sourceId);
    } else {
      moderateReward(row.sourceId, 'approve', 'Approved from Campaign Management');
    }
  };

  const handleReject = (row: UnifiedCampaignRow, reason: string) => {
    if (row.type === 'Rank') {
      rejectCampaign(row.sourceId, reason);
    } else {
      moderateReward(row.sourceId, 'reject', reason);
    }
  };

  if (selectedRow) {
    return (
      <CampaignDetailView
        row={selectedRow}
        onBack={handleCloseDetail}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    );
  }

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
                          {row.priceLabel && (
                            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums truncate max-w-[240px]">
                              {row.priceLabel}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <ActivityTypeBadge
                        activityType={
                          row.type === 'Rank'
                            ? 'Rank Campaign'
                            : 'Points Redemption Campaign'
                        }
                        label={row.type}
                      />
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
                        onClick={() => setSelectedRowId(row.id)}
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

    </div>
  );
};
