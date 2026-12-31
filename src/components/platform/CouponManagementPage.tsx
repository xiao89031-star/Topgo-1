import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  Gift,
  Percent,
  Search,
  Ticket,
  X,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { useLoyaltyPrototype } from '../../context/LoyaltyPrototypeContext';
import { SafeImage } from '../shared/TopGoBrand';

type UnifiedCouponStatus = 'Available' | 'Redeemed' | 'Expired' | 'Revoked';
type CouponCampaignType = 'Rank' | 'Points Redemption';
type CouponTabKey = 'all' | 'Available' | 'Redeemed' | 'Expired' | 'Revoked';

interface UnifiedCouponRow {
  id: string;
  source: 'rank' | 'loyalty';
  sourceId: string;
  code: string;
  customerName: string;
  campaignTitle: string;
  merchantId: string;
  merchantName: string;
  branchOrLocation: string;
  image: string;
  campaignType: CouponCampaignType;
  rewardSubtypeLabel: string;
  paymentAmount: number;
  paymentSubLabel: string;
  originalPrice: number;
  pointsLabel: string;
  issuedDate: string;
  expiryDate: string;
  redeemedAt?: string;
  status: UnifiedCouponStatus;
  revokedReason?: string;
  revokedAt?: string;
}

function formatExpiryDisplay(iso: string): string {
  const clean = iso.slice(0, 10);
  const parts = clean.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const [y, m, d] = parts;
  return `${m}/${d}/${y}`;
}

