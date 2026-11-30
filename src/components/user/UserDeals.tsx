import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Flame,
  MapPin,
  Navigation,
  Phone,
  QrCode,
  ShieldCheck,
  Tag,
  Ticket,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { getLocalizedName, t } from '../../logic/i18n';
import { GroupDeal, Voucher } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

/**
 * Deterministic SVG QR code visual matrix generated strictly from voucher.code.
 */
const VoucherQrSvg: React.FC<{ code: string }> = ({ code }) => {
  const size = 21;
  const cells = useMemo(() => {
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || center;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < code.length; i++) {
      hash ^= code.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
        if (inFinder) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash & 1) === 1;
      }
    }
    return grid;
  }, [code]);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-40 h-40 mx-auto rounded-xl bg-white p-2 border border-slate-200"
      role="img"
      aria-label={`QR code for voucher ${code}`}
    >
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null
        )
      )}
    </svg>
  );
};

export const UserDeals: React.FC<{
  initialTab?: 'browse' | 'wallet';
  highlightedDealId?: string | null;
  onOpenMerchant: (merchantId: string) => void;
}> = ({ initialTab = 'browse', highlightedDealId, onOpenMerchant }) => {
  const {
    state,
    language,
    selectedCity,
    userMeData,
    userClaimedDealCounts,
    claimDeal,
    showToast,
  } = useTopGo();

  const [tab, setTab] = useState<'browse' | 'wallet'>(initialTab);
  const [dealTypeFilter, setDealTypeFilter] = useState<'all' | 'group_buy' | 'coupon'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [voucherFilter, setVoucherFilter] = useState<'all' | 'active' | 'redeemed' | 'expired'>('all');

  // Checkout sheet
  const [checkoutDeal, setCheckoutDeal] = useState<GroupDeal | null>(() =>
    highlightedDealId
      ? state.groupDeals.find((d) => d.id === highlightedDealId && d.status === 'active') ?? null
      : null
  );
  const [selectedPmId, setSelectedPmId] = useState<string>('pm_aba');
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  // Voucher detail + Use It staff view
  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);
  const [staffPresentMode, setStaffPresentMode] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const activeCategories = useMemo(
    () =>
      state.categories
        .filter((c) => c.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.categories]
  );

  const activeCityDistricts = useMemo(() => {
    const loc = state.platformSettings.locations.find((l) => l.city === selectedCity);
    return loc?.districts ?? [];
  }, [state.platformSettings.locations, selectedCity]);

  const liveDeals = useMemo(() => {
    return state.groupDeals.filter((d) => {
      if (d.status !== 'active' || d.stock <= 0) return false;
      if (d.validFrom && today < d.validFrom) return false;
      if (d.validTo && today > d.validTo) return false;
      const m = state.merchants.find((x) => x.id === d.merchantId && x.status === 'active');
      if (!m) return false;
      if (selectedCity !== 'All Cities' && m.city !== selectedCity) return false;
      if (districtFilter !== 'all' && m.district !== districtFilter) return false;
      if (categoryFilter !== 'all' && m.mainCategoryId !== categoryFilter) return false;
      const dtype = d.dealType ?? 'group_buy';
      if (dealTypeFilter !== 'all' && dtype !== dealTypeFilter) return false;
      return true;
    });
  }, [
    state.groupDeals,
    state.merchants,
    selectedCity,
    districtFilter,
    categoryFilter,
    dealTypeFilter,
    today,
  ]);

  const myVouchers = useMemo(() => {
    const list =
      userMeData?.vouchers ??
      state.vouchers.filter((v) => v.userId === state.currentUserId);
    return list
      .map((v) =>
        v.status === 'active' && v.validUntil && v.validUntil < today
          ? { ...v, status: 'expired' as const }
          : v
      )
      .filter((v) => voucherFilter === 'all' || v.status === voucherFilter);
  }, [userMeData, state.vouchers, state.currentUserId, today, voucherFilter]);

  const openCheckout = (deal: GroupDeal) => {
    const m = state.merchants.find((x) => x.id === deal.merchantId);
    setSelectedPmId(m?.paymentMethodIds[0] ?? 'pm_aba');
    setClaimError(null);
    setCheckoutDeal(deal);
  };

  const handleConfirmClaim = async () => {
    if (!checkoutDeal) return;
    setClaimError(null);
    setClaiming(true);
    const res = await claimDeal(checkoutDeal.id, selectedPmId);
    setClaiming(false);
    if (!res.ok || !res.voucher) {
      setClaimError(res.error ?? 'Failed to claim deal.');
      return;
    }
    setCheckoutDeal(null);
    setTab('wallet');
    setSelectedVoucher(res.voucher);
    showToast(`Voucher ${res.voucher.code} saved to your Wallet!`);
  };

  const handleSavePassToWallet = (v: Voucher) => {
    const merchant = state.merchants.find((m) => m.id === v.merchantId);
    const passText = [
      'TOPGO DIGITAL VOUCHER PASS',
      `Code: ${v.code}`,
      `Deal: ${v.title}`,
      `Discount: ${v.discountLabel}`,
      `Shop: ${merchant?.name ?? v.merchantId}`,
      `Address: ${merchant?.address ?? ''}`,
      `Valid Until: ${v.validUntil}`,
      `Status: ${v.status.toUpperCase()}`,
    ].join('\n');

    void navigator.clipboard?.writeText(v.code);
    const blob = new Blob([passText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${v.code}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Pass ${v.code} saved & code copied.`);
  };

  return (
    <div className="px-3.5 pt-3 space-y-3.5">
      {/* Best Deals / Voucher Wallet Toggle */}
      <div className="grid grid-cols-2 gap-1.5 bg-slate-200/80 p-1 rounded-2xl">
        <button
          type="button"
          onClick={() => setTab('browse')}
          className={`py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            tab === 'browse' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <Flame className="w-3.5 h-3.5 text-orange-500" />
          <span>{t(language, 'browseDeals')}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('wallet')}
          className={`py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            tab === 'wallet' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <Ticket className="w-3.5 h-3.5 text-green-600" />
          <span>{t(language, 'myDeals')} ({myVouchers.length})</span>
        </button>
      </div>

      {/* BEST DEALS LIST */}
      {tab === 'browse' && (
        <div className="space-y-3">
          {/* Deal Type Chips */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: t(language, 'allDeals') },
                { id: 'group_buy', label: t(language, 'groupBuy') },
                { id: 'coupon', label: t(language, 'coupon') },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDealTypeFilter(item.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer border ${
                  dealTypeFilter === item.id
                    ? 'bg-orange-500 border-orange-500 text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}

            {activeCityDistricts.length > 0 && (
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                aria-label="Filter deals by district"
                className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shrink-0 cursor-pointer"
              >
                <option value="all">All Districts ({selectedCity})</option>
                {activeCityDistricts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Shop Category Chips */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-200/80 text-slate-700'
              }`}
            >
              All Categories
            </button>
            {activeCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryFilter(c.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                  categoryFilter === c.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {getLocalizedName(c.name, language)}
              </button>
            ))}
          </div>

          {liveDeals.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
              No active deals match your selected filters.
            </div>
          ) : (
            <div className="space-y-3">
              {liveDeals.map((deal) => {
                const merchant = state.merchants.find((m) => m.id === deal.merchantId);
                const pct =
                  deal.originalPrice > 0
                    ? Math.round(((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100)
                    : 0;
                const claimed = userClaimedDealCounts[deal.id] ?? 0;
                const limit = deal.claimLimitPerUser ?? 2;
                const reachedLimit = claimed >= limit;

                return (
                  <div
                    key={deal.id}
                    className={`rounded-2xl bg-white border overflow-hidden shadow-xs ${
                      highlightedDealId === deal.id
                        ? 'border-orange-500 ring-2 ring-orange-200'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="relative h-36 bg-slate-100">
                      <SafeImage src={deal.image} alt={deal.title} />
                      {pct > 0 && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-orange-500 text-white text-[11px] font-bold">
                          {pct}% OFF
                        </span>
                      )}
                      <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-slate-900/85 text-white text-[11px] font-semibold tabular-nums">
                        {deal.stock} left · Limit {limit}/user
                      </span>
                    </div>

                    <div className="p-3.5 space-y-2.5">
                      <div>
                        <button
                          type="button"
                          onClick={() => merchant && onOpenMerchant(merchant.id)}
                          className="text-[11px] font-bold text-green-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MapPin className="w-3 h-3" />
                          <span>
                            {merchant?.name} · {merchant?.district}
                          </span>
                        </button>
                        <h3 className="font-display font-bold text-sm text-slate-900 mt-0.5">
                          {deal.title}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                          {deal.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <div>
                          <div className="flex items-baseline gap-1.5 tabular-nums">
                            <span className="font-display font-extrabold text-lg text-green-700">
                              ${deal.dealPrice}
                            </span>
                            <span className="text-xs text-slate-400 line-through">
                              ${deal.originalPrice}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400">
                            Valid until {deal.validTo} · Claimed {claimed}/{limit}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={reachedLimit}
                          onClick={() => openCheckout(deal)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                            reachedLimit
                              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                              : 'bg-green-600 hover:bg-green-700 text-white'
                          }`}
                        >
                          {reachedLimit ? 'Limit Reached' : t(language, 'claimDeal')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VOUCHER WALLET */}
      {tab === 'wallet' && (
        <div className="space-y-3">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: t(language, 'allDeals') },
                { id: 'active', label: t(language, 'unused') },
                { id: 'redeemed', label: t(language, 'used') },
                { id: 'expired', label: t(language, 'expired') },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setVoucherFilter(st.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer border ${
                  voucherFilter === st.id
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {myVouchers.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2.5">
              <p className="text-xs text-slate-500">No vouchers in this status filter yet.</p>
              <button
                type="button"
                onClick={() => setTab('browse')}
                className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
              >
                Explore {t(language, 'browseDeals')}
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {myVouchers.map((v) => {
                const m = state.merchants.find((x) => x.id === v.merchantId);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setStaffPresentMode(false);
                      setSelectedVoucher(v);
                    }}
                    className="w-full text-left rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2 cursor-pointer hover:border-green-500 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 text-[10px] font-bold">
                          <Tag className="w-3 h-3" />
                          {v.discountLabel}
                        </span>
                        <h3 className="font-display font-bold text-sm text-slate-900 mt-1">
                          {v.title}
                        </h3>
                        <p className="text-xs text-slate-500">{m?.name ?? v.merchantId}</p>
                      </div>
                      <StatusLabel status={v.status} />
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-dashed border-slate-200 text-[11px] text-slate-500 tabular-nums">
                      <span className="font-mono font-bold text-slate-800">{v.code}</span>
                      <span>Valid until {v.validUntil}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DEAL CHECKOUT BOTTOM SHEET */}
      {checkoutDeal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Claim Deal"
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-slate-200 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                {t(language, 'claimDeal')}
              </h2>
              <button
                type="button"
                onClick={() => setCheckoutDeal(null)}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {claimError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {claimError}
              </div>
            )}

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
              <p className="font-display font-bold text-sm text-slate-900">{checkoutDeal.title}</p>
              <p className="text-xs text-slate-600">{checkoutDeal.description}</p>
              <div className="flex items-baseline gap-2 pt-1 tabular-nums">
                <span className="font-display font-extrabold text-xl text-green-700">
                  ${checkoutDeal.dealPrice}
                </span>
                <span className="text-xs text-slate-400 line-through">
                  ${checkoutDeal.originalPrice}
                </span>
              </div>
              {checkoutDeal.redemptionRules && (
                <p className="text-[11px] text-slate-500 pt-1">
                  Terms: {checkoutDeal.redemptionRules}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-800">{t(language, 'paymentMethods')}</p>
              <div className="space-y-1.5">
                {state.paymentMethods
                  .filter((pm) => {
                    if (pm.status !== 'active') return false;
                    const m = state.merchants.find((x) => x.id === checkoutDeal.merchantId);
                    return !m || m.paymentMethodIds.includes(pm.id);
                  })
                  .map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setSelectedPmId(pm.id)}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                        selectedPmId === pm.id
                          ? 'border-green-600 bg-green-50/60'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          {pm.labels ? getLocalizedName(pm.labels, language) : pm.name}
                        </p>
                        <p className="text-[11px] text-slate-500">{pm.description}</p>
                      </div>
                      {selectedPmId === pm.id && (
                        <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      )}
                    </button>
                  ))}
              </div>
            </div>

            <button
              type="button"
              disabled={claiming}
              onClick={() => void handleConfirmClaim()}
              className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
            >
              {claiming
                ? 'Issuing Voucher...'
                : `Confirm & Claim ($${checkoutDeal.dealPrice})`}
            </button>
          </div>
        </div>
      )}

      {/* VOUCHER DETAIL + QR REDEMPTION PRESENTATION SHEET */}
      {selectedVoucher && (() => {
        const m = state.merchants.find((x) => x.id === selectedVoucher.merchantId);
        const linkedDeal = selectedVoucher.dealId
          ? state.groupDeals.find((d) => d.id === selectedVoucher.dealId)
          : undefined;
        const mapsUrl = m
          ? `https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lng}`
          : '#';

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center"
            role="dialog"
            aria-modal="true"
            aria-label="Voucher Pass"
          >
            <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-slate-200 shadow-2xl max-h-[88vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-green-700" />
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Digital Voucher Pass
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedVoucher(null)}
                  className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div
                className={`rounded-2xl p-4 space-y-3 text-center border ${
                  staffPresentMode
                    ? 'bg-slate-950 text-white border-slate-800'
                    : 'bg-slate-50 text-slate-900 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-orange-500">
                    {selectedVoucher.discountLabel}
                  </span>
                  <StatusLabel status={selectedVoucher.status} />
                </div>

                <h3 className="font-display font-bold text-sm">{selectedVoucher.title}</h3>

                <VoucherQrSvg code={selectedVoucher.code} />

                <div className="flex items-center justify-center gap-2">
                  <span className="font-mono font-extrabold text-base tracking-wider">
                    {selectedVoucher.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(selectedVoucher.code);
                      showToast('Voucher code copied!');
                    }}
                    aria-label="Copy voucher code"
                    className="p-1 rounded-lg hover:bg-slate-200/40 cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>

                {staffPresentMode && (
                  <p className="text-[11px] text-emerald-300 flex items-center justify-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Show this screen to {m?.name ?? 'Merchant'} staff to scan & redeem.</span>
                  </p>
                )}
              </div>

              {/* Usage Instructions & Shop Info */}
              <div className="rounded-2xl border border-slate-200 p-3.5 space-y-2 text-xs">
                <p className="font-bold text-slate-900">{t(language, 'usageInstructions')}</p>
                <p className="text-slate-600 leading-relaxed">
                  {linkedDeal?.redemptionRules ||
                    `Present this QR code to ${m?.name ?? 'the merchant'} cashier before ${selectedVoucher.validUntil}. Redemption is verified by merchant staff.`}
                </p>
                {m && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{m.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{m.address}</p>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl bg-slate-100 text-slate-700"
                        aria-label={t(language, 'directions')}
                      >
                        <Navigation className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={`tel:${m.phone.replace(/\s+/g, '')}`}
                        className="p-2 rounded-xl bg-slate-100 text-slate-700"
                        aria-label={t(language, 'callShop')}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSavePassToWallet(selectedVoucher)}
                  className="py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t(language, 'saveToWallet')}</span>
                </button>
                <button
                  type="button"
                  disabled={selectedVoucher.status !== 'active'}
                  onClick={() => setStaffPresentMode((v) => !v)}
                  className="py-2.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>
                    {selectedVoucher.status !== 'active'
                      ? selectedVoucher.status.toUpperCase()
                      : staffPresentMode
                      ? 'Standard View'
                      : t(language, 'useIt')}
                  </span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
