import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  ExternalLink,
  FileText,
  Gift,
  HelpCircle,
  Mail,
  MapPin,
  PauseCircle,
  Phone,
  PlayCircle,
  Radio,
  Shuffle,
  Store,
  Ticket,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import {
  LeaderboardEntry,
  useCampaignRewards,
} from '../../context/CampaignRewardsContext';
import {
  LoyaltyReward,
  useLoyaltyPrototype,
} from '../../context/LoyaltyPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, PrizeTier } from '../../types/campaignRewards';
import { SafeImage } from '../shared/TopGoBrand';

export type UnifiedCampaignStatus =
  | 'Live'
  | 'Pending Review'
  | 'Completed'
  | 'Draft'
  | 'Rejected'
  | 'Paused';

export type ActivityType = 'Rank Campaign' | 'Points Redemption Campaign';

export interface CampaignDetailRow {
  id: string;
  sourceId: string;
  merchantId: string;
  type: 'Rank' | 'Points Redemption';
  title: string;
  priceLabel: string;
  image: string;
  merchantName: string;
  category: string;
  startDate: string;
  endDate: string;
  rewardsLabel: string;
  participants: number;
  status: UnifiedCampaignStatus;
  rawCampaign?: Campaign;
  rawReward?: LoyaltyReward;
}

const RANK_ORIGINAL_PRICES: Record<string, number> = {
  camp_coffee_week: 16,
  camp_mekong_sunset: 48,
  camp_bodia_ritual: 38,
  camp_brown_newyear: 24,
  camp_malis_autumn: 44,
};

const FALLBACK_OPENING_HOURS: Record<string, string> = {
  m_brown: 'Mon–Sun, 06:30 – 21:00',
  m_malis: 'Mon–Sun, 06:30 – 22:30',
  m_bodia: 'Mon–Sun, 10:00 – 22:00',
  m_sora: 'Mon–Sun, 17:00 – 00:00',
  m_mekong_grill: 'Mon–Sun, 11:00 – 22:30',
  m_craft_mall: 'Mon–Sun, 09:00 – 21:00',
  m_mekong_cruise: 'Mon–Sun, 16:00 – 21:30',
  m_padel_club: 'Mon–Sun, 06:00 – 22:00',
  m_atelier_fun: 'Tue–Sun, 09:30 – 18:30',
};

function formatDate(iso?: string): string {
  if (!iso) return '—';
  return iso.slice(0, 10);
}

function formatDiscountValue(tier: PrizeTier, originalPrice: number): string {
  if (tier.rewardType === 'Free Reward') {
    return `100% Free ($${originalPrice.toFixed(2)})`;
  }
  if (tier.rewardType === 'Percentage Discount') {
    return tier.discountPercentage ? `${tier.discountPercentage}% OFF` : '—';
  }
  if (tier.rewardType === 'Fixed Voucher') {
    const match = tier.prizeName.match(/\$\d+(?:\.\d+)?/);
    if (match) return `${match[0]} OFF`;
    return tier.discountPercentage ? `${tier.discountPercentage}% OFF` : 'Voucher';
  }
  return tier.discountPercentage ? `${tier.discountPercentage}% OFF` : 'Lucky Prize';
}

function computeCampaignProgressPct(startDate: string, endDate: string): {
  pct: number;
  label: string;
} {
  const start = new Date(`${startDate.slice(0, 10)}T00:00:00`).getTime();
  const end = new Date(`${endDate.slice(0, 10)}T23:59:59`).getTime();
  const now = new Date('2026-12-30T12:00:00').getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return { pct: 0, label: 'Schedule pending' };
  }
  if (now <= start) {
    return { pct: 0, label: 'Not started' };
  }
  if (now >= end) {
    return { pct: 100, label: 'Completed' };
  }
  const pct = Math.min(100, Math.max(0, Math.round(((now - start) / (end - start)) * 100)));
  const totalDays = Math.max(1, Math.round((end - start) / 86_400_000));
  const elapsedDays = Math.max(1, Math.round((now - start) / 86_400_000));
  return { pct, label: `Day ${elapsedDays} of ${totalDays}` };
}