function CouponStatusBadge({ status }: { status: UnifiedCouponStatus }) {
  const styles: Record<UnifiedCouponStatus, string> = {
    Available: 'bg-orange-50 text-orange-700 border border-orange-200',
    Redeemed: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    Expired: 'bg-rose-50 text-rose-700 border border-rose-200',
    Revoked: 'bg-slate-100 text-slate-600 border border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export const CouponManagementPage: React.FC = () => {
  const { coupons: rankCoupons, participations, redeemCouponCode } = useCampaignRewards();
  const { vouchers, rewards, confirmVoucherRedemption } = useLoyaltyPrototype();

  const [activeTab, setActiveTab] = useState<CouponTabKey>('all');
  const [search, setSearch] = useState('');
  const [merchantFilter, setMerchantFilter] = useState('all');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | CouponCampaignType>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [revokedMap, setRevokedMap] = useState<
    Record<string, { reason: string; revokedAt: string }>
  >({});
  const [viewingCoupon, setViewingCoupon] = useState<UnifiedCouponRow | null>(null);
  const [revokingCoupon, setRevokingCoupon] = useState<UnifiedCouponRow | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [notice, setNotice] = useState('');

  const allCoupons = useMemo<UnifiedCouponRow[]>(() => {
    const rewardById = new Map(rewards.map((r) => [r.id, r]));

    const rankRows: UnifiedCouponRow[] = rankCoupons.map((c) => {
      const id = `rank_${c.id}`;
      const revoked = revokedMap[id];
      const baseStatus: UnifiedCouponStatus =
        c.status === 'redeemed'
          ? 'Redeemed'
          : c.status === 'expired'
          ? 'Expired'
          : 'Available';
      const status: UnifiedCouponStatus = revoked ? 'Revoked' : baseStatus;

      const participant = participations.find(
        (p) => p.campaignId === c.campaignId && p.userId === c.userId
      );

      let rewardSubtypeLabel = 'Free';
      let originalPrice = 16;
      let paymentAmount = 0;
      let paymentSubLabel = 'Free ($16.00)';

      if (c.rewardType === 'Percentage Discount') {
        const pct = c.discountPercentage ?? 30;
        rewardSubtypeLabel = `${pct}% OFF`;
        originalPrice = 12;
        paymentAmount = Number((originalPrice * (1 - pct / 100)).toFixed(2));
        paymentSubLabel = `Orig $${originalPrice.toFixed(2)} · -${pct}%`;
      } else if (c.rewardType === 'Fixed Voucher') {
        const pct = c.discountPercentage ?? 20;
        rewardSubtypeLabel = 'Voucher';
        originalPrice = 24;
        paymentAmount = Math.max(0, Number((originalPrice - 12).toFixed(2)));
        paymentSubLabel = `Orig $${originalPrice.toFixed(2)} · -$12.00`;
        void pct;
      }

      return {
        id,
        source: 'rank',
        sourceId: c.id,
        code: c.code,
        customerName: c.userName,
        campaignTitle: c.campaignTitle,
        merchantId: c.merchantId,
        merchantName: c.merchantName,
        branchOrLocation: c.storeLocation,
        image: c.prizeImage,
        campaignType: 'Rank',
        rewardSubtypeLabel,
        paymentAmount,
        paymentSubLabel,
        originalPrice,
        pointsLabel: participant ? `${participant.scoreInvested} pts` : '—',
        issuedDate: c.issuedAt.slice(0, 10),
        expiryDate: c.expiresAt.slice(0, 10),
        redeemedAt: c.redeemedAt,
        status,
        revokedReason: revoked?.reason,
        revokedAt: revoked?.revokedAt,
      };
    });

    const loyaltyRows: UnifiedCouponRow[] = vouchers.map((v) => {
      const id = `loyalty_${v.id}`;
      const revoked = revokedMap[id];
      const status: UnifiedCouponStatus = revoked ? 'Revoked' : v.status;
      const linkedReward = rewardById.get(v.rewardId);
      const orig = v.originalPrice ?? 0;

      return {
        id,
        source: 'loyalty',
        sourceId: v.id,
        code: v.voucherCode,
        customerName: v.userName,
        campaignTitle: v.rewardName,
        merchantId: v.merchantId,
        merchantName: v.merchantName,
        branchOrLocation: v.applicableBranch,
        image: linkedReward?.image ?? '',
        campaignType: 'Points Redemption',
        rewardSubtypeLabel: 'Free',
        paymentAmount: 0,
        paymentSubLabel: orig > 0 ? `Free ($${orig.toFixed(2)})` : 'Free',
        originalPrice: orig,
        pointsLabel: `${v.pointsUsed} pts`,
        issuedDate: v.redemptionDate.slice(0, 10),
        expiryDate: v.expirationDate.slice(0, 10),
        redeemedAt: v.redeemedAt,
        status,
        revokedReason: revoked?.reason,
        revokedAt: revoked?.revokedAt,
      };
    });

    return [...rankRows, ...loyaltyRows].sort((a, b) =>
      b.issuedDate.localeCompare(a.issuedDate)
    );
  }, [rankCoupons, participations, vouchers, rewards, revokedMap]);

  const merchantOptions = useMemo(
    () => Array.from(new Set(allCoupons.map((c) => c.merchantName))).sort(),
    [allCoupons]
  );

  const campaignOptions = useMemo(
    () => Array.from(new Set(allCoupons.map((c) => c.campaignTitle))).sort(),
    [allCoupons]
  );

  const counts = useMemo(() => {
    const available = allCoupons.filter((c) => c.status === 'Available').length;
    const redeemed = allCoupons.filter((c) => c.status === 'Redeemed').length;
    const expired = allCoupons.filter((c) => c.status === 'Expired').length;
    const revoked = allCoupons.filter((c) => c.status === 'Revoked').length;
    const total = allCoupons.length;
    const rate = total > 0 ? ((redeemed / total) * 100).toFixed(1) : '0.0';
    return { total, available, redeemed, expired, revoked, rate };
  }, [allCoupons]);

  const filteredCoupons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCoupons.filter((c) => {
      if (activeTab !== 'all' && c.status !== activeTab) return false;
      if (merchantFilter !== 'all' && c.merchantName !== merchantFilter) return false;
      if (campaignFilter !== 'all' && c.campaignTitle !== campaignFilter) return false;
      if (typeFilter !== 'all' && c.campaignType !== typeFilter) return false;
      if (dateFrom && c.expiryDate < dateFrom) return false;
      if (dateTo && c.expiryDate > dateTo) return false;
      if (q) {
        const hay = `${c.code} ${c.customerName} ${c.merchantName} ${c.campaignTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allCoupons, activeTab, merchantFilter, campaignFilter, typeFilter, dateFrom, dateTo, search]);

  const handleMarkRedeemed = (row: UnifiedCouponRow) => {
    if (row.source === 'loyalty') {
      const res = confirmVoucherRedemption(row.sourceId, row.merchantId, row.branchOrLocation);
      setNotice(
        res.ok
          ? `Coupon ${row.code} marked as Redeemed.`
          : res.error || 'Unable to mark coupon as redeemed.'
      );
    } else {
      const res = redeemCouponCode(row.code, 'Platform Admin');
      setNotice(res.message);
    }
    setViewingCoupon(null);
  };

  const handleConfirmRevoke = () => {
    if (!revokingCoupon) return;
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    setRevokedMap((prev) => ({
      ...prev,
      [revokingCoupon.id]: {
        reason: revokeReason.trim() || 'Revoked by Platform Admin',
        revokedAt: now,
      },
    }));
    setNotice(`Coupon ${revokingCoupon.code} has been revoked.`);
    setRevokingCoupon(null);
    setRevokeReason('');
    setViewingCoupon(null);
  };

  const kpiCards = [
    {
      label: 'Total Coupons Generated',
      value: counts.total.toLocaleString(),
      icon: <Ticket className="w-4 h-4 text-slate-600" />,
      iconBg: 'bg-slate-100',
    },
    {
      label: 'Total Coupons Claimed',
      value: counts.total.toLocaleString(),
      icon: <Gift className="w-4 h-4 text-orange-600" />,
      iconBg: 'bg-orange-50',
    },
    {
      label: 'Available Coupons',
      value: counts.available.toLocaleString(),
      icon: <Ticket className="w-4 h-4 text-sky-600" />,
      iconBg: 'bg-sky-50',
    },
    {
      label: 'Redeemed Coupons',
      value: counts.redeemed.toLocaleString(),
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
      iconBg: 'bg-emerald-50',
    },
    {
      label: 'Expired Coupons',
      value: counts.expired.toLocaleString(),
      icon: <Clock className="w-4 h-4 text-rose-600" />,
      iconBg: 'bg-rose-50',
    },
    {
      label: 'Redemption Rate',
      value: `${counts.rate}%`,
      icon: <Percent className="w-4 h-4 text-orange-600" />,
      iconBg: 'bg-orange-50',
    },
  ];

  const tabs: { id: CouponTabKey; label: string; count: number }[] = [
    { id: 'all', label: 'All Coupons', count: counts.total },
    { id: 'Available', label: 'Available Coupons', count: counts.available },
    { id: 'Redeemed', label: 'Redeemed Coupons', count: counts.redeemed },
    { id: 'Expired', label: 'Expired Coupons', count: counts.expired },
    { id: 'Revoked', label: 'Revoked Coupons', count: counts.revoked },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display font-bold text-slate-900 text-2xl">
          Coupon Management
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Centralized oversight of all claimed coupons, redemption records, and revocations across all merchants.
        </p>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 6 Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 leading-snug">
                {card.label}
              </span>
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}
              >
                {card.icon}
              </span>
            </div>
            <p className="font-display font-bold text-2xl text-slate-900 tabular-nums leading-none">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Status Tabs */}
        <div className="border-b border-slate-200 px-5 flex items-center gap-6 overflow-x-auto">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-orange-500' : 'text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filters Row */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, customer, merchant..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-orange-400"
            />
          </div>

          <select
            value={merchantFilter}
            onChange={(e) => setMerchantFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-400"
          >
            <option value="all">All Merchants</option>
            {merchantOptions.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={campaignFilter}
            onChange={(e) => setCampaignFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-400 max-w-[220px]"
          >
            <option value="all">All Campaigns</option>
            {campaignOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'all' | CouponCampaignType)
            }
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-400"
          >
            <option value="all">All Types</option>
            <option value="Rank">Rank</option>
            <option value="Points Redemption">Points Redemption</option>
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Expiry start date"
              className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-400"
            />
            <span className="text-xs text-slate-400">–</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Expiry end date"
              className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-orange-400"
            />
          </div>
        </div>

        {/* Coupons Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-semibold whitespace-nowrap">Coupon Code</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Customer Name</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Campaign Name</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Campaign Type</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Customer Payment</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Points</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Expiry Date</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Coupon Status</th>
                <th className="px-5 py-3 font-semibold text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-slate-400">
                    No coupons match the current filters.
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {row.code}
                    </td>
                    <td className="px-4 py-3.5 text-slate-800 whitespace-nowrap">
                      {row.customerName}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                          {row.image ? (
                            <SafeImage
                              src={row.image}
                              alt={row.campaignTitle}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <Ticket className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 leading-snug line-clamp-1">
                            {row.campaignTitle}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {row.merchantName}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-medium text-slate-800 leading-snug">
                        {row.rewardSubtypeLabel}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {row.campaignType}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p
                        className={`font-mono font-bold tabular-nums ${
                          row.paymentAmount === 0 ? 'text-emerald-600' : 'text-orange-600'
                        }`}
                      >
                        ${row.paymentAmount.toFixed(2)}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        {row.paymentSubLabel}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-orange-600 tabular-nums whitespace-nowrap">
                      {row.pointsLabel}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 font-mono tabular-nums whitespace-nowrap">
                      {formatExpiryDisplay(row.expiryDate)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <CouponStatusBadge status={row.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingCoupon(row)}
                          title="View coupon details"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {(row.status === 'Available' || row.status === 'Expired') && (
                          <button
                            type="button"
                            onClick={() => {
                              setRevokingCoupon(row);
                              setRevokeReason('');
                            }}
                            title="Revoke coupon"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Detail Modal */}
      {viewingCoupon && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setViewingCoupon(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Coupon Details
                </h2>
                <p className="font-mono text-xs text-slate-500 mt-0.5">
                  {viewingCoupon.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingCoupon(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                  {viewingCoupon.image ? (
                    <SafeImage
                      src={viewingCoupon.image}
                      alt={viewingCoupon.campaignTitle}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Ticket className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-slate-900 text-sm">
                    {viewingCoupon.campaignTitle}
                  </p>
                  <p className="text-slate-500 mt-0.5">
                    {viewingCoupon.merchantName} · {viewingCoupon.branchOrLocation}
                  </p>
                  <div className="mt-2">
                    <CouponStatusBadge status={viewingCoupon.status} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <span className="text-slate-400 block">Customer</span>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {viewingCoupon.customerName}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 block">Campaign Type</span>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {viewingCoupon.rewardSubtypeLabel}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {viewingCoupon.campaignType}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 block">Customer Payment</span>
                  <p className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                    ${viewingCoupon.paymentAmount.toFixed(2)}{' '}
                    <span className="font-sans font-normal text-slate-500">
                      ({viewingCoupon.paymentSubLabel})
                    </span>
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 block">Points</span>
                  <p className="font-mono font-bold text-orange-600 mt-0.5 tabular-nums">
                    {viewingCoupon.pointsLabel}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 block">Issued Date</span>
                  <p className="font-mono text-slate-700 mt-0.5 tabular-nums">
                    {formatExpiryDisplay(viewingCoupon.issuedDate)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 block">Expiry Date</span>
                  <p className="font-mono text-slate-700 mt-0.5 tabular-nums">
                    {formatExpiryDisplay(viewingCoupon.expiryDate)}
                  </p>
                </div>
              </div>

              {viewingCoupon.redeemedAt && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-emerald-800">
                  Redeemed on <span className="font-mono font-semibold">{viewingCoupon.redeemedAt}</span>
                </div>
              )}

              {viewingCoupon.status === 'Revoked' && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-slate-700">
                  <p className="font-semibold text-slate-900">Revoked</p>
                  <p className="text-slate-500 mt-0.5">
                    {viewingCoupon.revokedReason} ({viewingCoupon.revokedAt})
                  </p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setViewingCoupon(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              {(viewingCoupon.status === 'Available' ||
                viewingCoupon.status === 'Expired') && (
                <button
                  type="button"
                  onClick={() => {
                    setRevokingCoupon(viewingCoupon);
                    setRevokeReason('');
                  }}
                  className="px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  Revoke Coupon
                </button>
              )}
              {viewingCoupon.status === 'Available' && (
                <button
                  type="button"
                  onClick={() => handleMarkRedeemed(viewingCoupon)}
                  className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Mark Redeemed
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Revoke Confirmation Modal */}
      {revokingCoupon && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setRevokingCoupon(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-base">
                Revoke Coupon
              </h2>
              <button
                type="button"
                onClick={() => setRevokingCoupon(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-600">
                Revoke coupon{' '}
                <span className="font-mono font-bold text-slate-900">
                  {revokingCoupon.code}
                </span>{' '}
                for <span className="font-semibold text-slate-900">{revokingCoupon.customerName}</span>?
              </p>
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Reason (optional)
                </label>
                <textarea
                  rows={3}
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="Enter revocation reason..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-orange-400"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokingCoupon(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRevoke}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Revoke
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
