import React, { useMemo, useState } from 'react';
import { CheckCircle2, QrCode, Tag, Ticket, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { t } from '../../logic/i18n';
import { GroupDeal, Voucher } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

interface UserDealsProps {
  initialDealId?: string | null;
  onClearInitialDeal: () => void;
  onSelectMerchant: (merchantId: string) => void;
}

export const UserDeals: React.FC<UserDealsProps> = ({
  initialDealId,
  onClearInitialDeal,
  onSelectMerchant,
}) => {
  const { state, language, purchaseGroupDeal, showToast } = useTopGo();
  const [subTab, setSubTab] = useState<'browse' | 'my_deals'>('browse');
  const [selectedDealId, setSelectedDealId] = useState<string | null>(
    initialDealId ?? null
  );
  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string>('pm_aba');
  const [checkoutSuccessVoucher, setCheckoutSuccessVoucher] =
    useState<Voucher | null>(null);

  const activeDeals = useMemo(
    () => state.groupDeals.filter((d) => d.status === 'active'),
    [state.groupDeals]
  );

  const myVouchers = useMemo(
    () => state.vouchers.filter((v) => v.userId === state.currentUserId),
    [state.vouchers, state.currentUserId]
  );

  const activeDeal: GroupDeal | undefined = activeDeals.find(
    (d) => d.id === (selectedDealId || initialDealId)
  );
  const activeDealMerchant = activeDeal
    ? state.merchants.find((m) => m.id === activeDeal.merchantId)
    : undefined;

  const merchantPaymentOptions = useMemo(() => {
    const activePlatformPms = state.paymentMethods.filter((p) => p.status === 'active');
    if (!activeDealMerchant) return activePlatformPms;
    const filtered = activePlatformPms.filter((p) =>
      activeDealMerchant.paymentMethodIds.includes(p.id)
    );
    return filtered.length > 0 ? filtered : activePlatformPms;
  }, [state.paymentMethods, activeDealMerchant]);

  const closeDealModal = () => {
    setSelectedDealId(null);
    setCheckoutSuccessVoucher(null);
    onClearInitialDeal();
  };

  const handlePurchase = () => {
    if (!activeDeal) return;
    const pmToUse = merchantPaymentOptions.some((p) => p.id === selectedPaymentId)
      ? selectedPaymentId
      : merchantPaymentOptions[0]?.id ?? 'pm_aba';

    const voucher = purchaseGroupDeal(activeDeal.id, pmToUse);
    if (!voucher) {
      showToast('This deal is currently out of stock.');
      return;
    }
    setCheckoutSuccessVoucher(voucher);
    showToast(`Deal purchased! Voucher ${voucher.code} added to My Deals.`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-6 pb-24 md:pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-2xl">
            {t(language, 'deals')}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Buy verified merchant packages and redeem instantly in-store via QR code
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSubTab('browse')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'browse'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t(language, 'browseDeals')} ({activeDeals.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('my_deals')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'my_deals'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t(language, 'myDeals')} ({myVouchers.length})
          </button>
        </div>
      </div>

      {subTab === 'browse' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeDeals.map((deal) => {
            const shop = state.merchants.find((m) => m.id === deal.merchantId);
            const discountPct = Math.round(
              ((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100
            );
            return (
              <div
                key={deal.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-slate-100">
                  <SafeImage src={deal.image} alt={deal.title} />
                  <div className="absolute top-3 left-3 bg-green-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg tabular-nums">
                    {discountPct}% OFF
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <button
                      type="button"
                      onClick={() => shop && onSelectMerchant(shop.id)}
                      className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
                    >
                      {shop?.name ?? 'TopGo Merchant'} · {shop?.district}
                    </button>
                    <h2 className="font-display font-bold text-slate-900 text-base mt-1">
                      {deal.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                      {deal.description}
                    </p>
                    <p className="text-xs text-slate-400 mt-2 tabular-nums">
                      Valid {deal.validFrom} – {deal.validTo} · {deal.soldCount} sold ·{' '}
                      {deal.stock} remaining
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <div className="flex items-baseline gap-2 tabular-nums">
                      <span className="font-display font-bold text-green-700 text-xl">
                        ${deal.dealPrice}
                      </span>
                      <span className="text-sm text-slate-400 line-through">
                        ${deal.originalPrice}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={deal.stock <= 0}
                      onClick={() => {
                        setSelectedDealId(deal.id);
                        setCheckoutSuccessVoucher(null);
                      }}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                    >
                      {deal.stock > 0 ? t(language, 'buyDeal') : 'Sold Out'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {myVouchers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
              <Ticket className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="font-display font-semibold text-slate-900">
                No deals or vouchers yet
              </p>
              <button
                type="button"
                onClick={() => setSubTab('browse')}
                className="px-4 py-2 bg-green-600 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                Browse Group Deals
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myVouchers.map((v) => {
                const shop = state.merchants.find((m) => m.id === v.merchantId);
                return (
                  <div
                    key={v.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <StatusLabel status={v.status} />
                        <span className="text-xs font-mono font-semibold text-slate-500">
                          {v.code}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-slate-900 text-sm truncate">
                        {v.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {shop?.name ?? 'Merchant'} · Valid until {v.validUntil}
                      </p>
                      {v.redeemedAt && (
                        <p className="text-xs text-blue-700">
                          Redeemed on {v.redeemedAt}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedVoucher(v)}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-green-600 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View Voucher
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Deal Detail & Checkout Modal */}
      {activeDeal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeDeal.title}
        >
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-base">
                {checkoutSuccessVoucher ? 'Voucher Issued' : 'Group Deal Checkout'}
              </h2>
              <button
                type="button"
                onClick={closeDealModal}
                aria-label="Close deal modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkoutSuccessVoucher ? (
              <div className="p-6 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" />
                <div>
                  <h3 className="font-display font-bold text-slate-900 text-lg">
                    Payment Successful
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Show this voucher code at {activeDealMerchant?.name}. It is now also
                    visible inside Merchant CMS → Shop Vouchers for staff redemption.
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 inline-flex flex-col items-center gap-1">
                  <span className="text-xs text-slate-500">Voucher Code</span>
                  <span className="font-mono font-bold text-xl text-slate-900 tracking-wider">
                    {checkoutSuccessVoucher.code}
                  </span>
                  <span className="text-xs text-slate-500">
                    Valid until {checkoutSuccessVoucher.validUntil}
                  </span>
                </div>
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      closeDealModal();
                      setSubTab('my_deals');
                    }}
                    className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
                  >
                    Go to My Deals
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-5">
                <div className="flex gap-4">
                  <div className="w-24 h-20 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                    <SafeImage src={activeDeal.image} alt={activeDeal.title} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-green-700">
                      {activeDealMerchant?.name}
                    </p>
                    <h3 className="font-display font-bold text-slate-900 text-base">
                      {activeDeal.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">{activeDeal.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 bg-slate-50 rounded-xl p-3.5 text-center tabular-nums">
                  <div>
                    <p className="text-[11px] text-slate-500">Deal Price</p>
                    <p className="font-display font-bold text-green-700 text-lg">
                      ${activeDeal.dealPrice}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Original</p>
                    <p className="font-semibold text-slate-500 text-sm line-through mt-0.5">
                      ${activeDeal.originalPrice}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Stock Left</p>
                    <p className="font-semibold text-slate-900 text-sm mt-0.5">
                      {activeDeal.stock}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Select Payment Method
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {merchantPaymentOptions.map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setSelectedPaymentId(pm.id)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          selectedPaymentId === pm.id
                            ? 'border-green-600 bg-green-50/70'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-900">{pm.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{pm.description}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div className="text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5" />
                      Valid until {activeDeal.validTo}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handlePurchase}
                    className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl cursor-pointer tabular-nums"
                  >
                    Pay ${activeDeal.dealPrice} Now
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Voucher Detail Modal */}
      {selectedVoucher && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Voucher Detail"
        >
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-base">
                Voucher Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedVoucher(null)}
                aria-label="Close voucher detail"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-center">
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-2xl bg-slate-100 text-slate-900 mx-auto">
                <QrCode className="w-14 h-14" />
              </div>
              <div>
                <StatusLabel status={selectedVoucher.status} size="md" />
                <h3 className="font-display font-bold text-slate-900 text-lg mt-2">
                  {selectedVoucher.title}
                </h3>
                <p className="font-mono font-bold text-slate-700 text-base mt-1 tracking-wider">
                  {selectedVoucher.code}
                </p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 text-left text-xs space-y-1.5 text-slate-600 tabular-nums">
                <div className="flex justify-between">
                  <span>Merchant</span>
                  <span className="font-semibold text-slate-900">
                    {state.merchants.find((m) => m.id === selectedVoucher.merchantId)?.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Amount Paid</span>
                  <span className="font-semibold text-slate-900">
                    ${selectedVoucher.pricePaid.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Purchased</span>
                  <span>{selectedVoucher.purchasedAt}</span>
                </div>
                <div className="flex justify-between">
                  <span>Valid Until</span>
                  <span>{selectedVoucher.validUntil}</span>
                </div>
                {selectedVoucher.redeemedAt && (
                  <div className="flex justify-between text-blue-700 font-medium">
                    <span>Redeemed At</span>
                    <span>{selectedVoucher.redeemedAt}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
