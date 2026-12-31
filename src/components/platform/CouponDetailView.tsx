import React, { useMemo } from 'react';
import {
  ArrowLeft,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  History,
  Mail,
  MapPin,
  Phone,
  Store,
  Ticket,
  User,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { useLoyaltyPrototype } from '../../context/LoyaltyPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { CampaignCoupon } from '../../types/campaignRewards';
import { SafeImage } from '../shared/TopGoBrand';
import { ActivityType, ActivityTypeBadge } from './CampaignDetailView';

export type UnifiedCouponStatus = 'Available' | 'Redeemed' | 'Expired' | 'Revoked';

export interface CouponDetailRecord {
  id: string;
  source: 'rank' | 'loyalty';
  sourceId: string;
  code: string;
  customerId: string;
  customerName: string;
  campaignId: string;
  campaignTitle: string;
  rewardName: string;
  rewardTypeLabel: string;
  rewardValueLabel: string;
  pointsUsed?: number;
  merchantId: string;
  merchantName: string;
  branchOrLocation: string;
  image: string;
  activityType: ActivityType;
  campaignStartDate?: string;
  campaignEndDate?: string;
  campaignType: 'Rank' | 'Points Redemption';
  rewardSubtypeLabel: string;
  paymentAmount: number;
  paymentSubLabel: string;
  originalPrice: number;
  pointsLabel: string;
  issuedDate: string;
  expiryDate: string;
  redeemedAt?: string;
  redeemedByStaff?: string;
  status: UnifiedCouponStatus;
  revokedReason?: string;
  revokedAt?: string;
  rawRankCoupon?: CampaignCoupon;
}

function formatDateDisplay(iso?: string): string {
  if (!iso) return '—';
  return iso.slice(0, 10);
}

function formatHandle(name: string, email?: string): string {
  if (email && email.includes('@')) {
    const local = email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (local) return `@${local}`;
  }
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
  return `@${slug || 'member'}`;
}

export function DetailCouponStatusBadge({ status }: { status: UnifiedCouponStatus }) {
  const styles: Record<UnifiedCouponStatus, { cls: string; dot: string }> = {
    Available: {
      cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      dot: 'bg-emerald-500',
    },
    Redeemed: {
      cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      dot: 'bg-emerald-600',
    },
    Expired: {
      cls: 'bg-amber-50 text-amber-700 border border-amber-200',
      dot: 'bg-amber-500',
    },
    Revoked: {
      cls: 'bg-rose-50 text-rose-700 border border-rose-200',
      dot: 'bg-rose-500',
    },
  };
  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${cfg.cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      <span>{status}</span>
    </span>
  );
}

function SectionCard({
  icon,
  title,
  action,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-orange-500 shrink-0">{icon}</span>
          <h2 className="font-display font-bold text-slate-900 text-xs uppercase tracking-wide truncate">
            {title}
          </h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function InfoField({
  label,
  value,
  mono,
  emphasis,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  emphasis?: 'orange' | 'emerald' | 'default';
}) {
  const valCls =
    emphasis === 'orange'
      ? 'text-orange-600'
      : emphasis === 'emerald'
      ? 'text-emerald-600'
      : 'text-slate-900';
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-slate-400">{label}</p>
      <div
        className={`text-xs font-semibold mt-1 break-words ${
          mono ? 'font-mono tabular-nums' : ''
        } ${valCls}`}
      >
        {value}
      </div>
    </div>
  );
}

interface TimelineEvent {
  id: string;
  title: string;
  timestamp: string;
  actor: string;
  description: string;
  tone: 'slate' | 'orange' | 'emerald' | 'amber' | 'rose';
}

interface CouponDetailViewProps {
  coupon: CouponDetailRecord;
  onBack: () => void;
  onMarkRedeemed: (coupon: CouponDetailRecord) => void;
  onRevokeClick: (coupon: CouponDetailRecord) => void;
}

export const CouponDetailView: React.FC<CouponDetailViewProps> = ({
  coupon,
  onBack,
  onMarkRedeemed,
  onRevokeClick,
}) => {
  const {
    campaigns,
    users: campaignUsers,
    merchants: campaignMerchants,
    winners,
    getCampaignLeaderboard,
  } = useCampaignRewards();
  const { rewards, loyaltyUsers } = useLoyaltyPrototype();
  const { state: topGoState } = useTopGo();

  // Derive the authoritative Activity Type from the associated campaign record
  const linkedRankCampaign = useMemo(
    () =>
      coupon.source === 'rank'
        ? campaigns.find((c) => c.id === coupon.campaignId)
        : undefined,
    [campaigns, coupon.campaignId, coupon.source]
  );

  const linkedLoyaltyReward = useMemo(
    () =>
      coupon.source === 'loyalty'
        ? rewards.find((r) => r.id === coupon.campaignId)
        : undefined,
    [rewards, coupon.campaignId, coupon.source]
  );

  const actualActivityType: ActivityType = linkedRankCampaign
    ? 'Rank Campaign'
    : linkedLoyaltyReward
    ? 'Points Redemption Campaign'
    : coupon.activityType;

  const isRankCampaign = actualActivityType === 'Rank Campaign';

  // Resolve Rank Winner / Leaderboard detail (ONLY for Rank Campaign)
  const rankInfo = useMemo(() => {
    if (!isRankCampaign || !linkedRankCampaign) return null;
    const winner = winners.find(
      (w) =>
        w.couponId === coupon.sourceId ||
        (w.campaignId === linkedRankCampaign.id && w.userId === coupon.customerId)
    );
    const lbEntry = getCampaignLeaderboard(linkedRankCampaign.id).find(
      (e) => e.userId === coupon.customerId
    );
    const matchingTier = linkedRankCampaign.prizeTiers.find(
      (t) => t.id === winner?.tierId
    );

    if (winner?.selectionMode === 'Random Draw') {
      return {
        rewardSource: 'Random Draw',
        rankBadge: 'Random Draw Winner',
        tierNote: winner.prizeName,
      };
    }

    const rankNumber = winner?.rank ?? lbEntry?.rank;
    return {
      rewardSource: 'Leaderboard Rank Reward',
      rankBadge: rankNumber ? `Rank #${rankNumber}` : 'Rank Tier Reward',
      tierNote:
        matchingTier
          ? `Rank ${matchingTier.rankFrom}–${matchingTier.rankTo} · ${matchingTier.prizeName}`
          : winner?.prizeName ?? coupon.rewardName,
    };
  }, [
    isRankCampaign,
    linkedRankCampaign,
    winners,
    getCampaignLeaderboard,
    coupon.sourceId,
    coupon.customerId,
    coupon.rewardName,
  ]);

  // Customer info
  const customerInfo = useMemo(() => {
    const campUser = campaignUsers.find(
      (u) => u.id === coupon.customerId || u.name === coupon.customerName
    );
    const coreUser = topGoState.users.find(
      (u) => u.id === coupon.customerId || u.name === coupon.customerName
    );
    const loyUser = loyaltyUsers.find(
      (u) => u.userId === coupon.customerId || u.name === coupon.customerName
    );

    const email = campUser?.email ?? coreUser?.email ?? loyUser?.email ?? '—';
    const phone = campUser?.phone ?? coreUser?.phone ?? '—';
    const customerId =
      campUser?.id ?? coreUser?.id ?? loyUser?.userId ?? coupon.customerId;

    return {
      name: coupon.customerName,
      id: customerId,
      handle: formatHandle(coupon.customerName, email !== '—' ? email : undefined),
      email,
      phone,
    };
  }, [campaignUsers, topGoState.users, loyaltyUsers, coupon.customerId, coupon.customerName]);

  // Merchant info
  const merchantInfo = useMemo(() => {
    const campMerchant =
      campaignMerchants.find((m) => m.id === coupon.merchantId) ??
      campaignMerchants.find((m) => m.name === coupon.merchantName);
    const coreMerchant =
      topGoState.merchants.find((m) => m.id === coupon.merchantId) ??
      topGoState.merchants.find((m) => m.name === coupon.merchantName);

    return {
      name: campMerchant?.name ?? coreMerchant?.name ?? coupon.merchantName,
      logo: campMerchant?.logoUrl ?? coreMerchant?.photos?.[0]?.url,
      category: campMerchant?.category ?? linkedLoyaltyReward?.categoryTag ?? 'Local Partner',
      address:
        coupon.branchOrLocation ||
        campMerchant?.location ||
        coreMerchant?.address ||
        'Phnom Penh, Cambodia',
      phone: campMerchant?.contactPhone ?? coreMerchant?.phone ?? '—',
    };
  }, [
    campaignMerchants,
    topGoState.merchants,
    coupon.merchantId,
    coupon.merchantName,
    coupon.branchOrLocation,
    linkedLoyaltyReward,
  ]);

  const campaignImage =
    linkedRankCampaign?.coverImage ?? linkedLoyaltyReward?.image ?? coupon.image;
  const campaignName =
    linkedRankCampaign?.title ?? linkedLoyaltyReward?.name ?? coupon.campaignTitle;
  const campaignStart = formatDateDisplay(
    linkedRankCampaign?.startDate ?? linkedLoyaltyReward?.validFrom ?? coupon.campaignStartDate
  );
  const campaignEnd = formatDateDisplay(
    linkedRankCampaign?.endDate ?? linkedLoyaltyReward?.validUntil ?? coupon.campaignEndDate
  );

  // Combined Coupon Activity vertical timeline (completed/past events only)
  const activityEvents = useMemo<TimelineEvent[]>(() => {
    const events: TimelineEvent[] = [
      {
        id: 'evt_generated',
        title: 'Coupon Generated',
        timestamp: `${coupon.issuedDate} 09:00`,
        actor: 'TopGo System',
        description: `Coupon ${coupon.code} created for ${coupon.rewardName}.`,
        tone: 'slate',
      },
      {
        id: 'evt_claimed',
        title: 'Coupon Claimed',
        timestamp: `${coupon.issuedDate} 09:02`,
        actor: customerInfo.name,
        description: isRankCampaign
          ? 'Issued to user wallet as a campaign reward.'
          : `Claimed with ${(coupon.pointsUsed ?? 0).toLocaleString()} platform points.`,
        tone: 'orange',
      },
    ];

    if (coupon.status === 'Redeemed' || coupon.redeemedAt) {
      events.push({
        id: 'evt_redeemed',
        title: 'Coupon Redeemed',
        timestamp: coupon.redeemedAt || `${coupon.issuedDate} 12:00`,
        actor: coupon.redeemedByStaff ?? `${merchantInfo.name} Staff`,
        description: `Verified and redeemed at ${merchantInfo.address}.`,
        tone: 'emerald',
      });
    }

    if (coupon.status === 'Expired') {
      events.push({
        id: 'evt_expired',
        title: 'Coupon Expired',
        timestamp: `${coupon.expiryDate} 23:59`,
        actor: 'TopGo System',
        description: 'Validity window ended before in-store redemption.',
        tone: 'amber',
      });
    }

    if (coupon.status === 'Revoked') {
      events.push({
        id: 'evt_revoked',
        title: 'Coupon Revoked',
        timestamp: coupon.revokedAt || 'Just now',
        actor: 'Platform Admin',
        description: coupon.revokedReason || 'Manually revoked by Platform Admin.',
        tone: 'rose',
      });
    }

    return events;
  }, [coupon, customerInfo.name, isRankCampaign, merchantInfo.name, merchantInfo.address]);

  // Preserve exact existing business rule for Revoke visibility
  const canRevoke = coupon.status === 'Available' || coupon.status === 'Expired';
  const canRedeem = coupon.status === 'Available';

  const dotClsMap: Record<TimelineEvent['tone'], string> = {
    slate: 'bg-slate-400 ring-slate-100',
    orange: 'bg-orange-500 ring-orange-100',
    emerald: 'bg-emerald-500 ring-emerald-100',
    amber: 'bg-amber-500 ring-amber-100',
    rose: 'bg-rose-500 ring-rose-100',
  };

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
          <span>Back to Coupon Management</span>
        </button>
        <span className="text-[11px] text-slate-400">
          Platform CMS / Coupon Management / Detail
        </span>
      </div>

      {/* 1. COUPON HEADER */}
      <header className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-mono font-bold text-slate-900 text-xl sm:text-2xl tracking-tight leading-none">
                {coupon.code}
              </h1>
              <ActivityTypeBadge activityType={actualActivityType} />
              <DetailCouponStatusBadge status={coupon.status} />
            </div>
            <p className="font-display font-semibold text-slate-700 text-sm">
              {coupon.rewardName}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {canRedeem && (
              <button
                type="button"
                onClick={() => onMarkRedeemed(coupon)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Redeemed</span>
              </button>
            )}
            {canRevoke && (
              <button
                type="button"
                onClick={() => onRevokeClick(coupon)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Revoke Coupon</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Responsive Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* 2. COUPON INFORMATION */}
          <SectionCard
            icon={<Ticket className="w-4 h-4" />}
            title="Coupon Information"
          >
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
              <InfoField label="Coupon ID" value={coupon.sourceId} mono />
              <InfoField label="Coupon Code" value={coupon.code} mono />
              <InfoField label="Reward Type" value={coupon.rewardTypeLabel} />
              <InfoField
                label="Reward Value"
                value={coupon.rewardValueLabel}
                emphasis={coupon.paymentAmount === 0 ? 'emerald' : 'orange'}
              />
              {typeof coupon.pointsUsed === 'number' && coupon.pointsUsed > 0 && (
                <InfoField
                  label="Points Used"
                  value={`${coupon.pointsUsed.toLocaleString()} pts`}
                  mono
                  emphasis="orange"
                />
              )}
              <InfoField
                label="Generated Date"
                value={formatDateDisplay(coupon.issuedDate)}
                mono
              />
              <InfoField
                label="Expiry Date"
                value={formatDateDisplay(coupon.expiryDate)}
                mono
              />
              {coupon.redeemedAt && (
                <InfoField
                  label="Redemption Date"
                  value={coupon.redeemedAt}
                  mono
                  emphasis="emerald"
                />
              )}
              <InfoField
                label="Coupon Status"
                value={<DetailCouponStatusBadge status={coupon.status} />}
              />
            </div>

            {coupon.status === 'Revoked' && (
              <div className="mx-5 mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800">
                <span className="font-semibold">Revocation reason: </span>
                {coupon.revokedReason || 'Revoked by Platform Admin'}
                {coupon.revokedAt ? ` (${coupon.revokedAt})` : ''}
              </div>
            )}
          </SectionCard>

          {/* 3. CAMPAIGN INFORMATION */}
          <SectionCard
            icon={<Calendar className="w-4 h-4" />}
            title="Campaign Information"
            action={<ActivityTypeBadge activityType={actualActivityType} />}
          >
            <div className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="w-full sm:w-32 h-22 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 shrink-0">
                  {campaignImage ? (
                    <SafeImage
                      src={campaignImage}
                      alt={campaignName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <Ticket className="w-6 h-6" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                  <div className="sm:col-span-2">
                    <InfoField label="Campaign Name" value={campaignName} />
                  </div>
                  <InfoField label="Campaign ID" value={coupon.campaignId} mono />
                  <InfoField label="Activity Type" value={actualActivityType} />
                  <InfoField label="Campaign Start Date" value={campaignStart} mono />
                  <InfoField label="Campaign End Date" value={campaignEnd} mono />
                </div>
              </div>

              {/* Conditional Activity-Type Specific Reward Source Block */}
              {isRankCampaign && rankInfo ? (
                <div className="rounded-xl bg-orange-50/50 border border-orange-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoField label="Reward Source" value={rankInfo.rewardSource} />
                  <InfoField
                    label="Rank Reward"
                    value={rankInfo.rankBadge}
                    emphasis="orange"
                  />
                  {rankInfo.tierNote && (
                    <div className="sm:col-span-2">
                      <p className="text-[11px] font-medium text-slate-500">Matched Prize Tier</p>
                      <p className="text-xs font-medium text-slate-800 mt-0.5">
                        {rankInfo.tierNote}
                      </p>
                    </div>
                  )}
                </div>
              ) : linkedLoyaltyReward ? (
                <div className="rounded-xl bg-emerald-50/50 border border-emerald-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoField label="Reward Source" value="Points Redemption" />
                  <InfoField
                    label="Required Points"
                    value={`${linkedLoyaltyReward.requiredPoints.toLocaleString()} pts`}
                    mono
                    emphasis="emerald"
                  />
                </div>
              ) : null}
            </div>
          </SectionCard>

          {/* 6. COUPON ACTIVITY HISTORY (Combined Vertical Timeline) */}
          <SectionCard
            icon={<History className="w-4 h-4" />}
            title="Coupon Activity"
            action={
              <span className="text-[11px] text-slate-400 tabular-nums">
                {activityEvents.length} event(s)
              </span>
            }
          >
            <div className="p-5">
              <ol className="relative space-y-5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
                {activityEvents.map((evt) => (
                  <li key={evt.id} className="relative pl-7">
                    <span
                      className={`absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full ring-4 ${dotClsMap[evt.tone]}`}
                    />
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <p className="text-xs font-bold text-slate-900">{evt.title}</p>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 tabular-nums">
                        <Clock className="w-3 h-3" />
                        <span>{evt.timestamp}</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{evt.description}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Actor: <span className="font-medium text-slate-600">{evt.actor}</span>
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </SectionCard>

        </div>

        {/* RIGHT COLUMN */}
        <aside className="lg:col-span-4 space-y-5 min-w-0">
          {/* 4. CUSTOMER INFORMATION */}
          <SectionCard
            icon={<User className="w-4 h-4" />}
            title="Customer Information"
          >
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-orange-50 border border-orange-200 text-orange-700 font-display font-bold text-xs flex items-center justify-center shrink-0">
                  {customerInfo.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-slate-900 text-sm truncate">
                    {customerInfo.name}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono truncate">
                    {customerInfo.handle}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Customer ID</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {customerInfo.id}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Email</p>
                    <p className="text-slate-800 mt-0.5 break-all">{customerInfo.email}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Phone</p>
                    <p className="font-mono text-slate-800 mt-0.5">{customerInfo.phone}</p>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* 5. MERCHANT INFORMATION */}
          <SectionCard
            icon={<Store className="w-4 h-4" />}
            title="Merchant Information"
          >
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 shrink-0 flex items-center justify-center">
                  {merchantInfo.logo ? (
                    <SafeImage
                      src={merchantInfo.logo}
                      alt={merchantInfo.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Store className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-slate-900 text-sm truncate">
                    {merchantInfo.name}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {merchantInfo.category}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Address</p>
                    <p className="text-slate-800 mt-0.5 leading-snug">
                      {merchantInfo.address}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Phone</p>
                    <p className="font-mono text-slate-800 mt-0.5">{merchantInfo.phone}</p>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>
        </aside>
      </div>
    </div>
  );
};
