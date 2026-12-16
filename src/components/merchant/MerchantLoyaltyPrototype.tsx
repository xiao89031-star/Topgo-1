import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  Gift,
  Plus,
  QrCode,
  ScanLine,
  Search,
  Send,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  getBranchesForMerchant,
  LoyaltyReward,
  LoyaltyRewardStatus,
  LoyaltyVoucher,
  REWARD_IMG,
  useLoyaltyPrototype,
} from '../../context/LoyaltyPrototypeContext';
import { IMG } from '../../data/seed';
import { Merchant } from '../../types/topgo';
import { LoyaltyQrCode } from '../shared/LoyaltyQrCode';
import { SafeImage } from '../shared/TopGoBrand';

export type MerchantLoyaltySection =
  | 'loyalty_dashboard'
  | 'loyalty_my_rewards'
  | 'loyalty_redemptions'
  | 'loyalty_settlement';

function MerchantRewardStatusPill({ status }: { status: LoyaltyRewardStatus }) {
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

export const MerchantLoyaltyPrototype: React.FC<{
  merchant: Merchant;
  section: MerchantLoyaltySection;
  onNavigate?: (tab: string) => void;
}> = ({ merchant, section, onNavigate }) => {
  const {
    rewards,
    vouchers,
    transactions,
    settlements,
    saveMerchantReward,
    verifyVoucherCode,
    confirmVoucherRedemption,
  } = useLoyaltyPrototype();

  const branches = useMemo(
    () => getBranchesForMerchant(merchant.id, merchant.district),
    [merchant.id, merchant.district]
  );

  // Scoped to this merchant ONLY
  const merchantRewards = useMemo(
    () => rewards.filter((r) => r.merchantId === merchant.id),
    [rewards, merchant.id]
  );
  const merchantVouchers = useMemo(
    () => vouchers.filter((v) => v.merchantId === merchant.id),
    [vouchers, merchant.id]
  );
  const merchantSettlements = useMemo(
    () => settlements.filter((s) => s.merchantId === merchant.id),
    [settlements, merchant.id]
  );

  // ---- My Rewards Create/Edit Drawer ----
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingReward, setEditingReward] = useState<LoyaltyReward | null>(null);
  const [rewImage, setRewImage] = useState('');
  const [rewImageName, setRewImageName] = useState('');
  const [rewName, setRewName] = useState('');
  const [rewDesc, setRewDesc] = useState('');
  const [rewCategory, setRewCategory] =
    useState<LoyaltyReward['categoryTag']>('Coffee');
  const [rewOriginalPrice, setRewOriginalPrice] = useState('5.00');
  const [rewPoints, setRewPoints] = useState('180');
  const [rewQty, setRewQty] = useState('50');
  const [rewValidFrom, setRewValidFrom] = useState('2026-12-01');
  const [rewValidUntil, setRewValidUntil] = useState('2027-02-28');
  const [rewBranches, setRewBranches] = useState<string[]>(branches);
  const [rewError, setRewError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ---- Redemption Management Verify & Redeem State ----
  const [voucherCodeInput, setVoucherCodeInput] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifiedVoucher, setVerifiedVoucher] = useState<LoyaltyVoucher | null>(null);
  const [redeemBranch, setRedeemBranch] = useState<string>(branches[0] ?? '');
  const [redeemSuccessMsg, setRedeemSuccessMsg] = useState('');
  const [scannerSimulated, setScannerSimulated] = useState(false);

  const openCreateDrawer = () => {
    const defaultCat: LoyaltyReward['categoryTag'] =
      merchant.mainCategoryId === 'cat_coffee'
        ? 'Coffee'
        : merchant.mainCategoryId === 'cat_spa'
        ? 'Wellness'
        : merchant.mainCategoryId === 'cat_hotels'
        ? 'Stay'
        : 'Food';
    setEditingReward(null);
    setRewImage('');
    setRewImageName('');
    setRewName('');
    setRewDesc('');
    setRewCategory(defaultCat);
    setRewOriginalPrice('5.50');
    setRewPoints('200');
    setRewQty('40');
    setRewValidFrom('2026-12-03');
    setRewValidUntil('2027-02-28');
    setRewBranches(branches);
    setRewError('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (r: LoyaltyReward) => {
    setEditingReward(r);
    setRewImage(r.image);
    setRewImageName('');
    setRewName(r.name);
    setRewDesc(r.description);
    setRewCategory(r.categoryTag);
    setRewOriginalPrice(r.originalPrice.toFixed(2));
    setRewPoints(String(r.requiredPoints));
    setRewQty(String(r.availableQuantity));
    setRewValidFrom(r.validFrom);
    setRewValidUntil(r.validUntil);
    setRewBranches(r.applicableBranches.length > 0 ? r.applicableBranches : branches);
    setRewError('');
    setDrawerOpen(true);
  };

  const handleUploadImage = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setRewError('Please choose a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRewImage(reader.result);
        setRewImageName(file.name);
        setRewError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveReward = (submitForApproval: boolean) => {
    const res = saveMerchantReward({
      id: editingReward?.id,
      merchantId: merchant.id,
      merchantName: merchant.name,
      categoryTag: rewCategory,
      name: rewName,
      description: rewDesc,
      image: rewImage,
      originalPrice: Number(rewOriginalPrice) || 0,
      requiredPoints: Number(rewPoints) || 0,
      availableQuantity: Number(rewQty) || 0,
      validFrom: rewValidFrom,
      validUntil: rewValidUntil,
      applicableBranches: rewBranches,
      submitForApproval,
    });
    if (!res.ok) {
      setRewError(res.error ?? 'Could not save reward.');
      return;
    }
    setDrawerOpen(false);
  };

  const toggleBranch = (branch: string) => {
    setRewBranches((prev) =>
      prev.includes(branch)
        ? prev.filter((b) => b !== branch)
        : [...prev, branch]
    );
  };

  // ============================================================================
  // 5.1 MERCHANT REWARDS DASHBOARD
  // ============================================================================
  if (section === 'loyalty_dashboard') {
    const pendingCount = merchantRewards.filter(
      (r) => r.status === 'Pending Approval'
    ).length;
    const approvedCount = merchantRewards.filter(
      (r) => r.status === 'Approved'
    ).length;
    const redeemedVouchers = merchantVouchers.filter(
      (v) => v.status === 'Redeemed'
    );
    const totalRedemptionsCount =
      merchantSettlements.reduce((s, r) => s + r.redemptionQuantity, 0) ||
      redeemedVouchers.length;

    const kpis = [
      {
        label: 'Total Rewards',
        value: merchantRewards.length,
        icon: <Gift className="w-4 h-4 text-orange-600" />,
        tab: 'loyalty_my_rewards',
      },
      {
        label: 'Pending Approval',
        value: pendingCount,
        icon: <Clock className="w-4 h-4 text-amber-600" />,
        tab: 'loyalty_my_rewards',
      },
      {
        label: 'Approved Rewards',
        value: approvedCount,
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
        tab: 'loyalty_my_rewards',
      },
      {
        label: 'Total Redemptions',
        value: totalRedemptionsCount,
        icon: <QrCode className="w-4 h-4 text-orange-600" />,
        tab: 'loyalty_redemptions',
      },
    ];

    const monthlySummary = [
      { month: 'Sep 2026', count: Math.max(4, Math.round(totalRedemptionsCount * 0.25)) },
      { month: 'Oct 2026', count: Math.max(6, Math.round(totalRedemptionsCount * 0.35)) },
      { month: 'Nov 2026', count: Math.max(9, Math.round(totalRedemptionsCount * 0.55)) },
      { month: 'Dec 2026', count: Math.max(redeemedVouchers.length, totalRedemptionsCount) },
    ];
    const maxMonthly = Math.max(1, ...monthlySummary.map((m) => m.count));

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-2xl">
              {merchant.name} — Loyalty &amp; Rewards
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Create member rewards, verify customer vouchers, and track monthly redemptions.
            </p>
          </div>
          {onNavigate && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('loyalty_redemptions')}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-orange-600" />
                <span>Verify Voucher</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('loyalty_my_rewards')}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Manage My Rewards</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate?.(kpi.tab)}
              className="text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-orange-400 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                  {kpi.icon}
                </div>
              </div>
              <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
                {kpi.value}
              </p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Monthly Redemption Summary */}
          <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Monthly Redemption Summary
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Confirmed reward redemptions across {merchant.name} branches
              </p>
            </div>
            <div className="space-y-3 pt-1">
              {monthlySummary.map((item) => (
                <div key={item.month} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700">{item.month}</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {item.count} redemptions
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-500 rounded-full"
                      style={{
                        width: `${Math.max(8, Math.round((item.count / maxMonthly) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Customer Vouchers */}
          <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Recent Customer Vouchers ({merchantVouchers.length})
              </h2>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('loyalty_redemptions')}
                  className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  Open Scanner
                </button>
              )}
            </div>
            {merchantVouchers.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">
                No vouchers issued for {merchant.name} yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {merchantVouchers.slice(0, 5).map((v) => (
                  <div
                    key={v.id}
                    className="px-5 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        <span className="font-mono">{v.voucherCode}</span> · {v.rewardName}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {v.userName} · {v.applicableBranch} · {v.pointsUsed} pts
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 ${
                        v.status === 'Redeemed'
                          ? 'bg-blue-50 text-blue-700'
                          : v.status === 'Available'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {v.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Points Usage Overview & Merchant Points Activity */}
        {(() => {
          const shortKey = merchant.name.split(' ')[0].toLowerCase();
          const merchantActivity = transactions.filter(
            (tx) =>
              tx.description.toLowerCase().includes(shortKey) ||
              merchantVouchers.some((v) =>
                tx.description.toLowerCase().includes(v.rewardName.toLowerCase().slice(0, 12))
              )
          );
          const ptsEarned = merchantActivity
            .filter((t) => t.points > 0)
            .reduce((s, t) => s + t.points, 0);
          const ptsRedeemed = Math.abs(
            merchantActivity.filter((t) => t.points < 0).reduce((s, t) => s + t.points, 0)
          );

          return (
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-sm">
                    Points Usage Overview &amp; Merchant Points Activity
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Customer points earned from visits/reviews and redeemed on rewards at {merchant.name}.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                    Earned: +{ptsEarned.toLocaleString()} pts
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 font-bold">
                    Redeemed: {ptsRedeemed.toLocaleString()} pts
                  </span>
                </div>
              </div>
              {merchantActivity.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">
                  No points activity logged for {merchant.name} yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {merchantActivity.slice(0, 8).map((tx) => (
                    <div
                      key={tx.id}
                      className="px-5 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{tx.description}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {tx.userName} · {tx.type} · {tx.date}
                        </p>
                      </div>
                      <span
                        className={`font-mono font-bold tabular-nums shrink-0 ${
                          tx.points >= 0 ? 'text-emerald-700' : 'text-orange-600'
                        }`}
                      >
                        {tx.points >= 0 ? `+${tx.points}` : tx.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })()}
      </div>
    );
  }

  // ============================================================================
  // 5.2 MY REWARDS
  // ============================================================================
  if (section === 'loyalty_my_rewards') {
    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              My Rewards — {merchant.name}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Create and submit loyalty rewards for Platform CMS review. Approved rewards publish automatically to the User App.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Reward</span>
          </button>
        </div>

        {merchantRewards.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2.5">
            <Gift className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">
              No loyalty rewards yet for {merchant.name}
            </p>
            <p className="text-xs text-slate-500">
              Create a signature reward so TopGo members can redeem their points at your branches.
            </p>
            <button
              type="button"
              onClick={openCreateDrawer}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Reward</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {merchantRewards.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col"
              >
                <div className="flex gap-4 p-4">
                  <div className="w-24 h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                    <SafeImage src={r.image} alt={r.name} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-slate-900 text-sm line-clamp-1">
                        {r.name}
                      </h3>
                      <MerchantRewardStatusPill status={r.status} />
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{r.description}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pt-1 tabular-nums">
                      <span className="font-bold text-orange-600">
                        {r.requiredPoints} pts
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-700">
                        Value ${r.originalPrice.toFixed(2)}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-700">
                        Qty {r.availableQuantity}
                      </span>
                    </div>
                  </div>
                </div>

                {r.reviewNote && (
                  <div className="mx-4 mb-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>Platform Note: {r.reviewNote}</span>
                  </div>
                )}

                <div className="mt-auto px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 truncate">
                    {r.applicableBranches.length} branch
                    {r.applicableBranches.length === 1 ? '' : 'es'} · Valid until{' '}
                    {r.validUntil}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditDrawer(r)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    {r.status === 'Draft' && (
                      <button
                        type="button"
                        onClick={() =>
                          saveMerchantReward({
                            id: r.id,
                            merchantId: merchant.id,
                            merchantName: merchant.name,
                            categoryTag: r.categoryTag,
                            name: r.name,
                            description: r.description,
                            image: r.image,
                            originalPrice: r.originalPrice,
                            requiredPoints: r.requiredPoints,
                            availableQuantity: r.availableQuantity,
                            validFrom: r.validFrom,
                            validUntil: r.validUntil,
                            applicableBranches: r.applicableBranches,
                            submitForApproval: true,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        <span>Submit</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create / Edit Reward Right-Side Drawer */}
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={editingReward ? 'Edit Reward' : 'Create Reward'}
          >
            <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-base">
                    {editingReward ? 'Edit Reward' : 'Create New Loyalty Reward'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">{merchant.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
                {/* Reward Image Upload */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Reward Image *</span>
                    <button
                      type="button"
                      onClick={() => {
                        const sample =
                          merchant.mainCategoryId === 'cat_coffee'
                            ? REWARD_IMG.icedLatte
                            : merchant.mainCategoryId === 'cat_spa'
                            ? REWARD_IMG.spaCompress
                            : merchant.mainCategoryId === 'cat_food'
                            ? REWARD_IMG.khmerDish
                            : merchant.photos[0]?.url || IMG.bannerDining;
                        setRewImage(sample);
                        setRewImageName(`${merchant.name} Sample Image`);
                        setRewError('');
                      }}
                      className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      Use Store Sample Image
                    </button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadImage(file);
                      e.target.value = '';
                    }}
                  />

                  {!rewImage ? (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 hover:border-orange-400 p-5 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-5 h-5 text-orange-600" />
                      <span className="font-semibold text-slate-800">
                        Upload Reward Photo
                      </span>
                      <span className="text-[11px] text-slate-500">
                        PNG, JPG, or WebP
                      </span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-slate-200 shrink-0">
                        <SafeImage src={rewImage} alt={rewName || 'Reward preview'} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900 truncate">
                          {rewImageName || 'Selected Reward Photo'}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-2.5 py-1 rounded border border-slate-300 bg-white font-semibold text-slate-700 cursor-pointer"
                          >
                            Change Image
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRewImage('');
                              setRewImageName('');
                            }}
                            className="text-rose-600 font-semibold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <label className="block font-semibold text-slate-700">
                  Reward Name *
                  <input
                    type="text"
                    value={rewName}
                    onChange={(e) => setRewName(e.target.value)}
                    placeholder="e.g. Signature Iced Matcha Latte"
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-normal"
                  />
                </label>

                <label className="block font-semibold text-slate-700">
                  Description *
                  <textarea
                    rows={3}
                    value={rewDesc}
                    onChange={(e) => setRewDesc(e.target.value)}
                    placeholder="Describe what the customer receives and any usage notes..."
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-normal"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block font-semibold text-slate-700">
                    Category Tag
                    <select
                      value={rewCategory}
                      onChange={(e) =>
                        setRewCategory(e.target.value as LoyaltyReward['categoryTag'])
                      }
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm font-normal"
                    >
                      <option value="Coffee">Coffee</option>
                      <option value="Food">Food</option>
                      <option value="Wellness">Wellness</option>
                      <option value="Stay">Stay</option>
                    </select>
                  </label>
                  <label className="block font-semibold text-slate-700">
                    Original Price (USD) *
                    <input
                      type="number"
                      step="0.01"
                      min="0.50"
                      value={rewOriginalPrice}
                      onChange={(e) => setRewOriginalPrice(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-normal tabular-nums"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block font-semibold text-slate-700">
                    Required Points *
                    <input
                      type="number"
                      min="10"
                      value={rewPoints}
                      onChange={(e) => setRewPoints(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-normal tabular-nums"
                    />
                  </label>
                  <label className="block font-semibold text-slate-700">
                    Available Quantity *
                    <input
                      type="number"
                      min="1"
                      value={rewQty}
                      onChange={(e) => setRewQty(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-normal tabular-nums"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block font-semibold text-slate-700">
                    Valid From
                    <input
                      type="date"
                      value={rewValidFrom}
                      onChange={(e) => setRewValidFrom(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-normal"
                    />
                  </label>
                  <label className="block font-semibold text-slate-700">
                    Valid Until
                    <input
                      type="date"
                      value={rewValidUntil}
                      onChange={(e) => setRewValidUntil(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-normal"
                    />
                  </label>
                </div>

                <div className="space-y-2">
                  <span className="block font-semibold text-slate-700">
                    Applicable Shop Branches *
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {branches.map((br) => {
                      const active = rewBranches.includes(br);
                      return (
                        <button
                          key={br}
                          type="button"
                          onClick={() => toggleBranch(br)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                            active
                              ? 'bg-orange-500 border-orange-500 text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                          <span>{br}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {rewError && (
                  <p className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                    {rewError}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSaveReward(false)}
                    className="flex-1 py-2.5 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveReward(true)}
                    className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-semibold cursor-pointer"
                  >
                    Submit for Approval
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 5.3 REDEMPTION MANAGEMENT
  // ============================================================================
  if (section === 'loyalty_redemptions') {
    const handleVerify = (e?: React.FormEvent) => {
      e?.preventDefault();
      setVerifyError('');
      setRedeemSuccessMsg('');
      const res = verifyVoucherCode(voucherCodeInput, merchant.id);
      if (!res.ok || !res.voucher) {
        setVerifiedVoucher(null);
        setVerifyError(res.error ?? 'Voucher verification failed.');
        return;
      }
      setVerifiedVoucher(res.voucher);
      setRedeemBranch(res.voucher.applicableBranch || branches[0] || '');
    };

    const handleConfirmRedemption = () => {
      if (!verifiedVoucher) return;
      setVerifyError('');
      const res = confirmVoucherRedemption(
        verifiedVoucher.id,
        merchant.id,
        redeemBranch
      );
      if (!res.ok || !res.voucher) {
        setVerifyError(res.error ?? 'Redemption failed.');
        return;
      }
      setVerifiedVoucher(res.voucher);
      setRedeemSuccessMsg(
        `Confirmed! Voucher ${res.voucher.voucherCode} marked as Redeemed.`
      );
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Redemption Management — {merchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify customer reward QR codes or voucher codes, inspect details, and confirm one-time redemption.
          </p>
        </div>

        {/* Simulated QR Scanner + Manual Code Verification */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                <ScanLine className="w-4 h-4 text-orange-600" />
                <span>Verify Customer Voucher</span>
              </h2>
              <button
                type="button"
                onClick={() => setScannerSimulated((v) => !v)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {scannerSimulated ? 'Hide QR Scanner' : 'Simulate QR Scan'}
              </button>
            </div>

            {scannerSimulated && (
              <div className="rounded-xl bg-slate-900 text-white p-4 text-center space-y-2.5">
                <QrCode className="w-10 h-10 text-orange-400 mx-auto" />
                <p className="text-xs font-semibold">
                  Simulated Store Camera Scanner Ready
                </p>
                <p className="text-[11px] text-slate-300">
                  Select a customer voucher below to simulate scanning its QR code:
                </p>
                <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                  {merchantVouchers.slice(0, 4).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setVoucherCodeInput(v.voucherCode);
                        const res = verifyVoucherCode(v.voucherCode, merchant.id);
                        if (res.ok && res.voucher) {
                          setVerifiedVoucher(res.voucher);
                          setVerifyError('');
                          setRedeemSuccessMsg('');
                          setRedeemBranch(res.voucher.applicableBranch);
                        }
                      }}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-orange-500 text-xs font-mono text-white cursor-pointer"
                    >
                      {v.voucherCode}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-3 text-xs">
              <label className="block font-semibold text-slate-700">
                Voucher Code
                <div className="flex gap-2 mt-1">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={voucherCodeInput}
                      onChange={(e) => setVoucherCodeInput(e.target.value)}
                      placeholder="e.g. TG-BRW-4821"
                      aria-label="Enter Voucher Code"
                      className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono uppercase"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer shrink-0"
                  >
                    Verify
                  </button>
                </div>
              </label>
            </form>

            {merchantVouchers.filter((v) => v.status === 'Available').length > 0 && (
              <div className="text-[11px] text-slate-500 space-y-1">
                <p className="font-semibold text-slate-600">
                  Available codes at {merchant.name}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {merchantVouchers
                    .filter((v) => v.status === 'Available')
                    .map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setVoucherCodeInput(v.voucherCode);
                          setVerifyError('');
                          setRedeemSuccessMsg('');
                        }}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-orange-50 border border-slate-200 font-mono text-slate-800 cursor-pointer"
                      >
                        {v.voucherCode}
                      </button>
                    ))}
                </div>
              </div>
            )}

            {verifyError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium"
              >
                {verifyError}
              </div>
            )}

            {redeemSuccessMsg && (
              <div
                role="status"
                className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium"
              >
                {redeemSuccessMsg}
              </div>
            )}
          </section>

          {/* Voucher Verification Result Card */}
          <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
            {!verifiedVoucher ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 space-y-2">
                <QrCode className="w-10 h-10 text-slate-300" />
                <p className="text-sm font-semibold text-slate-900">
                  Enter a voucher code and click Verify
                </p>
                <p className="text-xs text-slate-500 max-w-sm">
                  Customer name, reward details, points used, branch eligibility, and redemption status will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <LoyaltyQrCode value={verifiedVoucher.voucherCode} size={76} />
                    <div>
                      <p className="font-mono font-bold text-slate-900 text-sm">
                        {verifiedVoucher.voucherCode}
                      </p>
                      <h3 className="font-display font-bold text-slate-900 text-base mt-0.5">
                        {verifiedVoucher.rewardName}
                      </h3>
                      <p className="text-slate-500 mt-0.5">
                        Customer: <strong className="text-slate-800">{verifiedVoucher.userName}</strong> ·{' '}
                        {verifiedVoucher.pointsUsed} pts
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-bold shrink-0 ${
                      verifiedVoucher.status === 'Available'
                        ? 'bg-emerald-50 text-emerald-700'
                        : verifiedVoucher.status === 'Redeemed'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {verifiedVoucher.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div>
                    <span className="text-[11px] text-slate-500">Claimed Date</span>
                    <p className="font-mono font-semibold text-slate-900 mt-0.5">
                      {verifiedVoucher.redemptionDate}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">Expiration Date</span>
                    <p className="font-mono font-semibold text-slate-900 mt-0.5">
                      {verifiedVoucher.expirationDate}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">Redeeming Branch</span>
                    <select
                      value={redeemBranch}
                      disabled={verifiedVoucher.status !== 'Available'}
                      onChange={(e) => setRedeemBranch(e.target.value)}
                      className="mt-0.5 w-full px-2 py-1 border border-slate-200 rounded bg-white text-xs"
                    >
                      {verifiedVoucher.applicableBranches.map((br) => (
                        <option key={br} value={br}>
                          {br}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {verifiedVoucher.status === 'Available' ? (
                  <button
                    type="button"
                    onClick={handleConfirmRedemption}
                    className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer"
                  >
                    Confirm Redemption
                  </button>
                ) : (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-medium">
                    {verifiedVoucher.status === 'Redeemed'
                      ? `Already redeemed on ${verifiedVoucher.redeemedAt ?? 'previous visit'} at ${verifiedVoucher.redeemedBranch ?? verifiedVoucher.applicableBranch}. Duplicate redemption is blocked.`
                      : `This voucher expired on ${verifiedVoucher.expirationDate} and cannot be redeemed.`}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Redemption Records Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Redemption Records ({merchantVouchers.length})
            </h2>
          </div>
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Voucher Code</th>
                <th className="px-4 py-3 font-semibold">Customer Name</th>
                <th className="px-4 py-3 font-semibold">Reward Name</th>
                <th className="px-4 py-3 font-semibold text-right">Points Used</th>
                <th className="px-4 py-3 font-semibold">Redemption Date</th>
                <th className="px-4 py-3 font-semibold">Applicable Branch</th>
                <th className="px-4 py-3 font-semibold">Voucher Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {merchantVouchers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    No customer reward vouchers found for {merchant.name}.
                  </td>
                </tr>
              ) : (
                merchantVouchers.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      {v.voucherCode}
                    </td>
                    <td className="px-4 py-3 text-slate-800 font-medium">
                      {v.userName}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{v.rewardName}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-orange-600 tabular-nums">
                      {v.pointsUsed} pts
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-500 tabular-nums">
                      {v.redeemedAt || v.redemptionDate}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {v.redeemedBranch || v.applicableBranch}
                    </td>
                    <td className="px-4 py-3">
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 5.4 SETTLEMENT SUMMARY
  // ============================================================================
  const totalRedemptions = merchantSettlements.reduce(
    (s, r) => s + r.redemptionQuantity,
    0
  );
  const totalContribution = merchantSettlements.reduce(
    (s, r) => s + r.merchantContribution,
    0
  );
  const totalSubsidy = merchantSettlements.reduce(
    (s, r) => s + r.platformSubsidy,
    0
  );
  const pendingSettlement = merchantSettlements
    .filter((s) => s.settlementStatus === 'Pending')
    .reduce((s, r) => s + r.settlementAmount, 0);
  const completedSettlement = merchantSettlements
    .filter((s) => s.settlementStatus === 'Completed')
    .reduce((s, r) => s + r.settlementAmount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Settlement Summary — {merchant.name}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Simulated partner contribution and Platform CMS subsidy payout summary.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Total Redemptions</span>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            {totalRedemptions}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Merchant Contribution</span>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            ${totalContribution.toFixed(2)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Platform Subsidy</span>
          <p className="font-display font-bold text-2xl text-orange-600 mt-1 tabular-nums">
            ${totalSubsidy.toFixed(2)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Pending Settlement</span>
          <p className="font-display font-bold text-2xl text-amber-600 mt-1 tabular-nums">
            ${pendingSettlement.toFixed(2)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-xs text-slate-500">Completed Settlement</span>
          <p className="font-display font-bold text-2xl text-emerald-600 mt-1 tabular-nums">
            ${completedSettlement.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-orange-600" />
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Reward Settlement Breakdown
          </h2>
        </div>
        <table className="w-full text-left text-xs min-w-[740px]">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Reward</th>
              <th className="px-4 py-3 font-semibold">Period</th>
              <th className="px-4 py-3 font-semibold text-right">Redemptions</th>
              <th className="px-4 py-3 font-semibold text-right">Merchant Contribution</th>
              <th className="px-4 py-3 font-semibold text-right">Platform Subsidy</th>
              <th className="px-4 py-3 font-semibold text-right">Settlement Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {merchantSettlements.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-500">
                  No settlement entries yet. Confirm a reward voucher redemption to generate settlement records.
                </td>
              </tr>
            ) : (
              merchantSettlements.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {s.rewardName}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500">{s.period}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {s.redemptionQuantity}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    ${s.merchantContribution.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-orange-600 tabular-nums">
                    ${s.platformSubsidy.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                    ${s.settlementAmount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        s.settlementStatus === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {s.settlementStatus}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