function DetailStatusBadge({ status }: { status: UnifiedCampaignStatus }) {
  const map: Record<
    UnifiedCampaignStatus,
    { cls: string; icon: React.ReactNode }
  > = {
    Live: {
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <Radio className="w-3.5 h-3.5 shrink-0" />,
    },
    'Pending Review': {
      cls: 'bg-orange-50 text-orange-700 border-orange-200',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    Completed: {
      cls: 'bg-slate-100 text-slate-600 border-slate-200',
      icon: <Archive className="w-3.5 h-3.5 shrink-0" />,
    },
    Paused: {
      cls: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: <PauseCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Rejected: {
      cls: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Draft: {
      cls: 'bg-slate-100 text-slate-600 border-slate-200',
      icon: <FileText className="w-3.5 h-3.5 shrink-0" />,
    },
  };
  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${cfg.cls}`}
    >
      {cfg.icon}
      <span>{status}</span>
    </span>
  );
}

export function ActivityTypeBadge({
  activityType,
  label,
}: {
  activityType: ActivityType;
  label?: string;
}) {
  const isRank = activityType === 'Rank Campaign';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${
        isRank
          ? 'bg-orange-50 text-orange-700 border-orange-200'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
      }`}
    >
      {isRank ? (
        <Trophy className="w-3 h-3 shrink-0" />
      ) : (
        <Gift className="w-3 h-3 shrink-0" />
      )}
      <span>{label ?? activityType}</span>
    </span>
  );
}

function CardHeader({
  icon,
  title,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-orange-500 shrink-0">{icon}</span>
        <h2 className="font-display font-bold text-slate-900 text-xs uppercase tracking-wide truncate">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

function HelpTooltip({
  text,
  label,
  align = 'center',
}: {
  text: string;
  label?: string;
  align?: 'left' | 'center' | 'right';
}) {
  const posCls =
    align === 'left'
      ? 'left-0'
      : align === 'right'
      ? 'right-0'
      : 'left-1/2 -translate-x-1/2';
  const arrowCls =
    align === 'left'
      ? 'left-2'
      : align === 'right'
      ? 'right-2'
      : 'left-1/2 -translate-x-1/2';
  return (
    <span className="relative inline-flex items-center group shrink-0">
      <button
        type="button"
        aria-label={label ? `${label}: ${text}` : text}
        className="text-slate-300 hover:text-orange-500 focus:text-orange-500 focus:outline-none transition-colors cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-opacity absolute ${posCls} bottom-full mb-2 w-56 rounded-lg bg-slate-900 px-2.5 py-2 text-[11px] font-normal normal-case tracking-normal leading-snug text-white shadow-lg z-40 text-left whitespace-normal`}
      >
        {text}
        <span
          className={`absolute ${arrowCls} top-full w-2 h-2 bg-slate-900 rotate-45 -mt-1`}
        />
      </span>
    </span>
  );
}

function CouponTile({
  label,
  value,
  tone,
  help,
  helpAlign = 'center',
}: {
  label: string;
  value: number;
  tone: 'slate' | 'orange' | 'emerald' | 'rose' | 'muted';
  help?: string;
  helpAlign?: 'left' | 'center' | 'right';
}) {
  const toneCls: Record<typeof tone, string> = {
    slate: 'bg-slate-50 border-slate-200 text-slate-900',
    orange: 'bg-orange-50/70 border-orange-200 text-orange-700',
    emerald: 'bg-emerald-50/70 border-emerald-200 text-emerald-700',
    rose: 'bg-rose-50/70 border-rose-200 text-rose-700',
    muted: 'bg-slate-50 border-slate-200 text-slate-600',
  };
  return (
    <div className={`rounded-xl border px-3 py-2.5 ${toneCls[tone]}`}>
      <div className="flex items-start justify-between gap-1">
        <p className="text-[11px] font-medium text-slate-500 leading-tight">{label}</p>
        {help && <HelpTooltip text={help} label={label} align={helpAlign} />}
      </div>
      <p className="font-display font-bold text-lg tabular-nums mt-1 leading-none">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function SnapshotRow({
  label,
  value,
  accent,
  help,
}: {
  label: string;
  value: string;
  accent?: 'orange' | 'emerald' | 'slate';
  help?: string;
}) {
  const valCls =
    accent === 'orange'
      ? 'text-orange-600'
      : accent === 'emerald'
      ? 'text-emerald-600'
      : 'text-slate-900';
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-xs">
      <span className="inline-flex items-center gap-1 text-slate-500 min-w-0">
        <span>{label}</span>
        {help && <HelpTooltip text={help} label={label} align="left" />}
      </span>
      <span className={`font-mono font-semibold tabular-nums text-right shrink-0 ${valCls}`}>
        {value}
      </span>
    </div>
  );
}

interface CampaignDetailViewProps {
  row: CampaignDetailRow;
  onBack: () => void;
  onApprove: (row: CampaignDetailRow) => void;
  onReject: (row: CampaignDetailRow, reason: string) => void;
}

export const CampaignDetailView: React.FC<CampaignDetailViewProps> = ({
  row,
  onBack,
  onApprove,
  onReject,
}) => {
  const {
    merchants: campaignMerchants,
    participations,
    winners,
    coupons: rankCoupons,
    comments,
    getCampaignLeaderboard,
    toggleCampaignPause,
  } = useCampaignRewards();
  const { vouchers: loyaltyVouchers } = useLoyaltyPrototype();
  const { state: topGoState } = useTopGo();

  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const isRank = row.type === 'Rank';
  const activityType: ActivityType = isRank
    ? 'Rank Campaign'
    : 'Points Redemption Campaign';

  const rawCampaign = row.rawCampaign;
  const rawReward = row.rawReward;

  // Resolve Merchant details across both mock directories
  const matchedCampMerchant = useMemo(
    () =>
      campaignMerchants.find((m) => m.id === row.merchantId) ??
      campaignMerchants.find((m) => m.name === row.merchantName),
    [campaignMerchants, row.merchantId, row.merchantName]
  );

  const matchedCoreMerchant = useMemo(
    () =>
      topGoState.merchants.find((m) => m.id === row.merchantId) ??
      topGoState.merchants.find((m) => m.name === row.merchantName),
    [topGoState.merchants, row.merchantId, row.merchantName]
  );

  const shopName =
    rawCampaign?.shopDetails?.shopName ??
    matchedCampMerchant?.name ??
    matchedCoreMerchant?.name ??
    row.merchantName;
  const shopId = matchedCampMerchant?.id ?? matchedCoreMerchant?.id ?? row.merchantId;
  const businessCategory = matchedCampMerchant?.category ?? row.category;
  const partnerStatusRaw =
    matchedCampMerchant?.status ?? matchedCoreMerchant?.status ?? 'active';
  const partnerStatusLabel =
    partnerStatusRaw.charAt(0).toUpperCase() + partnerStatusRaw.slice(1);
  const shopAddress =
    rawCampaign?.shopDetails?.location ??
    rawCampaign?.storeLocation ??
    matchedCoreMerchant?.address ??
    matchedCampMerchant?.location ??
    rawReward?.nearestBranch ??
    'Phnom Penh, Cambodia';
  const shopPhone =
    rawCampaign?.shopDetails?.contactPhone ??
    matchedCampMerchant?.contactPhone ??
    matchedCoreMerchant?.phone ??
    '—';
  const shopEmail =
    matchedCampMerchant?.contactEmail ?? matchedCoreMerchant?.email ?? '—';
  const shopLogo =
    matchedCampMerchant?.logoUrl ?? matchedCoreMerchant?.photos?.[0]?.url;
  const openingHours =
    matchedCoreMerchant?.businessHours ??
    FALLBACK_OPENING_HOURS[shopId] ??
    'Mon–Sun, 08:00 – 21:00';
  const mapsUrl =
    matchedCoreMerchant?.lat && matchedCoreMerchant?.lng
      ? `https://www.google.com/maps/search/?api=1&query=${matchedCoreMerchant.lat},${matchedCoreMerchant.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${shopName} ${shopAddress}`
        )}`;

  // Common campaign dates & price
  const submissionDate = formatDate(
    rawCampaign?.createdAt ?? rawReward?.createdAt ?? row.startDate
  );
  const createdDate = formatDate(
    rawCampaign?.createdAt ?? rawReward?.createdAt ?? row.startDate
  );
  const originalPrice = isRank
    ? RANK_ORIGINAL_PRICES[row.sourceId] ?? 16
    : rawReward?.originalPrice ?? 0;

  const scheduleProgress = computeCampaignProgressPct(row.startDate, row.endDate);

  // Rank Campaign data
  const rankData = useMemo(() => {
    if (!rawCampaign) return null;
    const campParts = participations.filter((p) => p.campaignId === rawCampaign.id);
    const leaderboard: LeaderboardEntry[] = getCampaignLeaderboard(rawCampaign.id);
    const rankedUsers = leaderboard.filter((e) => e.scoreInvested > 0).length;
    const campWinners = winners.filter((w) => w.campaignId === rawCampaign.id);
    const rankWinnersActual = campWinners.filter((w) => w.selectionMode === 'Rank').length;
    const drawWinnersActual = campWinners.filter(
      (w) => w.selectionMode === 'Random Draw'
    ).length;

    const rankTiers = rawCampaign.prizeTiers.filter((t) => !t.isRandomReward);
    const randomTiers = rawCampaign.prizeTiers.filter((t) => t.isRandomReward);
    const estimatedRankWinners = rankTiers.reduce((s, t) => s + t.prizeQuantity, 0);
    const requestedDrawWinners = randomTiers.reduce(
      (s, t) => s + (t.randomWinnersCount ?? t.prizeQuantity),
      0
    );
    const totalPrizeSlots = estimatedRankWinners + requestedDrawWinners;

    const campCoupons = rankCoupons.filter((c) => c.campaignId === rawCampaign.id);
    const available = campCoupons.filter((c) => c.status === 'available').length;
    const redeemed = campCoupons.filter((c) => c.status === 'redeemed').length;
    const expired = campCoupons.filter((c) => c.status === 'expired').length;
    const revoked = 0;
    const totalCoupons = campCoupons.length;

    const campComments = comments.filter((c) => c.campaignId === rawCampaign.id).length;
    const totalScoreInvested = campParts.reduce((s, p) => s + p.scoreInvested, 0);
    const avgScorePerUser =
      campParts.length > 0 ? Math.round(totalScoreInvested / campParts.length) : 0;
    const topScore = leaderboard[0]?.scoreInvested ?? 0;
    const couponRedemptionRate =
      totalCoupons > 0 ? Math.round((redeemed / totalCoupons) * 100) : 0;
    const poolCoveragePct =
      totalPrizeSlots > 0
        ? Math.min(100, Math.round((campParts.length / totalPrizeSlots) * 100))
        : 0;
    const estRewardValue = totalPrizeSlots * originalPrice;

    return {
      totalParticipants: campParts.length,
      rankedUsers,
      rankWinnersActual,
      drawWinnersActual,
      rankTiers,
      randomTiers,
      randomDrawEnabled: randomTiers.length > 0,
      estimatedRankWinners,
      requestedDrawWinners,
      totalPrizeSlots,
      leaderboard,
      couponSummary: {
        total: totalCoupons,
        available,
        redeemed,
        expired,
        revoked,
      },
      campComments,
      totalScoreInvested,
      avgScorePerUser,
      topScore,
      couponRedemptionRate,
      poolCoveragePct,
      estRewardValue,
      totalWinnersActual: campWinners.length,
    };
  }, [
    rawCampaign,
    participations,
    getCampaignLeaderboard,
    winners,
    rankCoupons,
    comments,
    originalPrice,
  ]);

  // Points Redemption Campaign data
  const redemptionData = useMemo(() => {
    if (!rawReward) return null;
    const rewardVouchers = loyaltyVouchers.filter((v) => v.rewardId === rawReward.id);
    const totalRedeemed = Math.max(0, rawReward.totalQuantity - rawReward.availableQuantity);
    const totalPointsUsed = totalRedeemed * rawReward.requiredPoints;
    const remainingQuantity = rawReward.availableQuantity;
    const stockClaimedPct =
      rawReward.totalQuantity > 0
        ? Math.min(100, Math.round((totalRedeemed / rawReward.totalQuantity) * 100))
        : 0;
    const remainingPct = Math.max(0, 100 - stockClaimedPct);

    const available = rewardVouchers.filter((v) => v.status === 'Available').length;
    const redeemed = rewardVouchers.filter((v) => v.status === 'Redeemed').length;
    const expired = rewardVouchers.filter((v) => v.status === 'Expired').length;
    const revoked = 0;
    const totalCoupons = rewardVouchers.length;

    const voucherUsageRate =
      totalCoupons > 0 ? Math.round((redeemed / totalCoupons) * 100) : 0;
    const totalRewardValueRedeemed = totalRedeemed * rawReward.originalPrice;

    return {
      reward: rawReward,
      vouchers: rewardVouchers,
      totalRedeemed,
      totalPointsUsed,
      remainingQuantity,
      stockClaimedPct,
      remainingPct,
      voucherUsageRate,
      totalRewardValueRedeemed,
      couponSummary: {
        total: totalCoupons,
        available,
        redeemed,
        expired,
        revoked,
      },
    };
  }, [rawReward, loyaltyVouchers]);

  const couponSummary = isRank
    ? rankData?.couponSummary ?? { total: 0, available: 0, redeemed: 0, expired: 0, revoked: 0 }
    : redemptionData?.couponSummary ?? { total: 0, available: 0, redeemed: 0, expired: 0, revoked: 0 };

  const overviewCards = isRank && rankData
    ? [
        {
          label: 'Total Participants',
          value: rankData.totalParticipants.toLocaleString(),
          sub: 'Joined campaign',
          help: 'Total unique users who have joined this campaign.',
          icon: Users,
          tone: 'text-orange-600',
        },
        {
          label: 'Ranked Users',
          value: rankData.rankedUsers.toLocaleString(),
          sub: 'Points > 0 on leaderboard',
          help: 'Participants who have invested Points (> 0) and qualify for leaderboard ranking.',
          icon: Trophy,
          tone: 'text-slate-900',
        },
        {
          label: 'Rank Winners',
          value: rankData.rankWinnersActual.toLocaleString(),
          sub: `${rankData.estimatedRankWinners} estimated slots`,
          help: 'Finalized winners selected based on leaderboard rank positions. Remains 0 until the campaign ranking draw is completed.',
          icon: Award,
          tone: 'text-emerald-600',
        },
        {
          label: 'Random Draw Winners',
          value: rankData.drawWinnersActual.toLocaleString(),
          sub: rankData.randomDrawEnabled
            ? `${rankData.requestedDrawWinners} requested`
            : 'Draw disabled',
          help: 'Winners randomly drawn from eligible participants outside the top rank tiers. Remains 0 until the random draw is executed.',
          icon: Shuffle,
          tone: 'text-slate-900',
        },
      ]
    : redemptionData
    ? [
        {
          label: 'Total Redemptions',
          value: redemptionData.totalRedeemed.toLocaleString(),
          sub: `of ${redemptionData.reward.totalQuantity} total`,
          help: 'Total reward units redeemed by users using platform points.',
          icon: Gift,
          tone: 'text-orange-600',
        },
        {
          label: 'Total Points Used',
          value: redemptionData.totalPointsUsed.toLocaleString(),
          sub: `${redemptionData.reward.requiredPoints} pts each`,
          help: 'Total platform points spent across all redemptions for this reward.',
          icon: Coins,
          tone: 'text-slate-900',
        },
        {
          label: 'Remaining Quantity',
          value: redemptionData.remainingQuantity.toLocaleString(),
          sub: `${redemptionData.remainingPct}% remaining`,
          help: 'Reward stock still available for users to redeem.',
          icon: CheckCircle2,
          tone: 'text-emerald-600',
        },
        {
          label: 'Coupons Issued',
          value: redemptionData.couponSummary.total.toLocaleString(),
          sub: `${redemptionData.couponSummary.redeemed} redeemed`,
          help: 'Total voucher coupon records issued for this points redemption reward.',
          icon: Ticket,
          tone: 'text-slate-900',
        },
      ]
    : [];

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const reason = rejectReason.trim() || 'Needs revision before publishing.';
    onReject(row, reason);
    setRejecting(false);
    setRejectReason('');
  };

  const partnerBadgeCls =
    partnerStatusRaw === 'active'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : partnerStatusRaw === 'pending'
      ? 'bg-orange-50 text-orange-700 border-orange-200'
      : 'bg-rose-50 text-rose-700 border-rose-200';

  return (
    <div className="space-y-5">
      {/* Breadcrumb Back Navigation */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-orange-600 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Campaigns</span>
        </button>
        <span className="text-[11px] text-slate-400">
          Platform CMS / Campaign Management / Detail
        </span>
      </div>

      {/* 1. CAMPAIGN HEADER */}
      <header className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display font-bold text-slate-900 text-xl sm:text-2xl tracking-tight leading-tight">
                {row.title}
              </h1>
              <ActivityTypeBadge activityType={activityType} />
              <DetailStatusBadge status={row.status} />
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500">
              <span>
                Campaign ID:{' '}
                <strong className="font-mono text-slate-800">{row.sourceId}</strong>
              </span>
              <span>
                Submission Date:{' '}
                <strong className="font-mono tabular-nums text-slate-800">
                  {submissionDate}
                </strong>
              </span>
              <span>
                Merchant: <strong className="text-slate-800">{shopName}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {row.status === 'Pending Review' && !rejecting && (
              <>
                <button
                  type="button"
                  onClick={() => setRejecting(true)}
                  className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => onApprove(row)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve &amp; Publish</span>
                </button>
              </>
            )}

            {isRank &&
              rawCampaign &&
              (rawCampaign.status === 'active' || rawCampaign.status === 'paused') && (
                <button
                  type="button"
                  onClick={() => toggleCampaignPause(rawCampaign.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  {rawCampaign.status === 'active' ? (
                    <>
                      <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                      <span>Pause Campaign</span>
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Resume Campaign</span>
                    </>
                  )}
                </button>
              )}
          </div>
        </div>

        {/* Inline Reject Reason Form */}
        {row.status === 'Pending Review' && rejecting && (
          <form
            onSubmit={handleRejectSubmit}
            className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
          >
            <label className="flex-1 min-w-0">
              <span className="text-xs font-semibold text-slate-700 block mb-1.5">
                Rejection Reason
              </span>
              <input
                type="text"
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain what the merchant needs to update before publishing..."
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-orange-400"
              />
            </label>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setRejecting(false);
                  setRejectReason('');
                }}
                className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        )}
      </header>

      {/* 2. CAMPAIGN OVERVIEW (4 Conditional KPIs) */}
      <section aria-label="Campaign Overview" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {overviewCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-[11px] font-medium text-slate-500">{card.label}</p>
                  <HelpTooltip text={card.help} label={card.label} align="left" />
                </div>
                <p
                  className={`font-display font-bold text-2xl tabular-nums mt-1 leading-none ${card.tone}`}
                >
                  {card.value}
                </p>
                <p className="text-[11px] text-slate-400 mt-1.5 truncate">{card.sub}</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </section>

      {/* 7. TWO-COLUMN PAGE LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* 3. Campaign Information */}
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <CardHeader
              icon={<Calendar className="w-4 h-4" />}
              title="Campaign Information"
            />
            <div className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                {/* Compact Campaign Image */}
                <div className="w-full sm:w-36 h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 shrink-0">
                  <SafeImage
                    src={row.image}
                    alt={row.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Structured Fields */}
                <div className="flex-1 min-w-0 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div className="col-span-2">
                    <p className="text-[11px] text-slate-400">Campaign Name</p>
                    <p className="font-semibold text-slate-900 mt-0.5 truncate">
                      {row.title}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Original Price</p>
                    <p className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {originalPrice > 0 ? `$${originalPrice.toFixed(2)}` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Created Date</p>
                    <p className="font-mono font-medium text-slate-800 mt-0.5 tabular-nums">
                      {createdDate}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[11px] text-slate-400">Campaign Period</p>
                    <p className="font-mono font-semibold text-slate-800 mt-0.5 tabular-nums">
                      {row.startDate} → {row.endDate}
                    </p>
                  </div>
                </div>
              </div>

              {rawCampaign?.rejectionReason && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  <span className="font-semibold">Rejection reason: </span>
                  {rawCampaign.rejectionReason}
                </div>
              )}

              {rawReward?.reviewNote && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <span className="font-semibold">Review note: </span>
                  {rawReward.reviewNote}
                </div>
              )}
            </div>
          </section>

          {/* 4. Reward Configuration (Conditional by Activity Type) */}
          <section className="bg-white rounded-2xl border border-slate-200">
            <CardHeader
              icon={isRank ? <Trophy className="w-4 h-4" /> : <Gift className="w-4 h-4" />}
              title="Reward Configuration"
              action={
                <span className="text-[11px] font-medium text-slate-400">
                  {activityType}
                </span>
              }
            />

            {isRank && rankData ? (
              <div className="p-4 space-y-4">
                {/* 4A. Rank Rewards Table */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-slate-800">Rank Rewards</h3>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {rankData.rankTiers.length} tier(s) ·{' '}
                      {rankData.estimatedRankWinners} estimated winners
                    </span>
                  </div>

                  {rankData.rankTiers.length === 0 ? (
                    <p className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500 text-center">
                      No rank reward tiers configured.
                    </p>
                  ) : (
                    <div className="rounded-xl border border-slate-200 overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 pl-3.5 pr-3">Reward Item</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Rank From / To</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Reward Type</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Discount Value</th>
                            <th className="py-2.5 pl-3 pr-3.5 text-right whitespace-nowrap">
                              Est. Winners
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {rankData.rankTiers.map((tier) => (
                            <tr key={tier.id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 pl-3.5 pr-3 min-w-[180px]">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 border border-slate-200/80 shrink-0">
                                    <SafeImage
                                      src={tier.prizeImage}
                                      alt={tier.prizeName}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <span className="font-semibold text-slate-900 leading-snug">
                                    {tier.prizeName}
                                  </span>
                                </div>
                              </td>
                              <td className="py-2.5 px-3 font-mono font-semibold text-slate-700 whitespace-nowrap tabular-nums">
                                Rank {tier.rankFrom} – {tier.rankTo}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span className="inline-flex px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 text-[11px] font-semibold">
                                  {tier.rewardType}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                                {formatDiscountValue(tier, originalPrice)}
                              </td>
                              <td className="py-2.5 pl-3 pr-3.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap tabular-nums">
                                {tier.prizeQuantity.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Random Draw Config (Rank Campaign only) */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        rankData.randomDrawEnabled
                          ? 'bg-orange-100 text-orange-600'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Shuffle className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-slate-900">Random Draw</p>
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            rankData.randomDrawEnabled
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {rankData.randomDrawEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {rankData.randomDrawEnabled
                          ? rankData.randomTiers.map((t) => t.prizeName).join(', ')
                          : 'No random draw pool configured for this campaign.'}
                      </p>
                    </div>
                  </div>
                  <div className="sm:text-right shrink-0 pl-10 sm:pl-0">
                    <p className="text-[11px] text-slate-400 inline-flex items-center gap-1 sm:justify-end">
                      <span>Requested Draw Winners</span>
                      <HelpTooltip
                        label="Requested Draw Winners"
                        text="Number of lucky draw winners requested by the merchant to be randomly selected from eligible participants."
                        align="right"
                      />
                    </p>
                    <p className="font-mono font-bold text-base text-slate-900 tabular-nums">
                      {rankData.requestedDrawWinners.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ) : redemptionData ? (
              /* 4B. Points Redemption Campaign — NO Rank Rewards or Random Draw */
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-3.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                    <SafeImage
                      src={redemptionData.reward.image}
                      alt={redemptionData.reward.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-slate-400">Reward Item</p>
                    <p className="font-display font-bold text-slate-900 text-sm truncate">
                      {redemptionData.reward.name}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Category: {redemptionData.reward.categoryTag}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-3">
                    <div className="flex items-start justify-between gap-1">
                      <p className="text-[11px] text-slate-500">Required Points</p>
                      <HelpTooltip
                        label="Required Points"
                        text="Platform points deducted from a user's balance to redeem one reward voucher."
                        align="left"
                      />
                    </div>
                    <p className="font-mono font-bold text-orange-600 text-sm mt-1 tabular-nums">
                      {redemptionData.reward.requiredPoints.toLocaleString()} pts
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-500">Original Price</p>
                    <p className="font-mono font-bold text-slate-900 text-sm mt-1 tabular-nums">
                      ${redemptionData.reward.originalPrice.toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-start justify-between gap-1">
                      <p className="text-[11px] text-slate-500">Available Quantity</p>
                      <HelpTooltip
                        label="Available Quantity"
                        text="Total initial reward stock allocated by the merchant for this campaign."
                        align="center"
                      />
                    </div>
                    <p className="font-mono font-bold text-slate-900 text-sm mt-1 tabular-nums">
                      {redemptionData.reward.totalQuantity.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-start justify-between gap-1">
                      <p className="text-[11px] text-slate-500">Total Redeemed</p>
                      <HelpTooltip
                        label="Total Redeemed"
                        text="Number of reward units already claimed by users with points."
                        align="center"
                      />
                    </div>
                    <p className="font-mono font-bold text-emerald-600 text-sm mt-1 tabular-nums">
                      {redemptionData.totalRedeemed.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-start justify-between gap-1">
                      <p className="text-[11px] text-slate-500">Remaining Quantity</p>
                      <HelpTooltip
                        label="Remaining Quantity"
                        text="Unsold reward stock still available for redemption (Available Quantity minus Total Redeemed)."
                        align="right"
                      />
                    </div>
                    <p className="font-mono font-bold text-slate-900 text-sm mt-1 tabular-nums">
                      {redemptionData.remainingQuantity.toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Coupon Information Box */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <Ticket className="w-3.5 h-3.5 text-orange-500" />
                    <span>Coupon Information</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <p className="text-[11px] text-slate-400">Voucher Type</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        Digital QR Redemption Voucher
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">Validity Period</p>
                      <p className="font-mono font-medium text-slate-800 mt-0.5 tabular-nums">
                        {redemptionData.reward.validFrom} → {redemptionData.reward.validUntil}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">Redemption Rule</p>
                      <p className="font-medium text-slate-800 mt-0.5">
                        Single-use in-store verification
                      </p>
                    </div>
                  </div>
                  {redemptionData.reward.howItWorks.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/80">
                      <p className="text-[11px] text-slate-400 mb-1">How It Works</p>
                      <ol className="list-decimal list-inside space-y-0.5 text-[11px] text-slate-600">
                        {redemptionData.reward.howItWorks.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </section>

          {/* 6. Coupon Summary */}
          <section className="bg-white rounded-2xl border border-slate-200">
            <CardHeader
              icon={<Ticket className="w-4 h-4" />}
              title="Coupon Summary"
              action={
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {couponSummary.total} issued record(s)
                </span>
              }
            />
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <CouponTile
                  label="Total Coupons Issued"
                  value={couponSummary.total}
                  tone="slate"
                  help="Total number of coupon records generated and issued to users for this campaign."
                  helpAlign="left"
                />
                <CouponTile
                  label="Available Coupons"
                  value={couponSummary.available}
                  tone="orange"
                  help="Active, unused coupons that have not yet expired or been revoked."
                  helpAlign="center"
                />
                <CouponTile
                  label="Redeemed Coupons"
                  value={couponSummary.redeemed}
                  tone="emerald"
                  help="Coupons verified and redeemed in-store by merchant staff."
                  helpAlign="center"
                />
                <CouponTile
                  label="Expired Coupons"
                  value={couponSummary.expired}
                  tone="rose"
                  help="Unused coupons that passed their expiration date."
                  helpAlign="center"
                />
                <CouponTile
                  label="Revoked Coupons"
                  value={couponSummary.revoked}
                  tone="muted"
                  help="Coupons manually voided or revoked by Platform Admin."
                  helpAlign="right"
                />
              </div>

              {couponSummary.total > 0 && (
                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex">
                    {couponSummary.available > 0 && (
                      <div
                        className="bg-orange-400 h-full"
                        style={{
                          width: `${(couponSummary.available / couponSummary.total) * 100}%`,
                        }}
                      />
                    )}
                    {couponSummary.redeemed > 0 && (
                      <div
                        className="bg-emerald-500 h-full"
                        style={{
                          width: `${(couponSummary.redeemed / couponSummary.total) * 100}%`,
                        }}
                      />
                    )}
                    {couponSummary.expired > 0 && (
                      <div
                        className="bg-rose-400 h-full"
                        style={{
                          width: `${(couponSummary.expired / couponSummary.total) * 100}%`,
                        }}
                      />
                    )}
                    {couponSummary.revoked > 0 && (
                      <div
                        className="bg-slate-400 h-full"
                        style={{
                          width: `${(couponSummary.revoked / couponSummary.total) * 100}%`,
                        }}
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-orange-400" />
                      Available
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Redeemed
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-400" />
                      Expired
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                      Revoked
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Participation Records */}
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <CardHeader
              icon={<Users className="w-4 h-4" />}
              title="Participation Records"
              action={
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {isRank
                    ? `${rankData?.leaderboard.length ?? 0} participant(s)`
                    : `${redemptionData?.vouchers.length ?? 0} redemption record(s)`}
                </span>
              }
            />

            {isRank && rankData ? (
              rankData.leaderboard.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No participants have joined this rank campaign yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50/70 text-[11px] font-semibold text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 pl-4 pr-3">Rank</th>
                        <th className="py-2.5 px-3">Participant</th>
                        <th className="py-2.5 px-3 text-right">Points</th>
                        <th className="py-2.5 px-3 text-right">Comments</th>
                        <th className="py-2.5 px-3">Reward Tier</th>
                        <th className="py-2.5 pl-3 pr-4 text-right">Last Active</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rankData.leaderboard.map((entry) => (
                        <tr key={entry.userId} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pl-4 pr-3 font-mono font-bold text-slate-700 whitespace-nowrap tabular-nums">
                            #{entry.rank}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className="w-7 h-7 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-bold flex items-center justify-center shrink-0">
                                {entry.avatarInitials}
                              </span>
                              <div>
                                <p className="font-semibold text-slate-900">{entry.userName}</p>
                                <p className="text-[11px] text-slate-400">{entry.city}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-orange-600 whitespace-nowrap tabular-nums">
                            {entry.scoreInvested.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-600 whitespace-nowrap tabular-nums">
                            {entry.commentsCount}
                          </td>
                          <td className="py-2.5 px-3 max-w-[180px]">
                            <span className="text-[11px] text-slate-700 truncate block">
                              {entry.matchingTier?.rewardType ?? 'Participant'}
                            </span>
                          </td>
                          <td className="py-2.5 pl-3 pr-4 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                            {formatDate(entry.lastBoostedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : redemptionData ? (
              redemptionData.vouchers.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No redemption voucher records issued for this reward yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50/70 text-[11px] font-semibold text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 pl-4 pr-3">User</th>
                        <th className="py-2.5 px-3">Coupon Code</th>
                        <th className="py-2.5 px-3 text-right">Points Used</th>
                        <th className="py-2.5 px-3">Redeemed On</th>
                        <th className="py-2.5 px-3">Branch</th>
                        <th className="py-2.5 pl-3 pr-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {redemptionData.vouchers.map((v) => {
                        const badgeCls =
                          v.status === 'Redeemed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : v.status === 'Expired'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-orange-50 text-orange-700 border-orange-200';
                        return (
                          <tr key={v.id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 pl-4 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                              {v.userName}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                              {v.voucherCode}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-orange-600 whitespace-nowrap tabular-nums">
                              {v.pointsUsed.toLocaleString()} pts
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap tabular-nums">
                              {formatDate(v.redemptionDate)}
                            </td>
                            <td className="py-2.5 px-3 text-[11px] text-slate-600 max-w-[160px] truncate">
                              {v.redeemedBranch ?? v.applicableBranch}
                            </td>
                            <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badgeCls}`}
                              >
                                {v.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            ) : null}
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <aside className="lg:col-span-4 space-y-5 min-w-0">
          {/* Campaign Status Card */}
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <CardHeader
              icon={<Radio className="w-4 h-4" />}
              title="Campaign Status"
            />
            <div className="p-4 space-y-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Current Status</span>
                <DetailStatusBadge status={row.status} />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Schedule Progress</span>
                  <span className="font-mono font-semibold text-slate-700 tabular-nums">
                    {scheduleProgress.label}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      row.status === 'Completed' ? 'bg-slate-400' : 'bg-orange-500'
                    }`}
                    style={{ width: `${scheduleProgress.pct}%` }}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 divide-y divide-slate-100">
                <SnapshotRow label="Submission Date" value={submissionDate} />
                <SnapshotRow label="Start Date" value={row.startDate} />
                <SnapshotRow label="End Date" value={row.endDate} />
                <SnapshotRow
                  label="Activity Type"
                  value={isRank ? 'Rank' : 'Points Redemption'}
                  accent={isRank ? 'orange' : 'emerald'}
                />
              </div>
            </div>
          </section>

          {/* 5. Merchant Information */}
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <CardHeader
              icon={<Store className="w-4 h-4" />}
              title="Merchant Information"
              action={
                <span
                  className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-semibold ${partnerBadgeCls}`}
                >
                  {partnerStatusLabel}
                </span>
              }
            />
            <div className="p-4 space-y-3.5 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                  {shopLogo ? (
                    <SafeImage
                      src={shopLogo}
                      alt={shopName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Store className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-slate-900 text-sm truncate">
                    {shopName}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {businessCategory}
                  </p>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">Merchant ID</span>
                  <span className="font-mono font-semibold text-slate-800">{shopId}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">Business Category</span>
                  <span className="font-medium text-slate-800 text-right">
                    {businessCategory}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">Partner Status</span>
                  <span className="font-semibold text-slate-800">
                    {partnerStatusLabel}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Shop Address</p>
                    <p className="text-slate-800 mt-0.5 leading-snug">{shopAddress}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Phone Number</p>
                    <p className="font-mono text-slate-800 mt-0.5">{shopPhone}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Opening Hours</p>
                    <p className="text-slate-800 mt-0.5">{openingHours}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Contact Email</p>
                    <p className="text-slate-800 mt-0.5 truncate">{shopEmail}</p>
                  </div>
                </div>
              </div>

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-lg border border-orange-200 bg-orange-50/70 hover:bg-orange-100/80 text-orange-700 text-xs font-semibold transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>

              {!isRank && rawReward && rawReward.applicableBranches.length > 0 && (
                <div className="pt-2.5 border-t border-slate-100">
                  <p className="text-[11px] text-slate-400 mb-1.5">
                    Applicable Branches ({rawReward.applicableBranches.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {rawReward.applicableBranches.map((branch) => (
                      <span
                        key={branch}
                        className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                      >
                        {branch}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Participation Snapshot */}
          <section className="bg-white rounded-2xl border border-slate-200">
            <CardHeader
              icon={<BarChart3 className="w-4 h-4" />}
              title="Participation Snapshot"
            />
            <div className="p-4 space-y-2.5">
              {isRank && rankData ? (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <span>Pool Coverage</span>
                        <HelpTooltip
                          label="Pool Coverage"
                          text="Ratio of total participants compared to total available prize slots (Rank + Random Draw)."
                          align="left"
                        />
                      </span>
                      <span className="font-mono font-semibold text-slate-700 tabular-nums">
                        {rankData.totalParticipants} / {rankData.totalPrizeSlots} slots
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-orange-500"
                        style={{ width: `${rankData.poolCoveragePct}%` }}
                      />
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100 pt-1">
                    <SnapshotRow
                      label="Entry Point Cost"
                      value={`${rawCampaign?.entryScoreCost ?? 0} pts`}
                      help="Minimum points required for a user to enter this campaign."
                    />
                    <SnapshotRow
                      label="Total Points Invested"
                      value={rankData.totalScoreInvested.toLocaleString()}
                      accent="orange"
                      help="Sum of all points invested by participants to join and boost their rank."
                    />
                    <SnapshotRow
                      label="Top Ranked Points"
                      value={rankData.topScore.toLocaleString()}
                      help="Highest point total currently held by the #1 ranked participant."
                    />
                    <SnapshotRow
                      label="Campaign Comments"
                      value={rankData.campComments.toLocaleString()}
                      help="Total text and photo comments submitted under this campaign."
                    />
                  </div>
                </>
              ) : redemptionData ? (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <span>Stock Claimed</span>
                        <HelpTooltip
                          label="Stock Claimed"
                          text="Share of total reward quantity that has already been redeemed by users."
                          align="left"
                        />
                      </span>
                      <span className="font-mono font-semibold text-slate-700 tabular-nums">
                        {redemptionData.totalRedeemed} / {redemptionData.reward.totalQuantity}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${redemptionData.stockClaimedPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100 pt-1">
                    <SnapshotRow
                      label="Redemption Rate"
                      value={`${redemptionData.stockClaimedPct}%`}
                      accent="emerald"
                      help="Percentage of total reward inventory redeemed so far."
                    />
                    <SnapshotRow
                      label="Remaining Stock"
                      value={`${redemptionData.remainingPct}%`}
                      help="Percentage of total reward inventory still available."
                    />
                    <SnapshotRow
                      label="Points per Unit"
                      value={`${redemptionData.reward.requiredPoints} pts`}
                      accent="orange"
                      help="Platform points required to redeem one unit of this reward."
                    />
                    <SnapshotRow
                      label="Eligible Branches"
                      value={`${redemptionData.reward.applicableBranches.length}`}
                      help="Number of merchant branches accepting this reward voucher."
                    />
                  </div>
                </>
              ) : null}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
